// Den riktiga klienten (klient/koppling.js) mot den riktiga hallen och det riktiga partiet, med påhittad tid och ett nät som går sönder.
// Slingan är den i index.html, utan bilder. Människorna är långsamma, borta, laddar om, öppnar en flik till, lämnar, tappar nätet och startar om servern.
// Kraven: inget fel i loggen, partiet tar slut, klienten är aldrig efter servern i mer än en stund, och i orderfasen visar den serverns läge.
// Miljö: PARTIER (förvalt 6) och FRO. KOPPLING är en annan fil att prova, till exempel med ett inlagt fel. PRAT=1 skriver ut varje avbrott.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Engine } from '../delat/motor.ts';
import { arFranKlient } from '../delat/protokoll.ts';
import type { FranServer } from '../delat/protokoll.ts';
import { GRANSER, TIDER } from '../delat/tal.ts';
import { vyFor } from '../delat/vy.ts';
import { Tankeko } from '../server/klocka.ts';
import { Minneslager } from '../server/lager.ts';
import { nyFabrik } from '../server/parti.ts';
import type { Partimotor } from '../server/parti.ts';
import { Hall } from '../server/rum.ts';
import type { Klient } from '../server/rum.ts';
import type { Slump } from '../server/slump.ts';
import type { Klocka } from '../server/rum.ts';
import { vidKopen } from './bord.ts';
import { kopia, nyckel, tarning } from './spel.ts';
import { borjaTur } from '../server/lage.ts';

const FRO = Number(process.env.FRO ?? 1), PARTIER = Number(process.env.PARTIER ?? 6), prat = process.env.PRAT ? console.log : () => {};
const kalla = readFileSync(process.env.KOPPLING ?? ['../klient/koppling.js', '../spel/koppling.js', '../../klient-del/bygge/flerspel-ihop/klient/koppling.js'].map(f => new URL(f, import.meta.url)).find(f => existsSync(f.pathname))!, 'utf8'), antal: { [vad: string]: number } = {};
const rakna = (vad: string) => { antal[vad] = (antal[vad] ?? 0) + 1; };
/** Som Provklocka, men löften hinner bli klara mellan två händelser, precis som i en webbläsare */
class Stegklocka implements Klocka {
  private t = 0; private n = 0; private vantar: { nar: number; n: number; f: () => void }[] = [];
  nu = () => this.t;
  om = (ms: number, f: () => void) => {
    const v = { nar: this.t + ms, n: this.n++, f }; let a = 0, b = this.vantar.length;
    while (a < b) { const m = (a + b) >> 1; if (this.vantar[m].nar <= v.nar) a = m + 1; else b = m; }
    this.vantar.splice(a, 0, v); return () => { const i = this.vantar.indexOf(v); if (i >= 0) this.vantar.splice(i, 1); };
  };
  async ga(ms: number): Promise<void> {
    const mal = this.t + ms;
    while (this.vantar.length && this.vantar[0].nar <= mal) { const x = this.vantar.shift()!; this.t = Math.max(this.t, x.nar); x.f(); await new Promise<void>(r => { setImmediate(r); }); }
    this.t = mal;
  }
}

/** Nätet mellan en flik och hallen. Fördröjningen är densamma åt båda håll, och ordningen bevaras som i TCP */
class Trad {
  readyState = 0; onopen: any = null; onmessage: any = null; onclose: any = null; onerror: any = null;
  stum = false; hel = true; hej = false; klient: Klient; v: Varld;
  constructor(v: Varld, ms: number) {
    this.v = v; this.ms = ms;
    this.klient = { ip: `10.0.0.${v.nasta++}`, namn: [0, 0], send: (m: FranServer) => { if (!this.hel) return; const t = JSON.stringify(m); this.fram(() => { this.onmessage?.({ data: t }); }); if (m.t === 'hejda') this.bryt(); } };
    v.tradar.add(this); this.fram(() => { if (v.nere) return this.bryt(); this.readyState = 1; this.onopen?.(); });
  }
  private ms: number;
  private fram(f: () => void): void { this.v.klocka.om(this.ms, () => { if (!this.stum) f(); }); }
  send(t: string): void {
    this.fram(() => {
      if (!this.hel) return; const m = JSON.parse(t); if (!arFranKlient(m)) { this.v.fel.push(`klienten skickade fel form: ${t}`); return; }
      if (m.t === 'hej') { this.hej = true; this.v.hall.hej(this.klient, m.nyckel); } else { assert(this.hej); this.v.hall.ta(this.klient, m); }
    });
  }
  /** klienten stänger, eller förbindelsen dör och båda sidor får veta det */
  close(): void { this.bryt(); }
  bryt(): void { if (!this.hel) return; this.hel = false; this.v.tradar.delete(this); this.v.klocka.om(this.ms, () => { this.readyState = 3; this.onclose?.(); }); this.v.klocka.om(0, () => this.v.hall.bort(this.klient)); }
}

class Varld {
  klocka = new Stegklocka(); tradar = new Set<Trad>(); nasta = 1; nere = false; fel: string[] = []; hall!: Hall; fabrik!: ReturnType<typeof nyFabrik>; lager = new Minneslager(); k: number;
  constructor(k: number) { this.k = k; this.starta(); }
  starta(): void {
    const logg = (t: string) => { this.fel.push(t); }, u = { klocka: this.klocka, tider: TIDER, granser: GRANSER, logg };
    this.fabrik = nyFabrik({ ...u, lager: this.lager, nyckel: () => nyckel(this.k), datum: () => 1_800_000_000_000 + this.klocka.nu() }); this.hall = new Hall({ ...u, fabrik: this.fabrik });
  }
  get parti(): Partimotor | undefined { return [...this.fabrik.partier.values()][0]; }
}
const lagfil = (v: Varld) => [...v.lager.filer][0];

/** En flik med koppling.js i. Klockan är världens */
function flik(v: Varld, ms: number, nyckelIn?: string, lagrat = new Map<string, string>()) {
  const w: any = { Engine, Sprak: { rensa: (x: unknown) => x } }, s = { getItem: (k: string) => lagrat.get(k) ?? null, setItem: (k: string, x: string) => { lagrat.set(k, x); }, removeItem: (k: string) => { lagrat.delete(k); } };
  let nr = 0; const av = new Map<number, () => void>();
  const om = (f: () => void, t = 0) => { const n = ++nr; av.set(n, v.klocka.om(Math.max(1, t), () => { av.delete(n); f(); })); return n; }, bort = (n: number) => { av.get(n)?.(); av.delete(n); };
  const varje = (f: () => void, t: number) => { const n = ++nr, g = () => { av.set(n, v.klocka.om(t, () => { g(); f(); })); }; g(); return n; };
  new Function('window', 'performance', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'localStorage', 'sessionStorage', 'location', 'module', kalla)(w, { now: v.klocka.nu }, om, bort, varje, bort, s, s, { reload() {} }, undefined);
  w.Koppling.adress = 'ws://prov'; let trad!: Trad;
  const K = w.Koppling.server({ nyckel: nyckelIn, koppla: () => (trad = new Trad(v, ms)) });
  return { K, get trad() { return trad; }, get nyckel(): string { return w.Koppling.plats()?.nyckel ?? nyckelIn; }, vila: (t: number) => new Promise<void>(r => { om(r, t); }), stang() { K.stang(); for (const f of av.values()) f(); av.clear(); } };
}
type Flik = ReturnType<typeof flik>;

/** Spelaren bakom flikarna. sen: hur långsam den är */
class Spelare {
  /** den första ordern är att hyra legoknektar, i stället för att vänta på att det råkar ske. Se spela */
  hyrForst = false;
  flik: Flik; r; v: Varld; p = -1; sen: number; slut: any = null; varv = 0; steg = 'start'; borta = false;
  constructor(v: Varld, fro: number, ms: number) { this.v = v; this.r = tarning(fro); this.sen = this.r.ta([500, 3000, 15000]); this.flik = flik(v, ms); }
  oppna(ms: number, stangGamla: boolean): void { const n = this.flik.nyckel, g = this.flik; if (stangGamla) g.stang(); this.flik = flik(this.v, ms, n); this.slinga(); }
  slinga(): void { const n = ++this.varv, { flik: f } = this; void this.kor(f, () => n === this.varv && this.flik === f).catch(e => { this.v.fel.push(`klienten: ${e instanceof Error ? e.stack : e}`); }); }
  private async kor(f: Flik, min: () => boolean): Promise<void> {
    const { K } = f, { r } = this, tank = () => f.vila(1 + r() * this.sen); this.steg = 'ansluter'; await K.redo; this.p = K.jag;
    K.pa('ny', () => { if (min()) void this.order(f, min); }); void this.order(f, min);
    while (min()) {
      this.steg = 'marsch'; const m = await K.marsch(); if (!min()) return;
      if (!m.hopp) {
        if (!m.direkt) await f.vila(2900);
        const fraga = async (bara?: boolean) => { this.steg = bara ? 'frågor före' : 'frågor'; const L = await K.fragor(bara); for (const q of L) { if (!K.finns(q)) continue; if (this.borta) await f.vila(30000); else await tank(); if (r() < .1) rakna('obesvarad fråga'); await K.svara(q, r() < .1 ? null : q.typ === 'kista' ? r.ta(['guld', 'folk']) : r.ta(q.val)); rakna('frågor'); } return L.length; };
        while (await fraga(true)) if (!min()) return;
        let val = null; if (K.val) { rakna('val'); await tank(); if (K.val) val = r() < .15 ? null : (r.ta(K.val.L) as any).i; } else val = m.egna[0]?.i ?? null;
        this.steg = 'valj'; const b = await K.valj(val); if (!min()) return;
        if (b) {
          rakna('strider'); let auto = false;
          while (!b.done && min()) {
            this.steg = `runda ${b.round}`; if (!b.styr && !auto && r() < .5) K.har(true); if (b.styr && !auto) { if (this.borta) { rakna('borta i strid'); for (let t = 0; t < 70 && min() && !K.finnsRunda(b.i) && !K.bradskar; t++) await f.vila(1000); } else await tank(); if (!K.finnsRunda(b.i)) { if (r() < .05) { auto = true; K.auto(b.i); } else { const o = Object.fromEntries(b.st.filter((x: any) => x.side === b.sida && x.n > 0 && r() < .5).map((x: any) => [x.id, { target: (r.ta(b.st.filter((y: any) => y.side !== b.sida)) as any).id }])); K.runda(b.i, o, null); } } }
            const x = await K.nastaRunda(b.i); if (x.borta) { rakna('striden borta'); break; } if (x.styr) { rakna('striden tillbaka'); continue; } Object.assign(b, x.strid); await f.vila(1500);
          }
          if (min()) await f.vila(2000);
        }
        while (await fraga()) if (!min()) return;
      }
      this.steg = 'tur'; const ny = await K.tur(); if (!min()) return; if (ny.slut) { this.slut = ny.slut; this.steg = 'slut'; return; } rakna('turer i klienten'); void this.order(f, min);
    }
  }
  private async order(f: Flik, min: () => boolean): Promise<void> {
    const { K } = f, { r } = this, tur = K.S.turn, ok = () => min() && K.far() && K.S.turn === tur; await f.vila(1 + r() * this.sen); if (!ok() || this.borta) return; K.har(); const E = K.E;
    // köpen läses med motorns funktioner ur klientens läge. Det de säger går ska servern godta
    const kop = async (o: any) => { const x = await K.order(o); rakna(x.ok ? o.o : `${o.o} ${x.kod}`); return x.ok; };
    // vyn med de vilda trupperna kommer först när förbindelsen är tillbaka. Turen tar inte slut under tiden, för spelaren är inte klar
    while (this.hyrForst && ok()) {
      const l = K.nat.lage === 'pa' ? E.heroes(K.S, K.jag).flatMap((a: any) => E.legoFor(K.S, a).filter((x: any) => x.max > 0).map((x: any) => ({ o: 'hyra', a: a.id, i: x.i, n: 1 })))[0] : null;
      if (l && await kop(l)) this.hyrForst = false; else await f.vila(100);
    }
    if (!ok()) return; const S = K.S;
    for (const c of S.cities.filter((x: any) => x.owner === K.jag)) { const x = r() < .5 && E.vaktFor(S, K.jag, c.i)?.rader.find((y: any) => y.max > 0); if (x && ok()) { await kop({ o: 'vakt', i: c.i, slag: x.t, n: r.hel(1, x.max) }); break; } }
    for (const a of E.heroes(S, K.jag)) {
      if (!ok()) return; const f = S.kop?.sett[K.jag]?.find((x: any) => x && E.kopHinder(S, a, x) === null); if (f && await kop({ o: 'vara', a: a.id, f }) && r() < .3 && ok()) await kop({ o: 'angra-vara', a: a.id });
      if (!ok()) return; const l = E.legoFor(S, E.heroes(S, K.jag).find((x: any) => x.id === a.id) ?? a).find((x: any) => x.max > 0); if (l) await kop({ o: 'hyra', a: a.id, i: l.i, n: r.hel(1, l.max) });
      if (!ok()) return; const c = S.cities.find((x: any) => x.i === a.i && x.owner === K.jag);
      if (c) for (const t of [...c.can].reverse()) { const n = E.buyMax(S, a, t); if (n > 0) { const x = await K.order({ o: 'kop', a: a.id, slag: t, n }); rakna(x.ok ? 'köp' : `köp ${x.kod}`); break; } }
      if (!ok()) return; const mal = [...S.cities.filter((x: any) => x.owner !== K.jag), ...S.sites, ...S.armies.filter((x: any) => x.owner !== K.jag)].map((x: any) => x.i).filter((i: number) => i !== a.i).sort((x: number, y: number) => E.dist(a.i, x) - E.dist(a.i, y));
      if (mal.length) { const x = await K.order({ o: 'marsch', a: a.id, till: mal[r.hel(0, Math.min(2, mal.length - 1))] }); rakna(x.ok ? 'marscher' : `marsch ${x.kod}`); }
    }
    if (ok() && r() < .3 && S.players[K.jag].heroes.length < E.MAXH) await K.order({ o: 'varva', i: S.cities.find((x: any) => x.owner === K.jag)?.i ?? 0 });
    if (!ok()) return; K.klar(true); if (r() < .2) { await f.vila(200); if (min() && K.kanAngra) { rakna('ångrat'); K.klar(false); await f.vila(500); if (ok()) K.klar(true); } }
  }
}

/** varje slags händelse sker en gång innan slumpen tar över, så att inget slag saknas av en slump */
const kvar = ['bryt', 'stum', 'omladdning', 'flik', 'borta', 'lamna', 'alla', 'nere', 'omstart'];
/** ensam: ett parti mot datorn. Då går aldrig någon klocka, och datorn tar aldrig över */
async function spela(fro: number, ensam = false): Promise<void> {
  const r = tarning(fro), v = new Varld(fro), n = ensam ? 1 : r.ta([2, 2, 3]), dator = r() < .25 ? 1 : 0, ms = () => r.ta([5, 40, 300]), alla: Spelare[] = [];
  const ga = (t: number) => v.klocka.ga(t);
  for (let k = 0; k < n; k++) alla.push(new Spelare(v, fro * 100 + k, ms())); for (const s of alla) s.slinga(); await ga(2000);
  if (ensam) { alla[0].flik.K.sag({ t: 'mot-datorn', antal: 2 + fro % 3, langd: r.ta(['normal', 'kort']), niva: 'normal', rike: fro % 4 }); }
  else { alla[0].flik.K.sag({ t: 'skapa', antal: n + dator, tomma: 'ai', langd: 'normal', niva: 'normal', rike: null }); await ga(1500); const { id } = v.hall.lista()[0];
    for (const s of alla.slice(1)) { s.flik.K.sag({ t: 'ga-in', id }); await ga(700); } if (dator) alla[0].flik.K.sag({ t: 'starta' }); }
  for (let t = 0; t < 17000 && !v.parti; t += 50) await ga(50); assert(v.parti, 'partiet startade'); if (ensam) assert.deepEqual(v.hall.lista(), []);
  // hjältarna börjar vid köpen, och klienterna läser om vyn. Direkt när partiet finns: väntade provet hann snabba spelare ibland ur orderfasen, och då blev det inga köp
  if (fro % 2) { const { l, fas } = v.parti.d; assert(l.S.turn === 1 && fas === 'order'); vidKopen(l.S, [...Array(n).keys()], fro % 4 === 1 ? 'kopman' : 'lego'); alla[0].hyrForst = fro % 4 === 3; borjaTur(l); for (const s of alla) s.flik.trad.bryt(); await ga(3000); }
  const efter = new Map<Spelare, number>(); let gammal = 0, sistTur = 0;
  const handelser: { [namn: string]: (s: Spelare) => Promise<void> | void } = {
    bryt: s => { s.flik.trad.bryt(); },
    stum: s => { s.flik.trad.stum = true; },
    omladdning: s => { s.oppna(ms(), true); },
    flik: s => { s.oppna(ms(), false); }, // den gamla fliken ligger kvar och får hejda
    borta: async s => { s.borta = true; await ga(r.hel(30, 200) * 1000); s.borta = false; s.flik.K.har(true); },
    lamna: async s => { s.flik.K.sag({ t: 'lamna' }); await ga(r.hel(1, 60) * 1000); s.oppna(ms(), true); await ga(3000); s.flik.K.har(true); },
    alla: async () => { for (const s of alla) s.flik.stang(); await ga(r.hel(1, 90) * 1000); for (const s of alla) s.oppna(ms(), true); },
    nere: async () => { v.nere = true; for (const t of [...v.tradar]) t.bryt(); await ga(r.hel(1, 40) * 1000); v.nere = false; },
    async omstart() {
      v.nere = true; const ordnat = r() < .5; if (ordnat) await v.hall.stang(); else for (const t of [...v.tradar]) t.bryt(); const gamla = v.parti!; const fil = lagfil(v); if (!ordnat) (gamla as any).stanna(); await ga(r.hel(500, 20000)); v.starta();
      const d = JSON.parse(fil && v.lager.filer.get(fil[0])!); v.hall.aterta(d.id, d.platser, u => { const f = v.fabrik as any; return aterskapa(v, f, d, u); }); v.nere = false;
    },
  };
  const namn = Object.keys(handelser); assert(kvar.every(x => namn.includes(x)), 'listan över händelser är gammal'); let nasta = v.klocka.nu() + 5000, varv = 0;
  while (alla.some(s => !s.slut)) {
    await ga(1000); assert(++varv < 40000, `partiet tog aldrig slut: ${lagetext(v, alla)}`); assert.deepEqual(v.fel, [], `frö ${fro}`);
    if (ensam && v.parti) { const { d } = v.parti; assert(!d.platser[0].taget && !d.tidUte && !d.tak && d.platser[0].missade === 0 && d.strider.every(x => x.missade.every(m => m === 0)), 'datorn tog över i ett parti mot datorn'); assert(alla[0].flik.K.lage.frist === null, 'en klocka går i ett parti mot datorn'); }
    // inget avbrott förrän legoknektarna är hyrda, högst två turer
    const P = v.parti; if (!P) { assert(alla.every(s => s.slut || s.steg === 'ansluter')); break; }
    if (P.d.fas !== 'slut' && v.klocka.nu() >= nasta && !(alla[0].hyrForst && P.d.l.S.turn < 3)) { const h = kvar.length ? kvar.splice(r.hel(0, kvar.length - 1), 1)[0] : r.ta(namn), s = r.ta(alla); prat(fro, v.klocka.nu() / 1000 | 0, P.d.l.S.turn, P.d.fas, h, s.p); rakna(h); await handelser[h](s); efter.clear(); /* händelsen kan ha tagit flera minuter, och då är det en ny eftersläpning */ nasta = v.klocka.nu() + r.hel(1, 90) * 1000; }
    const { d } = v.parti ?? P; if (d.l.S.turn !== sistTur || d.paus) { sistTur = d.l.S.turn; gammal = v.klocka.nu(); } assert(v.klocka.nu() - gammal < 900_000, `partiet står still: ${lagetext(v, alla)}`);
    for (const s of alla) {
      const { K } = s.flik; if (K.nat.lage === 'stilla' || K.nat.lage === 'annanflik') { K.igen(true); continue; } if (K.nat.lage !== 'pa' || s.slut) { efter.delete(s); continue; }
      if (d.paus || K.jagLage.taget) K.har(true);
      const ratt = d.fas === 'slut' ? false : K.S.turn === d.l.S.turn; if (ratt) efter.delete(s); else { const t = efter.get(s) ?? v.klocka.nu(); efter.set(s, t); assert(v.klocka.nu() - t < 90_000, `klienten ${s.p} är efter: ${lagetext(v, alla)}`); }
      if (ratt && d.fas === 'order' && !d.paus && K.far() && !s.flik.trad.stum) {
        await ga(700); const D = v.parti?.d; if (!D || D.fas !== 'order' || D.l.S.turn !== K.S.turn || !K.far() || K.nat.lage !== 'pa' || s.flik.trad.stum) continue;
        const vy = kopia(vyFor((v.parti as unknown as { h: Slump }).h, D.l, s.p)); if ((s.flik.trad as any).ms > 300) continue;
        const syn = (x: any) => JSON.stringify({ g: x.players[s.p].gold, h: x.players[s.p].heroes, a: x.armies.map((a: any) => [a.id, a.i, a.owner, a.units, a.hero, a.dig, a.val, a.kop]), c: x.cities.map(({ wild: _, ...c }: any) => c), u: x.upp, f: x.fynd, v: x.uppval, s: x.sites.map((q: any) => q.i), sk: x.skatt, kop: x.handel ?? Engine.guldvy(x, s.p), m: [...x.map].join('') });
        // en rad order efter varandra ger alltid någon som är på väg, så skillnaden får några sekunder på sig att försvinna
        for (let n = 0, x: any = vy; syn(K.S) !== syn(x); n++) {
          await ga(700); const D2 = v.parti?.d; if (!D2 || D2.fas !== 'order' || D2.l.S.turn !== K.S.turn || !K.far() || K.nat.lage !== 'pa' || s.flik.trad.stum) break;
          x = kopia(vyFor((v.parti as unknown as { h: Slump }).h, D2.l, s.p)); if (n === 9) assert.equal(syn(K.S), syn(x), `klienten ${s.p} visar fel läge, frö ${fro}`);
        }
        rakna('jämförda lägen');
      }
    }
  }
  assert(!alla[0].hyrForst, 'den första spelaren kunde inte hyra legoknektar');
  assert.deepEqual(v.fel, []); for (const s of alla) { s.flik.stang(); } rakna('partier');
}
function aterskapa(v: Varld, f: any, d: any, u: any) { const { Partimotor: M } = partimodul; const g = v.lager, om = { klocka: v.klocka, tider: TIDER, granser: GRANSER, logg: (t: string) => { v.fel.push(t); }, lager: g, ko: new Tankeko(v.klocka), datum: () => 1_800_000_000_000 + v.klocka.nu() }; const p = new M(om as any, { ut: (q, m) => u.ut(q, m), klar: () => { f.partier.delete(d.id); u.klar(); } }, d, false); f.partier.set(d.id, p); return p; }
const lagetext = (v: Varld, alla: Spelare[]) => { const d = v.parti?.d; return JSON.stringify({ tur: d?.l.S.turn, fas: d?.fas, paus: d?.paus, val: d?.val, platser: d?.platser.map(x => [x.taget, x.klar, x.missade]), strider: d?.strider.map(x => [x.b.i, x.b.round, x.b.done, x.kan, x.av, x.givet]), alla: alla.map(s => [s.p, s.steg, s.flik.K.S.turn, s.flik.K.nat.lage, s.flik.K.lage?.fas]) }); };
const partimodul = await import('../server/parti.ts');

for (let k = 0; k < PARTIER; k++) test(`parti med frö ${FRO * 1000 + k}`, () => spela(FRO * 1000 + k));
for (let k = 0; k < PARTIER; k++) test(`parti mot datorn med frö ${FRO * 1000 + 500 + k}`, () => spela(FRO * 1000 + 500 + k, true));
/** motorn är ett löfte, och förbindelsen öppnas efter det */
const vila = async (v: Varld) => { await new Promise<void>(r => { setImmediate(r); }); await v.klocka.ga(500); };
/** en flik i ett nytt parti mot datorn. lagrat är webbläsarens minne, som finns kvar när sidan laddas om */
async function ensam(v: Varld, lagrat = new Map<string, string>()): Promise<Flik> {
  const f = flik(v, 20, undefined, lagrat); f.K.pa('anslutning', (n: any) => { if (n.lage === 'pa' && !f.K.parti) f.K.sag({ t: 'mot-datorn', antal: 2, langd: 'normal', niva: 'normal', rike: 1 }); }); await vila(v); assert.equal(f.K.ensam, true, JSON.stringify([f.K.nat, f.K.parti, v.fel])); return f;
}
test('nätet tystnar utan att förbindelsen bryts: besked efter några sekunder, ny förbindelse strax därefter, och inget beslut går förlorat', async () => {
  const v = new Varld(7), f = await ensam(v), { K } = f; await v.klocka.ga(60_000); assert.deepEqual([K.nat.lage, K.nat.trog], ['pa', false], 'utan order är tystnad inget fel');
  f.trad.stum = true; K.klar(true); await v.klocka.ga(3000); assert.equal(K.nat.trog, false); await v.klocka.ga(2500); assert.deepEqual([K.nat.lage, K.nat.trog], ['pa', true]);
  await v.klocka.ga(8500); assert.equal(K.nat.trog, false); await v.klocka.ga(3000); assert.equal(K.nat.lage, 'pa'); assert.equal(v.parti!.d.l.S.turn > 1 || v.parti!.d.fas !== 'order', true, 'Klar skickades igen');
  f.stang(); assert.deepEqual(v.fel.filter(x => !/sparas inte/.test(x)), []);
});
test('segerskärmen mot datorn kommer tillbaka efter en omladdad sida tills spelaren har stängt den, och ett slutat parti känns igen', async () => {
  const v = new Varld(8), minne = new Map<string, string>(), f = await ensam(v, minne), d = v.parti!.d; d.seger = [{ bit: null } as any, null]; f.stang(); await v.klocka.ga(100);
  const g = flik(v, 20, undefined, minne); await vila(v); assert(g.K.tagSeger()); assert.equal(g.K.tagSeger(), null); g.stang(); await v.klocka.ga(100);
  const h = flik(v, 20, undefined, minne); await vila(v); assert(h.K.tagSeger(), 'inte stängd än'); h.K.segerSedd()(); h.stang(); await v.klocka.ga(100);
  const i = flik(v, 20, undefined, minne); await vila(v); assert.equal(i.K.tagSeger(), null); i.stang(); await v.klocka.ga(100);
  const j = JSON.parse(minne.get('furstbane-plats')!); assert.equal(j.ensam, true); assert.equal(j.slut, undefined);
  d.fas = 'slut'; d.l.S.win = { p: 0, how: 'cities' } as any; const l = flik(v, 20, undefined, minne); await vila(v); assert(JSON.parse(minne.get('furstbane-plats')!).slut > 0); l.stang();
});
test('proven nådde det de skulle', () => { console.log(JSON.stringify(antal)); if (PARTIER >= 6) for (const x of ['strider', 'turer i klienten', 'jämförda lägen', 'marscher', 'köp', 'vakt', 'vara', 'hyra', 'omladdning', 'omstart']) assert(antal[x], `${x} kom aldrig`); });
