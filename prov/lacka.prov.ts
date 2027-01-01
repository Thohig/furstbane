// Läckprovet (PLAN.md avsnitt 13). Körs vid varje ändring av vyn, orderna eller motorn.
//   1 dolt ändrar inget   2 avslag   3 fälten   5 sök i råtexten       Punkt 4, inlagda läckor, är lackfel.prov.ts
// Miljö: PARTIER (förvalt alla uppställningar två gånger), FRO. Allt som avslöjar en läcka börjar med ordet LÄCKA.
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { Engine } from '../delat/motor.ts';
import type { Arme, Fynd, Hjalte, Karavan, Kistval, Motorstridshandelse, Odjursuppdrag, Parti, Plats, Platsval, Provuppdrag, Byuppdrag, Spejaruppdrag, Vilouppdrag, Skurkuppdrag, Stad, Strid, Stridsfalt, Vantande } from '../delat/motor.ts';
import { svaraOrder } from '../delat/order.ts';
import { HANDELSER, kollaUt } from '../delat/protokoll.ts';
import type { FranServer, Lage, Order } from '../delat/protokoll.ts';
import { egetFor, fragorFor, marschvy, rapportFor, rundvy, slutlage, stridsvy, vyFor } from '../delat/vy.ts';
import type { Hemligt, Partilage } from '../delat/vy.ts';
import { marscherat as marscheratLage } from '../delat/vy.ts';
import { efterStrid, foreStrid } from '../delat/segerrapport.ts';
import type { Seger } from '../delat/protokoll.ts';
import { andraDolt, andraEfterStrid, andraMarsch, andraStrid } from './dolt.ts';
import { kopia, oMed, nyckel, slumporder, spela, stall, tarning } from './spel.ts';
import { avslutaStrid, borjaTur, nyttParti } from '../server/lage.ts';
import { Slump } from '../server/slump.ts';

const M: Platsval = { typ: 'manniska' }, A: Platsval = { typ: 'ai' }, S_: Platsval = { typ: 'ai', niva: 'svar' }, L: Platsval = { typ: 'ai', niva: 'latt' };
const UPPSTALLNINGAR: Platsval[][] = [[S_, M], [M, A, M], [M, L, M, L], [M, M], [A, M, M], [A, M, M, M]];
const PARTIER = Number(process.env.PARTIER ?? 2 * UPPSTALLNINGAR.length), FRO = Number(process.env.FRO ?? 1);
const antal: { [vad: string]: number } = {};
const rakna = (vad: string, n = 1) => { antal[vad] = (antal[vad] ?? 0) + n; };
const lacka = (text: string): never => {
  if (process.env.SNABB) { console.log(`LÄCKA: ${text}`); process.exit(1); } // lackfel.prov.ts behöver bara den första
  throw new Error(`LÄCKA: ${text}`);
};

// ---- 3: motorns fält. S synligt, O omskrivet, D dolt. Ett nytt fält i motorn stoppar provet tills det står här, och tsc säger samma sak
type Tabell<T> = { [K in keyof Required<T>]: 'S' | 'O' | 'D' };
const PARTI = {
  v: 'S', turn: 'S', brott: 'S', karta: 'S', seed: 'O', rng: 'D', nid: 'D', log: 'D', logg: 'D', map: 'O', road: 'O', seen: 'O', win: 'O', hist: 'D', relic: 'D', patch: 'D', pmap: 'D',
  ask: 'O', cities: 'O', sites: 'O', armies: 'O', players: 'O',
  upp: 'O', fynd: 'O', gomda: 'D', lagda: 'D', odjur: 'D', uppTur: 'D', kop: 'O', gar: 'D',
  /** Ödets kort är lika för alla, men inte när nästa kommer */ odet: 'S', odda: 'S', odeTur: 'D', stjarna: 'S',
} satisfies Tabell<Parti>;
const STAD = { i: 'S', name: 'S', owner: 'S', cap: 'S', theme: 'S', inc: 'O', can: 'O', stock: 'O', prod: 'D', slots: 'D', /** bara genom handel.lego */ wild: 'O' } satisfies Tabell<Stad>;
const FYND = { i: 'S', kind: 'S', deep: 'S', name: 'S', grav: 'S', vakt: 'S', done: 'O', gold: 'D' } satisfies Tabell<Fynd>;
const ARME = { id: 'O', i: 'S', owner: 'S', units: 'S', hero: 'O', vill: 'S', odjur: 'S', val: 'O', kop: 'O', dig: 'O', path: 'O', mot: 'D', stop: 'D', dead: 'D', rykte: 'D' } satisfies Tabell<Arme>;
const HJALTE = { id: 'O', name: 'S', lvl: 'S', xp: 'O', bonus: 'O', back: 'O', by: 'O', klass: 'S', fm: 'O', upp: 'O', prov: 'O', lugn: 'O' } satisfies Tabell<Hjalte>;
const SPELARE = { fac: 'S', typ: 'S', gold: 'O', pieces: 'O', heroes: 'O', lego: 'O', vakt: 'O', plats: 'D', jord: 'D', /** bara genom karta.niva */ niva: 'O', /** bara den egna */ joker: 'O', tomt: 'D', stod: 'D' } satisfies Tabell<Parti['players'][number]>;
const FRAGA = { p: 'S', gold: 'S', lead: 'S', h: 'O' } satisfies Tabell<Kistval>;
const VANTANDE = { p: 'O', h: 'O', f: 'O' } satisfies Tabell<Vantande>;
/** bara genom uppdragFor och uppdragVal. i är den verkliga rutan, och spelaren får rutan i kand */
const UPPDRAG = {
  karavan: { id: 'O', typ: 'S', i: 'O', slut: 'D', kand: 'O', mal: 'S', p: 'O', h: 'O', sista: 'O' } satisfies Tabell<Karavan>,
  odjur: { id: 'O', typ: 'S', i: 'D', slut: 'D', kand: 'O', namn: 'S', arme: 'D', hem: 'D', spar: 'O' } satisfies Tabell<Odjursuppdrag>,
  skurk: { id: 'O', typ: 'S', i: 'O', slut: 'D', kand: 'O', namn: 'S' } satisfies Tabell<Skurkuppdrag>,
  prov: { id: 'O', typ: 'S', i: 'O', slut: 'D', kand: 'O', p: 'O', h: 'O', sista: 'O' } satisfies Tabell<Provuppdrag>,
  by: { id: 'O', typ: 'S', i: 'O', slut: 'D', kand: 'O', mal: 'S' } satisfies Tabell<Byuppdrag>,
  vila: { id: 'O', typ: 'S', i: 'O', slut: 'D', kand: 'O', mal: 'S', p: 'O', h: 'O', sista: 'O' } satisfies Tabell<Vilouppdrag>,
  /** rutor och kvar visas bara som vet, och bakhållet bara som fara för den som har en spanare intill */
  spejare: { id: 'O', typ: 'S', i: 'O', slut: 'D', kand: 'O', rutor: 'O', kvar: 'D', ratt: 'D', bakhall: 'D', vet: 'O' } satisfies Tabell<Spejaruppdrag>,
};
const STRID = {
  W: 'S', H: 'S', obs: 'O', round: 'S', done: 'S', broke: 'S', city: 'S', terr: 'S', where: 'S', i: 'S', ao: 'S', dp: 'S', vill: 'S', fac: 'S', hn: 'S', hero: 'S',
  mana: 'O', st: 'O', bon: 'O', odjur: 'S', hid: 'D', attIds: 'D', defIds: 'D', help: 'D', live: 'D', closed: 'D', bl: 'D', lugn: 'D', niva: 'D',
} satisfies Tabell<Strid>;
const TRUPP = {
  id: 'S', side: 'S', t: 'S', n: 'S', n0: 'S', hp: 'S', pos: 'S', bless: 'S', curse: 'S', stone: 'S', hold: 'S', root: 'S', guard: 'S', ini: 'D', ret: 'D',
} satisfies Tabell<Stridsfalt['st'][number]>;
const HANDELSE: { [k: string]: string } = { move: 'k id from path', hit: 'k id tid dmg kill left shot ret sub fl', heal: 'k id tid dmg left', spell: 'k s tid left dmg kill up tag' };
const okant = (vad: string, o: object, tabell: object) => { for (const k of Object.keys(o)) if (!Object.hasOwn(tabell, k)) lacka(`nytt fält i motorn, ta ställning i PLAN.md 5.3: ${vad}.${k}`); };
function motornsFalt(S: Parti): void {
  okant('läget', S, PARTI); S.cities.forEach(c => okant('stad', c, STAD)); S.sites.forEach(x => okant('plats', x, FYND)); S.armies.forEach(a => okant('armé', a, ARME));
  S.players.forEach(q => { okant('spelare', q, SPELARE); q.heroes.forEach(x => okant('hjälte', x, HJALTE)); }); S.ask?.forEach(q => okant('fråga', q, FRAGA));
  S.upp.forEach(q => okant(`uppdrag ${q.typ}`, q, UPPDRAG[q.typ])); S.fynd.forEach(x => okant('väntande fynd', x, VANTANDE));
}
function stridensFalt(b: Strid, ev: Motorstridshandelse[]): void {
  okant('strid', b, STRID); b.st.forEach(x => okant('trupp', x, TRUPP));
  for (const e of ev) for (const k of Object.keys(e)) if (!HANDELSE[e.k]?.split(' ').includes(k)) lacka(`okänt fält i stridshändelsen ${e.k}.${k}`);
}

// ---- 3 och 5: varje meddelande följer avtalet och har inget hemligt i sig
const DOLDA = new Set(['gar', 'sett', 'bl', 'rng', 'nid', 'log', 'logg', 'lottat', 'nyckel', 'hist', 'relic', 'patch', 'pmap', 'prod', 'slots', 'wild', 'gomda', 'lagda', 'uppTur', 'seen', 'mot', 'plats', 'ini', 'ret', 'attIds', 'defIds', 'help', 'live', 'closed', 'mal', 'minne', 'losen', 'stop', 'dead', 'hid', 'kand', 'hem', 'arme', 'sista', 'slut', 'tomt', 'stod']);
const ARID = new Set(['id', 'hero', 'a', 'h', 'eget', 'upp']);
function granska(m: FranServer, l: Partilage, k: number): string {
  const text = JSON.stringify(m), v = JSON.parse(text), fel = kollaUt(v), riktiga = new Set([...l.S.armies, ...l.S.players.flatMap(q => q.heroes), ...l.S.upp, ...l.bas.upp].map(x => x.id));
  if (fel) lacka(`meddelandet följer inte avtalet: ${fel}`);
  rakna('meddelanden'); if (m.t === 'vy') { rakna('vyer'); rakna('vybyte', text.length); antal.storstaVy = Math.max(antal.storstaVy ?? 0, text.length); }
  if (text.includes(nyckel(k).slice(0, 16))) lacka('partinyckeln');
  if (text.includes(`${l.S.seed}`)) lacka('motorns frö');
  if (m.t !== 'slut' && l.miljo.length && text.includes(l.miljo) && l.bas.seen.every(v => v.some((x, i) => !x && !(m.t === 'marsch' && m.V.includes(i))))) lacka('hela kartans miljö');
  const hm = new Slump(nyckel(k)); for (const e of ['miljo', 'miljo|lage', 'miljo|brus', 'karta', 'ai', `marsch|${l.S.turn}`, `marsch|${l.bas.turn + 1}`]) if (text.includes(`${hm.tal(e)}`)) lacka(`det hemliga talet ${e}`);
  if (m.t === 'slut') return text;
  const ga = (x: unknown, vag: string, strid: boolean): void => {
    if (typeof x !== 'object' || x === null) return;
    for (const [n, y] of Object.entries(x)) {
      if (!Array.isArray(x)) {
        // i en stridshändelse betyder ret motanfall
        // och mal i ett uppdrag är staden dit karavanen ska, som alla som ser den får veta
        if (DOLDA.has(n) && !(n === 'ret' && m.t === 'runda') && !(n === 'mal' && /\.upp\.\d+$/.test(vag)) && !((n === 'plats' || n === 'sista') && vag === 'vy.seger') && !(n === 'losen' && /^vy\.seger\.(hjaltar|fangar)\.\d+$/.test(vag))) lacka(`fältet ${vag}.${n}`);
        if (vag.endsWith('.uppval') && (riktiga.has(+n) || +n < 1e8)) lacka(`riktigt id i ${vag}`);
        if (!strid && ARID.has(n) && typeof y === 'number' && y !== 0 && (riktiga.has(y) || y < 1e8)) lacka(`riktigt id i ${vag}.${n}`);
      }
      ga(y, `${vag}.${n}`, strid || n === 'egna' || m.t === 'strid' || m.t === 'runda');
    }
  };
  ga(v, m.t, m.t === 'strid' || m.t === 'runda');
  return text;
}

const lage = (S: Parti): Lage => ({ fas: 'order', tur: S.turn, kvar: null, platser: [] });
const lika = (a: string, b: string, vad: string) => {
  rakna('jämförelser');
  if (a === b) return;
  let i = 0; while (a[i] === b[i]) i++;
  lacka(`${vad} ändrades av något dolt: …${a.slice(Math.max(0, i - 60), i + 40)}… mot …${b.slice(Math.max(0, i - 20), i + 40)}…`);
};
const manniskor = (S: Parti) => S.players.flatMap((q, p) => (q.typ === 'manniska' ? [p] : []));

/** vyn och det egna. Med ändrad osedd mark räknas inte skattkartans antal */
function vytext(h: Hemligt, l: Partilage, p: Plats, k: number, mark: boolean): string {
  const vy = vyFor(h, l, p); rakna('uppdrag i vyn', vy.upp.length); rakna('val i vyn', Object.keys(vy.uppval).length); rakna('fynd i vyn', vy.fynd.length);
  if (vy.skatt?.synliga.some(i => vy.sedd[i] !== '1')) lacka('skattkartan visar platser i osedd mark');
  if (/[^?.]/.test(vy.miljo)) rakna('vyer med miljö');
  const { kopman: km, lego, vakt } = vy.handel, varor = (marscheratLage(l) ? l.bas : l.S).kop?.varor ?? [], egna = l.S.armies.filter(a => a.kop && a.owner === p).length;
  if (km) rakna(km.varor ? 'varor i vyn' : 'osedda varor'); if (km?.varor?.some((f, i) => f && !varor[i])) rakna('såld sedan sist'); rakna('legostäder i vyn', lego.length); if (vakt !== null) rakna('vakt i vyn');
  rakna('beställningar i vyn', vy.armies.filter(a => a.kop).length); rakna('andras beställningar', l.S.armies.filter(a => a.kop).length - egna);
  const E = Engine.motorFor(l.S), vatten = (i: number) => vy.map[i] === 'w', sjo = (i: number) => { const v = new Set([i]); for (const x of v) for (const y of E.NB[x]) if (vatten(y)) v.add(y); return v.size; };
  if ([...vy.miljo].some((t, i) => 'kf'.includes(t) && ![i, ...E.NB[i]].some(j => vatten(j) && sjo(j) > 2))) lacka('kusten eller floden visar vatten som inte är sett');
  const t = granska({ t: 'vy', vy, rapport: [], seger: null, lage: lage(l.S) }, l, k);
  return mark && vy.skatt ? JSON.stringify({ ...vy, skatt: { ...vy.skatt, n: 0, synliga: [] } }) : t;
}

/** Sällsynta lägen som annars nästan aldrig kommer: kartbitar, guld, och fångna hjältar som någon har råd med. Svarar med det som ska läggas tillbaka */
function krydda(l: Partilage, r: ReturnType<typeof tarning>): () => void {
  if (l.S.turn % 3 !== 2) return () => {};
  const p = r.ta(manniskor(l.S)), q = r.hel(0, 1) ? p : r.hel(0, l.S.players.length - 1), by = (q + r.hel(1, l.S.players.length - 1)) % l.S.players.length, bitar = r.blanda([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, r.ta([1, 3, 8])), egna = l.S.players[p].pieces;
  for (const X of [l.S, l.bas]) {
    X.players[p].pieces = [...bitar]; X.players[p].gold += 600;
    const x = X.players[q].heroes.find(y => X.armies.some(a => a.hero === y.id));
    if (x && X.armies.filter(a => a.owner === q && a.hero).length > 1) { X.armies = X.armies.filter(a => a.hero !== x.id); x.back = 6; x.by = by; x.upp = null; for (const u of X.upp) if (u.typ === 'karavan' && u.h === x.id) u.slut = 1; X.players[q].gold = 1200; }
    const [a, b] = X.armies.filter(z => z.owner === p && z.hero); if (b) b.i = a.i; // två på samma ruta kan byta trupper
  }
  return () => { l.S.players[p].pieces = egna; }; // annars gräver någon fram reliken och partiet blir för kort
}

for (let nr = 0; nr < PARTIER; nr++) test(`parti ${nr + 1}: dolt ändrar inget, i vyn, svaren, marschen, striderna och rapporten`, () => {
  const k = FRO * 1000 + nr, platser = UPPSTALLNINGAR[nr % UPPSTALLNINGAR.length], r = tarning(k), h = new Slump(nyckel(k)); let aterstall = () => {};
  const rapporter: (Seger | null)[] = platser.map(() => null);
  const lagen = (l: Partilage) => {
    motornsFalt(l.S); motornsFalt(l.bas);
    for (const p of manniskor(l.S)) for (const mark of [false, true]) {
      const x = andraDolt(r, h, l, p, mark);
      lika(vytext(h, l, p, k, mark), vytext(h, x, p, k, mark), 'vyn');
      if (l.minneEfter || r() < .5) continue;
      // samma order i båda lägena, en efter en. Svaret, det egna och vyn ska följas åt
      const a = kopia(l);
      // den som följer en karavan är ovanlig, så uppdraget lämnas alltid sist
      const foljer = Engine.heroes(a.S, p).find(y => Engine.hero(a.S, y.hero)!.upp);
      for (let j = 0; j < (foljer ? 13 : 12); j++) {
        const o: Order = j === 12 ? { o: 'lamna-uppdrag', a: h.alias(p, foljer!.id) } : slumporder(r, vyFor(h, a, p, true), a.S.armies[0].id), sa = svaraOrder(h, a, p, oMed(a, o, j)), sx = svaraOrder(h, x, p, oMed(x, o, j));
        rakna(`${o.o} ${sa[0].t === 'eget' ? 'ja' : 'nej'}`);
        lika(sa.map(m => granska(m, a, k)).join(), sx.map(m => granska(m, x, k)).join(), `svaret på ${o.o}`);
      }
      lika(vytext(h, a, p, k, mark), vytext(h, x, p, k, mark), 'vyn efter orderna');
    }
  };
  const { l } = spela(k, platser, {
    borjan(l) {
      if (l.S.turn % 3 !== 2) for (const p of manniskor(l.S)) for (const vad of ['packning', 'uppdrag', 'kopman', 'lego'] as const) if (r() < .5 && stall(l, r, p, vad)) rakna(`ställd: ${vad}`);
      // att en människa följer en karavan är ovanligt: 6 av 1 100 turer. Den som står vid en får därför ofta uppdraget direkt
      if (r() < .5) for (const p of manniskor(l.S)) {
        const E = Engine.motorFor(l.S), a = E.heroes(l.S, p).find(y => !E.hero(l.S, y.hero)!.upp && l.S.upp.some(q => q.typ === 'karavan' && q.p < 0 && !q.slut && q.i === y.i)), q = a && l.S.upp.find(q => q.typ === 'karavan' && q.i === a.i && !q.slut);
        if (a && q?.typ === 'karavan') { Object.assign(q, { p, h: a.hero, sista: l.S.turn + E.REGEL.karTurer - 1 }); E.hero(l.S, a.hero)!.upp = q.id; borjaTur(l); rakna('ställd: följer karavan'); }
      }
      aterstall = krydda(l, r); if (r() < .3) lagen(l);
    },
    order: lagen,
    marsch(l, m) {
      for (const p of manniskor(l.S)) {
        const a = marschvy(h, l, m, p, 1000); rakna('strider i sikte', a.strider.length); for (const q of a.fragor) rakna(`frågor ${q.typ}`); rakna('in i sikte', a.steg.filter(s => s.from === s.to).length); rakna('ut ur sikte', a.steg.filter(s => s.to === null).length);
        const vet = new Set(m.V[p]), sedd = (i: number) => !!l.bas.seen[p][i] || vet.has(i); if ([...a.nytt.miljo].some((t, i) => (t === '?') === sedd(i) || (t !== '?' && t !== '.' && t !== l.miljo[i]))) lacka('miljön i marschen');
        for (const b of a.egna) if (!sedd(b.i)) lacka('en egen strid på en osedd ruta');
        const x = andraDolt(r, h, l, p, false, m.V[p]);
        lika(granska(a, l, k), granska(marschvy(h, x, andraMarsch(r, m, l.bas, p), p, 1000), l, k), 'marschen');
        lika(vytext(h, l, p, k, false), vytext(h, x, p, k, false), 'vyn under striderna');
        lika(JSON.stringify(rapportFor(l.S, p)), JSON.stringify(rapportFor(x.S, p)), 'rapporten');
      }
      aterstall();
    },
    runda(l, b, ev) {
      stridensFalt(b, ev ?? []);
      for (const p of [b.ao, b.dp]) if (p >= 0 && l.S.players[p].typ === 'manniska') {
        if (Object.keys(b.bon![b.ao === p ? 1 : 0]).length > 1) rakna('strid med föremål hos den andre');
        const x = andraStrid(r, b, p), m = (c: Strid): FranServer => (ev ? rundvy(c, ev, p) : { t: 'strid', strid: stridsvy(c, p), kvar: null, vantar: false });
        lika(granska(m(b), l, k), granska(m(x), l, k), 'striden');
        // datorns förslag för den egna sidan får inte heller röja något
        const s = b.ao === p ? 0 : 1; lika(JSON.stringify(Engine.aiBattle(b, s)), JSON.stringify(Engine.aiBattle(x, s)), 'förslaget i striden');
      }
    },
    // Segerrapporten: striderna avslutas en gång till på en kopia, och varje rapport räknas dessutom på ett läge där det spelaren inte vet är ändrat
    avslut(l, strider, ledda) {
      const S = kopia(l.S), B = kopia(strider);
      B.forEach((b, nr) => {
        const mina = ledda.flatMap((x, p) => (x === nr ? [p] : [])).map(p => {
          const y = andraStrid(r, b, p); if (b.ao === p) y.attIds = b.attIds; else y.defIds = b.defIds;
          const f = foreStrid(S, b, p), g = foreStrid(andraEfterStrid(r, S, p), y, p); lika(JSON.stringify(f), JSON.stringify(g), 'segerrapporten före'); return { p, f: kopia(f), g };
        }), n = S.log.length;
        avslutaStrid(h, S, b, nr);
        for (const { p, f, g } of mina) {
          const logg = S.log.slice(n), annan = logg.flatMap(x => (x.p === p ? [x] : [])).flatMap(x => (r() < .4 ? [{ p: (p + 1) % S.players.length, k: 'h.bit' as const, d: { n: 3, av: 8 }, i: 1 }, x] : [x]));
          annan.push({ p: (p + 1) % S.players.length, k: 'h.kista', d: { g: 77 }, i: 3 });
          rapporter[p] = efterStrid(f, S, p, logg); lika(JSON.stringify(rapporter[p]), JSON.stringify(efterStrid(g, andraEfterStrid(r, S, p), p, annan)), 'segerrapporten');
          rakna('segerrapporter'); rakna(`utfall ${f.seger.utfall}`); if (f.seger.fangar.length) rakna('fångar i segerrapporten');
          const jag = f.seger.part[f.seger.z]; if (!jag.jag || f.seger.part[1 - f.seger.z].jag || jag.rike !== S.players[p].fac || f.seger.ruta !== b.i) lacka('segerrapporten är någon annans');
        }
      });
    },
    skord(l, segrar) {
      segrar.forEach((s, p) => { lika(JSON.stringify(s), JSON.stringify(rapporter[p] ?? null), 'serverns segerrapport'); }); const slutade = [...segrar]; rapporter.fill(null);
      for (const p of manniskor(l.S)) {
        const rapport = rapportFor(l.S, p); rakna('rapportrader', rapport.length);
        if (rapport.length !== l.S.log.filter(x => x.p === p).length) lacka('motorn har en händelse som protokollet inte känner till');
        const x = andraDolt(r, h, l, p, false, [...l.S.map.keys()]);
        lika(JSON.stringify(rapport), JSON.stringify(rapportFor(x.S, p)), 'rapporten');
        if (l.S.win) granska({ t: 'slut', jag: p, S: slutlage(h, l.S, l.miljo), rapport, seger: slutade[p] }, l, k);
        else granska({ t: 'vy', vy: vyFor(h, l, p), rapport: [], seger: slutade[p], lage: lage(l.S) }, l, k);
        for (const q of fragorFor(h, l.S, p)) granska({ t: 'fraga', ...q.fraga, kvar: null }, l, k);
        granska({ t: 'eget', nr: 1, eget: egetFor(h, l, p) }, l, k);
      }
    },
  }, { langd: nr % 3 === 2 ? 'kort' : 'normal' });
  if (!l.S.win) throw new Error('partiet tog aldrig slut'); if (nr % 3 === 2) rakna('korta partier'); rakna('turer', l.S.turn);
});

test('valet vid en skurk och en marsch dit ingen väg finns: svaret säger inget om den dolda marken', () => {
  let antal = 0;
  for (let k = 0; k < 40 && antal < 5; k++) {
    const h = new Slump(nyckel(FRO * 1000 + 700 + k)), l = nyttParti(h, UPPSTALLNINGAR[0]), p = manniskor(l.S)[0], E = Engine.motorFor(l.S), r = tarning(k);
    if (!stall(l, r, p, 'uppdrag')) continue;
    const a = E.heroes(l.S, p).find(y => E.uppdragVal(l.S, y).some(x => x.val === 'trupper')); if (!a) continue;
    const q = l.S.upp.find(x => x.typ === 'skurk' && E.dist(x.i, a.i) === 1)!, mal = l.S.map.findIndex((_, i) => E.dist(i, a.i) === 2 && E.dist(i, q.i) > 1), x = kopia(l);
    if (mal < 0) continue;
    // hjälten ser inte marken runt sig. I det ena läget är det vatten, i det andra gräs
    for (const [y, t] of [[l, 'w'], [x, 'g']] as const) for (const X of [y.S, y.bas]) { X.seen[p].fill(0); for (const n of E.NB[a.i]) if (n !== q.i) { X.map[n] = t; X.road[n] = 0; } }
    antal++;
    for (const o of [{ o: 'uppdrag', a: h.alias(p, a.id), val: 'trupper' }, { o: 'marsch', a: h.alias(p, a.id), till: mal }] as Order[]) {
      const sa = svaraOrder(h, l, p, oMed(l, o)), sx = svaraOrder(h, x, p, oMed(x, o)); if (sa[0].t !== 'eget') throw new Error(`ordern godtogs inte: ${o.o}`);
      lika(JSON.stringify(sa), JSON.stringify(sx), `svaret på ${o.o} utan väg`);
    }
  }
  if (antal < 3) throw new Error('för få lägen'); rakna('val och marsch utan väg', antal);
});

test('motorns händelser är de i protokollet', () => {
  const kod = readFileSync(new URL('../motor/engine.ts', import.meta.url), 'utf8'), motorn = new Set([...kod.matchAll(/'(h\.[a-z.]+)'/g)].map(x => x[1]));
  if (motorn.size < 25) throw new Error('hittar inte händelserna i motorn');
  for (const k of motorn) if (!Object.hasOwn(HANDELSER, k)) lacka(`händelsen ${k} saknas i protokollet`);
  const vantar = Object.keys(HANDELSER).filter(k => !motorn.has(k));
  if (vantar.length) throw new Error(`protokollet har händelser som motorn saknar: ${vantar}`);
});

test('proven har nått det de ska', () => {
  if (PARTIER < UPPSTALLNINGAR.length) return;
  for (const o of ['marsch', 'stopp', 'grav', 'kop', 'ge', 'varva', 'losen', 'foremal', 'fynd', 'uppdrag', 'lamna-uppdrag', 'vakt', 'vara', 'angra-vara', 'hyra']) for (const s of ['ja', 'nej']) if (!antal[`${o} ${s}`]) throw new Error(`inget prov av ${o} ${s}`);
  for (const v of ['in i sikte', 'ut ur sikte', 'strider i sikte', 'frågor kista', 'frågor fynd', 'uppdrag i vyn', 'val i vyn', 'fynd i vyn', 'strid med föremål hos den andre', 'vyer med miljö', 'segerrapporter', 'utfall seger', 'utfall nederlag', 'fångar i segerrapporten', 'korta partier', 'varor i vyn', 'osedda varor', 'beställningar i vyn', 'legostäder i vyn', 'vakt i vyn', 'andras beställningar', 'såld sedan sist']) if (!antal[v]) throw new Error(`inget prov av ${v}`);
  const { vybyte, ...resten } = antal; console.log(`  vyn är ${(vybyte / antal.vyer / 1000).toFixed(1)} kB i snitt. ${JSON.stringify(resten)}`);
});
