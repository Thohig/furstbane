// Ett låtsasparti: följer gränssnittet i server/rum.ts men har inga regler. Alla människor säger klar, turen byts.
// Används av proven, och för att köra servern innan det riktiga partiet finns:
//   FURSTBANE_LOKALT=1 FURSTBANE_PARTI=../prov/latsasparti.ts node server/index.ts
import type { Lage } from '../delat/protokoll.ts';
import type { Parti, Partifabrik, Partistart, TillParti } from '../server/rum.ts';

export class Latsasparti implements Parti {
  pausad = false;
  avgjort = false;
  andrad = 0;
  stangt = false;
  tur = 1;
  /** allt hallen har sagt, för proven */
  handelser: string[] = [];
  start: Partistart;
  private spelare: { ansluten: boolean; klar: boolean; taget: boolean }[];
  constructor(start: Partistart) {
    this.start = start;
    this.spelare = start.platser.map(() => ({ ansluten: false, klar: false, taget: false }));
  }
  anslut(p: number): void { this.handelser.push(`anslut ${p}`); this.spelare[p].ansluten = true; this.alla(); }
  bruten(p: number): void { this.handelser.push(`bruten ${p}`); this.spelare[p].ansluten = false; this.alla(); }
  ta(p: number, m: TillParti): void {
    this.handelser.push(`${m.t} ${p}`);
    const s = this.spelare[p];
    if (m.t === 'klar') {
      if (m.tur !== this.tur) { this.start.ut(p, { t: 'nej', kod: 'tur' }); return; }
      s.klar = m.pa;
    } else if (m.t === 'lamna') { s.taget = true; s.ansluten = false; }
    else if (m.t === 'har') s.taget = false;
    else if (m.t === 'igen') { this.start.ut(p, { t: 'lage', lage: this.lage() }); return; }
    else { this.start.ut(p, { t: 'nej', kod: 'fas' }); return; }
    const manniskor = this.spelare.filter((x, i) => this.start.platser[i].typ === 'manniska' && !x.taget);
    if (manniskor.length && manniskor.every(x => x.klar)) { this.tur++; for (const x of this.spelare) x.klar = false; }
    this.alla();
  }
  stang(): void { this.stangt = true; }
  kasta(): void { this.stangt = true; this.start.klar(); }
  lage(): Lage {
    return {
      fas: 'order', tur: this.tur, kvar: null,
      platser: this.start.platser.map((x, p) => {
        const s = this.spelare[p], typ = s.taget ? 'ai' : x.typ;
        return { p, namn: x.namn, typ, taget: s.taget, ansluten: s.ansluten, klar: typ === 'ai' || s.klar };
      }),
    };
  }
  private alla(): void { this.spelare.forEach((_, p) => this.start.ut(p, { t: 'lage', lage: this.lage() })); }
}

/** skapade: partierna i den ordning de startades */
export function nyFabrik(): Partifabrik & { skapade: Latsasparti[] } {
  const skapade: Latsasparti[] = [];
  return { ver: 5, skapade, skapa(start) { const p = new Latsasparti(start); skapade.push(p); return p; } };
}
export const fabrik = nyFabrik();
