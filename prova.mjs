// Kör proven som berörs av det du har ändrat.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createReadStream, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createServer as natserver } from 'node:net';
import { availableParallelism, freemem, loadavg, tmpdir } from 'node:os';
import { delimiter, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HJALP = `node prova.mjs [vad] [val]      kör proven, flera åt gången och alltid tyst

  (inget)          proven som berörs av ändringarna mot main, även det som inte är incheckat
  allt             alla prov, ungefär en halvtimme
  snabbt           de snabba, under ungefär två minuter
  lista            visar vilka prov som skulle köras och varför, och kör inget. "lista allt" visar alla
  <namn> …         bara de prov som heter så eller börjar så, till exempel  webb-natet  server-kop

  --mot=<commit>   jämför med en annan commit än main
  --lika           också jämförelsen med spelet före ändringen. För ändringar som inte ska märkas alls
  --samtidigt=<n>  högst så många processer (förvalt: efter kärnor, belastning och ledigt minne)
  --webblasare=<n> högst så många webbläsarprov åt gången (förvalt: en tredjedel av processerna, högst fyra)

Koder: 0 allt är rätt.  1 något föll två gånger.  2 något gick inte att köra, eller inget kördes.  3 något föll bara under belastning.
Vad som provas vid vilken ändring står i prov/lista.mjs. Mer finns i prov/PROVA.md.`;

/** Så döms en körning. Ett prov är rätt bara om koden är 0, kvittot finns och inget i det hoppades över */
export function dom(prov, kod, text, avbrutet = '') {
  if (avbrutet) return { hur: 'fel', varfor: avbrutet };
  if (kod === 77) return { hur: 'gick inte', varfor: /GICK INTE ATT KÖRA: (.*)/.exec(text)?.[1] ?? 'provet säger att det inte gick att köra' };
  if (kod !== 0) return { hur: 'fel', varfor: `kod ${kod}` };
  if (prov.kvitto && !prov.kvitto.test(text)) return { hur: 'fel', varfor: `koden är 0 men slutorden saknas (${prov.kvitto})` };
  if (prov.kor.includes('--test-reporter=tap')) {
    const tal = vad => Number(new RegExp(`^# ${vad} (\\d+)$`, 'm').exec(text)?.[1] ?? NaN);
    if (!(tal('pass') > 0) || tal('fail') !== 0 || tal('cancelled') !== 0) return { hur: 'fel', varfor: 'inget prov i filen kördes, eller räkningen saknas' };
    const hoppade = tal('skipped') + tal('todo'); if (hoppade !== 0) return { hur: 'gick inte', varfor: `${hoppade} delar i provet hoppades över` };
  }
  return { hur: 'rätt', varfor: '' };
}

/** Slutraden och koden. resultat: [{namn, hur: 'rätt' | 'föll två gånger' | 'föll under belastning' | 'gick inte'}] */
export function slutsats(resultat, valda) {
  const n = hur => resultat.filter(r => r.hur === hur).length, ratt = n('rätt'), tva = n('föll två gånger'), last = n('föll under belastning'), inte = n('gick inte') + (valda - resultat.length);
  const delar = [`${ratt} rätt`, tva && `${tva} föll två gånger`, last && `${last} föll bara under belastning`, inte && `${inte} kördes inte`].filter(Boolean).join(', ');
  if (tva) return { kod: 1, rad: `FEL: ${delar} (av ${valda})` };
  if (inte || !valda) return { kod: 2, rad: valda ? `INTE KLART: ${delar} (av ${valda})` : 'INGET PROVAT: inget prov valdes' };
  if (last) return { kod: 3, rad: `OSÄKERT: ${delar} (av ${valda}). Ensamma gick de igenom` };
  return { kod: 0, rad: `ALLT RÄTT: ${ratt} av ${valda} prov` };
}

/** Hur många processer som får plats. Datorn kan ha annat för sig, därför räknas belastningen av */
export function platser({ karnor, last, minne }) { return Math.max(2, Math.min(karnor - 2, Math.ceil(karnor - last / 2), Math.floor((minne - 1000) / 450))); }

/** Hur länge ett prov får ta, i sekunder. De korta får åtta gånger sin tid, för de drabbas mest av annat på datorn. De långa får tre gånger, så att ett som hänger inte tar timmar */
export function tak(sek) { return Math.max(120, Math.min(sek * 8, 180 + sek * 3)); }

/** ledigt minne i MB. På Mac räknar Node bara det helt oanvända, så där frågas systemet */
export function ledigtMinne() {
  if (process.platform === 'darwin') try {
    const t = execFileSync('vm_stat', { encoding: 'utf8' }), sida = Number(/page size of (\d+)/.exec(t)[1]), n = vad => Number(new RegExp(`Pages ${vad}: +(\\d+)`).exec(t)?.[1] ?? 0);
    return Math.round((n('free') + n('inactive') + n('speculative') + n('purgeable')) * sida / 1e6);
  } catch { /* då får Nodes siffra duga */ }
  return Math.round((process.availableMemory?.() ?? freemem()) / 1e6);
}

/** Kör proven i jobb-ordning, högst så många som får plats, och sedan om det som föll, ett i taget.
 *  kora(prov, om) svarar {hur, varfor}. minneNu() är ledigt minne i MB. sag(text) skriver, och har det varit tyst i puls ms skrivs vad som körs.
 *  hogtNu() svarar med en text om datorn är överlastad just nu, annars '' */
export async function korAlla(jobb, { max, maxWebb, kora, minneNu = () => Infinity, sag: skriv = () => {}, stopp = () => false, puls = 60_000, hogtNu = () => '' }) {
  let senast = Date.now(); const nu = new Map(), sag = t => { senast = Date.now(); skriv(t); };
  const klocka = setInterval(() => { if (nu.size && Date.now() - senast >= puls) sag(`…      körs: ${[...nu].map(([p, t]) => `${p.namn} ${Math.round((Date.now() - t) / 1000)} s (högst ${tak(p.sek)})`).join(', ')}`); }, Math.min(puls, 5000)); klocka.unref?.();
  const ko = [...jobb].sort((a, b) => b.sek - a.sek), igang = new Map(), svar = []; let fall = [], klara = 0;
  const visa = (tecken, p, sek, mer = '') => sag(`${tecken.padEnd(6)} ${p.namn.padEnd(34)} ${String(sek).padStart(4)} s  (${klara}/${jobb.length})${mer ? '  ' + mer : ''}`);
  while ((ko.length && !stopp()) || igang.size) {
    const upptagna = [...igang.keys()].reduce((s, p) => s + (p.karnor ?? 1), 0), webbar = [...igang.keys()].filter(p => p.webb).length;
    // det första i kön som får plats. Ett ensamt prov får alltid köra, även om det är större än platserna
    const i = stopp() ? -1 : ko.findIndex(p => !igang.size || (upptagna + (p.karnor ?? 1) <= max && !(p.webb && webbar >= maxWebb) && minneNu() > (p.minne ?? 300) + 500));
    if (i >= 0) {
      const p = ko.splice(i, 1)[0], t = Date.now();
      nu.set(p, t); igang.set(p, kora(p, false).then(r => {
        igang.delete(p); nu.delete(p); klara++; const sek = Math.round((Date.now() - t) / 1000);
        if (r.hur === 'fel') { fall.push({ p, r }); visa('FÖLL', p, sek, `${r.varfor}. Körs om ensamt`); } else { svar.push({ namn: p.namn, hur: r.hur, varfor: r.varfor, sek }); visa(r.hur === 'rätt' ? 'ok' : 'INTE', p, sek, r.varfor); }
      }));
      continue;
    }
    // väntar på att något blir klart. Var det minnet som tog slut provas det igen om en stund
    await Promise.race([...igang.values(), new Promise(r => { const t = setTimeout(r, 3000); t.unref?.(); })]);
  }
  fall = fall.sort((a, b) => a.p.sek - b.p.sek); if (fall.length && !stopp()) sag(`\nKör om ${fall.length} som föll, ett i taget`);
  for (const { p, r } of fall) {
    if (stopp()) break;
    const t = Date.now(); nu.set(p, t); const r2 = await kora(p, true); nu.delete(p); const sek = Math.round((Date.now() - t) / 1000); if (stopp()) break;
    const hur = r2.hur === 'fel' ? 'föll två gånger' : r2.hur === 'rätt' ? 'föll under belastning' : 'gick inte', hogt = r2.hur === 'fel' ? hogtNu() : '';
    svar.push({ namn: p.namn, hur, varfor: hur === 'föll under belastning' ? r.varfor : r2.varfor, sek, hogt }); sag(`${(hur === 'föll två gånger' ? 'FEL' : hur === 'gick inte' ? 'INTE' : 'last').padEnd(6)} ${p.namn.padEnd(34)} ${String(sek).padStart(4)} s  ${hur}${hogt ? `. ${hogt}` : ''}`);
  }
  clearInterval(klocka); return svar;
}

/** Raderna som säger vad som gick fel, för den som inte vill öppna loggen */
export function utdrag(text, antal = 6) {
  const L = text.split('\n').map(r => r.trim()).filter(Boolean), fel = [...new Set(L.filter(r => /^(FEL|not ok|STOPP|Error|\w*Error:|error:|✖)/.test(r) || /Traceback|SKILLNAD|aldrig|Timeout/.test(r)))];
  return (fel.length ? fel : L.slice(-antal)).slice(0, antal).map(r => r.slice(0, 260));
}

// ---- härifrån: det som bara görs när filen körs
async function main(argv) {
  const ROT = dirname(fileURLToPath(import.meta.url)); process.chdir(ROT);
  const slut = (text, kod = 2) => { console.error(text); process.exit(kod); };
  const val = argv.filter(a => a.startsWith('-')), ord = argv.filter(a => !a.startsWith('-')), okand = val.find(a => !/^(--(hjalp|help|lika)|-h|--mot=.+|--(samtidigt|webblasare)=[1-9]\d*)$/.test(a));
  if (val.some(a => ['--hjalp', '--help', '-h'].includes(a))) { console.log(HJALP); return 0; }
  if (okand) slut(`Okänt val: ${okand}\n\n${HJALP}`);
  const varde = n => val.find(a => a.startsWith(`--${n}=`))?.split('=').slice(1).join('='), git = (...a) => { const r = spawnSync('git', ['-c', 'core.quotePath=false', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }); return r.status === 0 ? r.stdout.trim() : null; };
  if (!process.features.typescript) slut(`INTE KLART: Node ${process.version} kan inte läsa TypeScript. Kör med Node 22.18 eller nyare från nodejs.org`);

  // ---- vad har ändrats?
  const { PROV, UTANFOR, berorda } = await import(pathToFileURL(join(ROT, 'prov/lista.mjs')).href);
  const huvud = git('rev-parse', 'HEAD'), onskad = varde('mot');
  // står man på main jämförs det med main på GitHub, annars vore inget ändrat
  const grenar = ['main', 'origin/main'].filter(g => git('rev-parse', '--verify', '-q', `${g}^{commit}`)), mot = onskad ?? grenar.find(g => git('rev-parse', g) !== huvud) ?? grenar[0];
  const bas = mot && git('rev-parse', '--verify', '-q', `${mot}^{commit}`), grund = bas && (git('merge-base', bas, 'HEAD') ?? bas);
  if (onskad && !bas) slut(`INGET PROVAT: hittar inte ${onskad}`);
  const lista = ord[0] === 'lista'; if (lista) ord.shift();
  const vad = ord[0] ?? 'andrat'; let valda, skal = [], filer = [];
  if (vad === 'andrat') {
    if (!grund) slut('INGET PROVAT: hittar varken main eller origin/main. Ange --mot=<commit>, eller kör  node prova.mjs allt');
    filer = [...new Set(`${git('diff', '--name-only', '--no-renames', grund) ?? slut('INGET PROVAT: git diff gick inte')}\n${git('ls-files', '-o', '--exclude-standard')}`.split('\n').filter(Boolean))].sort();
    if (!filer.length) { console.log(`INGET PROVAT: inget är ändrat mot ${mot}. Kör  node prova.mjs allt  för att prova ändå`); return 2; }
    ({ valda, skal } = berorda(filer));
  } else if (vad === 'allt') valda = PROV.filter(p => p.grupp !== 'lika');
  else if (vad === 'snabbt') valda = PROV.filter(p => p.snabb);
  else { const fel = ord.find(o => !PROV.some(p => p.namn.startsWith(o))); if (fel) slut(`INGET PROVAT: inget prov heter ${fel}. Se  node prova.mjs lista allt`); valda = PROV.filter(p => ord.some(o => p.namn === o || p.namn.startsWith(o))); }
  if (['allt', 'snabbt'].includes(vad) && ord.length > 1) slut(`INGET PROVAT: ${ord.slice(1).join(' ')} går inte ihop med ${vad}`);
  if (val.includes('--lika')) valda = [...new Set([...valda, ...PROV.filter(p => p.grupp === 'lika')])];
  const lika = valda.some(p => p.grupp === 'lika'); if (lika && !grund) slut('INGET PROVAT: jämförelsen behöver en commit att jämföra med, --mot=<commit>');

  if (filer.length) { console.log(`${filer.length} ändrade filer mot ${mot} (${grund.slice(0, 10)}):`); for (const s of skal) console.log(`  ${s.varfor}: ${s.filer.slice(0, 4).join(', ')}${s.filer.length > 4 ? ` och ${s.filer.length - 4} till` : ''}`); }
  const summa = L => Math.round(L.reduce((s, p) => s + p.sek * Math.max(1, (p.karnor ?? 1)), 0) / 60);
  if (lista) {
    let g = ''; for (const p of [...valda].sort((a, b) => a.grupp.localeCompare(b.grupp))) { if (p.grupp !== g) console.log(`\n${g = p.grupp}`); console.log(`  ${p.namn.padEnd(34)} ${String(p.sek).padStart(4)} s${p.snabb ? '  snabb' : ''}`); }
    const inte = PROV.filter(p => !valda.includes(p)); console.log(`\n${valda.length} prov, ungefär ${summa(valda)} processorminuter. Inte med: ${inte.length}${inte.length ? ` (${[...new Set(inte.map(p => p.grupp))].join(', ')})` : ''}`);
    console.log('Körs aldrig härifrån:'); for (const [n, v] of UTANFOR) console.log(`  ${n}: ${v}`);
    console.log('INGET PROVAT: det här var bara listan'); return 0;
  }

  // ---- vad finns på datorn?
  const upp = f => { for (let d = ROT; ; d = dirname(d)) { if (existsSync(join(d, f))) return join(d, f); if (d === dirname(d)) return null; } };
  const python = [process.env.PYTHON, upp('.venv/bin/python'), 'python3'].filter(Boolean).find(p => spawnSync(p, ['--version']).status === 0);
  const finns = new Set(existsSync('.kolla-privat') ? ['.kolla-privat'] : []), behovs = new Set(valda.flatMap(p => p.kraver ?? []));
  if (python) finns.add('python');
  if (behovs.has('playwright') && python) { const r = spawnSync(python, ['prov/webb/webbl.py'], { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }); if (r.status === 0) { finns.add('playwright'); for (const [n, ja] of Object.entries(JSON.parse(r.stdout))) if (ja) finns.add(n); } }
  if (behovs.has('cv2') && python && spawnSync(python, ['-c', 'import cv2, numpy']).status === 0) finns.add('cv2');
  if (behovs.has('openssl') && spawnSync('openssl', ['version']).status === 0) finns.add('openssl');
  const tsc = [process.env.TSC, upp('node_modules/.bin/tsc'), 'tsc'].filter(Boolean).find(p => spawnSync(p, ['--version']).status === 0); if (tsc) finns.add('tsc');
  const HAMTA = { python: 'Python 3 saknas', playwright: 'Playwright för Python saknas: python3 -m pip install playwright', cv2: 'opencv-python och numpy saknas', tsc: 'TypeScript saknas: sätt TSC till filen tsc', openssl: 'openssl saknas', '.kolla-privat': 'filen .kolla-privat saknas, kopiera den från en annan arbetskopia', chromium: 'Playwrights Chromium saknas', firefox: 'Playwrights Firefox saknas', webkit: 'Playwrights WebKit saknas' };
  const saknar = p => [...(p.kor[0] === 'python' ? ['python'] : []), ...(p.kraver ?? [])].find(k => !finns.has(k));

  const minne = ledigtMinne(), karnor = availableParallelism(), max = Number(varde('samtidigt')) || platser({ karnor, last: loadavg()[0], minne }), maxWebb = Math.min(Number(varde('webblasare')) || Math.min(4, Math.max(1, Math.floor(max / 3))), max);
  const T = mkdtempSync(join(tmpdir(), 'furstbane-prova-')), barn = new Set(); let avbruten = false, spara = false, web = null;
  const flode = /node-version: *([\d.]+)/.exec(existsSync('.github/workflows/furstbane-server.yml') ? readFileSync('.github/workflows/furstbane-server.yml', 'utf8') : '')?.[1];
  console.log(`\n${valda.length} prov, högst ${max} processer och ${maxWebb} webbläsarprov åt gången (${karnor} kärnor, ${(minne / 1000).toFixed(1)} GB ledigt), Node ${process.versions.node}${flode && flode !== process.versions.node ? `. Servern och Actions har ${flode}` : ''}\n`);

  const doda = signal => { for (const b of barn) try { process.kill(-b.pid, signal); } catch { /* redan borta */ } };
  // provens egna tillfälliga filer ligger i T/tmp och tas alltid bort, loggarna bara när inget föll. macOS spärrar mappar som Firefox gör i sin låtsade hemmapp mot radering
  const bort = m => { try { if (process.platform === 'darwin' && existsSync(m)) spawnSync('chmod', ['-RN', m], { stdio: 'ignore' }); rmSync(m, { recursive: true, force: true, maxRetries: 3 }); } catch { console.error(`Kunde inte ta bort ${m}`); } };
  const stada = () => { doda('SIGKILL'); web?.close(); for (const m of spara ? [join(T, 'tmp'), join(T, 'firefox')] : [T]) bort(m); };
  process.on('exit', stada); let andra = false;
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (andra) process.exit(130); andra = true; avbruten = true; console.log('\nAvbryter …'); doda('SIGTERM'); setTimeout(() => doda('SIGKILL'), 3000).unref(); });

  // ---- sidorna för webbläsarproven: bara spel/, och fore/ som är spelet före ändringen
  const SLAG = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
  if (lika) { mkdirSync(join(T, 'bas')); execFileSync('sh', ['-c', 'git archive "$1" spel | tar -x -C "$2"', '-', grund, join(T, 'bas')]); console.log(`Jämför med spelet i ${grund.slice(0, 10)}`); }
  const MAPPAR = { spel: resolve('spel'), fore: join(T, 'bas/spel') };
  web = createServer((q, r) => {
    let v; try { v = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; }
    const [, mapp, ...rest] = v.split('/'), bas = Object.hasOwn(MAPPAR, mapp) ? MAPPAR[mapp] : null, fil = bas && resolve(bas, rest.join('/') || 'index.html');
    if (!fil || !fil.startsWith(bas + sep) || !existsSync(fil) || !statSync(fil).isFile()) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': SLAG[extname(fil)] ?? 'application/octet-stream', 'content-length': statSync(fil).size, 'cache-control': 'no-cache' }); createReadStream(fil).on('error', () => r.destroy()).pipe(r);
  });
  await new Promise(r => { web.listen(0, '127.0.0.1', r); });
  const BAS = `http://127.0.0.1:${web.address().port}/`;

  // ---- varje prov får tjugo egna portar som är lediga just nu
  let nastaPort = 20000 + (process.pid % 900) * 20;
  const ledig = p => new Promise(r => { const s = natserver(); s.once('error', () => r(false)); s.listen(p, '127.0.0.1', () => s.close(() => r(true))); });
  const portar = async () => { for (;;) { const p = nastaPort; nastaPort = p + 20 > 48000 ? 20000 : p + 20; if ((await Promise.all(Array.from({ length: 8 }, (_, k) => ledig(p + k)))).every(Boolean)) return p; } };

  // variabler som ändrar vad ett prov gör får inte följa med av misstag från skalet
  const EGNA = ['FRO', 'PARTIER', 'LAGEN', 'PER', 'DEL', 'SNABB', 'AVBROTT', 'LOTTER', 'KOPPLING', 'PRAT', 'UTFORLIGT', 'KORT', 'LANGD', 'FURSTAR', 'RELIK', 'FORE', 'TILL', 'PAUSTUR', 'UTAN', 'BARA', 'NERE', 'LOSVILA', 'WL', 'WLS', 'SEK', 'VILL', 'OPPNARE', 'LUGN', 'NYB', 'BILDER', 'KLART', 'SKAL', 'TYST', 'TRADAR', 'UTAN_PRIVAT', 'NODE_OPTIONS', 'NODE_TEST_CONTEXT'];
  const grundmiljo = { ...process.env, PATH: dirname(process.execPath) + delimiter + process.env.PATH, PYTHONDONTWRITEBYTECODE: '1', PYTHONUNBUFFERED: '1', BAS, SPEL: 'spel', ...(tsc && { TSC: tsc }), FFHEM: join(T, 'firefox'), TMPDIR: join(T, 'tmp') }; mkdirSync(join(T, 'tmp')); for (const e of EGNA) delete grundmiljo[e];
  const loggfil = (p, om) => join(T, `${p.namn}${om ? '-ensamt' : ''}.logg`);
  async function kora(p, om) {
    const s = saknar(p); if (s) return { hur: 'gick inte', varfor: HAMTA[s] ?? `${s} saknas` };
    const fil = loggfil(p, om), ut = createWriteStream(fil), PORT = `${await portar()}`, bas = f => { if (!f.startsWith('fore/')) return f; const x = join(T, 'bas/spel', f.slice(5)); return existsSync(x) ? x : join(T, 'bas/spel/engine.js'); };
    const [kommando, ...a] = p.kor, program = { node: process.execPath, python }[kommando] ?? kommando, argument = p.kor[1]?.startsWith('motor/prov/') ? a.map(bas) : a;
    const env = { ...grundmiljo, PORT, ...p.miljo };
    // utan ägare till tangentbordet och i en egen grupp, så att allt som provet har startat kan stängas
    const b = spawn(program, argument, { cwd: ROT, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); barn.add(b); b.stdout.pipe(ut, { end: false }); b.stderr.pipe(ut, { end: false });
    const hogst = tak(p.sek); let sent = '';
    const klocka = setTimeout(() => { sent = `tog mer än ${hogst} s och stoppades`; try { process.kill(-b.pid, 'SIGTERM'); } catch { /* hann bli klart */ } setTimeout(() => { try { process.kill(-b.pid, 'SIGKILL'); } catch { /* borta */ } }, 5000).unref(); }, hogst * 1000);
    const kod = await new Promise(r => { b.on('error', e => { ut.write(`\n${e.message}\n`); r(127); }); b.on('close', (k, signal) => r(k ?? signal)); });
    clearTimeout(klocka); try { process.kill(-b.pid, 'SIGKILL'); } catch { /* inget var kvar */ } barn.delete(b); await new Promise(r => { ut.end(r); });
    return dom(p, kod, readFileSync(fil, 'utf8'), sent);
  }

  const t0 = Date.now(), svar = await korAlla(valda, { max, maxWebb, kora, minneNu: ledigtMinne, sag: t => console.log(t), stopp: () => avbruten, hogtNu: () => loadavg()[0] > karnor ? `Datorn var överlastad under omkörningen (belastning ${loadavg()[0].toFixed(1)} på ${karnor} kärnor)` : '' });
  const fel = svar.filter(r => r.hur === 'föll två gånger'), last = svar.filter(r => r.hur === 'föll under belastning'), inte = svar.filter(r => r.hur === 'gick inte'), aldrig = valda.filter(p => !svar.some(r => r.namn === p.namn));
  console.log(`\n${Math.round((Date.now() - t0) / 1000)} s`);
  const visa = (rubrik, L, om) => { if (!L.length) return; spara = true; console.log(`\n${rubrik}`); for (const r of L) { const p = valda.find(p => p.namn === r.namn), f = loggfil(p, om); console.log(`  ${r.namn}: ${r.varfor}\n    ${f}`); for (const rad of utdrag(readFileSync(f, 'utf8'))) console.log(`      ${rad}`); } };
  visa('FÖLL TVÅ GÅNGER, även ensamt. Det är ett riktigt fel, eller ett trasigt prov:', fel, true); if (fel.some(r => r.hogt)) console.log(`\nOBS: datorn var överlastad av annat när ${fel.filter(r => r.hogt).map(r => r.namn).join(', ')} kördes om. Beror felet på en tidsgräns kan det vara därför: kör om när datorn är lugn. Det räknas ändå som fel`);
  visa('FÖLL BARA UNDER BELASTNING, gick igenom ensamt. Oftast en tidsgräns i provet, men läs loggen:', last, false);
  if (inte.length) { console.log('\nGICK INTE ATT KÖRA, och räknas inte som rätt:'); for (const r of inte) console.log(`  ${r.namn}: ${r.varfor}`); }
  if (aldrig.length) console.log(`\nHANN INTE KÖRAS: ${aldrig.map(p => p.namn).join(', ')}`);
  const delvis = svar.filter(r => r.hur === 'rätt').flatMap(r => [...new Set(readFileSync(loggfil(valda.find(p => p.namn === r.namn), false), 'utf8').split('\n').filter(x => /^EJ PROVAT|hoppas över/.test(x)))].map(x => `  ${r.namn}: ${x.slice(0, 200)}`));
  if (delvis.length) console.log(`\nRätt, men provet säger själv att en del inte provades:\n${delvis.join('\n')}`);
  if (vad === 'snabbt') console.log(`\nSnabbt hoppar över ${PROV.filter(p => !p.snabb && p.grupp !== 'lika').length} långsamma prov. Kör  node prova.mjs  före en utläggning`);
  if (!lika && valda.some(p => p.grupp === 'webb')) console.log('\nJämförelsen med spelet före ändringen är inte körd. Ska ändringen inte märkas: --lika');
  const s = slutsats(svar, valda.length); console.log(`\n${avbruten ? 'AVBRUTET. ' : ''}${s.rad}`); return avbruten ? 130 : s.kod;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(await main(process.argv.slice(2)));
