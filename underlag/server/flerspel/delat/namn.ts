// Spelarnas namn: två tal, [0–23, 0–23]. Klienten gör texten. Inget namn kan skrivas in.

export type Namn = [number, number];

export const NAMN = {
  sv: [
    ['Grå', 'Svarta', 'Vita', 'Röda', 'Gyllene', 'Tysta', 'Vakna', 'Stolta', 'Vilda', 'Kalla', 'Envisa', 'Gamla', 'Snabba', 'Kloka', 'Djärva', 'Ensamma', 'Frusna', 'Trogna', 'Vresiga', 'Tåliga', 'Listiga', 'Stränga', 'Rastlösa', 'Ärrade'],
    ['Vargen', 'Korpen', 'Björnen', 'Falken', 'Hjorten', 'Ugglan', 'Lodjuret', 'Örnen', 'Räven', 'Vildsvinet', 'Älgen', 'Haren', 'Järven', 'Uttern', 'Huggormen', 'Svanen', 'Tranan', 'Höken', 'Grävlingen', 'Kråkan', 'Tjuren', 'Baggen', 'Hingsten', 'Geten'],
  ],
  en: [
    ['Grey', 'Black', 'White', 'Red', 'Golden', 'Silent', 'Watchful', 'Proud', 'Wild', 'Cold', 'Stubborn', 'Old', 'Swift', 'Wise', 'Bold', 'Lone', 'Frozen', 'Loyal', 'Surly', 'Patient', 'Cunning', 'Stern', 'Restless', 'Scarred'],
    ['Wolf', 'Raven', 'Bear', 'Falcon', 'Stag', 'Owl', 'Lynx', 'Eagle', 'Fox', 'Boar', 'Moose', 'Hare', 'Wolverine', 'Otter', 'Viper', 'Swan', 'Crane', 'Hawk', 'Badger', 'Crow', 'Bull', 'Ram', 'Stallion', 'Goat'],
  ],
} as const;

/** antalet ord i varje lista */
export const ORD = 24;

export const namnText = (namn: Namn, sprak: keyof typeof NAMN): string => `${NAMN[sprak][0][namn[0]]} ${NAMN[sprak][1][namn[1]]}`;

/** Ett slumpat namn som inte är upptaget. slump(n) ger 0 till n−1. Är alla 576 upptagna blir det en dubblett. */
export function ledigtNamn(upptagna: Iterable<Namn>, slump: (n: number) => number): Namn {
  const tagna = new Set<number>();
  for (const [a, b] of upptagna) tagna.add(a * ORD + b);
  const lediga: number[] = [];
  for (let k = 0; k < ORD * ORD; k++) if (!tagna.has(k)) lediga.push(k);
  const k = lediga.length ? lediga[slump(lediga.length)] : slump(ORD * ORD);
  return [Math.floor(k / ORD), k % ORD];
}
