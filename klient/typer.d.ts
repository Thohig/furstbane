// Det som klientens skript har gemensamt. Filen innehåller bara typer och blir ingen fil på sidan.
// Varje skript lägger en sak på sidan, till exempel Sprak, och beskriver den själv överst i sin egen fil.

/** Reglernas typer, se motor/typer.ts */
type Parti = import('../motor/typer.ts').Parti;
type Truppslag = import('../motor/typer.ts').Truppslag;
type Magi = import('../motor/typer.ts').Magi;
type Foremalsnamn = import('../motor/typer.ts').Foremalsnamn;
type Klassnamn = import('../motor/typer.ts').Klassnamn;
type Uppdragstyp = import('../motor/typer.ts').Uppdrag['typ'];
/** Rutans nummer på kartan: rad × bredd + kolumn */
type Ruta = number;
type Rita = CanvasRenderingContext2D;

/** Sidans motor, spel/engine.js */
declare var Engine: typeof import('../motor/engine.ts').Engine;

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

/** Finns när ett skript körs i Node, i proven */
declare var module: { exports: unknown } | undefined;
