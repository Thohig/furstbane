// Språkstöd för Furstarnas bane. Inga beroenden och ingen DOM: samma fil kan köras i webbläsaren, på servern och i Node.
// Motorn använder inte filen. Den lämnar händelser som nyckel plus data, {k:'h.seger', d:{...}}, och den som läser väljer språk här.
//
// Mall i tabellerna:  {fält}            värdet: tal skrivs med språkets talformat, text som den är, {k, d} översätts, listor får "och"
//                     {fält.form}       samma värde i en viss form: nyckeln k + '.form', eller 'ort.form' om värdet är ett ortnamn
//                     Språkets regel "mitt" ändrar namn som hamnar mitt i en mening: "The Bone King" blir "the Bone King"
//                     {fält?ett|flera}  numerus: första ledet när talet är 1, annars det andra. # i ett led är talet självt
type Sprakkod = 'sv' | 'en';
/** Värdena till fälten i en mall: tal, text, en post {k, d} som översätts, eller en lista av sådana.
    any och inte unknown, för annars går motorns namngivna typer för samma värden inte att skicka in */
type Textdata = Record<string, any>;
interface SprakApi {
  TEXT: Record<Sprakkod, Record<string, string>>;
  t(k: string, d?: Textdata | null, s?: Sprakkod): string;
  rad(r: { m?: string | null; k?: string; d?: Textdata | null }, s?: Sprakkod): string;
  tal(n: number, s?: Sprakkod): string;
  lista(a: unknown[], s?: Sprakkod): string;
  finns(k: string, s?: Sprakkod): boolean;
  valj(sprakLista?: readonly string[] | null, tvinga?: string | null): Sprakkod;
  satt(s: string): Sprakkod;
  lyft<P extends Partial<Parti>>(S: P): P;
  /** ändrar i x och svarar med det */
  rensa<T>(x: T): T;
  fel: Set<string>;
  readonly sprak: Sprakkod;
}
declare var Sprak: SprakApi;
(function (root: typeof globalThis) {
'use strict';
const TEXT: Record<Sprakkod, Record<string, string>> = {sv:{}, en:{}}; // texter-sv.js och texter-en.js fyller tabellerna
const REGEL: Record<Sprakkod, { ett(n: unknown): boolean; tal(n: number): string; och(a: string[]): string; mitt(x: string): string }> = {
  sv:{ett:n => n === 1, tal:n => String(n), och:a => a.join(' och '), mitt:x => x},
  en:{ett:n => n === 1, tal:n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','), och:a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], mitt:x => x.replace(/^(The|Your|Neutrals)(?= |$)/, m => m.toLowerCase())},
};
const FORVAL = 'en', fel = new Set<string>(); // fel: nycklar och fält som saknats under körningen, läses av testerna
let sprak: Sprakkod = FORVAL;

const finns = (k: string, s = sprak) => Object.prototype.hasOwnProperty.call(TEXT[s], k);
const tal = (n: number, s = sprak) => Number.isInteger(n) ? REGEL[s].tal(n) : String(n);
const lista = (a: unknown[], s = sprak): string => REGEL[s].och(a.map(x => varde(x, null, s)));

function varde(x: unknown, form: string | null, s: Sprakkod): string {
  if (Array.isArray(x)) return lista(x, s);
  if (x && typeof x === 'object') return t((x as Ordpost).k + (form ? '.' + form : ''), (x as Ordpost).d, s);
  if (form) return t('ort.' + form, {ort:x}, s);
  return typeof x === 'number' ? tal(x, s) : String(x);
}
function t(k: string, d?: Textdata | null, s = sprak): string {
  let m = finns(k, s) ? TEXT[s][k] : undefined;
  if (m === undefined) { fel.add(`${s}: ${k} saknas`); if (!finns(k, FORVAL)) return String(k); m = TEXT[FORVAL][k]; }
  return m.replace(/\{(\w+)(?:\.(\w+))?(?:\?([^|{}]*)\|([^{}]*))?\}/g, (hel, f, form, ett, flera, plats) => {
    if (!d || d[f] === undefined) { fel.add(`${s}: ${k} fick inget värde för ${f}`); return hel; }
    return ett !== undefined ? (REGEL[s].ett(d[f]) ? ett : flera).replace('#', () => tal(d[f], s)) : plats && !/[.!?:]\s*$/.test(m.slice(0, plats)) ? REGEL[s].mitt(varde(d[f], form, s)) : varde(d[f], form, s);
  });
}
// En rad ur loggen. Partier sparade före språkstödet har färdig text i m, och den visas som den är.
const rad = (r: { m?: string | null; k?: string; d?: Textdata | null }, s = sprak) => r.m != null ? r.m : t(r.k!, r.d, s);

// Första svenska eller engelska posten i webbläsarens lista avgör. Finns ingen av dem blir det engelska.
function valj(sprakLista?: readonly string[] | null, tvinga?: string | null): Sprakkod {
  if (Object.keys(TEXT).includes(tvinga!)) return tvinga as Sprakkod;
  for (const l of sprakLista || []) { const m = /^(sv|en)(?=$|[-_])/i.exec(l || ''); if (m) return m[1].toLowerCase() as Sprakkod; }
  return FORVAL;
}
const satt = (s: string) => sprak = Object.keys(TEXT).includes(s) ? s as Sprakkod : FORVAL;

// Allt som läses in, från sparat parti eller server, går genom rensa. Namn och nycklar i det hamnar i sidans HTML, så tecken som kan bli taggar tas bort.
function rensa<T>(x: T): T {
  if (typeof x === 'string') return x.replace(/[<>&"'`]/g, '') as T & string;
  if (x && typeof x === 'object') for (const k of Object.keys(x) as (keyof T)[]) x[k] = rensa(x[k]);
  return x;
}

// Partier sparade före språkstödet har skurkarnas svenska namn i tillståndet. Byt dem mot id, resten läses som förut.
function lyft<P extends Partial<Parti>>(S: P): P {
  rensa(S);
  const id = (n: string) => { const k = Object.keys(TEXT.sv).find(k => k.startsWith('skurk.') && TEXT.sv[k] === n); return k ? k.slice(6) : n; };
  for (const a of S.armies || []) if (a.vill) a.vill = id(a.vill);
  for (const x of S.sites || []) if (x.name) x.name = id(x.name);
  return S;
}

root.Sprak = {TEXT, t, rad, tal, lista, finns, valj, satt, lyft, rensa, fel, get sprak() { return sprak; }};
if (typeof module !== 'undefined') module.exports = root.Sprak;
})(typeof globalThis !== 'undefined' ? globalThis : this);
