// Partiets slump (PLAN.md 4.4). Allt kommer ur 32 hemliga byte per parti: varje steg i partiet har sin egen ström,
// så samma nyckel och samma order ger alltid samma parti, även om striderna räknas i en annan ordning eller servern startar om.
import { createHmac, randomBytes } from 'node:crypto';
import { Engine } from '../delat/motor.ts';
import type { Parti, Plats, Ruta, Strom } from '../delat/motor.ts';
import type { Hemligt } from '../delat/vy.ts';

/** 64 hexsiffror. Sparas i partiets fil men skickas och loggas aldrig */
export const nyPartinyckel = (): string => randomBytes(32).toString('hex');

/** Etiketterna i 4.4. Skriv dem aldrig för hand någon annanstans */
export const ETIKETT = {
  karta: 'karta', bild: 'bild', ai: 'ai',
  marsch: (tur: number) => `marsch|${tur}`,
  strid: (tur: number, i: Ruta, runda: number) => `strid|${tur}|${i}|${runda}`,
  avslut: (tur: number, nr: number) => `avslut|${tur}|${nr}`,
  skord: (tur: number) => `skord|${tur}`,
  alias: (p: Plats, id: number) => `id|${p}|${id}`,
  miljo: 'miljo', miljolage: 'miljo|lage', miljobrus: 'miljo|brus',
};

export class Slump implements Hemligt {
  // # i stället för private: då syns nyckeln varken i JSON eller i en utskrift av objektet
  #nyckel: Uint8Array;
  #alias = new Map<string, number>();
  /** det tal klienten får som seed, bara för utseendet */
  readonly bild: number;
  constructor(nyckel: string) {
    if (!/^[0-9a-f]{64}$/.test(nyckel)) throw new Error('partinyckeln ska vara 64 hexsiffror');
    // egen kopia: en Buffer ligger i Nodes gemensamma buffert, och partiet skulle hålla kvar hela den (8 kB i Node 22, 64 kB i Node 26)
    this.#nyckel = new Uint8Array(Buffer.from(nyckel, 'hex'));
    this.bild = this.tal(ETIKETT.bild);
  }
  #block(text: string) { return createHmac('sha256', this.#nyckel).update(text).digest(); }

  /** oändligt många tal från 0 till men inte med 1, åtta per block */
  strom(etikett: string): Strom {
    let n = 0, k = 8, block = this.#block(''); // byts vid första talet
    return () => {
      if (k === 8) { block = this.#block(`${etikett}\0${n++}`); k = 0; }
      return block.readUInt32LE(4 * k++) / 2 ** 32;
    };
  }
  /** etikettens första tal, som ett heltal på 32 bitar */
  tal(etikett: string): number { return this.strom(etikett)() * 2 ** 32; }

  /** Spelare p:s namn på en armé eller hjälte (5.2). 0 är ingen hjälte och förblir 0 */
  alias(p: Plats, id: number): number {
    if (!id) return 0;
    const e = ETIKETT.alias(p, id);
    let a = this.#alias.get(e);
    if (a === undefined) this.#alias.set(e, a = this.#block(e).readUIntBE(0, 6));
    return a;
  }

  /** Kör ett steg i motorn med stegets ström. Utan ström kastar motorn ett fel vid första slumptalet, och läget är då inte att lita på */
  steg<R>(S: Parti, etikett: string, f: () => R): R {
    const s = S as Parti & { [Engine.SLUMP]?: Strom };
    if (s[Engine.SLUMP]) throw new Error('ett steg pågår redan');
    s[Engine.SLUMP] = this.strom(etikett);
    try { return f(); } finally { delete s[Engine.SLUMP]; }
  }
}
