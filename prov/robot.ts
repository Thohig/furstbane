// En robotspelare som bara känner till det servern skickar. Används av parti.prov.ts, lager.prov.ts och natet.prov.ts.
// Svaren beror på robotens frö och på vad som frågas, aldrig på klockan eller på i vilken ordning spelarna svarar.
// Den tål att få allt en gång till: en ny anslutning ger inga dubbla svar.
import { Engine } from '../delat/motor.ts';
import { kollaIn } from '../delat/protokoll.ts';
import type { FranKlient, FranServer, Order, Stridsvy, Vy } from '../delat/protokoll.ts';
import { somParti } from '../delat/vy.ts';
import { slumporder, tarning } from './spel.ts';

export interface Robotval {
  /** säger aldrig klar, så att tiden får gå ut */
  aldrigKlar?: boolean;
  /** hur ofta den låter datorn ta över en strid */
  auto?: number;
  slumpade?: number;
}
export class Robot {
  private fro: number; private val: Robotval;
  /** det som ska skickas, i ordning */
  ko: FranKlient[] = [];
  jag = -1; tur = 0; slut: Extract<FranServer, { t: 'slut' }> | null = null;
  antal: { [vad: string]: number } = {};
  private order: Order[] = []; private nr = 0; private vantarPa = -1;
  private gjort = new Set<string>();
  constructor(fro: number, val: Robotval = {}) { this.fro = fro; this.val = val; }
  private r(...k: number[]) { return tarning(k.reduce((a, x) => Math.imul(a, 1009) + x, this.fro)); }
  private rakna(vad: string): void { this.antal[vad] = (this.antal[vad] ?? 0) + 1; }
  private engang(nyckel: string): boolean { if (this.gjort.has(nyckel)) return false; this.gjort.add(nyckel); return true; }

  ta(m: FranServer): void {
    this.rakna(m.t);
    switch (m.t) {
      case 'vy':
        this.jag = m.vy.jag;
        if (m.vy.turn !== this.tur) { this.tur = m.vy.turn; this.order = this.planera(m.vy); this.vantarPa = -1; this.nasta(); }
        break;
      case 'eget': if (m.nr === this.vantarPa) this.nasta(); break;
      case 'marsch': {
        const egna = m.egna.filter(b => b.styr);
        if (egna.length > 1 && this.engang(`val|${m.tur}`)) { this.rakna('flera strider'); const r = this.r(m.tur, 1); this.ko.push({ t: 'valj', tur: m.tur, i: r() < .1 ? null : r.ta(egna).i }); }
        for (const q of m.fragor) this.fraga(q, 0);
        break;
      }
      case 'fraga': this.fraga(m, 1); break;
      case 'strid': if (m.strid.styr && !m.vantar) this.strid(m.strid); break;
      case 'slut': this.slut = m; break;
      default:
    }
  }
  private fraga(q: Extract<FranServer, { t: 'marsch' }>['fragor'][number], sort: number): void {
    const { h } = q, r = this.r(this.tur, h % 1000, q.nr); // en ny anslutning ger samma fråga och samma svar
    this.rakna(`frågor ${q.typ}`);
    if (q.typ === 'fynd') { this.ko.push({ t: 'svar', tur: this.tur, h, nr: q.nr, typ: 'fynd', val: r.ta(q.val) }); return; }
    this.rakna(sort ? 'fråga i strid' : 'fråga i marsch');
    this.ko.push({ t: 'svar', tur: this.tur, h, nr: q.nr, typ: 'kista', val: r() < .5 ? 'guld' : 'folk' });
  }
  private nasta(): void {
    const o = this.order.shift();
    if (o) { this.vantarPa = ++this.nr; this.ko.push({ t: 'o', nr: this.nr, tur: this.tur, ...o } as FranKlient); }
    else { this.vantarPa = -1; if (!this.val.aldrigKlar) this.ko.push({ t: 'klar', tur: this.tur, pa: true }); }
  }
  private strid(b: Stridsvy): void {
    if (!this.engang(`strid|${this.tur}|${b.i}|${b.round}`)) return;
    const r = this.r(this.tur, b.i, b.round);
    if (r() < (this.val.auto ?? .03)) { this.rakna('auto'); this.ko.push({ t: 'auto', tur: this.tur, i: b.i }); return; }
    const ord = r() < .5 ? {} : Object.fromEntries(b.st.filter(x => x.side === b.sida && x.n > 0).map(x => [x.id, r() < .7 ? { target: r.ta(b.st.filter(y => y.side !== b.sida)).id } : { to: r.hel(0, 34) }]));
    const magi = r() < .4 ? { s: r.ta(Object.keys(Engine.SPELL)), t: r.ta(b.st).id } : undefined;
    this.ko.push({ t: 'strid', tur: this.tur, i: b.i, runda: b.round + 1, ord, ...(magi ? { magi } : null) });
  }
  /** Köper det som går och går mot närmaste stad eller fynd. Sedan några slumpade order, ofta omöjliga */
  private planera(vy: Vy): Order[] {
    const P = somParti(vy), E = Engine.motorFor(P), r = this.r(vy.turn), ut: Order[] = [], tagna = new Set<number>(), p = vy.jag, km = vy.handel.kopman, jag = vy.players[p];
    const hem = vy.cities.find(c => c.owner === p); let handlat = false;
    for (const c of vy.cities.filter(x => x.owner === p)) { const x = r() < .6 && E.vaktFor(P, p, c.i)?.rader.find(y => y.max > 0); if (x) { ut.push({ o: 'vakt', i: c.i, slag: x.t, n: r.hel(1, x.max) }); this.rakna('vakt'); break; } }
    if (hem && jag.heroes.length < E.MAXH && jag.gold >= E.hireCost(P, p) + 100) ut.push({ o: 'varva', i: hem.i, ...(r() < .8 ? { namn: r.ta(E.varvbara(P, p)).namn } : null) });
    for (const x of vy.fynd) if (r() < .5) ut.push({ o: 'fynd', h: x.h, bort: r.ta(x.val) }); // annars kommer den som en fråga efter marschen
    for (const a of vy.armies.filter(x => x.owner === p && x.hero)) {
      const stad = vy.cities.find(c => c.i === a.i && c.owner === p);
      if (stad) for (const slag of [...stad.can].reverse()) { const n = E.buyMax(P, P.armies.find(x => x.id === a.id)!, slag as 'milis'); if (n > 0) { ut.push({ o: 'kop', a: a.id, slag, n }); break; } }
      const egen = P.armies.find(x => x.id === a.id)!, vara = P.kop?.sett[p]?.find(f => f && E.kopHinder(P, egen, f) === null);
      if (vara && !handlat) { handlat = true; ut.push({ o: 'vara', a: a.id, f: vara }); this.rakna('vara'); if (r() < .2) ut.push({ o: 'angra-vara', a: a.id }); }
      for (const x of E.legoFor(P, egen)) if (x.max > 0) { ut.push({ o: 'hyra', a: a.id, i: x.i, n: x.max }); this.rakna('hyra'); }
      const val = Object.hasOwn(vy.uppval, a.hero) ? vy.uppval[a.hero] : [];
      if (val.length && r() < .8) { const v = r.ta(val).val; ut.push({ o: 'uppdrag', a: a.id, val: v }); this.rakna(v); if (v === 'trupper') continue; }
      const nara = km && !km.kopt && jag.gold > 200 && r() < .4 && E.NB[km.i].filter(i => vy.sedd[i] === '1' && E.cost(P, i) > 0 && !tagna.has(i)).sort((x, y) => E.dist(a.i, x) - E.dist(a.i, y) || x - y)[0];
      if (typeof nara === 'number' && nara !== a.i) { tagna.add(nara); ut.push({ o: 'marsch', a: a.id, till: nara }); continue; }
      const mal = [...vy.cities.filter(c => c.owner !== p), ...vy.sites, ...vy.upp, ...vy.armies.filter(x => x.owner !== p && r() < .5)].map(x => x.i).filter(i => i !== a.i && !tagna.has(i));
      if (!mal.length) continue;
      const till = mal.sort((x, y) => E.dist(a.i, x) - E.dist(a.i, y) || x - y)[r() < .75 ? 0 : r.hel(0, Math.min(3, mal.length - 1))];
      tagna.add(till); ut.push({ o: 'marsch', a: a.id, till });
    }
    if (vy.armies.length) for (let k = 0; k < (this.val.slumpade ?? 1); k++) { const o = slumporder(r, vy, 7); if (o.o !== 'marsch' && kollaIn({ t: 'o', nr: 1, tur: vy.turn, ...o }) === null) ut.push(o); }
    return ut;
  }
}
