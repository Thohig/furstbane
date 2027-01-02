// node prov/webb/provserver.ts [port]     Den riktiga servern på 127.0.0.1, med robotar som medspelare och en styrport (port + 1) för proven.
//   POST /ny        {robotar, antal, tomma, tider, bot}   ny server, nya tider. bot: false när robotarna inte ska svara i strider eller order
//   /skapa {antal, tomma}  den första roboten skapar ett rum    /in?id=   de andra går in    /robotskicka {r, m}
//   /omstart?ms=0   stänger ordnat och startar igen från filerna        /ner  /upp
//   /skicka         {p, m} till spelaren, för det som är svårt att få fram
//   /lagg?p=&mot=   ställer spelarens hjältar intill två strider och en kista
//   /foremal?p=&hjaltar=   hjältarna hemma med föremål, två fynd i full packning, en karavan på borgens ruta och, med tre hjältar, en skurk att värva intill
//   /marschfynd?p=  en hjälte med full packning och ett obesvarat fynd går till en kista med ett föremål: tre frågor om samma hjälte
//   /handel?p=&mot=   hjälte 1 hos köpmannen, hjälte 2 vid legoknektar och en hemma, 5 000 guld. mot: den spelarens första hjälte också hos köpmannen
//   /andra {p, guld, lager, stad, salt, kopt, hyrd}   ändrar läget på servern utan att klienten får veta det, så att nästa köp nekas
//   /miljo?p=       partiet får askland, ruinstad, gammalt slagfält och kust     /se?p=&i=&r=   spelaren har sett marken kring en ruta
//   /miljoer3?p=   partiet får bergspass, hed, bränd by, grotta och flodvad     /visa3?p=&i=&r=   spelaren har sett marken kring en ruta. Med sjo=1 även hela sjön som rutan hör till, med sin strand
//   /vakter?p=&orm=   gobliner som vakter i öken, träsk, grotta och på vanligt land, och den första hjälten intill den i öknen
//   /regler?mal=&bitar=   andra krav för att vinna
//   /tur?n=         hoppar fram till en tur       /klar?p=0   marschen kommer utan att klienten har bett om det
//   /lage           facit: läget på servern och det spelaren borde ha   /robot?tyst=1   robotarna slutar svara
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { GRANSER, TIDER } from '../../delat/tal.ts';
import type { FranKlient, FranServer } from '../../delat/protokoll.ts';
import { Engine } from '../../delat/motor.ts';
import { vyFor } from '../../delat/vy.ts';

import { Natklient } from '../hjalp.ts';
import { Robot } from '../robot.ts';
import { starta } from '../../server/index.ts';
import type { Server } from '../../server/index.ts';
import { nyKlocka } from '../../server/klocka.ts';
import { nyFabrik } from '../../server/parti.ts';
import type { Partimotor } from '../../server/parti.ts';
import type { Partifabrik } from '../../server/rum.ts';


const PORT = Number(process.argv[2] ?? 8841), logg: string[] = [], skriv = (t: string) => { logg.push(t); };
let mapp = mkdtempSync(`${tmpdir()}/furstbane-klient-`), tider = { ...TIDER }, server: Server | null = null, fabrik: ReturnType<typeof nyFabrik>, tyst = false, rob: { r: Robot; k: Natrobot | null; nyckel?: string; sist?: any }[] = [], partiId = '';
class Natrobot extends Natklient { robot: Robot | null = null; hejat = false; lagg(m: FranServer): void { super.lagg(m); if (this.alla.length > 400) this.alla.splice(0, 200); this.robot?.ta(m); } }
const parti = (): Partimotor | undefined => fabrik.partier.get(partiId) ?? [...fabrik.partier.values()][0];
async function upp(): Promise<void> {
  const granser = { ...GRANSER, skapadePerTimme: 1000, nyaPerMinut: 10_000, httpPerMinut: 10_000 };
  fabrik = nyFabrik({ klocka: nyKlocka(skriv), tider, granser, logg: skriv, mapp });
  const f: Partifabrik = { ver: fabrik.ver, skapa: s => { partiId = s.id; return fabrik.skapa(s); }, aterta: hall => fabrik.aterta!(hall) };
  server = await starta({ fabrik: f, port: PORT, lokalt: true, origins: ['https://spelet.test'], tider, granser, logg: skriv });
}
async function ner(): Promise<void> { const s = server; server = null; if (s) await s.stang(); }
async function robotIn(x: { r: Robot; k: Natrobot | null; nyckel?: string; sist?: any }, p: number): Promise<void> { const k = new Natrobot(PORT, { 'x-forwarded-for': `127.10.0.${p + 1}` }); x.k = k; k.robot = x.r; await k.hej(x.nyckel); k.hejat = true; const m = x.sist; if (x.nyckel && m && m.tur === x.r.tur && (m.t !== 'o' || m.nr === (x.r as any).vantarPa)) x.r.ko.unshift(m); }
// det som låg kvar i kön före en omstart får inte gå iväg före hej: då stänger servern
setInterval(() => { if (!tyst) for (const x of rob) if (x.k && x.k.hejat && x.k.stangd === null && x.r.ko.length) x.k.skicka(x.sist = x.r.ko.shift()!); }, 40);

const vag: { [v: string]: (q: URLSearchParams, b: any) => unknown } = {
  async '/ny'(_q, b) {
    for (const x of rob) x.k?.ws.close(); rob = []; await ner(); rmSync(mapp, { recursive: true, force: true }); mapp = mkdtempSync(`${tmpdir()}/furstbane-klient-`); tider = { ...TIDER, ...b.tider }; tyst = b.tyst === true; logg.length = 0; await upp();
    rob = Array.from({ length: b.robotar ?? 1 }, (_, p) => ({ r: new Robot((b.fro ?? 1) * 10 + p, b.val ?? {}), k: null })); for (const [p, x] of rob.entries()) await robotIn(x, p);
    return { port: PORT };
  },
  async '/skapa'(_q, b) { rob[0].k!.skicka({ t: 'skapa', antal: b.antal ?? 4, tomma: b.tomma ?? 'ai', langd: b.langd ?? 'normal', niva: 'normal', rike: null }); const { id } = await rob[0].k!.vanta('rum'); return { id }; },
  async '/in'(q) { for (const x of rob) if (!x.k!.alla.some(m => m.t === 'rum')) { x.k!.skicka({ t: 'ga-in', id: q.get('id')! }); await x.k!.vanta('rum'); } for (const x of rob) x.nyckel = x.k!.alla.flatMap(m => (m.t === 'valkommen' && m.nyckel ? [m.nyckel] : []))[0]; return {}; },
  async '/omstart'(q) { await ner(); await new Promise<void>(r => setTimeout(r, Number(q.get('ms') ?? 0))); await upp(); for (const [p, x] of rob.entries()) await robotIn(x, p); return {}; },
  async '/ner'() { await ner(); return {}; }, async '/upp'() { await upp(); for (const [p, x] of rob.entries()) await robotIn(x, p); return {}; },
  '/klar'(q) { const P = parti()!; P.ta(Number(q.get('p') ?? 0), { t: 'klar', tur: P.d.l.S.turn, pa: true }); return {}; }, // marschen kommer utan att klienten har bett om det
  async '/tur'(q) { const P = parti()!; P.d.l.S.turn = Number(q.get('n')); P.d.l.bas = JSON.parse(JSON.stringify(P.d.l.S)); for (const [p, x] of rob.entries()) await robotIn(x, p); return {}; }, // hoppar fram till en viss tur
  '/lagg'(q) { // ett läge där spelare p har två strider, en kista och, med bit=1, en kartbit och, med mot=1, en strid mot nästa människa. Med svag=1 förloras striderna. Klienten får det när den ansluter på nytt
    const P = parti()!, S = P.d.l.S as any, E = Engine.motorFor(S) as any, p = Number(q.get('p') ?? 0), led = (i: number) => E.cost(S, i) && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i) && !S.upp.some((u: any) => !u.slut && (u.kvar ?? [u.i]).includes(i)); /* ett bakhåll på rutan ger en strid till */
    if (q.get('bit') === '1' && !S.players[p].pieces.length) S.players[p].pieces.push(0);
    while (E.heroes(S, p).length < 3) { S.players[p].gold = 5000; const hem = S.cities[p].i, n = E.heroes(S, p).length; E.hire(S, p, hem); if (E.heroes(S, p).length === n) break; }
    const H = E.heroes(S, p) as any[], hem = S.cities[p].i, fria = [...S.map.keys()].filter((i: number) => led(i) && E.NB[i].filter((n: number) => led(n)).length > 3 && E.dist(i, hem) < 9 && E.dist(i, hem) > 2) as number[], mal: { [ruta: number]: number } = {}, tagna: number[] = [];
    for (const [k, a] of H.entries()) {
      const i = fria.find(i => led(i) && tagna.every(m => E.dist(i, m) > 3))!; tagna.push(i); a.i = i; a.path = []; a.units = [{ t: 'riddare', n: 12 }, { t: 'bage', n: 20 }]; const n = E.NB[i].find((n: number) => led(n))!; mal[i] = n;
      if (k === 2) S.sites.push({ i: n, kind: 'chest', done: false, deep: true });
      else if (k === 0 && q.get('mot') === '1') { const b = E.heroes(S, p + 1)[0] as any; b.i = n; b.path = []; b.units = [{ t: 'riddare', n: 12 }, { t: 'bage', n: 20 }];  const j = fria.find(i => led(i) && [...tagna, n].every(m => E.dist(i, m) > 3))!; tagna.push(j); while (E.heroes(S, p + 1).length < 2) { S.players[p + 1].gold = 5000; E.hire(S, p + 1, S.cities[p + 1].i); }
        const c = E.heroes(S, p + 1)[1] as any, u = E.NB[j].find((n: number) => led(n))!; c.i = j; c.units = [{ t: 'riddare', n: 12 }]; S.armies.push({ id: S.nid++, owner: -1, i: u, units: [{ t: 'orch', n: 9 }], hero: 0, path: [] }); c.path = [u]; c.mot = -1; }
      else S.armies.push({ id: S.nid++, owner: -1, i: n, units: [{ t: 'orch', n: 22 }, { t: 'goblin', n: 40 }], hero: 0, path: [] });
      if (q.get('svag') === '1' && k < 2) a.units = [{ t: 'riddare', n: 4 }, { t: 'bage', n: 4 }]; // förlorar båda
    }
    for (let k = 0; k < S.players.length; k++) E.vis(S, k).forEach((v: any, i: number) => { if (v) S.seen[k][i] = 1; }); P.d.l.bas = JSON.parse(JSON.stringify(S)); return { mal };
  },
  '/foremal'(q) {
    const P = parti()!, S = P.d.l.S as any, E = Engine.motorFor(S) as any, p = Number(q.get('p') ?? 0), n = Number(q.get('hjaltar') ?? 2), Q = S.players[p], hem = S.cities[p].i, F = Object.keys(E.FOREMAL).filter(f => !E.FOREMAL[f].odjur && !E.FOREMAL[f].led);
    Q.gold = 5000; while (E.heroes(S, p).length < n) E.hire(S, p, hem); const H = E.heroes(S, p) as any[], bar = (f: string) => { S.gomda = S.gomda.filter((x: string) => x !== f); return f; };
    for (const a of H) { a.i = hem; a.path = []; } H[0].units = [{ t: 'riddare', n: 6 }]; Q.heroes[0].fm = F.slice(0, 3).map(bar); Q.heroes[1].fm = [bar(F[3])]; S.fynd = [bar(F[4]), bar(F[5])].map(f => ({ p, h: Q.heroes[0].id, f }));
    let k = S.upp.find((x: any) => x.typ === 'karavan'); if (!k && (k = S.upp.find((x: any) => x.typ === 'prov' && x.p < 0))) Object.assign(k, { typ: 'karavan', mal: S.cities.filter((c: any) => c.owner < 0).sort((a: any, b: any) => E.dist(hem, b.i) - E.dist(hem, a.i))[0].i }); /* partiet kan ha börjat med andra uppdrag */ if (!k) S.upp.push(k = { id: S.nid++, typ: 'karavan', i: hem, slut: 0, kand: S.players.map(() => null), mal: S.cities.filter((c: any) => c.owner < 0).sort((a: any, b: any) => E.dist(hem, b.i) - E.dist(hem, a.i))[0].i, p: -1, h: null, sista: 0 }); k.i = hem; k.kand[p] = hem;
    if (n > 2) { const fri = (r: number) => E.NB[r].find((i: number) => E.cost(S, i) && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i)), u = S.upp.find((x: any) => x.typ === 'skurk' && !x.slut && S.armies.some((y: any) => y.i === x.i && y.vill) && fri(x.i) != null); if (!u) throw new Error('ingen skurk att värva'); H[2].i = fri(u.i); u.kand[p] = u.i; H[2].units = [{ t: 'riddare', n: 2 }]; }
    for (let x = 0; x < S.players.length; x++) E.vis(S, x).forEach((v: any, i: number) => { if (v) S.seen[x][i] = 1; }); P.d.l.bas = JSON.parse(JSON.stringify(S)); return { fynd: S.fynd, hem, namn: Q.heroes.map((h: any) => h.name), tredje: H[2] && E.hero(S, H[2].hero).name };
  },
  '/handel'(q) {
    const P = parti()!, S = P.d.l.S as any, E = Engine.motorFor(S) as any, p = Number(q.get('p') ?? 0), Q = S.players[p], hem = S.cities[p].i, k = S.kop;
    const fri = (r: number) => E.NB[r].find((i: number) => E.cost(S, i) && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i));
    Q.gold = 5000; while (E.heroes(S, p).length < 3) E.hire(S, p, hem); const H = E.heroes(S, p) as any[], stad = S.cities.find((c: any) => c.wild && c.owner !== p && c.i !== k.i && fri(c.i) != null && !E.NB[k.i].includes(c.i)); if (!stad) throw new Error('ingen stad med legoknektar');
    for (const a of H) a.path = []; H[0].i = fri(k.i); H[1].i = fri(stad.i); H[2].i = hem; for (const a of H.slice(0, 2)) a.units = [{ t: S.cities[p].can[0], n: 6 }]; k.sett[p] = [...k.varor]; Q.lego = { ...Q.lego, [S.cities.indexOf(stad)]: 0 };
    const mot = q.get('mot'); let andra = null; if (mot != null) { const r = Number(mot); S.players[r].gold = 5000; const a = E.heroes(S, r)[0]; a.i = fri(k.i); a.path = []; k.sett[r] = [...k.varor]; andra = a.id; }
    for (let x = 0; x < S.players.length; x++) E.vis(S, x).forEach((v: any, i: number) => { if (v) S.seen[x][i] = 1; }); P.d.l.bas = JSON.parse(JSON.stringify(S)); return { kop: k.i, varor: k.varor, lego: stad.i, vild: stad.wild, hem, a: H.map(a => a.id), rutor: H.map(a => a.i), andra };
  },
  '/andra'(_q, b) {
    const S = parti()!.d.l.S as any, p = b.p ?? 0, Q = S.players[p]; if (b.guld != null) Q.gold = b.guld; if (b.lager != null) { const c = S.cities.find((c: any) => c.i === b.stad); for (const t in c.stock) c.stock[t] = b.lager; }
    if (b.salt) S.kop.varor[S.kop.varor.indexOf(b.salt)] = null; if (b.vilda) for (const a of [...S.armies, ...parti()!.d.l.bas.armies]) if (a.owner === p && a.hero) a.units = [...a.units, { t: 'goblin', n: 5 }]; if (b.kopt != null) S.kop.kopt[p] = b.kopt; if (b.hyrd != null) Q.lego[S.cities.findIndex((c: any) => c.i === b.hyrd)] = S.turn; return {};
  },
  '/marschfynd'(q) {
    const P = parti()!, S = P.d.l.S as any, E = Engine.motorFor(S) as any, p = Number(q.get('p') ?? 0), F = Object.keys(E.FOREMAL).filter(f => !E.FOREMAL[f].odjur && !E.FOREMAL[f].led), a = E.heroes(S, p)[0], h = E.hero(S, a.hero), led = (i: number) => E.cost(S, i) && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i), bar = (f: string) => { S.gomda = S.gomda.filter((x: string) => x !== f); return f; };
    const i = [...S.map.keys()].find((i: number) => led(i) && E.dist(i, S.cities[p].i) > 2 && E.dist(i, S.cities[p].i) < 7 && E.NB[i].some((n: number) => led(n)))!, m = E.NB[i].find((n: number) => led(n))!; a.i = i; a.path = []; h.upp = null; h.fm = F.slice(0, 3).map(bar); S.fynd = [{ p, h: h.id, f: bar(F[4]) }];
    S.sites.push({ i: m, kind: 'chest', done: false, deep: true }); E.REGEL.fKista = 1; for (let x = 0; x < S.players.length; x++) E.vis(S, x).forEach((v: any, i: number) => { if (v) S.seen[x][i] = 1; }); P.d.l.bas = JSON.parse(JSON.stringify(S)); return { mal: { [i]: m }, a: a.id, h: h.id };
  },
  '/regler'(q) { const { l } = parti()!.d; for (const S of [l.S, l.bas] as any[]) { const K = (Engine.motorFor(S) as any).KARTA; S.karta = JSON.parse(JSON.stringify({ ...K, regler: { ...K.regler, mal: Number(q.get('mal')), bitar: Number(q.get('bitar')) } })); } return {}; },
  '/miljo'(q) { // delar av två kartor sätts ihop, så att alla fyra finns i samma parti: det gör inte servern själv. Kusten läggs vid största sjön
    const P = parti()!, { l } = P.d, S = l.S as any, E = Engine.motorFor(S) as any, p = Number(q.get('p') ?? 0), grannar = (i: number) => E.NB[i] as number[], land = (i: number) => S.map[i] !== 'w';
    const sjoar: number[][] = [], tagna = new Set<number>(); S.map.forEach((t: string, i: number) => { if (t !== 'w' || tagna.has(i)) return; const v = [i]; tagna.add(i); for (const x of v) for (const n of grannar(x)) if (!land(n) && !tagna.has(n)) { tagna.add(n); v.push(n); } sjoar.push(v); });
    const sjo = sjoar.sort((a, b) => b.length - a.length)[0], T: string[] = Array.from({ length: E.N }, (_, i) => { const c = i % E.W; return c < E.W / 3 ? 'a' : c < E.W * 2 / 3 ? 'g' : 'r'; }); for (const i of sjo) for (const n of [i, ...grannar(i)]) T[n] = 'k';
    l.miljo = T.join(''); const osedd = (i: number) => !S.seen[p][i], kvar = (t: string) => { const L = [...T.keys()].filter(i => T[i] === t && (t === 'k' ? !land(i) : land(i))), o = L.filter(osedd); return (o.length ? o : L).filter((_, k, a) => k === a.length >> 1); };
    return { val: 'agrk', rutor: ['a', 'g', 'r', 'k'].flatMap(kvar) };
  },
  '/se'(q) { const S = parti()!.d.l.S as any, p = Number(q.get('p') ?? 0), i = Number(q.get('i')), r = Number(q.get('r') ?? 3), E = Engine.motorFor(S) as any; for (const L of [S, parti()!.d.l.bas as any]) for (let n = 0; n < E.N; n++) if (E.dist(n, i) <= r) L.seen[p][n] = 1; return {}; },
  '/miljoer3'(q) { // de fem senaste miljöerna i samma parti, i remsor. Det gör inte servern själv. Flodvaden läggs vid den största sjön
    const P = parti()!, { l } = P.d, S = l.S as any, E = Engine.motorFor(S) as any, p = Number(q.get('p') ?? 0), ALLA = 'phbu', sjoar: number[][] = [], tagna = new Set<number>();
    S.map.forEach((t: string, i: number) => { if (t !== 'w' || tagna.has(i)) return; const v = [i]; tagna.add(i); for (const x of v) for (const n of E.NB[x]) if (S.map[n] === 'w' && !tagna.has(n)) { tagna.add(n); v.push(n); } sjoar.push(v); });
    const T = Array.from({ length: E.N }, (_, i) => ALLA[Math.floor((i % E.W) / E.W * 4)]); for (const i of sjoar.sort((a, b) => b.length - a.length)[0]) for (const n of [i, ...E.NB[i]]) T[n] = 'f';
    l.miljo = T.join(''); const mitt = (t: string) => { const o = [...T.keys()].filter(i => T[i] === t && !S.seen[p][i] && (t === 'f') === (S.map[i] === 'w')); return o.length ? [o[o.length >> 1]] : []; };
    return { hela: l.miljo, rutor: Object.fromEntries([...ALLA, 'f'].flatMap(t => mitt(t).map(i => [t, i]))) };
  },
  '/vakter'(q) { // gobliner som vakter i öken, träsk, grotta och på vanligt land nära hemmet, allt sett, och den första hjälten intill vakten i öknen
    const { l } = parti()!.d, S = l.S as any, B = l.bas as any, E = Engine.motorFor(l.S) as any, p = Number(q.get('p') ?? 0), h = E.heroes(S, p)[0], led = (i: number) => E.cost(S, i) && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i) && !S.upp.some((u: any) => !u.slut && (u.kvar ?? [u.i]).includes(i));
    // hjälten ställs där fyra vakter får plats inom två steg utan att stå intill varandra
    const runt = (i: number) => { const ut: number[] = []; for (const n of [...E.NB[i], ...[...S.map.keys()].filter((n: number) => E.dist(n, i) === 2)]) if (ut.length < 4 && led(n) && ut.every(x => E.dist(x, n) > 1)) ut.push(n); return ut; }, mitt = [...S.map.keys()].filter((i: number) => led(i) && runt(i).length === 4 && E.dist(i, h.i) < 10).sort((a: number, b: number) => E.dist(a, h.i) - E.dist(b, h.i))[0]!, L4 = runt(mitt), text = [...l.miljo], ut: { [t: string]: number } = {};
    for (const [k, t] of [...'otu.'].entries()) { const i = L4[k]!; ut[t] = i; for (const n of [i, ...E.NB[i].filter((n: number) => L4.every(x => x === i || E.dist(x, n) > 1))]) text[n] = t; const a = { id: S.nid++, owner: -1, i, units: [{ t: 'goblin', n: 12 }, { t: 'orch', n: 4 }], hero: 0, path: [] }; S.armies.push(a); B.armies.push(JSON.parse(JSON.stringify(a))); B.nid = S.nid; }
    // orm=1: odjuret Nidhugg står i öknen i stället för vakten där
    if (q.get('orm')) for (const L of [S, B]) { L.odjur = L.odjur.filter((x: string) => x !== 'nidhugg'); const a = L.armies.find((x: any) => x.i === ut.o && x.owner < 0); a.units = [{ t: 'orm', n: 1 }]; a.odjur = 'nidhugg'; L.upp.push({ id: a.id + 1000, typ: 'odjur', i: a.i, slut: 0, kand: L.players.map((_: unknown, k: number) => k === p ? a.i : null), namn: 'nidhugg', arme: a.id, hem: a.i, spar: [] }); }
    l.miljo = text.join(''); for (const L of [S, B]) { const a = L.armies.find((a: any) => a.id === h.id); a.i = mitt; a.path = []; a.units = q.get('stark') ? [{ t: 'riddare', n: 24 }, { t: 'bage', n: 30 }] : [{ t: 'svard', n: 18 }, { t: 'bage', n: 14 }]; for (let n = 0; n < E.N; n++) if (E.dist(n, mitt) <= 3) L.seen[p][n] = 1; } return { rutor: ut, hjalte: mitt };
  },
  '/visa3'(q) { const { l } = parti()!.d, p = Number(q.get('p') ?? 0), i = Number(q.get('i')), r = Number(q.get('r') ?? 3), E = Engine.motorFor(l.S) as any, sjo = new Set<number>(q.get('sjo') ? [i] : []); for (const x of sjo) if (l.S.map[x] === 'w') for (const y of E.NB[x]) sjo.add(y); for (const L of [l.S, l.bas] as any[]) for (let n = 0; n < L.map.length; n++) if (E.dist(n, i) <= r || sjo.has(n)) L.seen[p][n] = 1; return {}; },
  '/bar'() { const P = parti()!, S = P.d.l.S as any; const ut = S.players.map((q: any, p: number) => { const f = ['klinga', 'krona', 'brynja', 'stovlar'][p]; for (const h of q.heroes) h.fm = [f]; S.gomda = S.gomda.filter((x: string) => x !== f); return f; }); P.d.l.bas = JSON.parse(JSON.stringify(S)); return { ut }; }, // alla hjältar bär något
  '/robot'(q) { tyst = q.get('tyst') === '1'; return {}; },
  '/robotut'() { for (const x of rob) x.k?.ws.close(); return {}; },
  async '/robotin'() { for (const [p, x] of rob.entries()) await robotIn(x, p); return {}; },
  '/tider'(_q, b) { Object.assign(tider, b); return tider; },
  '/skicka'(_q, b) { const pa = [...(server!.hall as any).partier.values()][0]; pa.platser[b.p]?.klient?.send(b.m); return {}; },
  '/robotskicka'(_q, b) { rob[b.r ?? 0].k!.skicka(b.m as FranKlient); return {}; },
  '/lage'(q) {
    const P = parti(); if (!P) return { finns: false }; const p = Number(q.get('p') ?? 0), { d } = P, vy = vyFor((P as any).h, d.l, p); return { finns: true, fas: d.fas, paus: d.paus, tur: d.l.S.turn, val: d.val, strider: d.strider.map(x => ({ i: x.b.i, ao: x.b.ao, dp: x.b.dp, runda: x.b.round, done: x.b.done, missade: x.missade, av: x.av })), platser: d.platser.map(({ nyckelhash: _, ...x }) => x), rapport: d.rapporter[p], vy, win: d.l.S.win, logg, robotar: rob.map(x => x.r.antal) };
  },
};
await upp();
createServer((req, res) => {
  let t = ''; req.on('data', d => { t += d; }); req.on('end', () => { void (async () => {
    const u = new URL(req.url!, 'http://x'), f = vag[u.pathname]; let svar: unknown, kod = 200;
    try { svar = f ? await f(u.searchParams, t ? JSON.parse(t) : {}) : (kod = 404, { fel: 'finns inte' }); } catch (e) { kod = 500; svar = { fel: e instanceof Error ? e.stack : String(e) }; }
    res.writeHead(kod, { 'content-type': 'application/json' }); res.end(JSON.stringify(svar));
  })(); });
}).listen(PORT + 1, '127.0.0.1', () => console.log(`provserver på ${PORT}, styrs på ${PORT + 1}`));
const slut = () => { void ner().then(() => { rmSync(mapp, { recursive: true, force: true }); process.exit(0); }); }; process.on('SIGTERM', slut); process.on('SIGINT', slut);
