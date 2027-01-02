// node prov/webb/helserver.ts <port> <mapp för sparade partier>     Den riktiga servern på 127.0.0.1 för hela.py. Inga robotar.
// Varje spelare får en egen dörr in (port + 10 + k), en ren vidarekoppling som går att stänga och frysa: då bryts nätet på riktigt, utan att spelet vet om det.
// Allt som skickas till en spelare granskas innan det går iväg: meddelandet ska följa avtalet, inte ha något hemligt i sig, och bli
// tecken för tecken detsamma när allt som är dolt för spelaren är ändrat (samma metod som lacka.prov.ts, men på partiet som just spelas).
// Styrs på port + 1:
//   /lage?p=      facit      /samla      det granskningen har räknat och hittat sedan sist
//   /tider {…}    byter klockor i partiet som pågår     /omstart?ms=   stänger ordnat och startar igen från filerna
//   /dorr?k=&lage=pa|bryt|nere|stum     bryt: förbindelserna bryts men nya går bra. nere: inga nya heller. stum: de gamla förbindelserna ser hela ut men inget kommer fram
//   /packa?p=     spelarens första hjälte får full packning och ett föremål till, och karavanen står i stadsporten
//   /kop?p=&q=    båda spelarnas första hjälte med plats i packningen ställs intill köpmannens stad, nästa intill en stad med legoknektar. Båda får råd med en vara
//   /motas?p=&q=  spelare q:s första hjälte ställs intill spelare p:s, med jämna trupper. Klienterna får det när de ansluter på nytt
import { createServer } from 'node:http';
import { connect, createServer as natserver } from 'node:net';
import type { Socket } from 'node:net';
import { Engine } from '../../delat/motor.ts';
import type { Parti as Motorparti } from '../../delat/motor.ts';
import { kollaUt } from '../../delat/protokoll.ts';
import type { FranServer } from '../../delat/protokoll.ts';
import { GRANSER, TIDER } from '../../delat/tal.ts';
import { egetFor, marschvy, rundvy, slutlage, stridsvy, vyFor } from '../../delat/vy.ts';
import type { Hemligt, Partilage } from '../../delat/vy.ts';
import { andraDolt, andraMarsch, andraStrid } from '../dolt.ts';
import { kopia, tarning } from '../spel.ts';
import { starta } from '../../server/index.ts';
import type { Server } from '../../server/index.ts';
import { nyKlocka } from '../../server/klocka.ts';
import { marschera } from '../../server/lage.ts';
import { nyFabrik } from '../../server/parti.ts';
import type { Partimotor } from '../../server/parti.ts';
import type { Partifabrik, Utgang } from '../../server/rum.ts';
import type { Slump } from '../../server/slump.ts';

const PORT = Number(process.argv[2] ?? 8851), mapp = process.argv[3]; if (!mapp) throw new Error('ange mappen för sparade partier');
const logg: string[] = [], skriv = (t: string) => { logg.push(t); }, tider = { ...TIDER, ...JSON.parse(process.env.TIDER ?? '{}') }, lackor: string[] = [], r = tarning(Date.now());
let antal: { [vad: string]: number } = {}, server: Server | null = null, fabrik: ReturnType<typeof nyFabrik>;
const rakna = (vad: string, n = 1) => { antal[vad] = (antal[vad] ?? 0) + n; };

// ---- granskningen
const DOLDA = new Set(['rng', 'nid', 'log', 'logg', 'lottat', 'nyckel', 'nyckelhash', 'hist', 'relic', 'patch', 'pmap', 'prod', 'slots', 'wild', 'gomda', 'lagda', 'uppTur', 'seen', 'mot', 'plats', 'ini', 'ret', 'attIds', 'defIds', 'help', 'live', 'closed', 'mal', 'minne', 'losen', 'stop', 'dead', 'hid', 'kand', 'hem', 'arme', 'sista', 'slut']);
const ARID = new Set(['id', 'hero', 'a', 'h', 'eget', 'upp']);
interface Inre { h: Slump & Hemligt }
/** läget före marschen, så att den går att räkna en gång till */
const fore = new WeakMap<Partimotor, { l: Partilage; tur: number }>();
function vaka(P: Partimotor): Partimotor { const o = P as unknown as { marschen(): void }, f = o.marschen; o.marschen = function (this: Partimotor) { fore.set(P, { l: kopia(P.d.l), tur: P.d.l.S.turn }); f.call(this); }; return P; }
function granska(P: Partimotor, p: number, m: FranServer): void {
  const { d } = P, { l } = d, { h } = P as unknown as Inre, text = JSON.stringify(m), v = JSON.parse(text), vem = `tur ${l.S.turn} plats ${p} ${m.t}`;
  const lacka = (t: string) => { lackor.push(`${vem}: ${t}`); };
  const lika = (a: string, b: string, vad: string) => { rakna('jämförelser med dolt ändrat'); if (a === b) return; let i = 0; while (a[i] === b[i]) i++; lacka(`${vad} ändrades av något dolt: …${a.slice(Math.max(0, i - 80), i + 60)}… mot …${b.slice(Math.max(0, i - 20), i + 60)}…`); };
  rakna('meddelanden'); rakna(`skickat ${m.t}`); const fel = kollaUt(v); if (fel) lacka(`följer inte avtalet: ${fel}`);
  if (text.includes(d.nyckel.slice(0, 16))) lacka('partinyckeln'); if (d.platser.some(x => x.nyckelhash && text.includes(x.nyckelhash))) lacka('en platsnyckel'); if (text.includes(`${l.S.seed}`)) lacka('motorns frö');
  if (m.t !== 'slut' && text.includes(l.miljo) && l.S.seen[p].some(x => !x)) lacka('hela kartans miljö');
  if (m.t === 'vy' || m.t === 'slut') { if (JSON.stringify(m.seger) !== JSON.stringify(m.t === 'slut' || d.fas === 'order' ? d.seger[p] : null)) lacka('segerrapporten är inte spelarens'); if (m.seger) { rakna('segerrapporter skickade'); if (m.seger.part[m.seger.z].rike !== l.S.players[p].fac || !m.seger.part[m.seger.z].jag) lacka('någon annans segerrapport'); } }
  if (m.t === 'slut') { if (!l.S.win) lacka('slutet skickades för tidigt'); if (JSON.stringify(m.S) !== JSON.stringify(slutlage(h, l.S, l.miljo))) lacka('slutet stämmer inte'); return; }
  if (m.t === 'lage' && m.lage.fas !== 'order' && m.lage.platser.some(x => x.klar)) lacka('klar syns utanför orderfasen');
  const riktiga = new Set([...l.S.armies, ...l.bas.armies, ...l.S.players.flatMap(q => q.heroes), ...l.S.upp, ...l.bas.upp].map(x => x.id));
  const ga = (x: unknown, vag: string, strid: boolean): void => {
    if (typeof x !== 'object' || x === null) return;
    for (const [n, y] of Object.entries(x)) {
      if (!Array.isArray(x)) {
        if (DOLDA.has(n) && !(n === 'ret' && m.t === 'runda') && !(n === 'mal' && /\.upp\.\d+$/.test(vag)) && !((n === 'plats' || n === 'sista') && vag === 'vy.seger') && !(n === 'losen' && /^vy\.seger\.(hjaltar|fangar)\.\d+$/.test(vag))) lacka(`fältet ${vag}.${n}`);
        if (vag.endsWith('.uppval') && (riktiga.has(+n) || +n < 1e8)) lacka(`riktigt id i ${vag}`);
        if (!strid && ARID.has(n) && typeof y === 'number' && y !== 0 && (riktiga.has(y) || y < 1e8)) lacka(`riktigt id i ${vag}.${n}`);
      }
      ga(y, `${vag}.${n}`, strid || n === 'egna' || m.t === 'strid' || m.t === 'runda');
    }
  };
  if ('rapport' in v) { if (JSON.stringify(v.rapport) !== JSON.stringify(d.rapporter[p])) lacka('rapporten är inte spelarens'); delete v.rapport; if (v.seger) delete v.seger.rader; } // radernas uppgifter har egna namn, och kollaUt har redan prövat dem mot HANDELSER
  ga(v, m.t, m.t === 'strid' || m.t === 'runda');
  const V = d.marsch[p]?.V ?? [];
  if (m.t === 'vy') {
    const nu = JSON.stringify(vyFor(h, l, p)); if (JSON.stringify(m.vy) !== nu) lacka('vyn är inte serverns');
    for (const c of m.vy.armies) if (c.owner !== p && !m.vy.V.includes(c.i)) lacka('en armé utom synhåll'); m.vy.players.forEach((q, k) => { if (k !== p && (q.gold || q.heroes.some(x => 'fm' in x || 'xp' in x || 'by' in x))) lacka('en annan furstes guld eller packning'); });
    if ([...m.vy.map].some((t, i) => (t === '?') !== (m.vy.sedd[i] !== '1'))) lacka('osedd mark');
    lika(nu, JSON.stringify(vyFor(h, andraDolt(r, h, l, p, false, V), p)), 'vyn');
    if (!V.length) { const u = (x: Partilage) => { const y = vyFor(h, x, p); return JSON.stringify(y.skatt ? { ...y, skatt: { ...y.skatt, n: 0, synliga: [] } } : y); }; lika(u(l), u(andraDolt(r, h, l, p, true)), 'vyn med annan osedd mark'); }
  } else if (m.t === 'eget') { if (r() < .4) lika(JSON.stringify(m.eget), JSON.stringify(egetFor(h, andraDolt(r, h, l, p, false), p)), 'svaret på ordern'); }
  else if (m.t === 'marsch') {
    const syns = new Set(m.V), egna = new Set(m.armeer.filter(a => a.owner === p).map(a => a.id)); for (const a of m.armeer) if (!egna.has(a.id) && !syns.has(a.i)) lacka('en armé utom synhåll'); for (const s of m.steg) if (!egna.has(s.a) && (!syns.has(s.from) || s.to !== null && !syns.has(s.to))) lacka('ett steg utom synhåll'); if (m.strider.some(i => !syns.has(i))) lacka('en strid utom synhåll');
    const f = fore.get(P); if (!f || f.tur !== m.tur) return rakna('marscher utan läget före'); // servern har startat om sedan dess
    const x = kopia(f.l), M = marschera(h, x), svar = JSON.stringify({ ...marschvy(h, x, M, p, null), kvar: null }), rent = JSON.stringify({ ...m, kvar: null, egna: m.egna.map((b, k) => ({ ...b, styr: marschvy(h, x, M, p, null).egna[k]?.styr })), ...(d.svar.length || d.platser[p].taget ? { /* den som datorn spelar åt får inga frågor */ fragor: marschvy(h, x, M, p, null).fragor } : null) });
    if (rent !== svar && !d.avslutat) { const a = JSON.parse(svar), b = JSON.parse(rent); lacka('marschen är inte serverns: ' + Object.keys({ ...a, ...b }).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map(k => `${k} ${JSON.stringify(b[k])?.slice(0, 200)} mot ${JSON.stringify(a[k])?.slice(0, 200)}`)); }; lika(svar, JSON.stringify({ ...marschvy(h, andraDolt(r, h, x, p, false, M.V[p]), andraMarsch(r, M, x.bas, p), p, null), kvar: null }), 'marschen');
  } else if (m.t === 'strid' || m.t === 'runda') {
    const s = d.strider.find(y => y.b.i === m.strid.i); if (!s || s.b.ao !== p && s.b.dp !== p) return lacka('någon annans strid'); if (m.strid.mana[1 - m.strid.sida] !== null) lacka('motståndarens mana');
    lika(JSON.stringify(m.strid), JSON.stringify(stridsvy(andraStrid(r, s.b, p), p, m.strid.styr)), 'striden'); if (m.t === 'runda' && JSON.stringify(rundvy(s.b, [], p, m.strid.styr).strid) !== JSON.stringify(m.strid)) lacka('rundan är inte serverns');
    if (m.t === 'runda' && s.kan[0] && s.kan[1]) rakna('rundor mellan människor');
    if (Object.keys(s.b.bon?.[1 - m.strid.sida] ?? {}).length > 1) rakna('strider mot någon med föremål');
  }
}

// ---- servern
const vakta = (u: Utgang, P: () => Partimotor | undefined): Utgang => ({ klar: () => u.klar(), ut: (p, m) => { const x = P(); if (x) try { granska(x, p, m); } catch (e) { lackor.push(`granskningen gav fel: ${e instanceof Error ? e.stack : e}`); } u.ut(p, m); } });
async function upp(): Promise<void> {
  const granser = { ...GRANSER, skapadePerTimme: 1000 };
  fabrik = nyFabrik({ klocka: nyKlocka(skriv), tider, granser, logg: skriv, mapp });
  const f: Partifabrik = { ver: fabrik.ver, skapa: s => vaka(fabrik.skapa({ ...s, ...vakta(s, () => fabrik.partier.get(s.id)) }) as Partimotor),
    aterta: hall => fabrik.aterta!({ gamla: x => hall.gamla(x), aterta: (id, platser, gor) => hall.aterta(id, platser, u => vaka(gor(vakta(u, () => fabrik.partier.get(id))) as Partimotor)) }) };
  server = await starta({ fabrik: f, port: PORT, lokalt: true, tider, granser, logg: skriv });
}
async function ner(): Promise<void> { const s = server; server = null; if (s) await s.stang(); }
const parti = (): Partimotor => { const P = [...fabrik.partier.values()].at(-1); if (!P) throw new Error('inget parti'); return P; };

// ---- dörrarna
const dorrar = [0, 1, 2, 3].map(k => {
  const x = { lage: 'pa', par: new Set<[Socket, Socket]>(), stumma: new Set<[Socket, Socket]>() };
  natserver(a => {
    if (x.lage === 'nere') return a.destroy(); const b = connect(PORT, '127.0.0.1'), par: [Socket, Socket] = [a, b]; x.par.add(par);
    const bort = () => { x.par.delete(par); x.stumma.delete(par); a.destroy(); b.destroy(); }; for (const s of par) { s.on('error', bort); s.on('close', bort); s.setNoDelay(true); }
    a.on('data', d => { if (!x.stumma.has(par)) b.write(d); }); b.on('data', d => { if (!x.stumma.has(par)) a.write(d); });
  }).listen(PORT + 10 + k, '127.0.0.1');
  return x;
});

function klart(P: Partimotor): void { const S = P.d.l.S as any, E = Engine.motorFor(S as Motorparti) as any; for (let x = 0; x < S.players.length; x++) E.vis(S, x).forEach((v: any, i: number) => { if (v) S.seen[x][i] = 1; }); P.d.l.bas = kopia(S); (P as any).sparas = 'nu'; }
const d_ = (P: Partimotor) => [...new Set(P.d.l.miljo)].sort().join('');
const vag: { [v: string]: (q: URLSearchParams, b: any) => unknown } = {
  '/lage'(q) {
    const P = [...fabrik.partier.values()].at(-1); if (!P) return { finns: false }; const { d } = P, { S } = d.l, E = Engine.motorFor(S), p = Number(q.get('p') ?? 0);
    return { finns: true, id: d.id, fas: d.fas, paus: d.paus, tur: S.turn, win: S.win, vy: vyFor((P as unknown as Inre).h, d.l, p), dom: { tur: `${S.turn}/${E.MAXT}`, guld: S.players[p].gold, stader: `${S.cities.filter(c => c.owner === p).length}/${E.goal(S)}`, bitar: S.players[p].pieces.length },
      val: d.val, planerar: d.attPlanera.length, avslutat: d.avslutat, platser: d.platser.map(({ nyckelhash: _, ...x }) => x), strider: d.strider.map(x => ({ i: x.b.i, ao: x.b.ao, dp: x.b.dp, runda: x.b.round, done: x.b.done, kan: x.kan, av: x.av, missade: x.missade })), rapport: d.rapporter[p], seger: d.seger[p], langd: d.installning.langd, karta: S.karta?.langd ?? null };
  },
  '/samla'() {
    const P = [...fabrik.partier.values()].at(-1), handelser: { [k: string]: number } = {}; for (const x of P?.d.rapporter ?? []) for (const y of x) handelser[y.k] = (handelser[y.k] ?? 0) + 1;
    const ut = { antal, lackor: lackor.splice(0), logg: logg.splice(0), handelser, miljo: P ? { [d_(P)]: 1 } : {}, packning: P ? Math.max(0, ...P.d.l.S.players.flatMap(q => q.heroes.map(x => x.fm.length))) : 0, uppdrag: P ? P.d.l.S.armies.flatMap(a => (a.val ? [a.val] : [])) : [] }; antal = {}; return ut;
  },
  '/tider'(_q, b) { Object.assign(tider, b); return tider; },
  async '/omstart'(q) { await ner(); await new Promise<void>(ok => setTimeout(ok, Number(q.get('ms') ?? 0))); await upp(); return {}; },
  '/dorr'(q) { const x = dorrar[Number(q.get('k'))], lage = q.get('lage')!; x.lage = lage === 'nere' ? 'nere' : 'pa'; if (lage === 'stum') for (const y of x.par) x.stumma.add(y); if (lage === 'bryt' || lage === 'nere') for (const [a, b] of [...x.par]) { a.destroy(); b.destroy(); } return { antal: x.par.size }; },
  '/packa'(q) {
    // bara föremål som ingen har hittat: varje föremål finns en gång, och tas ett som köpmannen säljer kan samma vara senare ligga hos honom två gånger
    const P = parti(), S = P.d.l.S as any, E = Engine.motorFor(S) as any, p = Number(q.get('p')), Q = S.players[p], utanLed = (S.gomda as string[]).filter(f => !E.FOREMAL[f].led), a = E.heroes(S, p)[0], x = E.hero(S, a.hero), bar = (f: string) => { S.gomda = S.gomda.filter((y: string) => y !== f); return f; }, F = utanLed.length > E.MAXF - x.fm.length ? utanLed : [...S.gomda as string[]]; /* sent i ett parti kan bara föremål med ledarskap vara kvar */
    if (F.length <= E.MAXF - x.fm.length) throw new Error('för få föremål kvar att packa');
    while (x.fm.length < E.MAXF) x.fm.push(bar(F.shift()!)); S.fynd.push({ p, h: x.id, f: bar(F.shift()!) }); const k = S.upp.find((y: any) => y.typ === 'karavan' && !y.slut && y.p < 0), c = S.cities.find((y: any) => y.i === a.i && y.owner === p); if (k && c) { k.i = a.i; k.kand[p] = a.i; }
    klart(P); return { h: x.name, val: Q.heroes.length, karavan: !!(k && c) };
  },
  '/kop'(q) {
    const P = parti(), S = P.d.l.S as any, E = Engine.motorFor(S) as any, k = S.kop, bada = [Number(q.get('p')), Number(q.get('q'))], vara = k && k.varor.find((f: any) => f);
    const fri = (r: number) => E.NB[r].find((i: number) => E.cost(S, i) && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i) && !S.upp.some((u: any) => u.i === i)), rum = (a: any) => E.hero(S, a.hero).fm.length < E.MAXF && !S.fynd.some((x: any) => x.h === a.hero);
    if (!vara || P.d.fas !== 'order' || bada.some(p => k.kopt[p] || !E.heroes(S, p).some(rum) || E.heroes(S, p).some((a: any) => a.kop)) || E.NB[k.i].filter((i: number) => E.cost(S, i) && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i)).length < 2) return { gick: false };
    const ut = bada.map(p => {
      const Q = S.players[p]; Q.gold = Math.max(Q.gold, 1500); const hem = S.cities.find((c: any) => c.owner === p && c.cap) ?? S.cities.find((c: any) => c.owner === p); if (hem && E.heroes(S, p).length < 2) E.hire(S, p, hem.i); Q.gold = Math.max(Q.gold, 1500);
      const H = E.heroes(S, p) as any[], a = H.find(rum), b = H.find(x => x !== a && x.units.length && x.units.length < 5) ?? H.find(x => x !== a && x.units.length < 5); for (const x of [a, b]) if (x) { x.path = []; delete x.val; delete x.dig; } a.i = fri(k.i); k.sett[p] = [...k.varor]; // varorna syns från rutan intill
      const n = S.cities.findIndex((c: any, j: number) => { const x = Q.lego?.[j]; return c.wild && c.owner !== p && c.i !== k.i && fri(c.i) != null && (!x || x + E.REGEL.legoVila <= S.turn) && !E.NB[k.i].includes(c.i); });
      if (b && n >= 0) { if (!b.units.length) b.units = [{ t: S.cities.find((c: any) => c.cap).can[0], n: 5 }]; b.i = fri(S.cities[n].i); Q.lego = { ...Q.lego, [n]: Q.lego?.[n] ?? 0 }; }
      const stad = S.cities.find((c: any) => c.owner === p && c.can.some((t: string) => E.forstarkMax(S, p, c.i, t) > 0)); return { p, kopman: a.i, lego: b && n >= 0 ? b.i : null, stad: stad ? stad.i : null };
    });
    klart(P); return { gick: true, vara, ut };
  },
  '/motas'(q) {
    const P = parti(), S = P.d.l.S as any, E = Engine.motorFor(S) as any, p = Number(q.get('p')), s = Number(q.get('q')), led = (i: number) => E.cost(S, i) && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i) && !S.upp.some((u: any) => u.i === i); const a = E.heroes(S, p)[0], b = E.heroes(S, s)[0]; if (!a || !b) return { gick: false };
    const i = ([...S.map.keys()] as number[]).filter(i => led(i) && E.NB[i].some((n: number) => led(n))).sort((x, y) => E.dist(x, a.i) - E.dist(y, a.i))[0], n = E.NB[i].find((n: number) => led(n)); a.i = i; b.i = n; for (const x of [a, b]) { x.path = []; delete x.val; x.units = [{ t: 'riddare', n: 8 }, { t: 'bage', n: 14 }]; } klart(P); return { gick: true, i, n };
  },
};
await upp();
createServer((req, res) => {
  let t = ''; req.on('data', d => { t += d; }); req.on('end', () => { void (async () => {
    const u = new URL(req.url!, 'http://x'), f = vag[u.pathname]; let svar: unknown, kod = 200;
    try { svar = f ? await f(u.searchParams, t ? JSON.parse(t) : {}) : (kod = 404, { fel: 'finns inte' }); } catch (e) { kod = 500; svar = { fel: e instanceof Error ? e.stack : String(e) }; }
    res.writeHead(kod, { 'content-type': 'application/json' }); res.end(JSON.stringify(svar));
  })(); });
}).listen(PORT + 1, '127.0.0.1', () => console.log(`helserver på ${PORT}`));
const slut = () => { void ner().then(() => process.exit(0)); }; process.on('SIGTERM', slut); process.on('SIGINT', slut);
