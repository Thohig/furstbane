// Ett bord för prov av partiet: det riktiga partiet, en påhittad klocka och en klient per människa, utan hall och nät.
// Uppgifterna är bestämda i förväg, så att samma prov alltid ger samma parti. Klarar omstart, med och utan ordnad stängning.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Engine } from '../delat/motor.ts';
import type { Arme, Parti, Plats, Ruta } from '../delat/motor.ts';
import { kollaIn } from '../delat/protokoll.ts';
import type { FranServer, Langd, Niva, Order } from '../delat/protokoll.ts';
import { GRANSER, TIDER } from '../delat/tal.ts';
import type { Granser } from '../delat/tal.ts';
import { borjaTur } from '../server/lage.ts';
import { Minneslager } from '../server/lager.ts';
import type { Lager } from '../server/lager.ts';
import { nyFabrik } from '../server/parti.ts';
import type { Partimotor } from '../server/parti.ts';
import type { Partiplats, TillParti, Utgang } from '../server/rum.ts';
import { Slump } from '../server/slump.ts';
import { Provklient, Provklocka } from './hjalp.ts';
import { Robot } from './robot.ts';
import type { Robotval } from './robot.ts';
import { kopia, nyckel, tarning } from './spel.ts';

export const text = (x: unknown): string => JSON.stringify(x);
export class Provspelare extends Provklient {
  robot: Robot | null = null;
  send(m: FranServer): void { super.send(m); this.robot?.ta(kopia(m)); }
  /** sorterna som har kommit sedan sist */
  nya(): string { const t = this.alla.map(m => m.t).join(' '); this.alla = []; return t; }
}
export interface Bordval { k?: number; robotar?: Robotval; mapp?: string; /** serverns version i händelseloggen, som skrivs i mappen */ kod?: string; lager?: Lager; granser?: Partial<Granser>; andra?(S: Parti, E: typeof Engine): void; id?: string; langd?: Langd; niva?: Niva; /** Ödets kort. Utan val har partier med jämnt k dem */ odet?: boolean }

export class Bord {
  klocka = new Provklocka();
  parti!: Partimotor;
  /** en per plats, även datorernas */
  spelare: Provspelare[];
  anslutna = new Set<Plats>();
  logg: string[] = [];
  glomt = false;
  /** ett meddelande som inte följde avtalet. Partiet fångar felet, så provet måste titta */
  private fel: string | null = null;
  private kolla(): this { assert(!this.fel, this.fel ?? ''); return this; }
  /** klockslaget när klockan är noll */
  datum = 1_800_000_000_000;
  fabrik: ReturnType<typeof nyFabrik>;
  readonly h: Slump;
  readonly id: string;
  private val: Bordval; private lager: Lager | undefined;
  private platser: Partiplats[];

  /** uppst: M är människa och A dator, till exempel 'MAM' */
  constructor(uppst: string, val: Bordval = {}) {
    this.val = val; this.id = val.id ?? 'prov01'; this.h = new Slump(nyckel(val.k ?? 1));
    this.lager = val.lager ?? (val.mapp ? undefined : new Minneslager());
    this.platser = [...uppst].map((t, p) => (t === 'M'
      ? { typ: 'manniska', rike: p, namn: [p, p], nyckelhash: createHash('sha256').update(`${val.k}${p}`).digest('hex') as string } : { typ: 'ai', rike: p, namn: null, nyckelhash: null }));
    this.spelare = this.platser.map((x, p) => { const s = new Provspelare(); if (val.robotar && x.typ === 'manniska') s.robot = new Robot((val.k ?? 1) * 31 + p, val.robotar); return s; });
    this.fabrik = this.nyFabrik();
    this.parti = this.fabrik.skapa({ id: this.id, installning: { antal: uppst.length, tomma: 'ai', langd: val.langd ?? 'normal', ...(val.niva ? { niva: val.niva } : null), ...(val.odet ?? (val.k ?? 1) % 2 === 0 ? { odet: true } : null) }, platser: this.platser, ...this.utgang() }) as Partimotor;
    if (val.andra) {
      const { l } = this.parti.d;
      for (const S of [l.S]) val.andra(S, Engine.motorFor(S));
      borjaTur(l); this.lagret().skriv(this.id, text(this.parti.d), false, this.manniskor().length === 1);
    }
  }
  private lagret(): Lager { return (this.parti as unknown as { u: { lager: Lager } }).u.lager; }
  sparat(): string { return this.lagret().las(this.id)!; }
  private nyFabrik() {
    const klocka = this.klocka;
    return nyFabrik({ klocka, tider: TIDER, granser: { ...GRANSER, ...this.val.granser }, logg: t => { this.logg.push(t); if (t.includes('gick inte att skicka')) this.fel ??= t; }, lager: this.lager, mapp: this.val.mapp, handelser: this.val.kod === undefined ? undefined : { kod: this.val.kod }, nyckel: () => nyckel(this.val.k ?? 1), datum: () => this.datum + klocka.nu() });
  }
  private utgang(): Utgang {
    return {
      ut: (p, m) => {
        assert(this.anslutna.has(p), `${m.t} till en frånkopplad`);
        assert(!text(m).includes(nyckel(this.val.k ?? 1).slice(0, 16)), 'partinyckeln skickas');
        if (m.t === 'strid' || m.t === 'runda') assert(m.strid.ao === p || m.strid.dp === p, 'någon annans strid');
        this.spelare[p].send(m);
      },
      klar: () => { this.glomt = true; },
    };
  }
  get S(): Parti { return this.parti.d.l.S; }
  get E() { return Engine.motorFor(this.S); }
  manniskor(): Plats[] { return this.platser.flatMap((x, p) => (x.typ === 'manniska' ? [p] : [])); }
  in(...ps: Plats[]): this { for (const p of ps) { this.anslutna.add(p); this.parti.anslut(p); } this.klocka.ga(0); return this.kolla(); }
  ut(...ps: Plats[]): this { for (const p of ps) { this.anslutna.delete(p); this.parti.bruten(p); } this.klocka.ga(0); return this.kolla(); }
  skicka(p: Plats, m: TillParti): this {
    if (m.t === 'lamna') this.anslutna.delete(p);
    this.parti.ta(p, kopia(m)); this.klocka.ga(0); return this.kolla();
  }
  order(p: Plats, o: Order): this { return this.skicka(p, { t: 'o', nr: 1, tur: this.S.turn, ...o } as TillParti); }
  klar(...ps: Plats[]): this { for (const p of ps) this.skicka(p, { t: 'klar', tur: this.S.turn, pa: true }); return this; }
  ga(sekunder: number): this { this.klocka.ga(sekunder * 1000); return this.kolla(); }
  /** det senaste läget, som också följer med varje vy */
  lage(p: Plats) { const m = this.spelare[p].alla.findLast(x => x.t === 'lage' || x.t === 'vy'); assert(m && 'lage' in m); return m.lage; }
  hjaltar(p: Plats): Arme[] { return this.E.heroes(this.S, p); }

  /** Servern startar om. ordnat: med stang() som vid SIGTERM, annars som när processen dör */
  omstart(ordnat = true, vantaMs = 0): this {
    if (ordnat) this.parti.stang();
    if (!this.val.mapp) throw new Error('omstart behöver en mapp');
    this.datum += this.klocka.nu() + vantaMs; this.klocka = new Provklocka(); this.anslutna.clear();
    this.fabrik = this.nyFabrik();
    this.fabrik.aterta!({
      gamla: () => {},
      aterta: (id, platser, skapa) => { const p = skapa(id === this.id ? this.utgang() : { ut: () => {}, klar: () => {} }); if (id === this.id) { assert.equal(text(platser.map(x => x.nyckelhash)), text(this.platser.map(x => x.nyckelhash))); this.parti = p as Partimotor; } },
    });
    return this;
  }

  /** Robotarna spelar partiet till slut. ordning: fröet till vem som kommer fram först. efter körs efter varje meddelande */
  spela(ordning: number, efter?: (n: number) => void): number {
    const r = tarning(ordning); let n = 0;
    while (this.parti.d.fas !== 'slut') {
      const redo = this.manniskor().filter(p => this.spelare[p].robot!.ko.length);
      if (!redo.length) {
        this.klocka.ga(0); // datorn planerar klart
        if ((this.parti.d.fas as string) !== 'slut' && !this.manniskor().some(p => this.spelare[p].robot!.ko.length)) throw new Error(`partiet står still i tur ${this.S.turn}`);
        continue;
      }
      const p = r.ta(redo), m = this.spelare[p].robot!.ko.shift()!;
      assert.equal(kollaIn(m), null); this.parti.ta(p, m as TillParti); n++;
      if (r() < .7) this.klocka.ga(0); // annars kommer nästa meddelande medan datorn fortfarande planerar
      efter?.(n);
    }
    this.kolla();
    return n;
  }
}

/** Tre platser (eller antal) långt ifrån varandra: en ruta och en ruta intill, båda gräs och utan något på */
export function falt(S: Parti, E: typeof Engine, antal = 3): [Ruta, Ruta][] {
  const ut: [Ruta, Ruta][] = [];
  // finns ingen tom plätt får ett odjur flytta på sig
  for (const flytta of [false, true]) for (let i = 0; i < E.N && ut.length < antal; i++) {
    const nara = [...S.map.keys()].filter(j => E.dist(i, j) <= 2);
    if (E.NB[i].length < 6 || nara.length < 19 || ut.some(([a]) => E.dist(a, i) < 6) || nara.some(j => E.cityAt(S, j) || E.siteAt(S, j) || S.armies.some(a => a.i === j && !(flytta && a.odjur)))) continue;
    if (flytta) for (const o of S.armies.filter(a => a.odjur && nara.includes(a.i))) { S.armies = S.armies.filter(a => a !== o); S.upp = S.upp.filter(q => !(q.typ === 'odjur' && q.arme === o.id)); }
    for (const j of nara) { S.map[j] = 'g'; S.road[j] = 0; }
    ut.push([i, E.NB[i][0]]);
  }
  assert.equal(ut.length, antal);
  return ut;
}
/** Spelare p:s första hjälte bär tre föremål och har hittat n till. Föremålen tas ur dem som ingen har hittat */
export function fullPackning(S: Parti, E: typeof Engine, p: Plats, n = 1): void {
  const x = E.hero(S, E.heroes(S, p)[0].hero)!;
  x.fm = S.gomda.splice(-3); for (const f of S.gomda.splice(-n)) S.fynd.push({ p, h: x.id, f });
}
/** De nämnda spelarnas första hjälte står intill köpmannen, som de har sett, eller intill samma stad med legoknektar, och har guld */
export function vidKopen(S: Parti, ps: readonly Plats[], vad: 'kopman' | 'lego' = 'kopman'): Ruta {
  const E = Engine.motorFor(S), k = S.kop!, tom = (i: Ruta) => E.cost(S, i) > 0 && !E.at(S, i).length && !E.cityAt(S, i) && !E.siteAt(S, i);
  const stad = vad === 'kopman' ? E.cityAt(S, k.i)! : S.cities.filter(c => c.wild && c.owner < 0).sort((a, b) => Engine.U[a.wild!].lead - Engine.U[b.wild!].lead || E.NB[b.i].filter(tom).length - E.NB[a.i].filter(tom).length)[0], n = S.cities.indexOf(stad);
  for (const p of ps) {
    const a = E.heroes(S, p)[0]; let i = E.NB[stad.i].find(tom);
    if (i === undefined) { i = E.NB[stad.i].find(j => !E.at(S, j).length && !E.cityAt(S, j) && !E.siteAt(S, j))!; assert(i !== undefined); S.map[i] = 'g'; }
    a.i = i; a.path = []; a.units = a.units.slice(0, 1); a.units[0].n = 4; S.players[p].gold += 900;
    if (vad === 'kopman') k.sett[p] = [...k.varor]; if (stad.wild) (S.players[p].lego ??= {})[n] ??= 0;
  }
  E.look(S); return stad.i;
}
/** alla föremål i världen, i bokstavsordning: inget får försvinna eller bli två */
export const allaForemal = (S: Parti): string =>
  [...S.gomda, ...S.lagda, ...(S.kop?.varor ?? []).filter(f => f !== null), ...S.fynd.map(x => x.f), ...S.players.flatMap(q => q.heroes.flatMap(x => x.fm)), ...S.odjur.map(o => Engine.ODJUR[o].f), ...S.armies.flatMap(a => (a.odjur ? [Engine.ODJUR[a.odjur].f] : []))].sort().join();
/** Två människor möts på fält 0. flera[p]: p har också en strid mot en neutral vakt, på fält 1 + p */
export function duell(flera: [boolean, boolean], hjaltar = true) {
  return (S: Parti, E: typeof Engine): void => {
    const f = falt(S, E);
    for (const p of [0, 1]) {
      const forsta = E.heroes(S, p)[0], c = S.cities.find(x => x.owner === p)!;
      forsta.i = f[0][p]; forsta.units = [{ t: 'golem', n: 6 }, { t: 'prast', n: 6 }];
      if (!flera[p]) continue;
      S.players[p].gold = 5000; const a = E.hire(S, p, c.i)!;
      a.i = f[1 + p][0]; a.units = [{ t: 'svard', n: 12 }];
      S.armies.push({ id: S.nid++, owner: -1, i: f[1 + p][1], units: [{ t: 'orch', n: 8 }], hero: 0, path: [] });
    }
    if (!hjaltar) { const a = E.heroes(S, 1)[0]; a.hero = 0; }
  };
}
/** Alla går till strid: 0 anfaller 1, och var och en anfaller sin vakt */
export function tillStrid(b: Bord): { duell: Ruta; vakt: (Ruta | undefined)[] } {
  const { S, E } = b, [a] = b.hjaltar(0), d = b.hjaltar(1)[0]?.i ?? S.armies.find(x => x.owner === 1)!.i;
  const vakt = [0, 1].map(p => { const h = b.hjaltar(p)[1]; return h && S.armies.find(x => x.owner < 0 && E.NB[h.i].includes(x.i))?.i; });
  b.order(0, { o: 'marsch', a: b.h.alias(0, a.id), till: d });
  for (const p of [0, 1]) if (vakt[p] !== undefined) b.order(p, { o: 'marsch', a: b.h.alias(p, b.hjaltar(p)[1].id), till: vakt[p]! });
  b.klar(0, 1);
  return { duell: d, vakt };
}
