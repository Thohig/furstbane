// Sparade partier: en fil per parti, <id>.json med rättigheterna 600 (PLAN.md avsnitt 8 och 9).
// Filen skrivs först till .tmp och byter sedan namn, så att ett avbrott aldrig lämnar en halv fil.
// Filerna innehåller partinyckeln. Skriv aldrig ut något ur dem i loggen.
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import type { Granser, Tider } from '../delat/tal.ts';
import type { Handelse, In, Langd, Niva, Tomma, Ut, Seger } from '../delat/protokoll.ts';
import type { Strid } from '../delat/motor.ts';
import type { Partilage, Svar } from '../delat/vy.ts';
import { arEnsam } from './rum.ts';
import type { Partiplats } from './rum.ts';

/** Höjs när filen ändras. En fil med ett annat nummer går inte att läsa */
export const FORMAT = 3;

export interface Spelplats extends Partiplats {
  /** datorn spelar åt spelaren. Skiljer sig från S.players[p].typ när någon lämnar mitt i en tur */
  taget: boolean;
  villTillbaka: boolean;
  /** missade turer i rad */
  missade: number;
  /** bara under orderfasen: har sagt klar, och har gjort något alls */
  klar: boolean; aktiv: boolean;
}
type Par<T> = [T, T];
export interface Givet { ord: In<'strid'>['ord'] | null; magi?: In<'strid'>['magi'] }
/** En strid under stridsfasen. Listorna har anfallaren först */
export interface Slag {
  b: Strid;
  /** sidan har en människa som kunde välja striden när marschen var klar */
  kan: Par<boolean>;
  /** spelaren har lämnat över resten till datorn */
  av: Par<boolean>;
  /** missade rundor i rad */
  missade: Par<number>;
  /** order för rundan som väntar. ord är null när tiden gick ut */
  givet: Par<Givet | null>;
}
/** Allt som behövs för att fortsätta partiet. Inga klockslag för klockorna: fasen börjar om med full tid */
export interface Sparat {
  format: number; ver: number; id: string; skapad: number; andrad: number;
  /** partinyckeln */
  nyckel: string;
  installning: { antal: number; tomma: Tomma; langd: Langd; niva?: Niva; odet?: boolean };
  platser: Spelplats[];
  fas: 'order' | 'strid' | 'slut'; paus: boolean;
  /** S, bas, minne, mål och lösen */
  l: Partilage;
  /** platserna som datorn ska planera åt den här turen men inte har hunnit med */
  attPlanera: number[];
  /** orderfasens tid är ute */
  tidUte: boolean;
  /** marschen ritas fortfarande när nästa klocka startar */
  marschtid: boolean;
  /** rapporten från förra turen, per plats */
  rapporter: Handelse[][];
  /** utgången av spelarens egen strid förra turen, per plats. Skickas med den nya turens vy */
  seger: (Seger | null)[];
  /** stridsfasen: marschen som varje människa fick, striderna i motorns ordning, valen (-1 väntar, null ingen) och svaren */
  marsch: (Ut<'marsch'> | null)[]; strider: Slag[]; val: (number | null)[]; svar: Svar[];
  /** stridsfasens tak är nått, och striderna är avslutade så att bara frågor är kvar */
  tak: boolean; avslutat: boolean;
}

export interface Lager {
  las(id: string): string | null;
  /** vilar: partiet är pausat eller slut, och får tas bort när det blir fullt */
  skriv(id: string, text: string, vilar: boolean, ensam: boolean): void;
  bort(id: string): void;
  /** inget mer får plats, inte ens om de vilande tas bort. Partier mot datorn (ensam) har egna tak */
  fullt(ensam: boolean): boolean;
  /** anropas i stället för bort() när ett vilande parti måste bort för att göra plats */
  kasta: (id: string) => void;
}

/** Partier i minnet, för prov och när ingen mapp är angiven. En omstart glömmer dem */
export class Minneslager implements Lager {
  filer = new Map<string, string>();
  kasta = (id: string): void => this.bort(id);
  las(id: string): string | null { return this.filer.get(id) ?? null; }
  skriv(id: string, text: string): void { this.filer.set(id, text); }
  bort(id: string): void { this.filer.delete(id); }
  fullt(): boolean { return false; }
}

export interface Lagerval { mapp: string; granser: Granser; tider: Tider; logg(text: string): void; /** klockslag i millisekunder */ datum(): number }
export interface Inlast { partier: Sparat[]; /** nycklarna till partier från en annan version av reglerna eller filen */ gamla: string[] }

export class Fillager implements Lager {
  private val: Lagerval;
  private poster = new Map<string, { byte: number; andrad: number; vilar: boolean; ensam: boolean }>();
  kasta = (id: string): void => this.bort(id);
  constructor(val: Lagerval) { this.val = val; mkdirSync(val.mapp, { recursive: true, mode: 0o700 }); }
  /** de partier som har en fil */
  get finns(): ReadonlySet<string> { return new Set(this.poster.keys()); }
  private fil(id: string, slut = 'json'): string { return `${this.val.mapp}/${id}.${slut}`; }

  las(id: string): string | null { try { return readFileSync(this.fil(id), 'utf8'); } catch { return null; } }
  skriv(id: string, text: string, vilar: boolean, ensam: boolean): void {
    const tmp = this.fil(id, 'tmp');
    try { writeFileSync(tmp, text, { mode: 0o600 }); renameSync(tmp, this.fil(id)); } catch (e) {
      // en halv fil får inte ta plats på en disk som redan är full
      try { rmSync(tmp, { force: true }); } catch { /* tas bort vid nästa start */ }
      // ett parti som just har väckts får inte räknas som vilande: då kunde det tas bort mitt i spelet för att göra plats
      const post = this.poster.get(id); if (post && !vilar) post.vilar = false;
      throw e;
    }
    this.poster.set(id, { byte: Buffer.byteLength(text), andrad: this.val.datum(), vilar, ensam });
    this.stada(ensam, id);
  }
  bort(id: string): void { this.poster.delete(id); rmSync(this.fil(id), { force: true }); rmSync(this.fil(id, 'tmp'), { force: true }); }
  fullt(ensam: boolean): boolean { return this.over(ensam, 1) && ![...this.poster.values()].some(x => x.ensam === ensam && x.vilar); }

  private over(ensam: boolean, till = 0): boolean {
    const { filer, filerByte, ensamFiler, ensamFilerByte } = this.val.granser;
    let antal = till, byte = 0;
    for (const x of this.poster.values()) if (x.ensam === ensam) { antal++; byte += x.byte; }
    return antal > (ensam ? ensamFiler : filer) || byte > (ensam ? ensamFilerByte : filerByte);
  }
  /** över taken: de av samma slag som har vilat längst tas bort först, aldrig ett parti som pågår */
  private stada(ensam: boolean, utom?: string): void {
    while (this.over(ensam)) {
      const aldst = [...this.poster].filter(([id, x]) => x.ensam === ensam && x.vilar && id !== utom).sort((a, b) => a[1].andrad - b[1].andrad)[0];
      if (!aldst) return;
      this.kasta(aldst[0]);
      if (this.poster.has(aldst[0])) this.bort(aldst[0]);
    }
  }

  /** Vid start. En fil som inte går att läsa läggs undan och stoppar inget. ver är motorns version */
  lasAlla(ver: number): Inlast {
    const ut: Inlast = { partier: [], gamla: [] }, { tider, logg } = this.val, nu = this.val.datum();
    for (const namn of readdirSync(this.val.mapp)) {
      const vag = `${this.val.mapp}/${namn}`;
      try {
        if (namn.endsWith('.tmp') || (namn.endsWith('.trasig') && nu - statSync(vag).mtimeMs > tider.pausatSparas)) { rmSync(vag, { force: true }); continue; }
      } catch { continue; }
      const id = /^([a-z0-9]{6})\.json$/.exec(namn)?.[1];
      if (!id) continue;
      let text: string;
      // fel ägare eller för många öppna filer är inget fel på partiet: filen ligger kvar till nästa start
      try { text = readFileSync(vag, 'utf8'); } catch (e) { logg(`Partiet ${id} gick inte att öppna och ligger kvar: ${(e as { code?: string }).code}`); continue; }
      try {
        const d = JSON.parse(text) as Sparat;
        const hashar = d.platser.flatMap(x => (x.nyckelhash === null ? [] : [x.nyckelhash]));
        if (d.id !== id || !Number.isFinite(d.andrad) || !hashar.length || hashar.some(x => !/^[0-9a-f]{64}$/.test(x))) throw new Error('fel innehåll');
        if (nu - d.andrad > (d.fas === 'slut' ? tider.slutSparas : tider.pausatSparas)) { rmSync(vag, { force: true }); continue; }
        // går inte att fortsätta, men får ligga kvar tills den är för gammal: då får spelaren veta varför, och versionen går att backa
        const gammal = d.format !== FORMAT || d.ver !== ver || d.l.S.v !== ver;
        if (gammal) ut.gamla.push(...hashar); else ut.partier.push(d);
        this.poster.set(id, { byte: Buffer.byteLength(text), andrad: d.andrad, vilar: gammal || d.paus || d.fas === 'slut', ensam: arEnsam(d.platser) });
      } catch { this.trasig(id); }
    }
    this.stada(false); this.stada(true);
    ut.partier = ut.partier.filter(d => this.poster.has(d.id));
    logg(`Sparade partier: ${ut.partier.length}`);
    return ut;
  }
  /** Läggs undan i sju dygn */
  trasig(id: string): void {
    this.poster.delete(id);
    const nu = this.val.datum() / 1000;
    // tiden räknas från nu: annars försvinner ett parti som var pausat länge redan vid nästa start
    try { renameSync(this.fil(id), this.fil(id, 'trasig')); utimesSync(this.fil(id, 'trasig'), nu, nu); } catch { /* den ligger kvar till nästa start */ }
    this.val.logg(`Partiet ${id} gick inte att läsa och är undanlagt`);
  }
}
