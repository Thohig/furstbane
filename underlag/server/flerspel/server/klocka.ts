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
