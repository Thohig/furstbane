// Den lokala servern bakom flerspelets skärmar. Startas av fler.js, en process per bild, med versionens egen serverkod:
//   fork('flerserver.mjs', [mappen med server/ och delat/, vilken uppställning, en modul som bygger partifabriken i stället (felsökningsläget)])
// Lyssnar bara på den egna datorn, på en ledig port. Inget sparas och ingen annan server kontaktas.
// Tiden står still tills verktyget flyttar fram den, precis som i sidan, och slumpen är fast. Därför blir varje bild likadan.
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [rot, vilken, omslag] = process.argv.slice(2), hamta = f => import(pathToFileURL(join(rot, f)).href);
process.on('disconnect', () => process.exit(0));

// ---- tiden: allt som servern räknar på går genom de här, innan dess kod läses in
const aktaVanta = () => new Promise(r => setImmediate(r)); let nu = 1000, nr = 1; const timers = new Map();
Object.defineProperty(performance, 'now', {value:() => nu, configurable:true});
const ny = (f, ms, om, arg) => { const id = nr++; timers.set(id, {f, t:nu + Math.max(0, +ms || 0), om:om ? Math.max(1, +ms || 0) : 0, arg, id}); return {id, ref() { return this; }, unref() { return this; }, hasRef:() => true}; };
globalThis.setTimeout = (f, ms, ...arg) => ny(f, ms, false, arg); globalThis.setInterval = (f, ms, ...arg) => ny(f, ms, true, arg); globalThis.clearTimeout = globalThis.clearInterval = t => { timers.delete(t && t.id); };
// servern gör klart en tid först när det som kommit över nätet är läst (setImmediate), därför pauserna
const lugn = async () => { for (let i = 0; i < 4; i++) await aktaVanta(); };
async function ga(ms) {
  const slut = nu + ms; await lugn();
  for (;;) { const t = [...timers.values()].filter(t => t.t <= slut).sort((a, b) => a.t - b.t || a.id - b.id)[0]; if (!t) break; nu = Math.max(nu, t.t); if (t.om) t.t += t.om; else timers.delete(t.id); t.f(...t.arg); await lugn(); }
  nu = slut;
}
// ---- slumpen: namn, nycklar och partiets id
const crypto = createRequire(import.meta.url)('node:crypto'); let fro = 7;
const tal = () => { fro = (fro + 0x6D2B79F5) | 0; let t = Math.imul(fro ^ fro >>> 15, 1 | fro); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const aktaByte = crypto.randomBytes; crypto.randomBytes = (n, f) => f ? aktaByte(n, f) : Buffer.from(Array.from({length:n}, () => tal() * 256 | 0)); crypto.randomInt = (a, b, f) => { if (typeof b !== 'number') { f = b; b = a; a = 0; } const x = a + Math.floor(tal() * (b - a)); return f ? f(null, x) : x; }; syncBuiltinESMExports();

const {starta} = await hamta('server/index.ts'), {nyFabrik} = await hamta('server/parti.ts'), {borjaTur} = await hamta('server/lage.ts'), {Minneslager} = await hamta('server/lager.ts'), {nyKlocka} = await hamta('server/klocka.ts'), {Slump} = await hamta('server/slump.ts'), {TIDER, GRANSER} = await hamta('delat/tal.ts'), {Engine} = await hamta('delat/motor.ts');
const logg = []; let partinyckel = 0;
const bygg = omslag ? (await import(pathToFileURL(omslag).href)).default(rot) : nyFabrik;
const fabrik = (await bygg)({klocka:nyKlocka(t => logg.push(t)), tider:TIDER, granser:GRANSER, logg:t => logg.push(t), lager:new Minneslager(), nyckel:() => crypto.createHash('sha256').update('bild' + partinyckel++).digest('hex'), datum:() => 1_800_000_000_000 + nu});
// pulsen går över nätet på riktigt medan tiden hoppar fram, så ett sent svar får inte räknas som en bruten förbindelse
const srv = await starta({fabrik:vilken === 'gammal' ? {...fabrik, ver:fabrik.ver + 1} : fabrik, port:0, lokalt:true, granser:{obesvaradePing:1e9, nyaPerMinut:1e6, httpPerMinut:1e6, skapadePerTimme:1e6}, logg:t => logg.push(t)}), hall = srv.hall;

// ---- sidans förbindelser räknas, så att verktyget vet när allt har kommit fram åt båda hållen
const mina = new Set(), sidans = new Map(); let bort = 0, sidan = null; const hej = hall.hej.bind(hall), ta = hall.ta.bind(hall), av = hall.bort.bind(hall);
hall.hej = (k, n) => { if (!mina.has(k)) { const r = {in:1, ut:0}, s = k.send; sidans.set(k, r); sidan = k; k.send = m => { r.ut++; s(m); }; } hej(k, n); };
hall.ta = (k, m) => { const r = sidans.get(k); if (r) r.in++; ta(k, m); }; hall.bort = k => { if (!mina.has(k)) { sidans.delete(k); bort++; } av(k); };
const rakna = () => { const s = {in:0, ut:0, oppna:sidans.size, bort}; for (const r of sidans.values()) { s.in += r.in; s.ut += r.ut; } return s; };

// ---- de andra spelarna
class Annan { constructor(nyckel) { this.ip = 'annan' + mina.size; this.namn = [0, 0]; this.alla = []; mina.add(this); hall.hej(this, nyckel); } send(m) { this.alla.push(m); if (m.nyckel) this.plats = {nyckel:m.nyckel, id:m.parti, namn:m.namn}; } sag(m) { hall.ta(this, m); return this; } bort() { hall.bort(this); return this; } }
const skapa = (rike, mer = {}) => new Annan().sag({t:'skapa', antal:4, tomma:'ai', langd:'normal', niva:'normal', rike, ...mer}), rummet = () => hall.lista()[0].id, in_ = (id, rike) => { const k = new Annan().sag({t:'ga-in', id}); if (rike != null) k.sag({t:'rike', rike}); return k; };
// ett parti där sidan får plats 0 (Kungariket) och den andra människan plats 1. andra(S, E) ställer upp läget
function parti({andra, mer, antal = 2} = {}) {
  const a = skapa(0, mer), id = rummet(), L = []; for (let i = 1; i < antal; i++) L.push(in_(id, i)); a.sag({t:'starta'}); const p = fabrik.partier.get(id); if (!p) throw new Error('partiet startade inte: ' + JSON.stringify(a.alla.at(-1)));
  if (andra) { const {l} = p.d; andra(l.S, Engine.motorFor(l.S)); borjaTur(l); } return {a, L, b:L[0], p, S:p.d.l.S, E:Engine.motorFor(p.d.l.S), h:new Slump(p.d.nyckel), klar:k => k.sag({t:'klar', tur:p.d.l.S.turn, pa:true})};
}
// ett parti mot datorn: sidan är enda människan och har Kungariket
async function ensamt(andra) {
  const a = new Annan().sag({t:'mot-datorn', antal:4, langd:'normal', niva:'normal', rike:0}); for (let i = 0; i < 50 && !a.plats; i++) await ga(100); const p = a.plats && fabrik.partier.get(a.plats.id); if (!p) throw new Error('partiet mot datorn startade inte: ' + JSON.stringify(a.alla.at(-1)));
  const {l} = p.d, E = Engine.motorFor(l.S); if (andra) { andra(l.S, E); borjaTur(l); } return {a, L:[], p, S:l.S, E, h:new Slump(p.d.nyckel)};
}
const marsch = (P, k, p, a, till) => k.sag({t:'o', nr:1, tur:P.S.turn, o:'marsch', a:P.h.alias(p, a.id), till});
// n platser långt ifrån varandra: en ruta och en intill, på gräs och utan något på
function falt(S, E, n) { const ut = []; for (let i = 0; i < E.N && ut.length < n; i++) { const nara = [...S.map.keys()].filter(j => E.dist(i, j) <= 2); if (E.NB[i].length < 6 || nara.length < 19 || ut.some(([a]) => E.dist(a, i) < 6) || nara.some(j => E.cityAt(S, j) || E.siteAt(S, j) || S.armies.some(a => a.i === j))) continue; for (const j of nara) { S.map[j] = 'g'; S.road[j] = 0; } ut.push([i, E.NB[i][0]]); } if (ut.length < n) throw new Error('kartan har inte plats för uppställningen'); return ut; }
const arme = L => L.map(([t, n]) => ({t, n}));
// de två människorna möts, och sidans andra hjälte har en vakt framför sig om flera är sant
const mote = flera => (S, E) => {
  const f = falt(S, E, 2); [[['svard', 14], ['bage', 10], ['riddare', 3]], [['dvarg', 12], ['armb', 9], ['golem', 2]]].forEach((u, p) => { const x = E.heroes(S, p)[0]; x.i = f[0][p]; x.units = arme(u); });
  if (flera) { S.players[0].gold = 5000; const a = E.hire(S, 0, S.cities.find(c => c.owner === 0).i); a.i = f[1][0]; a.units = arme([['svard', 12]]); S.armies.push({id:S.nid++, owner:-1, i:f[1][1], units:arme([['orch', 8]]), hero:0, path:[]}); }
};
// en vild trupp intill hjälten. En av datorns furstar skulle hinna gå därifrån
const vild = (S, E) => { const [[i, j]] = falt(S, E, 1), x = E.heroes(S, 0)[0]; x.i = i; x.units = arme([['svard', 14], ['bage', 10], ['riddare', 3]]); S.armies.push({id:S.nid++, owner:-1, i:j, units:arme([['orch', 14]]), hero:0, path:[]}); E.look(S); };
const kistan = (S, E) => { const [[i, j]] = falt(S, E, 1); E.heroes(S, 0)[0].i = i; S.sites.push({...S.sites.find(x => x.kind === 'chest'), i:j, done:false}); E.look(S); };
const moteorder = P => { const [a, a2] = P.E.heroes(P.S, 0), b = P.E.heroes(P.S, 1)[0]; marsch(P, P.a, 0, a, b.i); if (a2) marsch(P, P.a, 0, a2, P.S.armies.find(x => x.owner < 0 && P.E.NB[a2.i].includes(x.i)).i); };

let P = null, gaster = [];
const fortsatt = async () => { await ga(1000); const {plats} = P.a; P.a.bort(); return {plats:P.L.length ? plats : {...plats, ensam:true}}; };
// ---- uppställningarna. plats: sidan har redan en plats i partiet och trycker på Fortsätt ditt parti
const STALL = {
  async tomt() { return {}; }, async gammal() { skapa(1); return {}; },
  async oppna() { skapa(null, {antal:3, tomma:'tom', langd:'kort'}); skapa(2, {niva:'svar'}); in_(rummet(), 3); skapa(1, {antal:2, tomma:'tom'}); return {}; },
  async order() { P = parti({mer:{antal:4}, antal:3}); return fortsatt(); }, async tva() { P = parti(); return fortsatt(); },
  async ensam() { P = await ensamt(); return fortsatt(); }, async 'ensam-strid'() { P = await ensamt(vild); marsch(P, P.a, 0, P.E.heroes(P.S, 0)[0], P.S.armies.at(-1).i); return fortsatt(); },
  async 'ensam-kista'() { P = await ensamt(kistan); marsch(P, P.a, 0, P.E.heroes(P.S, 0)[0], P.S.sites.at(-1).i); return fortsatt(); }, async 'ensam-slut'() { P = await ensamt((S, E) => { S.turn = E.MAXT; }); return fortsatt(); },
  async kista() { P = parti({andra:kistan}); const x = P.S.sites.at(-1); marsch(P, P.a, 0, P.E.heroes(P.S, 0)[0], x.i); return fortsatt(); },
  async val() { P = parti({andra:mote(true)}); moteorder(P); return fortsatt(); },
  async strid() { P = parti({andra:mote(false)}); moteorder(P); return fortsatt(); },
};
// ---- det som händer medan sidan är med
const GOR = {
  andraklar:() => { for (const k of P.L) P.klar(k); }, gast:n => { for (let i = 0; i < n; i++) gaster.push(in_(rummet(), i + 1)); },
  // samma meddelande som servern skickar när den har startat om med andra regler
  hejda:kod => { sidan.send({t:'hejda', kod}); },
  omstart:() => { void srv.stang(); },
  // nätet försvinner: samma sak utan att servern hinner säga något
  bruten:() => { sidan.send = () => {}; void srv.stang(); },
  // läget när spelaren har missat två turer och den andra har lämnat: datorn har tagit över båda, och då pausar partiet sig självt i stället för att spela klart
  paus:() => { const {p} = P; P.b.sag({t:'lamna'}); p.gor(() => { p.d.platser[0].taget = true; p.d.l.S.players[0].typ = 'ai'; p.pausa(); }); },
};
const SVAR = {ga, rakna:async () => rakna(), gor:async ([namn, arg]) => { GOR[namn](arg); await lugn(); }, logg:async () => logg};
process.on('message', async ({nr, vad, arg}) => { try { process.send({nr, svar:await SVAR[vad](arg)}); } catch (e) { process.send({nr, fel:String(e && e.stack || e)}); } });
try { const r = await STALL[vilken](); await lugn(); process.send({klar:true, port:srv.port, ...r}); } catch (e) { process.send({fel:String(e && e.stack || e)}); }
