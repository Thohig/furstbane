// Tiden. Klocka är den enda vägen till setTimeout, så att proven slipper vänta. Ur håller reda på namngivna tider.
import { felText } from './rum.ts';
import type { Klocka } from './rum.ts';

/**
 * Den riktiga klockan. Ett fel när tiden är ute hamnar i loggen: ingen annan fångar det, och servern skulle stanna.
 * När tiden är ute läses först det som redan har kommit över nätet (setImmediate). Annars avvisas en order som kom i tid om servern
 * just då räknade på ett annat parti, se prov/klocka.prov.ts.
 */
export const nyKlocka = (logg: (text: string) => void): Klocka => ({
  nu: () => performance.now(),
  om: (ms, f) => {
    let avbruten = false;
    const t = setTimeout(() => setImmediate(() => {
      if (avbruten) return;
      try { f(); } catch (e) { logg(`En klocka gav fel: ${felText(e)}`); }
    }), ms);
    return () => { avbruten = true; clearTimeout(t); };
  },
});

/**
 * Datorns planering i alla partier, en furste i taget, och starten av partier mot datorn, som tar ungefär lika lång tid. Det finns plats för
 * det som kommer över nätet emellan. Partier med flera människor går före dem mot datorn. Annars skulle servern stå still medan den tänkte för alla som sade klar samtidigt.
 */
export class Tankeko {
  private klocka: Klocka;
  private ko: (() => void)[][] = [[], []];
  private gar = false;
  constructor(klocka: Klocka) { this.klocka = klocka; }
  /** svarar med en funktion som avbryter */
  om(ensam: boolean, f: () => void): () => void {
    const l = this.ko[+ensam], jobb = () => f();
    l.push(jobb); this.nasta();
    return () => { const i = l.indexOf(jobb); if (i >= 0) l.splice(i, 1); };
  }
  private nasta(): void {
    if (this.gar || !this.ko.some(l => l.length)) return;
    this.gar = true;
    this.klocka.om(0, () => {
      this.gar = false;
      const f = this.ko[0].shift() ?? this.ko[1].shift();
      this.nasta(); // före jobbet: ett fel i ett parti stoppar inte de andra
      f?.();
    });
  }
}

/** namn → [millisekunder, vad som händer när tiden är ute] */
export type Onskade = Map<string, readonly [number, () => void]>;

/**
 * Namngivna tider som går att frysa. Ägaren säger vilka som ska gå, inte när de ska startas och stoppas: stall() startar dem som
 * saknas med full tid, låter dem som redan går vara, och tar bort resten.
 */
export class Ur {
  private klocka: Klocka;
  private tider = new Map<string, { kvar: number; fran: number; f: () => void; avbryt: (() => void) | null }>();
  private fryst = false;
  constructor(klocka: Klocka) { this.klocka = klocka; }
  stall(onskade: Onskade): void {
    for (const [namn, t] of this.tider) if (!onskade.has(namn)) { t.avbryt?.(); this.tider.delete(namn); }
    for (const [namn, [ms, f]] of onskade) {
      if (this.tider.has(namn)) continue;
      const t = { kvar: ms, fran: 0, f, avbryt: null };
      this.tider.set(namn, t);
      if (!this.fryst) this.ga(namn, t);
    }
  }
  private ga(namn: string, t: { kvar: number; fran: number; f: () => void; avbryt: (() => void) | null }): void {
    t.fran = this.klocka.nu();
    t.avbryt = this.klocka.om(t.kvar, () => { this.tider.delete(namn); t.f(); });
  }
  frys(pa: boolean): void {
    if (pa === this.fryst) return;
    this.fryst = pa;
    for (const [namn, t] of this.tider) {
      if (!pa) { this.ga(namn, t); continue; }
      t.avbryt?.(); t.avbryt = null;
      t.kvar = Math.max(0, t.kvar - (this.klocka.nu() - t.fran));
    }
  }
  /** hela millisekunder kvar, null om tiden inte går */
  kvar(namn: string): number | null {
    const t = this.tider.get(namn);
    return t ? Math.max(0, Math.ceil(t.avbryt ? t.kvar - (this.klocka.nu() - t.fran) : t.kvar)) : null;
  }
  /** nästa stall() startar den från början */
  bort(namn: string): void { this.tider.get(namn)?.avbryt?.(); this.tider.delete(namn); }
  tom(): void { this.stall(new Map()); }
}
