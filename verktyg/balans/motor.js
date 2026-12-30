// Hämtar en spelmotor från en fil eller en git-referens och känner av vad den har.
'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), {execFileSync} = require('node:child_process');

const summa = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 12);

// Källan är alla filer som motorn läser in, som text. Den skickas till processerna, så att alla spelar samma version även om filen ändras under tiden.
// {namn, start, filer:{sökväg: text}, summa}
function hamta(vad, repo = '.') {
  const git = (...a) => { try { return execFileSync('git', ['-C', repo, ...a], {encoding:'utf8', maxBuffer:1 << 28, stdio:['ignore', 'pipe', 'pipe']}); } catch (e) { throw new Error(`Hittar inte motorn "${vad}": ${String(e.stderr || e.message).trim().split('\n')[0]}`); } };
  let las, start, namn;
  if (fs.existsSync(vad)) {
    start = path.resolve(vad); las = f => fs.readFileSync(f, 'utf8');
    const rel = path.relative(process.cwd(), start).split(path.sep).join('/');
    // Tabellen kan bli publik, så en sökväg utanför arbetsmappen skrivs bara som filnamn.
    namn = rel.startsWith('..') || path.isAbsolute(rel) ? path.basename(start) : rel;
  } else {
    const k = vad.indexOf(':'); if (k < 1) throw new Error(`Hittar inte motorn "${vad}". Ange en fil eller en git-referens som main:spel/engine.js`);
    const gren = vad.slice(0, k), id = git('rev-parse', '--verify', '--short=7', gren + '^{commit}').trim();
    start = path.posix.normalize(vad.slice(k + 1)); las = f => git('show', `${id}:${f}`);
    namn = gren.startsWith(id) || id.startsWith(gren) ? `${id}:${start}` : `${gren}:${start} (${id})`;
  }
  const filer = {}, P = start[0] === '/' || path.isAbsolute(start) ? path : path.posix, ko = [start];
  while (ko.length) {
    const f = ko.pop(); if (filer[f] != null) continue; const t = filer[f] = las(f);
    for (const m of t.matchAll(/\brequire\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) ko.push(P.join(P.dirname(f), /\.(js|cjs|json)$/.test(m[1]) ? m[1] : m[1] + '.js'));
  }
  if (/^\s*(export\s|import\s[^(])/m.test(filer[start])) throw new Error(`"${vad}" är en ES-modul. Ange den byggda filen som slutar med module.exports eller sätter globalThis.Engine.`);
  const ordnade = Object.keys(filer).sort().map(f => filer[f]);
  return {namn, start, filer, summa:summa(ordnade.join('\0'))};
}

// Kör källan för sig själv. Varje motor får ett eget globalt objekt, så två versioner krockar inte.
function ladda(kalla, {karta, regler} = {}) {
  const g = Object.create(globalThis), klara = {}, P = path.isAbsolute(kalla.start) ? path : path.posix;
  g.globalThis = g; g.Engine = undefined; if (karta) g.KARTA = karta; if (regler) g.SKATT = regler;
  const kor = f => {
    if (klara[f]) return klara[f].exports; const m = klara[f] = {exports:{}}; if (f.endsWith('.json')) return m.exports = JSON.parse(kalla.filer[f]);
    const krav = n => { if (!n.startsWith('.')) return require(n); const v = P.join(P.dirname(f), n); return kor(kalla.filer[v] != null ? v : v + '.js'); };
    new Function('module', 'exports', 'require', 'globalThis', 'window', 'self', kalla.filer[f])(m, m.exports, krav, g, undefined, undefined); return m.exports;
  };
  const ut = kor(kalla.start), E = [ut, ut && ut.Engine, ut && ut.default, g.Engine].find(x => x && typeof x.newGame === 'function');
  if (!E) throw new Error(`${kalla.namn} ger ingen motor med newGame`);
  for (const f of ['aiPlan', 'resolveMoves', 'autoBattle', 'finishBattle', 'harvest', 'lead']) if (typeof E[f] !== 'function') throw new Error(`${kalla.namn} saknar funktionen ${f}, som behövs för att spela ett parti`);
  return E;
}

// Motorn för ett visst antal furstar och en viss längd, eller null om versionen inte har det.
function motorn(B, furstar, langd) {
  let E = null;
  try { E = typeof B.motorForAntal === 'function' ? B.motorForAntal(furstar, langd === 'kort' ? 'kort' : undefined) : furstar === 4 && langd !== 'kort' ? B : null; } catch { return null; }
  if (!E || langd === 'kort' && !(E.KARTA && E.KARTA.langd === 'kort')) return null;
  try { return nytt(E, 1, {furstar, langd}, 0).players.length === furstar ? E : null; } catch { return null; }
}
// Som motorn, men med ändrade regler. Regler som inte finns eller inte biter ger ett fel i stället för en mätning av fel sak.
function motorMed(kalla, {furstar, langd, regler, karta}) {
  const B = ladda(kalla, {regler, karta}); let E = motorn(B, furstar, langd); if (!E) return null;
  if (regler) {
    const orig = motorn(ladda(kalla, {karta}), furstar, langd).REGEL || {}, okand = Object.keys(regler).filter(k => !(k in orig)); if (okand.length) throw new Error(`${kalla.namn} har ingen regel som heter ${okand.join(', ')}`);
    const biter = () => Object.keys(regler).every(k => E.REGEL[k] === regler[k]);
    if (!biter() && typeof E.skapaMotor === 'function') E = E.skapaMotor({...E.KARTA, regler:{...E.KARTA.regler, ...regler}});
    if (!biter()) throw new Error(`${kalla.namn} låter inte ${Object.keys(regler).filter(k => E.REGEL[k] !== regler[k]).join(', ')} ändras utifrån i den här partilängden`);
  }
  return E;
}

const ordningar = (n, a = [0, 1, 2, 3]) => n ? a.flatMap(x => ordningar(n - 1, a.filter(y => y !== x)).map(r => [x, ...r])) : [[]];
const ORDN = {2:ordningar(2), 3:ordningar(3)};
// Ett nytt parti. Med fyra furstar får plats 0 rike k % 4 och de andra lottas av fröet, på samma sätt i alla versioner.
// Med färre furstar spelas alla riken i alla ordningar lika många gånger. Går det sätts datorn på alla platser.
function nytt(E, fro, {furstar, langd}, k) {
  const L = langd === 'kort' ? 'kort' : undefined, n = furstar;
  if (typeof E.kollaPlatser === 'function') {
    const p = Array.from({length:n}, (_, i) => ({typ:'ai', rike:n === 4 ? i ? null : k % 4 : ORDN[n][k % ORDN[n].length][i]}));
    if (!E.kollaPlatser(p)) return E.newGame(fro, 0, p, undefined, L);
  }
  if (n !== 4) throw new Error('motorn kan inte sätta datorn på alla platser');
  return E.newGame(fro, k % 4);
}

// Vad versionen har. Nya saker i spelet läggs till här, och måtten i matt.js frågar efter dem.
// Namnen på det som ännu inte finns i den publika motorn är gissade. Måtten för dem räknas ändå och visas så fort de inte är noll.
function kannAv(kalla, E, val) {
  const s = nytt(E, 1, val, 0), B = ladda(kalla), kod = Object.values(kalla.filer).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1'), finns = r => r.test(kod);
  return {
    furstar:[2, 3, 4].filter(n => motorn(B, n, 'normal')), kort:!!motorn(B, 4, 'kort'), platser:typeof E.kollaPlatser === 'function',
    inkomst:typeof E.income === 'function', hist:Array.isArray(s.hist), relik:s.relic != null, fred:Array.isArray(s.brott), klasser:!!E.KLASS && !!(s.players[0].heroes[0] || {}).klass,
    foremal:!!E.FOREMAL && Array.isArray((s.players[0].heroes[0] || {}).fm), uppdrag:Array.isArray(s.upp) && !(E.REGEL && E.REGEL.uppOppna === 0),
    stadsvakt:finns(/(kop|köp|buy|hyr)\w*(vakt|garnison|guard|watch)|(vakt|guard|garnison)\w*(kop|köp|pris|cost|price)/i), kopman:finns(/k[oö]pman|merchant/i), legoknektar:finns(/lego(knekt|trupp|soldat)|mercenar/i),
    nycklar:[...new Set(kod.match(/(?<=['"`])h\.[a-z.]+(?=['"`])/g) || [])].sort(), sistaTur:E.MAXT, regel:JSON.parse(JSON.stringify(E.REGEL || {})),
  };
}
const NAMN = {kort:'kort parti', platser:'datorn på alla platser', hist:'historik över stadsbyten', relik:'reliken', fred:'fred i början', klasser:'hjälteklasser', foremal:'föremål', uppdrag:'uppdrag', stadsvakt:'köp av stadsvakt', kopman:'köpman', legoknektar:'legoknektar'};

module.exports = {hamta, ladda, motorn, motorMed, nytt, kannAv, summa, NAMN};
