// Fältkontroll utan beroenden. En kontroll svarar null när värdet stämmer, annars vägen till felet.
// Typen följer med kontrollen (Typ<typeof x>), så att den bara skrivs på ett ställe.
// Objekt är alltid stängda: ett okänt fält är ett fel. Det är så en läcka i ett svar från servern upptäcks.

export interface Kontroll<T> {
  (v: unknown, vag: string): string | null;
  /** finns aldrig, bär bara typen */
  readonly typ?: T;
}
export interface Valfri<T> extends Kontroll<T> { readonly valfri: true }
export type Typ<K> = K extends Kontroll<infer T> ? T : never;

type Falt = { readonly [namn: string]: Kontroll<any> };
type Platt<T> = { [K in keyof T]: T[K] };
export type Objekt<F> = Platt<
  { [K in keyof F as F[K] extends { valfri: true } ? never : K]: Typ<F[K]> } &
  { [K in keyof F as F[K] extends { valfri: true } ? K : never]?: Typ<F[K]> }>;

const arObjekt = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export const heltal = (min: number, max: number): Kontroll<number> => (v, vag) =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? null : vag;
export const tal: Kontroll<number> = (v, vag) => (Number.isFinite(v) ? null : vag);
export const sant: Kontroll<boolean> = (v, vag) => (typeof v === 'boolean' ? null : vag);
export const text = (monster: RegExp): Kontroll<string> => (v, vag) => (typeof v === 'string' && monster.test(v) ? null : vag);
/** ett av de uppräknade värdena, null går bra att räkna upp */
export const en = <const T extends readonly (string | number | null)[]>(...varden: T): Kontroll<T[number]> => (v, vag) =>
  (varden as readonly unknown[]).includes(v) ? null : vag;
export const ellerNull = <T>(k: Kontroll<T>): Kontroll<T | null> => (v, vag) => (v === null ? null : k(v, vag));
export const valfri = <T>(k: Kontroll<T>): Valfri<T> => Object.assign((v: unknown, vag: string) => k(v, vag), { valfri: true as const });

export const lista = <T>(k: Kontroll<T>, max = 10_000): Kontroll<T[]> => (v, vag) => {
  if (!Array.isArray(v) || v.length > max) return vag;
  for (let i = 0; i < v.length; i++) { const fel = k(v[i], `${vag}[${i}]`); if (fel) return fel; }
  return null;
};
/** en lista med fast längd, till exempel [ruta, mark, väg] */
export const tupel = <const K extends readonly Kontroll<any>[]>(...ks: K): Kontroll<{ -readonly [I in keyof K]: Typ<K[I]> }> => (v, vag) => {
  if (!Array.isArray(v) || v.length !== ks.length) return vag;
  for (let i = 0; i < ks.length; i++) { const fel = ks[i](v[i], `${vag}[${i}]`); if (fel) return fel; }
  return null;
};
export const objekt = <const F extends Falt>(falt: F): Kontroll<Objekt<F>> => (v, vag) => {
  if (!arObjekt(v)) return vag;
  for (const k of Object.keys(v)) if (!Object.hasOwn(falt, k)) return `${vag}.${k}`;
  for (const k of Object.keys(falt)) {
    const har = Object.hasOwn(v, k) && v[k] !== undefined;
    if (!har) { if ('valfri' in falt[k]) continue; return `${vag}.${k}`; }
    const fel = falt[k](v[k], `${vag}.${k}`); if (fel) return fel;
  }
  return null;
};
/** ett uppslag med fria nycklar av en viss form, till exempel trupp-id → order */
export const uppslag = <T>(nyckel: RegExp, k: Kontroll<T>, max = 200): Kontroll<{ [nyckel: string]: T }> => (v, vag) => {
  if (!arObjekt(v)) return vag;
  const nycklar = Object.keys(v);
  if (nycklar.length > max) return vag;
  for (const n of nycklar) { if (!nyckel.test(n)) return `${vag}.${n}`; const fel = k(v[n], `${vag}.${n}`); if (fel) return fel; }
  return null;
};
/** någon av formerna. Vägen till felet blir hela värdet, eftersom ingen form passade */
export const nagon = <const K extends readonly Kontroll<any>[]>(...ks: K): Kontroll<Typ<K[number]>> => (v, vag) =>
  ks.some(k => k(v, vag) === null) ? null : vag;
/** en kontroll som behöver sig själv eller något som står längre ned i filen */
export const senare = <T>(f: () => Kontroll<T>): Kontroll<T> => (v, vag) => f()(v, vag);
/** ett extra krav när formen redan stämmer. villkor svarar null eller vägen till felet */
export const med = <T>(k: Kontroll<T>, villkor: (v: T, vag: string) => string | null): Kontroll<T> => (v, vag) =>
  k(v, vag) ?? villkor(v as T, vag);
