// Prov för balansverktyget:  node prov.js [sökväg till engine.js]   Ska sluta med "balansverktyget ok". Delarna körs samtidigt och tar ungefär en minut.
//   --del 0   kör bara en av delarna: 0 statistik och falska larm, 1 funktioner, strategier och gränssnitt, 2 processer, avbrott och spelets motor
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), {spawn, spawnSync} = require('node:child_process');
const st = require('../statistik.js'), motor = require('../motor.js'), {parti} = require('../spela.js'), {sammanstall} = require('../tabell.js'), {MATT} = require('../matt.js'), strategi = require('../strategi.js'), {kor} = require('../balans.js'), leksak = require('./leksak.js');
const arg = process.argv.slice(2), del = arg.includes('--del') ? +arg.splice(arg.indexOf('--del'), 2)[1] : null;
const MOTOR = path.resolve(arg[0] || path.join(__dirname, '../../../spel/engine.js')), T = fs.mkdtempSync(path.join(os.tmpdir(), 'balans-')); process.on('exit', () => fs.rmSync(T, {recursive:true, force:true}));
const fel = []; let antal = 0; const ok = (v, t) => { antal++; if (!v) { fel.push(t); console.log('FEL: ' + t); } }, nara = (a, b, d, t) => ok(Math.abs(a - b) <= d, `${t}: ${a}, väntade ${b}`);
const skriv = (n, t) => { const f = path.join(T, n); fs.writeFileSync(f, t); return f; }, tyst = () => {}, bas = {langd:'normal', furstar:4, fro:1, processer:4, repo:'.', mal:[23, 27]}, kasta = async (f, r, t) => { try { await f(); ok(false, t + ': inget fel'); } catch (e) { ok(r.test(e.message), `${t}: ${e.message}`); } };
const lott = f => () => { f = (f + 0x6D2B79F5) | 0; let t = Math.imul(f ^ f >>> 15, f | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), en = a => a.map(y => [y, 1]), val = {furstar:4, langd:'normal'};
// spelar i samma process
const spela = (text, n, fro = 1, strat) => { const kalla = {namn:'leksak', start:'leksak.js', filer:{'leksak.js':text}, summa:''}, E = motor.motorMed(kalla, val); return {har:{...motor.kannAv(kalla, E, val), strategi:!!strat}, svar:Array.from({length:n}, (_, k) => { try { return parti(E, fro + k, k, val, strat); } catch (e) { return {fel:e.message}; } })}; };
const jamfor = (a, b) => sammanstall([a.har, b.har], [a.svar, b.svar]), rad = (r, id) => r.rader.find(x => x.id === id);

function statistiken() {
  nara(st.ett(en([...Array(250).fill(1), ...Array(750).fill(0)]), true).fm, .026838, 1e-5, 'andel 250 av 1000');
  nara(st.ett(en(Array(20).fill(0)), true).fm, .16113, 1e-4, 'Wilson 0 av 20');
  nara(st.ett(en([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).fm, 2.1659, 2e-3, 'medelvärde av 1 till 10');
  // Students sömndata från 1908: skillnad 1,58, intervall 0,700–2,460, p = 0,00283
  const A = [.7, -1.6, -.2, -1.2, -.1, 3.4, 3.7, .8, 0, 2], B = [1.9, .8, 1.1, .1, -.1, 4.4, 5.5, 1.6, 4.6, 3.4], d = st.skillnad(en(A), en(B));
  nara(d.v, 1.58, 1e-9, 'parad skillnad'); nara(d.fm, .8799, 1e-3, 'parad marginal'); nara(d.p, .00283, 1e-4, 'parat p');
  ok(st.holm([.01, .04, .03, .005]).join() === 'true,false,false,true', 'Holms metod');
  ok(st.omdome({olika:0}, false, 1) === 'lika' && st.omdome({olika:99, v:2, fm:3, p:.2}, false, 1) === 'ingen' && st.omdome({olika:99, v:3, fm:2, p:.01}, false, 1) === 'osäker' && st.omdome({olika:99, v:3, fm:1, p:0}, true, 4) === 'liten' && st.omdome({olika:99, v:3, fm:1, p:0}, true, 1) === 'skillnad' && st.omdome({olika:4, v:3, fm:1, p:0}, true, 1) === 'få', 'omdömena');
  nara(st.flera(4) * st.Z, 2.49771, 1e-4, 'fyra prövade samtidigt'); ok(st.flera(1) === 1, 'en ensam prövning');
  // Fyra riken som ligger precis på målets kant: "säkert utanför" ska sägas om något av dem i högst 5 % av mätningarna
  { const {markdown} = require('../tabell.js'), q = lott(11); let falska = 0; const omg = 2000, V = {namn:'x', summa:'', nyckel:'x'}, h = {furstar:[4], sistaTur:6, regel:{}}; for (let m = 0; m < omg; m++) { const R = [.23, .23, .27, .27].map((p, i) => { const v = p + normal(q) * .01; return {id:'rike' + i, namn:'R' + i, grupp:'g', sort:'andel', dec:1, v:[{v, fm:.0196}]}; }); falska += markdown({versioner:[V], val:{furstar:4, langd:'normal'}, fro:1, mal:[23, 27], har:[h]}, {partier:1, hela:1, fel:[{}], saknas:[[]], rader:R}).includes('säkert utanför'); } ok(falska / omg < .06 && falska > 0, `målet per rike: falskt utanför i ${falska} av ${omg}`); }
  // Marginalen ska täcka det sanna värdet i 95 fall av 100. Kvot: sann kvot 2, med olika tyngd per parti. Parat: gemensam del per frö, sann skillnad 0,5.
  const r = lott(7); let kvot = 0, par = 0, smal = 0; const M = 2000;
  for (let m = 0; m < M; m++) {
    const G = Array.from({length:100}, () => { const x = 1 + Math.floor(r() * 9); return [2 * x + normal(r) * x, x]; }), g = st.ett(G); kvot += Math.abs(g.v - 2) <= g.fm;
    const bas = Array.from({length:100}, () => normal(r) * 3), a = en(bas.map(v => v + normal(r))), b = en(bas.map(v => v + .5 + normal(r))), s = st.skillnad(a, b); par += Math.abs(s.v - .5) <= s.fm; smal += s.fm / Math.hypot(st.ett(a).fm, st.ett(b).fm);
  }
  nara(kvot / M, .95, .015, 'täckning för kvot'); nara(par / M, .95, .015, 'täckning för parad skillnad'); nara(smal / M, Math.sqrt(2 / 20), .02, 'parningens vinst');
}

function larmen() {
  const n = 400, omg = 150; let larm = 0, rader = 0, utanfor = 0;
  for (let i = 0; i < omg; i++) { const f = 1 + i * n, r = jamfor(spela(leksak(), n, f), spela(leksak({slump:3}), n, f)), H = r.rader.filter(x => !x.djup && x.d && x.d.olika); larm += H.some(x => ['skillnad', 'liten'].includes(x.omdome)); rader += H.length; utanfor += H.filter(x => x.d.p < .05).length; }
  console.log(`  ${omg} jämförelser av lika regler: ${larm} med falskt larm. ${utanfor} av ${rader} rader utanför sin egen marginal`);
  ok(larm <= 14, `falska larm i ${larm} av ${omg}, väntade högst 14`); nara(utanfor / rader, .05, .02, 'andel rader utanför marginalen');
  const a = spela(leksak(), 4000), lika = jamfor(a, spela(leksak(), 4000)); ok(lika.rader.every(x => x.omdome === 'lika' && x.d.v === 0), 'samma version ger exakt lika');
  const sned = jamfor(a, spela(leksak({vikt:[1.3, 1, 1, 1], slump:3}), 4000)), k = rad(sned, 'rike0'); ok(k.omdome === 'skillnad' && k.d.v > 0, 'obalans: ' + JSON.stringify(k.d)); nara(k.v[1].v, 1.3 / 4.3, .025, 'andelen för det starka riket');
  ok(sned.rader.filter(x => /^start|^plats|^turer/.test(x.id)).every(x => !['skillnad', 'liten'].includes(x.omdome)), 'larm i mått som inte ändrats'); ok(RIKENsumma(sned) < 1e-9, 'rikenas andelar blir 100 %');
}
const RIKENsumma = r => Math.abs([0, 1, 2, 3].reduce((a, k) => a + rad(r, 'rike' + k).v[1].v, 0) - 1);

function funktionerna() {
  const a = spela(leksak(), 200), b = spela(leksak({extra:true}), 200), r = jamfor(a, b);
  ok(!a.har.stadsvakt && !a.har.kopman && !a.har.legoknektar && !a.har.foremal && b.har.stadsvakt && b.har.kopman && b.har.legoknektar && b.har.foremal && !a.har.kort && a.har.furstar.join() === '4', 'känner av funktionerna');
  ok(r.hela === 200 && !a.har.hist && r.saknas[0].includes('Stadsbyten per parti') && r.saknas[0].includes('Köpt stadsvakt per furste, i ledarskap') && !r.saknas[1].includes('Köpt stadsvakt per furste, i ledarskap') && !rad(r, 'stadsbyten'), 'saknade mått listas'); ok(rad(r, 'stadsvakt').v[0] === null && !rad(r, 'stadsvakt').d, 'saknat mått jämförs inte');
  const T = rad(r, 'turer').v[1].v; nara(rad(r, 'stadsvakt').v[1].v, 4 * T, 1e-9, 'köpt stadsvakt'); nara(rad(r, 'legoknektar').v[1].v, 5, 1e-9, 'legoknektar'); for (const [id, v] of [['vaktandel', 1], ['vaktganger', T], ['vaktguld', 8 * T], ['legoandel', 1], ['legoganger', 1], ['legoguld', 5], ['kopmanandel', 1], ['kopmanganger', 1], ['kopmanguld', 11], ['guldannat', 3 * T]]) nara(rad(r, id).v[1].v, v, 1e-9, 'köpen, ' + id);
  const g = rad(r, 'trupper').v[1].v, p = rad(r, 'guldtrupper').v[1].v; nara(p, g * 3, 1e-9, 'guld för trupper'); ok(rad(r, 'logg:h.prov').v[0].v === rad(r, 'turer').v[0].v, 'loggens händelser räknas');
  ok(!rad(jamfor(a, a), 'guldannat'), 'okänt guld visas bara när det finns');
  const x = spela(leksak({trasig:"if (s.turn === 2 && s.seed % 10 === 0) throw new Error('prov');"}), 200), f = sammanstall([x.har], [x.svar]); ok(f.fel[0].prov > 0 && f.hela === 200 - f.fel[0].prov && f.hela > 150, 'ett parti som går fel stoppar inte mätningen');
  const m = {id:'trasigt', grupp:'P', namn:'Trasigt mått', vid:{efter:(m, x) => x.finnsinte.alls}, varde:() => 1}; MATT.push(m); try { const y = spela(leksak(), 5), z = sammanstall([y.har], [y.svar]); ok(z.hela === 5 && z.saknas[0].some(t => t.startsWith('Trasigt mått (gick inte att räkna')), 'ett mått som går fel faller ensamt'); } finally { MATT.pop(); }
}

async function strategierna() {
  const f = skriv('stark.js', "module.exports = t => ({order({s, p, dator}) { s.players[p].styrka = +t; dator(); }});"), r = jamfor({...spela(leksak(), 3000), har:{...spela(leksak(), 1).har, strategi:true}}, spela(leksak({slump:3}), 3000, 1, strategi.ladda(f + ':1.6')));
  nara(rad(r, 'avvikare').v[0].v, .25, .025, 'fursten utan strategi'); nara(rad(r, 'avvikare').v[1].v, 1.6 / 4.6, .03, 'fursten med strategi'); ok(rad(r, 'avvikare').omdome === 'skillnad', 'strategin upptäcks'); ok([0, 1, 2, 3].every(k => rad(r, 'avvikare' + k).v[1].n > 700), 'strategin provas med alla riken');
  const kalla = motor.hamta(MOTOR), E = motor.motorMed(kalla, val), forut = JSON.stringify(E.REGEL); parti(E, 5, 0, val, strategi.kolla('vikter:aiStad=200,spana=.1', E)); ok(JSON.stringify(E.REGEL) === forut, 'vikterna återställs');
  if (E.KLASS) { const v = {...val}, S = strategi.kolla('varva:krigare', E), i = MATT.findIndex(m => m.id === 'klass'), utan = parti(E, 5, 0, v), med = parti(E, 5, 0, v, S); ok((med[i].krigare || 0) >= 1 && JSON.stringify(utan) !== JSON.stringify(med), 'varva:krigare värvar krigare'); await kasta(() => strategi.kolla('varva:kock', E), /Ingen klass/, 'okänd klass'); }
  await kasta(() => strategi.kolla('vikter:finnsinte=1', E), /ingen vikt/, 'okänd vikt'); await kasta(() => strategi.ladda('finnsinte'), /Hittar ingen strategi/, 'okänd strategi');
}

// Räknar om med en egen enkel slinga, utan verktygets mått
function omraknat() {
  const kalla = motor.hamta(MOTOR), {kistor} = require('../spela.js'), E = motor.motorMed(kalla, val), id = n => MATT.findIndex(m => m.id === n); let lika = true, guld = 0;
  for (let k = 0; k < 6; k++) {
    const s = motor.nytt(E, 77 + k, val, k), P = [0, 1, 2, 3]; let slag = 0, varv = 0;
    while (!s.win) { for (const p of P) { const n = s.players[p].heroes.length; E.aiPlan(s, p); varv += s.players[p].heroes.length - n; } for (const b of E.resolveMoves(s).battles) { slag += b.ao >= 0 && b.dp >= 0; E.autoBattle(s, b); E.finishBattle(s, b); } kistor(E, s); E.harvest(s); s.log = []; }
    const v = parti(E, 77 + k, k, val); lika &&= v[id('rike' + s.players[s.win.p].fac)][0] === 1 && v[id('turer')][0] === s.turn && v[id('strider')][0] === slag && Math.abs(v[id('hjaltar')][0] * 4 - varv) < 1e-9 && v[id('guldslut')][0] === s.players.reduce((a, q) => a + q.gold, 0) / 4; guld += v[id('guldannat')][0];
  }
  ok(lika, 'måtten stämmer med en egen räkning'); ok(guld < 1e-6, 'allt guld är bokfört, men ' + guld + ' saknas');
}

// Köpen i spelets riktiga motor. En kopia av motorn antecknar själv varje köp i Math.KOP, och måtten ska säga samma sak. Datorn planerar på en kopia av läget, som har en logg, och de köpen räknas inte. Provas även med 2 och 3 furstar, i äldre versioner med flermotor.js.
function kopen() {
  const EGEN = path.join(path.dirname(MOTOR), 'flermotor.js'), FLER = fs.existsSync(EGEN) ? EGEN : MOTOR, id = n => MATT.findIndex(m => m.id === n), KROKAR = [[/(gold -= (n \* R\.vaktPris \* U\[t\]\.lead);)/, "$1 s.logg || Math.KOP.push(['vakt', p, $2, s.turn]);"], [/(function hyra\([^{]*\{[^}]*?gold -= (n \* legoPris\([\w., ]+\));)/, "$1 s.logg || Math.KOP.push(['lego', a.owner, $2, s.turn]);"], [/(k\.varor\[n\] = null;)/, "$1 Math.KOP.push(['kopman', a.owner, g, s.turn]);"]];
  for (const [fil, furstar, langd] of [[MOTOR, 4, 'normal'], [FLER, 4, 'normal'], [FLER, 3, 'normal'], [FLER, 2, 'normal'], [FLER, 2, 'kort']]) {
    if (!fs.existsSync(fil)) { console.log('  hoppar över flermotorn: filen finns inte'); break; }
    const namn = `${path.basename(fil)}, ${furstar} furstar, ${langd}`, kalla = motor.hamta(fil), v = {furstar, langd}; if (!motor.motorMed(kalla, v).forstark) { console.log('  hoppar över köpen: motorn har inga'); break; }
    let kod = kalla.filer[kalla.start], okand = 0; const fel = [], totalt = {vakt:0, lego:0, kopman:0}; for (const [r, till] of KROKAR) { ok(r.test(kod), `${namn}: hittar inte köpet ${r}`); kod = kod.replace(r, till); }
    const E = motor.motorMed({...kalla, filer:{...kalla.filer, [kalla.start]:kod}}, v);
    for (let k = 0; k < 12; k++) {
      Math.KOP = []; const m = parti(E, 300 + k, k, v), K = Math.KOP; okand += Math.abs(m[id('guldannat')][0]);
      for (const typ in totalt) { const L = K.filter(x => x[0] === typ), ganger = typ === 'vakt' ? new Set(L.map(x => x[1] + ':' + x[3])).size : L.length, vantat = [new Set(L.map(x => x[1])).size, ganger / furstar, L.reduce((a, x) => a + x[2], 0) / furstar], gav = ['andel', 'ganger', 'guld'].map(n => m[id(typ + n)][0]); totalt[typ] += L.length; if (vantat.some((x, i) => Math.abs(x - gav[i]) > 1e-6)) fel.push(`parti ${k} ${typ}: ${gav}, väntade ${vantat}`); }
    }
    ok(!fel.length, `${namn}: ${fel.slice(0, 3).join('; ')}`); ok(okand < 1e-6, `${namn}: ${okand} guld är inte bokfört`); ok(Object.values(totalt).every(Boolean), `${namn}: datorn använder inte alla köp ${JSON.stringify(totalt)}`);
  }
  delete Math.KOP;
}

async function processerna() {
  const E = motor.motorn(motor.ladda(motor.hamta(MOTOR)), 4, 'kort'), o = {...bas, langd:E ? 'kort' : 'normal'}, las = (u, f) => fs.readFileSync(path.join(u, f), 'utf8'), kod = fs.readFileSync(MOTOR, 'utf8');
  // samma siffror med en och flera processer
  const a = path.join(T, 'en'), b = path.join(T, 'fyra'); await Promise.all([kor({...o, partier:60, processer:1, ut:a}, [MOTOR], tyst), kor({...o, partier:60, processer:3, ut:b}, [MOTOR], tyst)]);
  ok(las(a, 'resultat.json') === las(b, 'resultat.json') && las(a, 'tabell.md') === las(b, 'tabell.md'), 'olika siffror med 1 och 3 processer'); ok(!las(a, 'resultat.json').includes(os.homedir()) && !las(a, 'tabell.md').includes(T), 'sökvägar i svaret');
  // avbryt, förstör ett block och fortsätt
  const c = path.join(T, 'avbrott'), kom = [path.join(__dirname, '../balans.js'), MOTOR, '--partier', '60', '--langd', o.langd, '--processer', '2', '--ut', c], block = () => { try { return fs.readdirSync(path.join(c, 'partier')).filter(f => f.endsWith('.json')); } catch { return []; } };
  const kod1 = await new Promise(r => { const p = spawn(process.execPath, kom, {stdio:'ignore'}), t = setInterval(() => { if (block().length) { clearInterval(t); p.kill('SIGINT'); } }, 20); p.on('exit', k => { clearInterval(t); r(k); }); });
  ok(kod1 === 130 && block().length > 0 && block().length < 3, `avbrottet: kod ${kod1}, ${block().length} block`); fs.writeFileSync(path.join(c, 'partier', block()[0]), '[{"tr'); fs.rmSync(path.join(c, 'resultat.json'), {force:true});
  await kor({...o, partier:60, ut:c}, [MOTOR], tyst); ok(las(a, 'resultat.json') === las(c, 'resultat.json'), 'fortsättningen ger andra siffror');
  await kasta(() => kor({...o, partier:60, fro:2, ut:c}, [MOTOR], tyst), /redan en annan körning/, 'annan körning i samma mapp');
  // spelets motor med en inlagd obalans, och med samma regler men annan slump
  const plats = '=== 0 ? 1.2 : 1)', nytt = /function newGame\(seed, fac = 0\) \{[\s\S]*?\n  shuffle\(/;
  if (kod.includes(plats) && nytt.test(kod)) {
    const sned = skriv('sned.js', kod.replace(plats, '=== 0 ? 5 : 1)')), slump = skriv('slump.js', kod.replace(nytt, t => t.replace(/\n  shuffle\($/, '\n  rnd(s); shuffle(')));
    const [x, y] = await Promise.all([[sned, 'x'], [slump, 'y']].map(([f, u]) => kor({...o, partier:200, processer:2, ateranvand:a, ut:path.join(T, u)}, [MOTOR, f], tyst))), z = x.res.rader.find(r => r.id === 'rike0');
    ok(z.omdome === 'skillnad' && z.d.v > .1, 'obalansen i spelets motor: ' + JSON.stringify(z)); console.log(`  Kungariket med fem gånger så mycket guld: ${(z.v[0].v * 100).toFixed(0)} → ${(z.v[1].v * 100).toFixed(0)} % av vinsterna på 200 partier`);
    const H = y.res.rader.filter(r => !r.djup); ok(H.some(r => r.d.olika > 50) && !H.some(r => ['skillnad', 'liten'].includes(r.omdome)), 'falskt larm för samma regler med annan slump: ' + H.filter(r => ['skillnad', 'liten'].includes(r.omdome)).map(r => r.namn));
  } else console.log('  hoppar över den inlagda obalansen: motorn är skriven på ett annat sätt');
}

async function gransnittet() {
  const l = skriv('l.js', leksak()), slump = skriv('m.js', leksak({trasig:'Math.random();'}));
  await kasta(() => kor({...bas, partier:4, langd:'kort', ut:path.join(T, 'k')}, [l], tyst), /har inte kort parti/, 'kort parti saknas'); await kasta(() => kor({...bas, partier:4, furstar:2, ut:path.join(T, 'k')}, [l], tyst), /2 furstar/, 'två furstar saknas');
  // en motor som kraschar i vissa partier: tabellen får inte låta lugnande, och kommandot slutar med 1
  const kr = skriv('kr.js', leksak({trasig:"if (s.turn === 2 && s.seed % 4 === 0) throw new Error('krasch');"})), kom = (...a) => spawnSync(process.execPath, [path.join(__dirname, '../balans.js'), ...a, '--partier', '200', '--processer', '2', '--mal', '23-27'], {encoding:'utf8'}), k1 = kom(l, kr, '--ut', path.join(T, 'kr')), k2 = kom(l, l, '--ut', path.join(T, 'hel')), svar = k1.stdout.split('## Kort svar')[1] || '';
  ok(k1.status === 1 && /^\s*- \*\*Mätningen går inte att lita på/.test(svar) && !/exakt lika\. Ingen/.test(svar), `krasch i en del av partierna: kod ${k1.status}, ${svar.slice(0, 120)}`); ok(k2.status === 0 && /Partierna är exakt lika/.test(k2.stdout) && !/lita på/.test(k2.stdout), `samma motor utan krasch: kod ${k2.status}`);
  await kasta(() => motor.hamta('finnsinte.js'), /Hittar inte motorn/, 'motorn saknas'); await kasta(() => motor.hamta(skriv('e.js', 'export default 1')), /ES-modul/, 'ES-modul');
  const r = await kor({...bas, partier:40, ut:path.join(T, 's')}, [slump], tyst); ok(r.res.hela === 0 && Object.keys(r.res.fel[0])[0].includes('Math.random'), 'Math.random i motorn');
  const m = path.join(T, 'delad'); fs.mkdirSync(m); fs.writeFileSync(path.join(m, 'engine.js'), "module.exports = require('./regler');"); fs.writeFileSync(path.join(m, 'regler.js'), leksak()); ok(typeof motor.ladda(motor.hamta(path.join(m, 'engine.js'))).newGame === 'function', 'en motor i flera filer');
  if (motor.motorMed(motor.hamta(MOTOR), val).REGEL) { ok(motor.motorMed(motor.hamta(MOTOR), {...val, regler:{bitar:5}}).DIG === 5, 'ändrade regler'); await kasta(() => motor.motorMed(motor.hamta(MOTOR), {...val, regler:{finnsinte:1}}), /ingen regel/, 'okänd regel'); }
}

const DELAR = [
  [['felmarginalerna', statistiken], ['falska larm och obalans', larmen]],
  [['det en version har', funktionerna], ['strategier', strategierna], ['egen räkning', omraknat], ['datorns köp', kopen], ['gränssnittet', gransnittet]],
  [['processer, avbrott och spelets motor', processerna]],
];
async function korDel(d) {
  for (const [n, f] of DELAR[d]) { const t = Date.now(), k = fel.length; try { await f(); } catch (e) { fel.push(n); console.log('FEL: ' + (e.stack || e)); } console.log(`${n}: ${fel.length === k ? 'ok' : 'FEL'} (${((Date.now() - t) / 1000).toFixed(0)} s)`); }
  console.log(`del ${d}: ${antal} prov, ${fel.length} föll`); process.exitCode = fel.length ? 1 : 0;
}
if (del != null) korDel(del);
else Promise.all(DELAR.map((_, d) => new Promise(r => spawn(process.execPath, [__filename, MOTOR, '--del', String(d)], {stdio:'inherit'}).on('exit', r)))).then(k => { const f = k.some(Boolean); console.log(f ? 'balansverktyget: prov föll' : 'balansverktyget ok'); process.exitCode = f ? 1 : 0; });
