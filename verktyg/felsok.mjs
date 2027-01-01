#!/usr/bin/env node
// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Felsökningsläget: ett parti i önskat läge på den egna datorn, inspelat steg för steg. Se felsok/LAS-MIG.md. Följer aldrig med i det som läggs ut.
import { execFile, fork } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Band, beskriv, foljare, inspelande, Levande, spela } from './felsok/band.mjs';
import { andradeTal } from './felsok/klockor.mjs';
import { helaText, skiljerText, skillnadText, spelarText, tabell, Uppspelare } from './felsok/insyn.mjs';
import { fortsatt, harStrid, lasFil, nyttHuvud, RIKEN, serverHuvud, sidnyckel, spelaFram, stopp, vantarPa, webbHuvud } from './felsok/lage.mjs';
import { bandAv, grupper, lasbar, loggtext } from './felsok/logg.mjs';
import { hamta, hittaCommit, ROT } from './felsok/version.mjs';
import { kontrollsumma } from '../server/handelser.ts';

const HJALP = `node verktyg/felsok.mjs [vad] [val]      körs bara på den egna datorn

  (inget)           ett nytt parti, spelat fram av datorn, som går att spela vidare
  oppna <fil>       samma sak med ett sparat parti: ett band, serverns logg eller fil, eller ett parti ur webbläsaren
  kolla <fil>       spelar upp bandet eller serverns logg och säger första steget som inte blir likadant
  visa <fil>        skriver ut läget vid ett steg: hela, det spelaren ser och vad som ändrades
  insyn <fil>       samma sak som en sida, där det går att stega framåt och bakåt
  skarmar           namnen på skärmarna
  partier           partierna på servern, genom ssh. Ändrar inget där
  hamta <parti>     ett partis logg och fil från servern till ut/felsok/partier, genom ssh

Nytt parti:
  --tur <n>         börja i den turen          --strid            börja i en strid som du styr, tidigast i --tur
  --rike <namn>     ${RIKEN.join(', ')}, eller 0-3
  --furstar <2-4>   --manniskor <1-4>          --langd normal|kort
  --niva <nivå>     datorns: latt, normal, svar (förvalt normal)
  --fro <n>         samma frö ger samma parti (förvalt 1)
  --utan-klocka     tiderna i flerspel blir tusen gånger längre
Skärm:
  --skarm <namn>    en skärm ur bildverktyget. Går ihop med --sprak, --storlek och --version
Sidan:
  --sprak sv|en     --storlek 390x844          --tips             nybörjarhjälpen är på
  --enkel           den enkla kartan           --oppna            öppna adressen i webbläsaren
Vart på bandet (oppna och visa):
  --steg <n>        --tur <n>                  --runda <n>        --handelse <ord>, till exempel marsch eller fel
  --server          (oppna) ett gammalt parti ur webbläsaren blir ett parti på servern i stället
Insyn:
  --spelare <n>     vems vy                    --mot-steg <n>     jämför med ett annat steg än det förra
Serverns logg (<partiet>.handelser):
  --del <n>         vilken del, när flera versioner av servern har skrivit i den. Annars den som koden här hör till
Servern (partier och hamta):
  --vard <namn>     det du skriver efter ssh, annars FURSTBANE_SSH. Skrivs aldrig ut eller sparas
Allmänt:
  --version <V>     en commit eller en mapp i stället för den här mappen
  --mot <V>         (kolla) en andra version, som skillnaden visas mot, värde för värde
  --fran <n>        (kolla) bortse från skillnader före det steget
  --tak <s>         (kolla) så länge får ett steg ta innan det räknas som att det har hängt sig (förvalt 60, och minst 180 för starten)
  --ut <mapp>       banden (förvalt ut/felsok, som git inte tar med)

Koder: 0 klart och lika, men hål i en logg står på raden med LIKA. 1 något skiljer sig, gav fel eller hängde sig. 2 kommandot eller filen var fel.`;
const MED = ['tur', 'rike', 'furstar', 'manniskor', 'langd', 'niva', 'fro', 'skarm', 'sprak', 'storlek', 'steg', 'runda', 'handelse', 'spelare', 'mot-steg', 'version', 'mot', 'tak', 'fran', 'ut', 'del', 'vard'], UTAN = ['strid', 'utan-klocka', 'tips', 'enkel', 'oppna', 'server', 'hjalp', 'help'];
class Fel extends Error {}

export function argument(a) {
  const o = {}, ord = [];
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) { ord.push(a[i]); continue; } const [k, ...r] = a[i].slice(2).split('=');
    if (UTAN.includes(k) && !r.length) o[k] = true; else if (MED.includes(k)) { const x = r.length ? r.join('=') : a[++i]; if (x === undefined || !r.length && x.startsWith('--')) throw new Fel(`--${k} behöver ett värde`); o[k] = x; } else throw new Fel(`okänt val: --${k}`);
  }
  const tal = (k, min, max) => { if (o[k] === undefined) return; const n = Number(o[k]); if (!Number.isInteger(n) || n < min || n > max) throw new Fel(`--${k} ska vara ett tal från ${min} till ${max}`); o[k] = n; };
  tal('tur', 1, 99); tal('furstar', 2, 4); tal('manniskor', 1, 4); tal('fro', 0, 1e9); tal('steg', 0, 1e6); tal('runda', 0, 99); tal('spelare', 0, 3); tal('mot-steg', 0, 1e6); tal('tak', 1, 3600); tal('fran', 0, 1e6); tal('del', 1, 999);
  if (o.rike !== undefined) { const r = RIKEN.indexOf(o.rike.toLowerCase().replace(/ö/g, 'o')); o.rike = r >= 0 ? r : /^[0-3]$/.test(o.rike) ? +o.rike : (() => { throw new Fel(`--rike ska vara ${RIKEN.join(', ')} eller 0-3`); })(); }
  for (const [k, L] of [['langd', ['normal', 'kort']], ['niva', ['latt', 'normal', 'svar']], ['sprak', ['sv', 'en']]]) if (o[k] !== undefined && !L.includes(o[k])) throw new Fel(`--${k} ska vara ${L.join(', ').replace(/, ([^,]*)$/, ' eller $1')}`);
  if (o.storlek !== undefined) { const m = /^(\d{3,4})x(\d{3,4})$/.exec(o.storlek); if (!m) throw new Fel('--storlek ska vara till exempel 390x844'); o.storlek = { id: o.storlek, w: +m[1], h: +m[2] }; }
  if ((o.manniskor ?? 1) > (o.furstar ?? 4)) throw new Fel('det kan inte vara fler människor än furstar');
  const [vad = 'nytt', fil, ...mer] = ord; if (!['nytt', 'oppna', 'kolla', 'visa', 'insyn', 'skarmar', 'partier', 'hamta'].includes(vad)) throw new Fel(`okänt: ${vad}`); if (mer.length) throw new Fel(`okänt: ${mer.join(' ')}`);
  if (['oppna', 'kolla', 'visa', 'insyn', 'hamta'].includes(vad) !== !!fil) throw new Fel(fil ? `${vad} tar ingen fil` : vad === 'hamta' ? 'hamta behöver partiets namn, ur listan från partier' : `${vad} behöver en fil`);
  // ett val som inte gör något ska inte se ut som att det gjorde det
  const NYTT = ['strid', 'rike', 'furstar', 'manniskor', 'langd', 'niva', 'fro'], VART = ['steg', 'runda', 'handelse'], SIDAN = ['sprak', 'storlek', 'tips', 'enkel', 'oppna'], far = { nytt: o.skarm ? ['skarm', 'sprak', 'storlek', 'oppna', 'enkel', 'version', 'ut'] : [...NYTT, 'tur', 'utan-klocka', ...SIDAN, 'version', 'ut'], oppna: [...VART, 'tur', 'del', 'server', 'utan-klocka', ...SIDAN, 'version', 'ut'], kolla: ['version', 'mot', 'tak', 'fran', 'del'], visa: [...VART, 'tur', 'del', 'spelare', 'mot-steg', 'version'], insyn: ['version', 'oppna', 'del'], skarmar: [], partier: ['vard'], hamta: ['vard', 'ut'] }[vad];
  const fel = Object.keys(o).filter(k => !far.includes(k) && !/^hj?[ae]lp$/.test(k)); if (fel.length) throw new Fel(`${fel.map(k => `--${k}`).join(' och ')} går inte ihop med ${o.skarm ? '--skarm' : vad}`);
  return { vad, fil, ...o };
}

const sag = t => console.log(t), langsamt = tider => Object.fromEntries(Object.entries(tider).map(([k, x]) => [k, ['orderForsta', 'order', 'val', 'rundaForsta', 'runda', 'fraga', 'stridTak', 'fasEfterOmstart', 'brutenIStrid', 'pausUtanAnslutna'].includes(k) ? x * 1000 : x]));
const oppna = adress => execFile(process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open', [adress], () => {});
/** bandet att spela upp. Ur serverns logg blir det den del som versionen hör till, annars den sista. tyst: utan att berätta om loggen */
function bandet(o, v, tyst = false) {
  const f = lasFil(o.fil); if (f.slag === 'logg') {
    const G = grupper(f.x), dar = G.findLastIndex(g => lasbar(g) && v.koder.includes(g[0].kod)), hel = G.findLastIndex(lasbar), k = o.del ? o.del - 1 : dar >= 0 ? dar : hel >= 0 ? hel : G.length - 1; if (!G[k]) throw new Fel(`loggen har ${G.length} ${G.length === 1 ? 'del' : 'delar'}`);
    if (!lasbar(G[k])) { sag(`${loggtext(f.x, G, -1, v.koder)}\n`); throw new Fel(`del ${k + 1} börjar med ett läge som inte går att läsa${hel >= 0 ? `. Prova --del ${hel + 1}` : ''}`); }
    if (!tyst && !o.del && !lasbar(G.at(-1))) sag(`OBS: del ${G.length}, den sista, går inte att läsa. Del ${k + 1} spelas upp i stället.`);
    if (!tyst) { sag(loggtext(f.x, G, k, v.koder)); if (!v.koder.includes(G[k][0].kod)) { const c = hittaCommit(G[k][0].kod); sag(c ? `Versionen ${G[k][0].kod} är commiten ${c}.` : `Versionen ${G[k][0].kod} hittades inte bland de senaste commiterna här.`); } sag(''); }
    return bandAv(f.x, G[k]);
  }
  if (f.slag !== 'band') throw new Fel('filen är inget band. Öppna den först med oppna, så spelas den in'); if (!f.x.steg[0]) throw new Fel('bandet är tomt'); return f.x;
}
/** partiets egen fil bredvid loggen: vid vilket steg sparades den? summor: stegens kontrollsummor. Svarar {text, hal}, där hal säger att filen har något som loggen saknar */
function motFilen(o, summor) {
  const fil = o.fil.replace(/\.handelser$/, '.json'); if (fil === o.fil || !existsSync(fil)) return { text: 'Partiets fil ligger inte bredvid, så den är inte jämförd.' }; let slag, x; try { ({ slag, x } = lasFil(fil)); } catch { /* trasig */ } if (slag !== 'server') return { text: 'Partiets fil bredvid går inte att läsa, så den är inte jämförd.' }; const s = kontrollsumma(JSON.stringify({ ...x, marschtid: false }), x.platser), n = summor.lastIndexOf(s);
  if (n >= 0) return { text: `Partiets fil är läget efter steg ${n}${n === summor.length - 1 ? ', det sista' : ''}.` };
  const G = grupper(lasFil(o.fil).x), del = G.findLastIndex(g => g.some(d => [d, ...d.rader].some(r => r.s === s))); if (del >= 0) return { text: `Partiets fil (tur ${x.l.S.turn}) hör till del ${del + 1} av loggen.` };
  return { hal: true, text: `Partiets fil (tur ${x.l.S.turn}) finns inte i loggen: något som hände före den saknas här, eller så är den nyare än loggens sista sekund. Öppna den för sig: oppna ${basename(fil)}` };
}
let NR = 0; const bandnamn = () => `${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-')}-${process.pid}${NR++ ? `-${NR}` : ''}`;
function utmapp(o) { const m = resolve(o.ut ?? join(ROT, 'ut/felsok')); mkdirSync(m, { recursive: true }); if (!o.ut) chmodSync(m, 0o700); return m; }
/** städar när verktyget avbryts. Anropas innan det skrivs ut att ctrl-c avslutar */
function tillsAvbrott(stada) { let pagar = false; const slut = async () => { if (pagar) process.exit(130); pagar = true; await stada(); process.exit(0); }; for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, slut); }

/** Partiet i önskat läge, med bandet från början. Svarar med ett Levande */
function partiet(v, o, fil) {
  const tider = o['utan-klocka'] ? langsamt(v.TIDER) : v.TIDER, fro = o.fro ?? 1;
  if (o.vad === 'oppna') {
    const { slag, x } = lasFil(o.fil), till = stopp(o);
    if (slag === 'band' || slag === 'logg') { const y = slag === 'band' ? x : bandet(o, v); if (o['utan-klocka']) y.huvud.tider = tider; return fortsatt(v, y, till, { fil }); }
    if (slag === 'server' && existsSync(o.fil.replace(/\.json$/, '.handelser'))) sag('Bredvid filen ligger partiets logg. Med den går det att spela upp allt som hände.'); if (till && slag === 'server') sag('Serverns fil har bara läget när den sparades, så dit går det inte att backa. Partiet öppnas där det är.');
    return new Levande(v, slag === 'server' ? serverHuvud(v, x, { fro, tider }) : webbHuvud(v, x, { fro, tider }), { fil });
  }
  const till = b => b.d.l.S.turn >= (o.tur ?? 1) && (o.strid ? harStrid(b) : b.d.fas === 'order');
  // finns det ingen strid i ett parti provas nästa frö, men bara när inget frö är valt
  for (let k = 0; k < (o.fro === undefined ? 20 : 1); k++) {
    const l = new Levande(v, nyttHuvud(v, { ...o, fro: fro + k, tider }), { fil }); if (spelaFram(l, till)) { if (k) sag(`Inget i frö ${fro} passade. Det här är frö ${fro + k}.`); return l; }
  }
  throw new Fel(`partiet når aldrig dit${o.fro === undefined ? '' : `. Prova ett annat frö än ${fro}`}, eller en tidigare tur`);
}

async function live(o) {
  const v = await hamta(o.version), { insynssida, Insyn, spelsida } = await import('./felsok/webb.mjs'), mapp = utmapp(o), namn = bandnamn(), rot = join(v.mapp, 'spel'), fraga = `?sprak=${o.sprak ?? 'sv'}${o.enkel ? '&karta=enkel' : ''}`;
  if (o.vad === 'oppna' && !o.server) {
    const f = lasFil(o.fil); if (f.slag === 'webblasare') { // som webbläsaren själv gör: motorn körs i sidan, utan server
      if (stopp(o)) throw new Fel('ett parti ur webbläsaren har bara ett läge. Lägg till --server för att spela in det därifrån');
      const s = await spelsida({ rot, lage: f.x, tips: o.tips, storlek: o.storlek, fraga }); s.slapp(); tillsAvbrott(() => s.stang()); sag(`Partiet i webbläsaren, som i det gamla ensamspelet. Tryck på Fortsätt:\n  ${s.adress}\nDet spelas inte in. Med --server blir det ett parti på servern, med inspelning och insyn.`); if (o.oppna) oppna(s.adress); return;
    }
  } else if (o.server && lasFil(o.fil).slag !== 'webblasare') throw new Fel('--server behövs bara för ett parti ur webbläsaren');
  const band = [], fil = id => { const f = join(mapp, `${namn}-${id}${band.length ? `-${band.length + 1}` : ''}.band`); band.push(f); return f; };
  const l = partiet(v, o, fil('felsok')), b = l.band, id = b.d.id;
  const granser = { ...v.GRANSER, obesvaradePing: 1e9, nyaPerMinut: 1e6, httpPerMinut: 1e6, skapadePerTimme: 1e6, ensamStartadePerTimme: 1e6 }, { randomBytes } = await import('node:crypto');
  const fabrik = inspelande(v, { tider: b.huvud.tider, granser: v.GRANSER, nyckel: () => randomBytes(32).toString('hex'), fil });
  const srv = await v.starta({ fabrik, port: 0, lokalt: true, origins: [], tider: b.huvud.tider, granser, logg: t => sag(`servern: ${t}`) });
  // framspelningens spelare går, och sidorna tar över deras platser med sina nycklar
  for (const p of [...b.anslutna]) l.kor({ t: 'bruten', p });
  if (!b.borta) srv.hall.aterta(id, b.d.platser, utgang => { b.mottagare = utgang; fabrik.partier.set(id, b.parti); l.starta(); return l.parti(); });
  const manniskor = b.d.l.manniskor, fro = b.huvud.fro ?? 1, sidor = [];
  for (const p of manniskor) sidor.push(await spelsida({ rot, port: srv.port, tips: o.tips, storlek: o.storlek, fraga, plats: { nyckel: sidnyckel(fro, p), id, namn: b.d.platser[p].namn, ...(manniskor.length === 1 ? { ensam: true } : null) } }));
  const insyn = await insynssida(new Insyn(v, () => band));
  tillsAvbrott(async () => { await srv.stang(); for (const s of [...sidor, insyn]) s.stang(); });
  sag(`${v.text}, tur ${b.d.l.S.turn}, fas ${b.d.fas}, ${b.n + 1} steg på bandet. Partiet väntar på: ${vantarPa(b).filter(x => !x.startsWith('ingen är ansluten')).join('; ')}\n`);
  sidor.forEach((s, k) => sag(`Spelare ${manniskor[k]}:  ${s.adress}`)); sag(`Insyn:      ${insyn.adress}\nBandet:     ${band[0]}\n\nAvsluta med ctrl-c. Spela upp igen: node verktyg/felsok.mjs insyn <bandet>`); if (o.oppna) for (const s of sidor) oppna(s.adress);
  // sidan trycker själv på Fortsätt. Går det inte är det bara att trycka
  await Promise.all(sidor.map(async s => { try { await s.js(async () => { for (let k = 0; k < 100; k++) { const b = document.querySelector('[data-f="s-fortsatt"]'); if (b && b.getClientRects().length) { b.click(); return; } await new Promise(r => setTimeout(r, 200)); } }); } catch { /* sidan laddades om */ } s.slapp(); }));
}

async function skarm(o) {
  const { Fjarr, driv, Fler, gaTill, skarmFor, sparatLage, STORLEKAR } = await import('./felsok/skarm.mjs'), { insynssida, Insyn, spelsida } = await import('./felsok/webb.mjs'), k = skarmFor(o.skarm), v = await hamta(o.version), sprak = o.sprak ?? k.sprak?.[0] ?? 'sv', rot = join(v.mapp, 'spel');
  const storlek = o.storlek ?? STORLEKAR[0], w = { pek: false, ...STORLEKAR.find(x => x.id === storlek.id), ...storlek }; if (k.bara && !k.bara(w)) sag(`Skärmen finns inte i storleken ${storlek.id}. Den har ett villkor i skarmar.js.`);
  if (o.enkel && k.malad) throw new Fel(`skärmen ${k.id} behöver den målade kartan, så --enkel går inte ihop med den`);
  if (k.kraver && !v.TYPER_IN.includes(k.kraver)) throw new Fel(`versionens server kan inte ${k.kraver}`);
  let srv = null, stoppa = () => {}; const mapp = utmapp(o), namn = bandnamn(), { readdirSync } = await import('node:fs'), band = () => readdirSync(mapp).filter(f => f.startsWith(`${namn}-`) && f.endsWith('.band')).sort().map(f => join(mapp, f));
  if (k.fler) { process.env.FELSOK_UT = mapp; process.env.FELSOK_NAMN = namn; srv = await Fler.starta(v.mapp, k.fler, fileURLToPath(new URL('./felsok/omslag.mjs', import.meta.url))); stoppa = driv(srv); }
  const sida = await spelsida({ rot, port: srv?.port ?? null, plats: srv?.plats ?? null, lage: k.lage ? sparatLage(rot, k.lage) : null, tips: !!k.tips, laddat: !!k.fler, webgl: typeof k.webgl === 'function' ? k.webgl(w, sprak) : k.webgl !== false, storlek: o.storlek, fraga: `?sprak=${sprak}${k.malad && !o.enkel ? '' : '&karta=enkel'}${k.adress ? `&${k.adress}` : ''}` });
  const insyn = srv && await insynssida(new Insyn(v, band));
  tillsAvbrott(() => { stoppa(); srv?.stang(); sida.stang(); insyn?.stang(); });
  sag(`${v.text}, skärmen ${k.id}: ${k.namn}\n\nÖppna:   ${sida.adress}`); if (insyn) sag(`Insyn:   ${insyn.adress}\nBanden:  ${join(mapp, namn)}-*.band`); else sag('Skärmen visar ett parti från det gamla ensamspelet eller ingen server, så inget spelas in.'); sag('\nAvsluta med ctrl-c.'); if (o.oppna) oppna(sida.adress);
  const s = new Fjarr(sida, srv);
  try { await gaTill(k, s, { sprak, storlek: w }); sag('Framme. Spela vidare i sidan.'); } catch (e) { sag(`Kom inte ända fram: ${e.message}. Sidan står där det tog stopp.`); process.exitCode = 1; }
  for (const a of s.anm) sag(`Obs: ${a}`); sida.slapp();
}

/** Uppspelningen görs i en egen process, så att ett steg som aldrig blir klart går att avbryta och peka ut */
async function kolla(o) {
  const tak = o.tak ?? 60; // sekunder per steg. Starten får längre tid, eftersom en belastad dator kan behöva det innan första steget
  const b = bandet(o, await hamta(o.version), true), { logg } = b.huvud, sist = b.steg.findLast(s => !s.ofullstandigt && (!logg || s.kontroll))?.n ?? 0;
  if (o.fran > sist) throw new Fel(`--fran ${o.fran} är efter ${logg ? 'loggens sista steg med en kontrollsumma' : 'bandets sista hela steg'}, som är ${sist}. Då jämförs ingenting`);
  const barn = fork(fileURLToPath(import.meta.url), [], { env: { ...process.env, FELSOK_KOLLA: JSON.stringify(o) }, execArgv: ['--no-warnings'], stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
  let n = -1, vakt; const vakna = () => { clearTimeout(vakt); vakt = setTimeout(() => { const s = b.steg[n]; sag(n < 0 ? 'Uppspelningen kom aldrig igång.' : `HÄNGER SIG: steg ${n} (${beskriv(s.e)}) blev inte klart på ${tak} sekunder.`); barn.kill('SIGKILL'); }, (n < 0 ? Math.max(tak, 180) : tak) * 1000); };
  vakna(); barn.on('message', m => { n = m.n; vakna(); }); process.exitCode = await new Promise(r => barn.on('exit', kod => { clearTimeout(vakt); r(kod ?? 1); }));
}
async function kollaHar(o) {
  const v = await hamta(o.version), b = bandet(o, v), { logg } = b.huvud, sist = b.steg.at(-1), summor = [], folj = foljare(); const foreSteg = s => new Promise(r => process.send({ n: s.n }, r));
  // meddelandet före varje steg måste hinna ut innan steget börjar, därför ett steg i taget. Efter första skillnaden fortsätter det tills en spelare märker något
  if (!logg) for (const t of andradeTal(b.huvud.version, v)) sag(`OBS: versionen har ändrat ${t}. Uppspelningen använder bandets tider och gränser, så den ändringen provas inte.`);
  await foreSteg(b.steg[0]); const band = new Band(v, b.huvud), fel = [], dar = logg ? 'på servern' : 'på bandet'; let forsta = null, markt = null, bortsett = null;
  for (let k = 0; ;) {
    const r = band.resultat, s = b.steg[k], x = folj(s, r); summor.push(r.kontroll); if (r.fel && !forsta) fel.push(`FEL i partiet, ${s.ofullstandigt || x?.felet ? 'men inte samma' : 'samma som'} ${dar}: steg ${k} (${beskriv(s.e)}): ${r.fel}`);
    if (x && k < (o.fran ?? 0)) bortsett ??= k;
    if (x && k >= (o.fran ?? 0)) { const y = { n: k, e: s.e, ...x }; if (!forsta) { forsta = y; sag(`SKILJER SIG: ${skiljerText(y)}${logg ? 'Loggen skrevs av versionen' : 'Bandet gjordes med koden'} ${b.huvud.version.kod}, det här är ${logg ? v.koder[0] : v.kod} (${v.text}).`); } if (logg) break; if (x.ut) { markt = y; break; } }
    if (!b.steg[++k]) break; await foreSteg(b.steg[k]); band.kor(b.steg[k].e, b.steg[k].nu);
  }
  if (forsta) {
    if (markt && markt.n > forsta.n) sag(`Det som skickas till spelarna skiljer först i steg ${markt.n} (${beskriv(markt.e)}). På bandet: ${markt.utslag?.join(', ') || 'inget'}`); else if (!markt && !logg) sag('Det som skickas till spelarna är lika i alla steg.');
    if (!o.mot) { sag('Lägg till --mot=<versionen som det gjordes med> för att se skillnaden värde för värde.'); return 1; }
    const m = await hamta(o.mot); if (logg) { // loggen har bara serverns summor ibland. De två versionerna sida vid sida ger exakt steg
      const A = new Band(m, b.huvud), B = new Band(v, b.huvud); let k = 0; while (A.resultat.summa === B.resultat.summa && k < forsta.n) { k++; A.kor(b.steg[k].e, b.steg[k].nu); B.kor(b.steg[k].e, b.steg[k].nu); }
      if (A.resultat.summa === B.resultat.summa) { sag(`${m.text} gör likadant till och med steg ${k}, så loggen är inte skriven av den versionen heller.`); return 1; } sag(`Exakt steg: ${k} (${beskriv(b.steg[k].e)})`); forsta = { ...forsta, n: k };
    }
    const u = [m, v].map(x => new Uppspelare(x, b));
    for (const n of new Set([forsta.n, ...(markt ? [markt.n] : [])])) {
      const [A, B] = u.map(x => x.steg(n)); sag(`\nLäget efter steg ${n}, från ${m.text}${u[0].rad(n).stammer ? '' : ' (som inte heller stämmer med bandet)'} till ${v.text}:\n${skillnadText(A.d, B.d)}`);
      for (const p of B.d.l.manniskor) { const t = x => x.ut.filter(([q]) => q === p).map(([, t]) => JSON.parse(t)), sorter = x => t(x).map(x => x.t).join(' ') || 'inget'; const L = skillnadText(t(A), t(B), 40); if (!L.includes('inget skiljer')) sag(`Skickat till spelare ${p}: ${sorter(A)}  ->  ${sorter(B)}\n${L}`); }
    }
    return 1;
  }
  if (sist.ofullstandigt) sag(`Bandet slutar mitt i steg ${sist.n} (${beskriv(sist.e)}), men här gick det att köra klart.`);
  for (const f of fel) sag(f);
  const antal = b.steg.length - (sist.ofullstandigt ? 1 : 0) - (o.fran ?? 0); if (bortsett !== null) sag(`Före steg ${o.fran} finns det skillnader som är bortsedda, den första i steg ${bortsett}.`);
  const f = logg ? motFilen(o, summor) : null, hal = logg ? b.hal.length + (f.hal ? 1 : 0) : 0, fran = o.fran ? ` från steg ${o.fran}` : '';
  sag(`${sist.ofullstandigt ? 'Stegen före är lika' : 'LIKA'}${fran}${hal ? `, MEN LOGGEN HAR ${hal} HÅL` : ''}: ${antal} steg ${logg ? 'uppspelade' : 'jämförda'}, till tur ${band.d.l.S.turn}, fas ${band.d.fas}. Partiet väntar på: ${vantarPa(band).join('; ') || 'INGET, det har fastnat'}`);
  if (logg) { sag(`Serverns kontrollsumma stämmer i ${b.steg.filter(s => s.kontroll && s.n >= (o.fran ?? 0)).length} av stegen, och de andra har ingen.`); for (const t of b.hal) sag(`HÅL: ${t}`); sag(`${f.hal ? 'HÅL: ' : ''}${f.text}`); }
  return fel.length ? 1 : 0;
}
async function visa(o) {
  const v = await hamta(o.version), b = bandet(o, v); if (b.steg.at(-1).ofullstandigt) { const s = b.steg.pop(); sag(`Steg ${s.n} (${beskriv(s.e)}) blev aldrig klart på bandet och tas inte med.\n`); }
  const u = new Uppspelare(v, b), till = stopp(o); let n = u.sista; if (till) { let traff = null; spela(v, b, { vid: (r, s, x) => { if (till(r, s, x)) { traff = r.n; return true; } return false; } }); if (traff === null) throw new Fel('hittades inte på bandet'); n = traff; }
  const s = u.steg(n), p = o.spelare ?? s.d.l.manniskor[0], mot = o['mot-steg'] ?? n - 1; if (mot > u.sista) throw new Fel(`--mot-steg ${mot} finns inte. Bandets sista steg är ${u.sista}`); sag(`STEG ${n} av ${u.sista}: ${beskriv(b.steg[n].e)}   kontrollsumma ${u.rad(n).summa}\n`); if (u.forsta) sag(`OBS: uppspelningen skiljer sig från bandet. ${skiljerText(u.forsta)}`);
  sag(`${helaText(v, s)}\n${'='.repeat(100)}\n${spelarText(v, s, p)}\n${'='.repeat(100)}\nSKILLNAD MOT STEG ${mot}\n${mot >= 0 ? skillnadText(u.steg(mot).d, s.d) : '  det första steget'}`); return u.forsta ? 1 : 0;
}
async function insyn(o) { const { insynssida, Insyn } = await import('./felsok/webb.mjs'), fil = resolve(o.fil), v = await hamta(o.version), b = bandet(o, v), s = await insynssida(new Insyn(v, () => [fil], b.huvud.logg ? () => bandet(o, v, true) : undefined)); tillsAvbrott(() => s.stang()); sag(`${basename(fil)}:  ${s.adress}\nAvsluta med ctrl-c.`); if (o.oppna) oppna(s.adress); }
const TID = ms => new Date(ms).toLocaleString('sv-SE').slice(0, 16);
async function servern(o) {
  const { hamtaParti, partilista } = await import('./felsok/hamta.mjs'), vard = o.vard ?? process.env.FURSTBANE_SSH;
  if (o.vad === 'partier') { const l = await partilista(vard); sag(tabell(['parti', 'tur', 'läge', 'människor', 'version', 'senaste händelse', 'finns'], l.map(x => [x.id, x.tur, { order: 'order', strid: 'strid', paus: 'pausat', slut: 'slut', borta: 'slut, borttaget' }[x.fas] ?? '', `${x.manniskor} av ${x.furstar}`, x.version ?? 'okänd', TID(x.senast), [x.fil && 'fil', x.logg && 'logg'].filter(Boolean).join(' och ')]))); return; }
  const filer = await hamtaParti(vard, o.fil, utmapp(o)); sag(`Hämtat:\n${filer.map(f => `  ${f}`).join('\n')}\nFilerna har partinyckeln och allt dolt. Ta bort dem när felet är hittat, och titta aldrig i ett pågående parti som du själv spelar.\n\nSpela upp: node verktyg/felsok.mjs kolla ${filer.at(-1)}`);
}

if (process.argv[1] && existsSync(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) try {
  if (process.env.FELSOK_KOLLA) { const o = JSON.parse(process.env.FELSOK_KOLLA); process.exit(await kollaHar(o)); }
  const o = argument(process.argv.slice(2));
  if (o.hjalp || o.help) sag(HJALP); else if (o.vad === 'skarmar') { const { SKARMAR } = await import('./felsok/skarm.mjs'); for (const k of SKARMAR) sag(`${k.id.padEnd(22)} ${k.namn}`); } else if (['partier', 'hamta'].includes(o.vad)) await servern(o); else if (o.vad === 'kolla') await kolla(o); else if (o.vad === 'visa') process.exitCode = await visa(o); else if (o.vad === 'insyn') await insyn(o); else if (o.skarm) await skarm(o); else await live(o);
} catch (e) { console.error(e instanceof Fel ? `${e.message}\n\nnode verktyg/felsok.mjs --hjalp visar valen` : e.message + (process.env.FELSOK_SPAR ? `\n${e.stack}` : '')); process.exit(2); }
