// Avtalet om resan i Den tomma tronen. En förbindelse som börjar med resa-hej i stället för hej hör bara till resan: den syns aldrig i partiernas listor och rum.
// Höjs något här eller i delat/resvy.ts höjs RESPROTOKOLL. Partiernas avtal står i protokoll.ts.
import { ellerNull, en, heltal, nagon, objekt, sant, text, uppslag, valfri } from './kontroll.ts';
import type { Kontroll, Typ } from './kontroll.ts';
import type { Stridshandelse, Stridsvy } from './protokoll.ts';
import type { Resvy } from './resvy.ts';
import type { Handelse } from './resa.ts';
import type { Tavhinder } from './taverna.ts';
import type { Hinder } from './utrustning.ts';

export const RESPROTOKOLL = 6;
/** Koden är fyra tal under KODORD på nätet. Spelaren ser ord, se resekod.ts */
export const KODORD = 256;
const nr = heltal(0, Number.MAX_SAFE_INTEGER), ruta = heltal(0, 9999), antal = heltal(1, 1_000_000), id = heltal(1, 1_000_000), slag = text(/^[a-z]{1,20}$/), truppId = heltal(1, 99), tom = objekt({});

const ORDER = {
  ga: { i: ruta }, dag: {}, stanna: {}, segla: { stad: heltal(0, 99) },
  kop: { slag, n: antal }, lamna: { slag, n: antal }, hamta: { slag, n: antal },
  pa: { id }, av: { plats: en('vapen', 'rustning', 'stovlar', 'smycke', 'baner', 'balte') }, las: { id, pa: sant }, slang: { id }, foga: { id }, vara: { id }, salj: { id },
  /** en stridsrunda. En trupp utan order får datorns förslag */
  runda: { ord: uppslag(/^[1-9]\d?$/, nagon(objekt({ target: truppId }), objekt({ to: heltal(0, 34) })), 99), magi: valfri(objekt({ s: slag, t: valfri(ellerNull(truppId)) })) },
  /** Tyra flyttar en trupp innan den första rundan */
  flytta: { trupp: truppId, till: heltal(0, 34) },
  /** Ragna skyddar en trupp i två rundor */
  skydda: { trupp: truppId },
  /** de andra följeslagarnas hjälp */
  hjalp: { vem: slag, trupp: valfri(truppId), till: valfri(heltal(0, 34)) },
  avgor: {},
  /** ett val i ett uppdrag, där hjälten står */
  valj: { id: slag, val: slag },
  /** slår på eller av mötena på vägen */
  moten: { pa: sant },
  /** tar med en följeslagare från staden, eller låter den vänta där */
  folj: { vem: slag, med: sant },
  /** följeslagarens utrustning */
  foljsak: { vem: slag, gor: en('ge', 'ta', 'pa', 'av', 'las', 'lasupp'), id }, foljskot: { vem: slag, sjalv: sant },
  /** tavernan i staden: tärningsspelen, och en runda som ger ett rykte */
  hogst: { insats: antal }, tretton: { insats: antal }, hogstsak: { id }, trettonsak: { id }, sla: {}, nog: {}, rykte: {},
  /** kallar till ting i en stad, och lägger fram bevisen mot rivalen */
  ting: {}, avsloja: {},
  /** utmanar Marsken i en stad som röstar på honom, och sluter avtalet med honom */
  envig: {}, avtal: {},
  /** talar emot Profetissan i en stad som röstar på henne, och tar emot hennes välsignelse */
  tala: {}, valsigna: {},
} as const;
type FaltTyp<F> = Typ<ReturnType<typeof objekt<F extends { readonly [n: string]: Kontroll<any> } ? F : never>>>;
export type Resorder = { [K in keyof typeof ORDER]: { o: K } & FaltTyp<(typeof ORDER)[K]> }[keyof typeof ORDER];
const ordrar = Object.fromEntries(Object.entries(ORDER).map(([o, falt]) => [o, objekt({ nr, o: en(o), ...falt })])) as unknown as { [o: string]: Kontroll<{ nr: number } & Resorder> };
const order: Kontroll<{ nr: number } & Resorder> = (v, vag) => { const o = (v as { o?: unknown }).o; return typeof o === 'string' && Object.hasOwn(ordrar, o) ? ordrar[o](v, vag) : `${vag}.o`; };

const IN = {
  'resa-hej': objekt({ v: heltal(0, 1_000_000), ver: heltal(0, 1_000_000) }),
  /** koden till läget så länge det är under utveckling. Krävs före allt annat när resa-valkommen har last */
  'resa-las': objekt({ ord: text(/^[\p{L}\d -]{1,40}$/u) }),
  /** en ny resa. Den som har en annan resa öppen på förbindelsen lämnar den, men den ligger kvar sparad */
  'resa-ny': objekt({ rike: heltal(0, 3), namn: valfri(text(/^[\p{L}][\p{L} '-]{0,29}$/u)) }),
  'resa-nyckel': objekt({ nyckel: text(/^[0-9a-f]{32}$/) }),
  'resa-kod': objekt({ kod: text(/^\d{1,3}(-\d{1,3}){3}$/) }),
  'resa-o': order,
  'resa-lamna': tom,
  /** tar bort resan för gott */
  'resa-ge-upp': tom,
};
type Alla<M> = { [T in keyof M]: { t: T } & Typ<M[T]> }[keyof M];
export type ResIn = Alla<typeof IN>;
/** borta: ingen resa med den nyckeln eller koden. gammal: från en annan version. tagen: en annan enhet har tagit över. stangt: servern sparar inga resor, eller har ingen kod till läget. last: läget är låst, eller fel kod */
export type Reskod = Hinder | Tavhinder['fel'] | 'slut' | 'vag' | 'hamn' | 'stad' | 'ogiltig' | 'borta' | 'gammal' | 'kod' | 'tagen' | 'manga' | 'fullt' | 'stangt' | 'last' | 'fas' | 'form' | 'fel';
export type ResUt =
  | { t: 'resa-valkommen'; last: boolean } | { t: 'ladda-om'; v: number; ver: number }
  /** nyckel kommer när den är ny, och ersätter den i webbläsaren. kod kommer bara när resan skapas, servern minns den inte i klartext */
  | { t: 'resa'; vy: Resvy; nyckel?: string; kod?: string }
  | { t: 'resa-svar'; nr: number; h: Handelse[]; runda?: Stridshandelse[]; strid?: Stridsvy; vy: Resvy }
  | { t: 'resa-nej'; kod: Reskod; nr?: number } | { t: 'resa-slut' } | { t: 'puls' };

export function kollaResIn(v: unknown): string | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return 'form'; const { t, ...rest } = v as { t?: unknown };
  return typeof t === 'string' && Object.hasOwn(IN, t) ? (IN[t as keyof typeof IN] as Kontroll<unknown>)(rest, t) : 't';
}
export const arResIn = (v: unknown): v is ResIn => kollaResIn(v) === null;
