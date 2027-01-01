// Det som klientens skript har gemensamt. Filen innehåller bara typer och blir ingen fil på sidan.
// Varje skript lägger en sak på sidan, till exempel Sprak, och beskriver den själv överst i sin egen fil.

/** Reglernas typer, se motor/typer.ts */
type Parti = import('../motor/typer.ts').Parti;
type Truppslag = import('../motor/typer.ts').Truppslag;
type Trupp = import('../motor/typer.ts').Trupp;
type Vara = import('../motor/typer.ts').Vara;
type Kopmansvy = import('../motor/typer.ts').Kopmansvy;
type Magi = import('../motor/typer.ts').Magi;
type Foremalsnamn = import('../motor/typer.ts').Foremalsnamn;
type Klassnamn = import('../motor/typer.ts').Klassnamn;
type Uppdragstyp = import('../motor/typer.ts').Uppdrag['typ'];
type Uppdragsval = import('../motor/typer.ts').Uppdragsval;
type Uppdragsvy = import('../motor/typer.ts').Uppdragsvy;
type Fyndfraga = import('../motor/typer.ts').Fyndfraga;
type Guldvy = import('../motor/typer.ts').Guldvy;
type Arme = import('../motor/typer.ts').Arme;
type Stad = import('../motor/typer.ts').Stad;
type Hjalte = import('../motor/typer.ts').Hjalte;
type Kistval = import('../motor/typer.ts').Kistval;
type Vinst = import('../motor/typer.ts').Vinst;
type Steg = import('../motor/typer.ts').Steg;
type Strid = import('../motor/typer.ts').Strid;
type Stridsorder = import('../motor/typer.ts').Stridsorder;
type Stridshandelse = import('../motor/typer.ts').Stridshandelse;
type Magiorder = import('../motor/typer.ts').Magiorder;
type Motor = import('../motor/engine.ts').Motor;
/** Meddelandena mellan sidan och servern, se delat/protokoll.ts */
type FranKlient = import('../delat/protokoll.ts').FranKlient;
type FranServer = import('../delat/protokoll.ts').FranServer;
type Ut<T extends FranServer['t']> = import('../delat/protokoll.ts').Ut<T>;
type Order = import('../delat/protokoll.ts').Order;
type Vy = import('../delat/protokoll.ts').Vy;
type Eget = import('../delat/protokoll.ts').Eget;
type Lage = import('../delat/protokoll.ts').Lage;
type Slutlage = import('../delat/protokoll.ts').Slutlage;
type Seger = import('../delat/protokoll.ts').Seger;
type Namn = import('../delat/protokoll.ts').Namn;
/** Rutans nummer på kartan: rad × bredd + kolumn */
type Ruta = number;
type Rita = CanvasRenderingContext2D;

/** Sidans motor, spel/engine.js */
declare var Engine: Motor;

/** Ett ark med rutor: måtten på en ruta, C kolumner, ankaret (marken mitt under figuren), punkter per meter och åt vilket håll figuren tittar */
interface Arkmatt { w: number; h: number; C: number; ax: number; ay: number; ppu: number; vand: number }
interface Hjaltefigur extends Arkmatt { fil: string; /** banerstångens topp och fäste i varje ruta: x, y, x, y */ fana: [number, number, number, number][]; portratt: { fil: string; s: number } }
interface Kulle { fil: string; w: number; h: number; ax: number; ay: number; ppu: number; topp: number }
/** Bildernas mått, gjorda av skripten i koncept/: spel/strid/data.js, hjaltar.js och miljoer.js */
interface Stridsdata {
  figurer: { [namn: string]: Arkmatt };
  hjaltar?: { figurer: { [id: string]: Hjaltefigur }; kullar?: Kulle[] };
}
declare var STRID_DATA: Stridsdata;

/** Det som index.html lämnar till stadsvyn och handeln varje gång panelerna ritas om. a är den valda hjältens armé */
interface Panellage {
  S: Klientparti; E: Motor; K: Kopplingen & { fler?: boolean }; jag: number;
  /** pågår samma parti fortfarande? */
  galler(k: Kopplingen): boolean;
  toast(text: string): void;
  sel: { i: Ruta; a?: number | null } | null; a?: Arme | null;
  /** staden där ett val pågår i panelen, till exempel vem som ska värvas */
  varv: Ruta | null; flik: string | null; plan: boolean;
  karta: { plats(i: Ruta): number[]; visa(i: Ruta): void };
  hero(): Arme | null | undefined; select(i: Ruta | null, aid?: number): void; panel(): void; redraw(): void; slapp(): void;
  /** truppens förmågor, truppernas namn och antal som text */
  skills(t: Truppslag): string; list(units: Trupp[]): string; truppnamn(t: Truppslag): string; trupper(n: number, t: Truppslag): string;
}

type Odestyp = import('../motor/typer.ts').Odestyp;
type Jokerkort = import('../motor/typer.ts').Jokerkort;
/** Finns när ett skript körs i Node, i proven */
declare var module: { exports: unknown } | undefined;

// ---- tillagt när de mindre filerna fick riktiga typer
type Stridstrupp = import('../motor/typer.ts').Stridstrupp;
/** Webbläsaren gör själv om tal och sant eller falskt till text, och koden räknar med det */
interface Element { setAttribute(namn: string, varde: number | boolean): void }
interface CanvasText { fillText(text: number, x: number, y: number): void }
