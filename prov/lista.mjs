// Alla prov, och vilka som berörs av en ändring. Läses av prova.mjs i repots rot. Beskrivningen står i prov/PROVA.md.
//
// Ett prov:
//   namn     det som skrivs på kommandoraden och i svaret
//   grupp    allman, motor, server, utlaggning, verktyg, webb eller lika
//   kor      kommandot, utan skal. 'node' och 'python' byts mot de program som prova.mjs har hittat
//   miljo    egna miljövariabler. PORT, BAS och SPEL sätts alltid av prova.mjs
//   sek      ungefär hur länge det tar ensamt. Bestämmer ordningen och tidsgränsen, se tak() i prova.mjs
//   kvitto   text som måste finnas i utskriften för att provet ska räknas som rätt, utöver koden 0
//   kraver   python, playwright, chromium, firefox, webkit, cv2, tsc, openssl eller .kolla-privat. Saknas något körs provet inte, och det syns
//   karnor   hur många processer det använder (förvalt 1, webbprov 2)    minne  MB (förvalt 300, webbprov 900)
//   snabb    med i "node prova.mjs snabbt"
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TEST = ['node', '--test-reporter=tap'];

// ---- serverns prov: varje prov/*.prov.ts är med av sig själv, även en ny fil som inte står här
const SERVERSEK = { ormen: 4, angrepp: 25, drift: 11, falska: 3, foremal: 200, fusk: 35, granskning: 40, kaos: 9, klientform: 13, klientlas: 8, klocka: 4, kop: 10, krasch: 12, lacka: 40, lackfel: 200, lager: 10, langd: 18, miljo: 10, natet: 28, niva: 30, order: 40, par: 1, parti: 10, protokoll: 1, rum: 1, segerrapport: 12, server: 3 };
const SNABBA = ['ormen', 'drift', 'falska', 'kaos', 'klientform', 'klientlas', 'klocka', 'krasch', 'par', 'protokoll', 'rum', 'segerrapport', 'server'];
// de långsamma delas i oberoende delar. Tillsammans provar delarna allt som filen provar när den körs hel
const DELAR = {
  foremal: [['varldar', { PARTIER: '0' }, 25], ['avbrott', { LAGEN: '0' }, 25]],
  lackfel: [1, 2, 3].map(k => [`${k}`, { DEL: `${k}/3` }, 40]),
};
const server = readdirSync(join(ROT, 'prov')).filter(f => f.endsWith('.prov.ts')).sort().flatMap(f => {
  const n = f.replace('.prov.ts', ''), ett = { grupp: 'server', kor: [...TEST, `prov/${f}`], sek: SERVERSEK[n] ?? 60, snabb: SNABBA.includes(n) };
  return DELAR[n] ? DELAR[n].map(([d, miljo, sek]) => ({ ...ett, namn: `server-${n}-${d}`, miljo, sek })) : [{ ...ett, namn: `server-${n}` }];
});

// ---- webbläsarproven. w(skript, prov, storlek, språk, sekunder, mer)
const w = (skript, prov, storlek, sprak, sek, { wl = 'chromium', miljo = {}, ...mer } = {}) => ({
  namn: ['webb', skript, prov, storlek, wl === 'chromium' ? '' : wl, mer.del ?? ''].filter(Boolean).join('-'), grupp: 'webb', sek, karnor: 2, minne: 900, webb: true,
  kor: ['python', `prov/webb/${skript}.py`, ...(prov ? [prov] : []), ...(storlek ? [storlek, sprak] : [])], miljo: { WL: wl, ...miljo }, kvitto: /ALLT RÄTT/, kraver: ['playwright', wl], ...mer,
});
const D = '1440x900', I = '1024x768', T = '390x844', L = '844x390';
// natet strider provar sex lägen efter varandra och tar fem minuter. Varje del får två lägen
const STRIDER = [['fråga,val', 'fragor'], ['strid,rundan', 'rundor'], ['stridslut,andras strider', 'slutet']];
const RUTOR = 'hjälp,lämna,ljud,klar+hjälp,klar+lämna,seger';
const webb = [
  w('aventyr', '', D, 'sv', 20), w('aventyr', '', T, 'en', 20, { wl: 'webkit' }), w('aventyr', '', L, 'sv', 20, { wl: 'firefox' }),
  w('ting', '', D, 'sv', 70), w('ting', '', T, 'en', 80, { wl: 'webkit' }),
  w('ting', '', D, 'sv', 40, { miljo: { RIVAL: 'marsken' }, del: 'marsken' }), w('ting', '', T, 'en', 50, { wl: 'webkit', miljo: { RIVAL: 'marsken' }, del: 'marsken' }),
  w('ting', '', D, 'sv', 40, { miljo: { RIVAL: 'profetissan' }, del: 'profetissan' }), w('ting', '', T, 'en', 50, { wl: 'webkit', miljo: { RIVAL: 'profetissan' }, del: 'profetissan' }),
  w('taverna', '', D, 'sv', 15), w('taverna', '', T, 'en', 20, { wl: 'webkit' }), w('taverna', '', '844x390', 'sv', 20, { wl: 'firefox' }),
  w('foljeslagare', '', D, 'sv', 20), w('foljeslagare', '', T, 'en', 25, { wl: 'webkit' }),
  w('foljeslagare', 'saker', D, 'sv', 20), w('foljeslagare', 'saker', T, 'en', 25, { wl: 'webkit' }),
  w('foljeslagare', 'strid', D, 'sv', 25), w('foljeslagare', 'strid', T, 'en', 30, { wl: 'webkit' }),
  w('reliken', '', D, 'sv', 20), w('reliken', '', T, 'en', 25, { wl: 'webkit' }), w('reliken', 'graven', D, 'sv', 20), w('reliken', 'graven', T, 'en', 25, { wl: 'webkit' }),
  w('vilda', '', D, 'sv', 25), w('vilda', 'andra', T, 'en', 35, { wl: 'webkit' }), w('vilda', 'snon', D, 'sv', 25), w('vilda', 'snon-andra', T, 'en', 45, { wl: 'webkit' }),
  w('moten', 'ryggsacken', D, 'sv', 15), w('moten', 'brollopet', T, 'en', 20, { wl: 'webkit' }), w('moten', 'soldaterna', T, 'sv', 20), w('moten', 'bron-vidare', D, 'en', 15),
  w('kroning', '', D, 'sv', 15), w('kroning', '', T, 'en', 20, { wl: 'webkit' }),
  w('roster', '', D, 'sv', 15), w('roster', '', T, 'en', 20, { wl: 'webkit' }),
  w('foljsju', '', D, 'sv', 30), w('foljsju', '', T, 'en', 35, { wl: 'webkit' }),
  w('nyaforemal', '', D, 'sv', 20), w('nyaforemal', '', T, 'en', 25, { wl: 'webkit' }),
  w('varelser', 'trakterna', D, 'sv', 25), w('varelser', 'platserna', T, 'en', 30, { wl: 'webkit' }),
  w('marken', '', D, 'sv', 20), w('marken', '', T, 'en', 25, { wl: 'webkit' }),
  ...STRIDER.map(([VILL, del], k) => w('natet', 'strider', [D, T, L][k], ['sv', 'en', 'sv'][k], 120, { miljo: { VILL }, del })),
  w('natet', 'faser', I, 'en', 100), w('natet', 'mot', T, 'sv', 45), w('natet', 'paus', D, 'en', 15), w('natet', 'oppet', L, 'sv', 135), w('natet', 'meny', T, 'en', 50),
  w('natet', 'omstart', D, 'en', 95), w('natet', 'tider', I, 'sv', 70), w('natet', 'hejda', T, 'en', 20), w('natet', 'slut', L, 'sv', 20),
  // partier mot datorn. helt är hela partier med omstart, paus och en server som dödas, byte är den förra utlagda versionen som byts mot den här medan partier pågår
  w('motdatorn', 'helt', D, 'sv', 60), { ...w('motdatorn', 'helt', T, 'en', 60, { miljo: { KORT: '1', DATORER: '1' }, del: 'kort' }) }, w('motdatorn', 'helt', L, 'sv', 90, { miljo: { DATORER: '2' }, wl: 'webkit' }),
  ...['nytt', 'seger', 'slutet', 'tyst', 'stilla', 'fullt', 'gammalt', 'karta'].map((p, k) => w('motdatorn', p, [T, L, I, D][k % 4], k % 2 ? 'en' : 'sv', 60)), w('motdatorn', 'odet', D, 'sv', 60), w('motdatorn', 'odet', T, 'en', 60, { wl: 'webkit' }), w('motdatorn', 'odet', L, 'en', 60), w('motdatorn', 'odet', I, 'sv', 60, { wl: 'firefox' }), w('motdatorn', 'geupp', D, 'sv', 60), w('motdatorn', 'geupp', T, 'en', 60, { wl: 'webkit' }), w('motdatorn', 'geupp', L, 'sv', 60, { wl: 'firefox' }), w('motdatorn', 'telefon', T, 'sv', 30, { wl: 'webkit' }), w('motdatorn', 'telefon', T, 'en', 30), w('motdatorn', 'slutmeny', D, 'sv', 70), w('motdatorn', 'slutmeny', T, 'en', 70, { wl: 'webkit' }), w('motdatorn', 'nere', T, 'en', 15, { snabb: true }), w('motdatorn', 'nere', L, 'sv', 20, { wl: 'firefox' }), w('motdatorn', 'byte', D, 'sv', 40), w('motdatorn', 'glapp', T, 'sv', 60), w('motdatorn', 'backa', D, 'en', 60),
  // från det som låg ute före datorns nivåer, protokoll 5
  w('motdatorn', 'byte', T, 'en', 40, { miljo: { FORE: '487eb8d' }, del: 'nivaer' }), w('motdatorn', 'glapp', L, 'en', 60, { miljo: { FORE: '487eb8d' }, del: 'nivaer' }), w('motdatorn', 'backa', D, 'sv', 60, { miljo: { FORE: '487eb8d' }, del: 'nivaer' }),
  // från versionen med datorns nivåer och åtta miljöer, protokoll 6
  w('motdatorn', 'byte', T, 'en', 40, { miljo: { FORE: '5116fc2' }, del: 'miljoer' }), w('motdatorn', 'glapp', L, 'en', 60, { miljo: { FORE: '5116fc2' }, del: 'miljoer' }), w('motdatorn', 'backa', D, 'sv', 60, { miljo: { FORE: '5116fc2' }, del: 'miljoer' }),
  w('skarmar', 'nere', L, 'sv', 8), w('skarmar', 'nere', T, 'en', 8), w('skarmar', 'lista', T, 'en', 9, { snabb: true }), w('skarmar', 'rum', L, 'sv', 12), w('skarmar', 'parti', T, 'sv', 30), w('skarmar', 'strid', D, 'en', 56), w('skarmar', 'tangent', D, 'sv', 6, { snabb: true }), w('skarmar', 'slut', I, 'en', 12),
  // den målade kartan växer med alla tretton miljöerna, och bara de som har synts hämtas
  w('vakter', 'utseende', D, 'sv', 30), w('vakter', 'utseende', T, 'en', 35, { wl: 'webkit' }), w('vakter', 'ormen', D, 'sv', 30), w('vakter', 'ormen', T, 'en', 35, { wl: 'webkit' }),
  w('miljoer', 'delar', D, 'sv', 200), w('miljoer', 'trog', D, 'sv', 40), w('miljoer', 'natfel', D, 'sv', 60), w('miljoer', 'lacka', D, 'sv', 40), w('miljoer', 'parti', D, 'sv', 90), w('miljoer', 'parti', T, 'en', 90), ...['firefox', 'webkit'].map(wl => w('miljoer', 'parti', D, 'en', 120, { wl })),
  w('tillagg', 'langd', T, 'sv', 11, { snabb: true }), w('tillagg', 'niva', D, 'en', 14), w('tillagg', 'niva', T, 'sv', 14, { snabb: true }), w('tillagg', 'niva', D, 'sv', 20, { wl: 'webkit' }), w('tillagg', 'niva', I, 'en', 20, { wl: 'webkit' }), w('tillagg', 'niva', L, 'sv', 20, { wl: 'firefox' }), w('tillagg', 'miljo', D, 'en', 12), w('tillagg', 'privat', D, 'sv', 15), w('tillagg', 'privat', T, 'en', 15, { snabb: true }), w('tillagg', 'privat', T, 'sv', 20, { wl: 'webkit' }), w('tillagg', 'privat', I, 'en', 20, { wl: 'firefox' }), w('tillagg', 'seger', L, 'en', 75), w('tillagg', 'segertid', T, 'sv', 117), w('tillagg', 'gammal', D, 'sv', 6),
  ...['kopa', 'nekat', 'bruten', 'lott', 'vidare', 'slut', 'strid'].map((p, k) => w('kop', p, [D, T, L, I][k % 4], k % 2 ? 'en' : 'sv', 25)),
  ...['paneler', 'fragor', 'bruten', 'lamna', 'strid', 'stad', 'regler', 'valt'].map((p, k) => w('foremal', p, [T, L, D, I][k % 4], k % 2 ? 'sv' : 'en', 30)),
  w('skylt', 'skylt', L, 'sv', 55), w('stridrad', 'rad', L, 'sv', 20, { snabb: true }), w('stridrad', 'rad', T, 'en', 20), w('stridrad', 'rad', D, 'en', 20), w('stridrad', 'rad', I, 'sv', 20),
  // förklaringen vid pekning, och tipset efter en förlorad strid
  ...[D, I, T, L].map((g, k) => w('forklaring', 'svep', g, k % 2 ? 'en' : 'sv', 90, { snabb: g === T })), w('forklaring', 'finger', T, 'en', 25), w('forklaring', 'finger', I, 'sv', 25, { wl: 'webkit' }), w('forklaring', 'klick', D, 'sv', 60), w('forklaring', 'klick', D, 'en', 60, { wl: 'firefox' }), w('forklaring', 'klick', D, 'sv', 60, { wl: 'webkit' }), w('forklaring', 'tangent', D, 'sv', 25), w('forklaring', 'tangent', D, 'en', 30, { wl: 'firefox' }), w('forklaring', 'forlust', L, 'sv', 60), w('forklaring', 'forlust', T, 'en', 60), w('forklaring', 'flera', I, 'en', 40), w('forklaring', 'server', D, 'sv', 40),
  w('rutor', 'strid', L, 'sv', 110, { miljo: { OPPNARE: RUTOR, LUGN: '1' } }), w('rutor', 'val2', T, 'en', 110, { miljo: { OPPNARE: 'hjälp,ljud,klar+lämna,stad', LUGN: '1' } }), w('rutor', 'kista', D, 'sv', 110, { miljo: { OPPNARE: 'hjälp,ljud,klar+lämna,stad', LUGN: '1' } }), w('rutor', 'tur', I, 'en', 110, { miljo: { OPPNARE: 'hjälp,klar+lämna,stadlista,ljud,seger', LUGN: '1' } }),
  // den målade kartan växer medan den visas, och ska bli likadan som när partiet öppnas på nytt, i alla åtta miljöerna
  w('nymark', 'delar', D, 'sv', 70), w('nymark', 'delar', T, 'sv', 60), w('nymark', 'parti', D, 'sv', 100), w('nymark', 'ensam', T, 'en', 100), ...['firefox', 'webkit'].map(wl => w('nymark', 'delar', D, 'sv', 120, { wl })),
  // hela partier från skapat spel till slutskärm, med avbrott, omstart och krasch. Kort parti för att det ska gå på några minuter
  w('hela', 'tva', '', '', 420, { miljo: { KORT: '1' }, karnor: 3, minne: 1500 }), w('hela', 'tvadator', '', '', 300, { miljo: { TILL: '9' }, karnor: 3, minne: 1500 }), w('hela', 'tre', '', '', 300, { miljo: { TILL: '8' }, karnor: 3, minne: 1800 }),
  { ...w('jag', 'spel', '', '', 90), namn: 'webb-jag-dator', kor: ['python', 'prov/webb/jag.py', 'spel', 'dator', 'sv'], sek: 200, kvitto: /RÄTT SPELARE/ },
  { ...w('jag', 'spel', '', '', 90), namn: 'webb-jag-telefon', kor: ['python', 'prov/webb/jag.py', 'spel', 'telefon', 'en'], sek: 200, kvitto: /RÄTT SPELARE/ },
  // felsökningsläget startar sin egen server och sida
  ...[['strid', 40], ['flera', 30], ['insyn', 20], ['skarm', 60], ['webbparti', 30]].map(([p, sek]) => w('felsok', p, '', '', sek)),
  // det som läggs ut: sidan byggd som i flödet, mot den packade servern. I alla tre webbläsarna
  ...['chromium', 'firefox', 'webkit'].map(wl => w('sidan', '', '', '', 60, { wl, namn: `webb-sidan-${wl}`, kraver: ['playwright', wl, 'openssl'] })),
  // det viktigaste även i Firefox och WebKit
  ...['firefox', 'webkit'].flatMap((wl, k) => [w('natet', 'oppet', [D, T][k], 'en', 145, { wl }), w('natet', 'mot', [T, D][k], 'sv', 50, { wl }), w('natet', 'omstart', [I, L][k], 'en', 110, { wl }), w('stridrad', 'rad', L, 'en', 25, { wl }), w('kop', 'vidare', [L, T][k], 'sv', 30, { wl }), w('foremal', 'fragor', [D, I][k], 'sv', 35, { wl })]),
];

// ---- jämförelsen med spelet före ändringen: bara med --lika, för en ändring som inte ska märkas. 'fore/' är den angivna commitens spel/
// flerspelets motor låg för sig i flermotor.js tills motorn fick en enda källa. Finns filen i den gamla committen är det den som gäller för 2–4 furstar
const F = { motor: 'fore/engine.js', fler: 'fore/flermotor.js', sida: 'fore' };
const m = (namn, skript, antal, fro, miljo = {}) => ({ namn: `lika-${namn}`, grupp: 'lika', sek: 40, miljo, kor: ['node', `motor/prov/${skript}.js`, miljo.FURSTAR ? F.fler : F.motor, 'spel/engine.js', `${antal}`, `${fro}`], kvitto: /^\s*lika\b/im });
const s = (namn, miljo, ...a) => ({ namn: `lika-spel-${namn}`, grupp: 'lika', sek: 120, karnor: 2, minne: 900, webb: true, miljo, kor: ['python', 'prov/webb/lika.py', F.sida, 'spel', ...a.map(String)], kvitto: /^LIKA$/m, kraver: ['playwright', 'chromium', 'cv2'] });
const lika = [
  ...[0, 1, 2, 3].map(k => m(`ai-${k + 1}`, 'jamfor', 25, 3000001 + k * 1000003)), ...[0, 1, 2, 3].map(k => m(`order-${k + 1}`, 'slumpprov', 40, 500001 + k * 5000011)),
  m('ai-kort', 'jamfor', 25, 900001, { LANGD: 'kort' }), m('order-kort', 'slumpprov', 40, 700001, { LANGD: 'kort' }),
  ...['2', '3', '4'].flatMap(n => [m(`ai-${n}-furstar`, 'jamfor', 25, 820000 + +n, { FURSTAR: n }), m(`order-${n}-furstar`, 'slumpprov', 30, 810000 + +n, { FURSTAR: n })]),
  s('dator', {}, 'dator', 'sv', 'lugn', 7), s('telefon', {}, 'telefon', 'en', 'lugn', 5), s('kort', { KORT: '1' }, 'dator', 'en', 'lugn', 7), s('laget', {}, 'telefon', 'sv', 'laget', 3), s('foremal', {}, 'dator', 'sv', 'foremal', 3), s('slut', {}, 'dator', 'sv', 'slut', 2),
  ...[['dator', 'sv'], ['telefon', 'en']].map(a => ({ ...s(`kop-${a[0]}`, {}), kor: ['python', 'prov/webb/likakop.py', F.sida, 'spel', ...a], kraver: ['playwright', 'chromium'] })),
];

export const PROV = [
  { namn: 'bygge', grupp: 'allman', sek: 1, snabb: true, kor: ['node', 'bygg.mjs', 'kolla'], kvitto: /stämmer: spel\/engine\.js/ },
  { namn: 'publikt', grupp: 'allman', sek: 20, snabb: true, kor: ['bash', 'kolla-publikt.sh'], kvitto: /^OK \(/m, kraver: ['.kolla-privat'] },
  { namn: 'texter', grupp: 'texter', sek: 2, snabb: true, kor: ['node', 'spel/kolla.js', 'spel'], kvitto: /^Rent/m },
  { namn: 'server-vakter', grupp: 'server', sek: 2, snabb: true, kor: [...TEST, 'prov/vakter.prov.mjs'] },
  { namn: 'texter-resan', grupp: 'texter', sek: 2, snabb: true, kor: [...TEST, 'prov/verktyg/resantexter.prov.mjs'] },
  { namn: 'texter-forklaring', grupp: 'texter', sek: 3, snabb: true, kor: [...TEST, 'prov/verktyg/forklaring.prov.mjs'] },
  // spelar om förlorade strider med en sak ändrad: orsaken som visas ska ändra utgången minst dubbelt så ofta som en slumpvis vald
  { namn: 'texter-forlust', grupp: 'texter', sek: 60, kor: ['node', 'verktyg/balans/forlust.js', '12', '9001', '250', '12'], kvitto: /^ORSAKEN STÄMMER/m },
  { namn: 'typer', grupp: 'typer', sek: 10, snabb: true, kor: ['node', 'prov/verktyg/typer.mjs'], kvitto: /^Typerna stämmer/m, kraver: ['tsc'] },

  { namn: 'motor-regler', grupp: 'motor', sek: 30, snabb: true, kor: ['node', 'spel/test.js'], kvitto: /regler ok/ },
  { namn: 'motor-kort', grupp: 'motor', sek: 15, snabb: true, kor: ['node', 'motor/prov/prov-kort.js'], kvitto: /Alla \d+ prov gick igenom/ },
  { namn: 'motor-kop', grupp: 'motor', sek: 60, kor: ['node', 'motor/prov/prov-kop.js'], kvitto: /Alla prov gick igenom/ },
  { namn: 'motor-platser', grupp: 'motor', sek: 90, kor: ['node', 'motor/prov/prov-platser.js'], kvitto: /Alla \d+ prov gick igenom/ },
  { namn: 'motor-granska', grupp: 'motor', sek: 60, kor: ['node', 'motor/prov/granska.js'], kvitto: /^Klart\./m },
  { namn: 'motor-varld', grupp: 'motor', sek: 15, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/varldprov.mjs', '20'], kvitto: /^fel 0$/m },
  { namn: 'motor-resa', grupp: 'motor', sek: 30, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/resaprov.mjs', '8', '60'], kvitto: /^fel 0$/m },
  { namn: 'motor-moten', grupp: 'motor', sek: 10, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/motenprov.mjs', '12'], kvitto: /^fel 0$/m },
  { namn: 'motor-uppdrag', grupp: 'motor', sek: 10, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/uppdragprov.mjs', '12'], kvitto: /^fel 0$/m },
  { namn: 'motor-folj', grupp: 'motor', sek: 5, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/foljprov.mjs', '6'], kvitto: /^fel 0$/m },
  { namn: 'motor-foljsju', grupp: 'motor', sek: 15, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/foljsjuprov.mjs'], kvitto: /^(#|ℹ) fail 0$/m },
  { namn: 'motor-foremal', grupp: 'motor', sek: 15, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/foremalprov.mjs'], kvitto: /^(#|ℹ) fail 0$/m },
  { namn: 'motor-taverna', grupp: 'motor', sek: 3, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/tavernaprov.mjs'], kvitto: /^fel 0$/m },
  { namn: 'motor-ting', grupp: 'motor', sek: 15, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/tingprov.mjs', '4', '200'], kvitto: /^fel 0$/m },
  { namn: 'motor-resa-vaghals', grupp: 'motor', sek: 30, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/resaprov.mjs', '6', '60', '7', '.3'], kvitto: /^fel 0$/m },
  { namn: 'motor-utrustning', grupp: 'motor', sek: 10, kor: ['node', '--experimental-strip-types', '--no-warnings', 'motor/prov/utrustningprov.mjs'], kvitto: /^# fail 0$/m },
  { namn: 'motor-facit', grupp: 'motor', sek: 110, karnor: 3, minne: 900, kor: ['node', 'motor/prov/facit/facit.js', 'jamfor', 'spel/engine.js', '--tradar', '3'], kvitto: /^Lika/m },
  // ändrar motorn på 107 ställen, ett i taget, och ser efter att facit fångar varje ändring
  { namn: 'motor-felprov', grupp: 'motor', sek: 540, karnor: 4, minne: 1200, miljo: { TRADAR: '4' }, kor: ['node', 'motor/prov/facit/felprov.js'], kvitto: /(\d+) av \1 ändringar fångades/ },

  ...server,
  { namn: 'server-program', grupp: 'server', sek: 2, snabb: true, kor: ['bash', 'prov/kor.sh', 'program'], kvitto: /ALLT OK/ },

  { namn: 'ut-laggkod', grupp: 'utlaggning', sek: 2, snabb: true, kor: [...TEST, 'prov/verktyg/laggkod.prov.mjs'] },
  { namn: 'ut-halsa', grupp: 'utlaggning', sek: 2, snabb: true, kor: [...TEST, 'prov/verktyg/halsa.prov.mjs'] },
  { namn: 'ut-sidflode', grupp: 'utlaggning', sek: 15, snabb: true, kor: ['sh', 'deploy/testa-sida.sh'], kvitto: /ALLT OK/ },
  { namn: 'ut-installation', grupp: 'utlaggning', sek: 120, kor: ['sh', 'deploy/testa.sh'], kvitto: /ALLT OK/ },
  { namn: 'ut-paket', grupp: 'utlaggning', sek: 420, karnor: 2, minne: 700, kor: ['sh', 'deploy/testa-paket.sh'], kvitto: /ALLT OK/ },

  { namn: 'verktyg-prova', grupp: 'verktyg', sek: 15, snabb: true, kor: [...TEST, 'prov/verktyg/prova.prov.mjs'] },
  { namn: 'verktyg-felsok', grupp: 'verktyg', sek: 25, karnor: 2, kor: [...TEST, 'prov/verktyg/felsok.prov.mjs'] },
  { namn: 'verktyg-handelser', grupp: 'verktyg', sek: 90, karnor: 2, kor: [...TEST, 'prov/verktyg/handelser.prov.mjs'] },
  // 240 partier med människor, avbrott, krascher och omstarter, uppspelade ur serverns händelselogg
  ...[0, 1, 2, 3].map(k => ({ namn: `verktyg-handelser-parti-${k + 1}`, grupp: 'verktyg', sek: 100, miljo: { FRO: `${1 + k * 1000}`, ANTAL: '60' }, kor: [...TEST, 'prov/verktyg/handelser-parti.prov.mjs'] })),
  { namn: 'verktyg-balans', grupp: 'verktyg', sek: 40, karnor: 4, kor: ['node', 'verktyg/balans/prov/prov.js'], kvitto: /^balansverktyget ok$/m },
  { namn: 'verktyg-lagg-ut', grupp: 'verktyg', sek: 60, kor: [...TEST, 'prov/verktyg/lagg-ut.prov.mjs'] },

  ...webb, ...lika,
];

// Körs aldrig av prova.mjs. Skrivs ut av "lista", så att ingen tror att de är med
export const UTANFOR = [
  ['prov/verktyg/klientlika.mjs <commit>', 'bara när ett skript flyttas till klient/: visar att koden är densamma som före flytten'],
  ['deploy/testa-ubuntu.sh', 'kräver docker och hämtar Ubuntu och nodejs. Körs i Actions'],
  ['prov/matning.ts', 'mäter belastningen, och ger ingen dom. Körs för hand'],
  ['motor/prov/prov-kop.js <motorn före köpen>', 'partier som sparades före köpen. Den motorn finns inte i repot, och sådana partier har aldrig funnits på servern'],
  ['verktyg/bilder/prov.js', 'kräver Playwright för Node, som inget annat här behöver. Kör för hand när något i verktyg/bilder/ ändras, två till fyra minuter'],
  ['riktig Safari, iPad och telefon', 'går inte att prova härifrån'],
];

// Vad en ändrad fil berör. Första raden som passar gäller. Till höger: grupper, eller början på provens namn. Gruppen allman körs alltid.
// En fil som inte passar någon rad ger alla prov: hellre för mycket än för lite.
export const REGLER = [
  // [filer, prov, varför]
  [/^(rapporter|artefakter|blender|koncept)\/|^LICENSE$|^\.gitignore$|\.md$/, [], 'text och bildverkstad: inget av det körs'],
  [/^motor\/prov\//, ['motor'], 'motorns egna prov'],
  [/^(motor\/|spel\/engine\.js$|delat\/par\.ts$)/, ['motor', 'server', 'typer', 'texter', 'utlaggning', 'webb', 'verktyg-felsok', 'verktyg-handelser'], 'reglerna: allt bygger på dem'],
  [/^(server|delat)\//, ['server', 'typer', 'utlaggning', 'webb', 'verktyg-felsok', 'verktyg-handelser'], 'servern, och det den delar med klienten'],
  [/^prov\/verktyg\/(handelser.*|loggparti)\.mjs$/, ['verktyg-handelser'], 'proven av händelseloggen'],
  [/^(verktyg\/felsok(\/|\.mjs$)|prov\/verktyg\/felsok\.prov\.mjs$|prov\/webb\/felsok\.py$)/, ['verktyg-felsok', 'verktyg-handelser', 'webb-felsok', 'ut-sidflode'], 'felsökningsläget, som inte får följa med ut'],
  [/^prov\/webb\//, ['webb', 'typer'], 'webbläsarproven. De tre som är gemensamma används av alla de andra'],
  [/^verktyg\/bilder\/(skarmar|fler|fanga|lagebygge)\.js$|^verktyg\/bilder\/(flerserver\.mjs|lagen\/.*)$/, ['webb-felsok'], 'bildverktygets skärmar, som felsökningsläget också använder'],
  [/^verktyg\/balans\//, ['verktyg-balans'], 'balansverktyget'],
  [/^(prov\/verktyg\/|prov\/lista\.mjs$|prova\.mjs$|lagg-ut\.mjs$|deploy\/lagg-ut\.mjs$)/, ['verktyg', 'ut-halsa'], 'de här kommandona'],
  [/^prov\//, ['server', 'typer', 'ut-paket', 'webb-natet', 'webb-hela'], 'serverns prov. Några av filerna används också av webbproven'],
  [/^(deploy|\.github|verktyg\/sida)\//, ['utlaggning', 'verktyg', 'webb-sidan'], 'utläggningen'],
  [/^bygg\.mjs$/, ['utlaggning', 'motor-kort'], 'bygget'],
  [/^spel\/.*\.(webp|jpg|png|m4a|woff2)$/, ['ut-sidflode', 'webb-sidan', 'webb-skarmar', 'webb-stridrad'], 'bilder, ljud och typsnitt'],
  [/^klient\//, ['typer', 'texter', 'server-klient', 'server-segerrapport', 'ut-sidflode', 'webb'], 'klientens källor. Några av serverns prov kör klientens filer'],
  [/^spel\/(test|duel)\.js$/, ['motor-regler'], 'reglernas prov'],
  [/^verktyg\/balans\/forlust\.js$/, ['texter-forlust'], 'mätningen av tipset efter en förlust'],
  [/^spel\/kolla\.js$/, ['texter'], 'textprovet'],
  [/^spel\//, ['texter', 'server-klient', 'server-segerrapport', 'ut-sidflode', 'webb'], 'klienten. Några av serverns prov kör klientens filer'],
];

/** vilka prov en lista med ändrade filer berör. Svarar med proven och skälen */
export function berorda(filer, prov = PROV, regler = REGLER) {
  const valda = new Set(prov.filter(p => p.grupp === 'allman')), skal = new Map();
  for (const f of filer) {
    const r = regler.find(r => r[0].test(f)), vad = r ? r[1] : null, varfor = r ? r[2] : 'ingen regel för filen, så allt körs';
    for (const p of prov) if (p.grupp !== 'lika' && (!vad || vad.some(v => p.grupp === v || p.namn.startsWith(v)))) valda.add(p);
    const n = skal.get(varfor) ?? { filer: [], vad }; n.filer.push(f); skal.set(varfor, n);
  }
  return { valda: prov.filter(p => valda.has(p)), skal: [...skal].map(([varfor, x]) => ({ varfor, ...x })) };
}
