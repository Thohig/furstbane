// Sparade resor i Den tomma tronen: en packad fil per resa, <id>.resa med rättigheterna 600, i en egen mapp. De tar därför aldrig plats från partierna i lager.ts.
// En resa sparas i RESA.sparas räknat från senaste besöket, och varje besök börjar om tiden. En resa tas aldrig bort för att göra plats åt en annan: är det fullt får ingen ny börja.
// Nyckeln och resekoden ligger bara som avtryck i filen. Skriv aldrig ut något ur den i loggen.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';

export const RESFORMAT = 1;
const DYGN = 24 * 60 * 60_000;
export const RESA = { sparas: 90 * DYGN, antal: 2000, byte: 40 << 20, /** uppackad, mot en trasig eller påhittad fil */ storst: 4 << 20 };
export const avtryck = (hemlighet: string): string => createHash('sha256').update(hemlighet).digest('hex');

export interface Sparadresa {
  format: number; ver: number; id: string; skapad: number;
  /** avtryck av webbläsarens nyckel. En enhet åt gången: den som kommer med resekoden får en ny nyckel, och den gamla slutar gälla */
  nyckel: string;
  /** avtryck av resekoden */
  kod: string;
  /** motorns läge, allt som behövs för att fortsätta */
  S: unknown;
}
interface Post { byte: number; besok: number; nyckel: string; kod: string; /** från en annan version av reglerna eller filen */ gammal: boolean }
export interface Reselagerval { mapp: string; ver: number; logg(text: string): void; /** klockslag i millisekunder */ datum(): number; granser?: Partial<typeof RESA> }

export class Reselager {
  private val: Reselagerval;
  private gr: typeof RESA;
  private poster = new Map<string, Post>();
  constructor(val: Reselagerval) { this.val = val; this.gr = { ...RESA, ...val.granser }; mkdirSync(val.mapp, { recursive: true, mode: 0o700 }); this.lasAlla(); }
  get antal(): number { return this.poster.size; }
  get byte(): number { let n = 0; for (const x of this.poster.values()) n += x.byte; return n; }
  /** ingen ny resa får plats. De som finns går alltid att spara */
  fullt(): boolean { return this.antal >= this.gr.antal || this.byte >= this.gr.byte; }
  finns(id: string): boolean { return this.poster.has(id); }
  /** id för den som har nyckeln eller koden, annars null. gammal: resan är från en annan version och går inte att fortsätta */
  hitta(sort: 'nyckel' | 'kod', hemlighet: string): { id: string; gammal: boolean } | null {
    const a = avtryck(hemlighet); for (const [id, x] of this.poster) if (x[sort] === a) return { id, gammal: x.gammal }; return null;
  }
  private fil(id: string, slut = 'resa'): string { return `${this.val.mapp}/${id}.${slut}`; }

  /** Läser resan och räknar det som ett besök. null: den finns inte, eller går inte att läsa och har lagts undan */
  las(id: string): Sparadresa | null {
    const x = this.poster.get(id); if (!x || x.gammal) return null;
    try { const r = this.packaUpp(id); this.besok(id); return r; } catch { this.trasig(id); return null; }
  }
  /** Spelaren är här: tiden börjar om. Filens datum är klockan, så inget behöver packas om */
  besok(id: string): void { const x = this.poster.get(id); if (!x) return; x.besok = this.val.datum(); try { utimesSync(this.fil(id), x.besok / 1000, x.besok / 1000); } catch { /* nästa gång den sparas rättas datumet */ } }
  /** Kastar om filen inte går att skriva. Den förra finns då kvar hel */
  skriv(r: Sparadresa): void {
    const tmp = this.fil(r.id, 'tmp'), d = gzipSync(JSON.stringify(r));
    try { writeFileSync(tmp, d, { mode: 0o600 }); renameSync(tmp, this.fil(r.id)); } catch (e) { try { rmSync(tmp, { force: true }); } catch { /* tas bort vid nästa start */ } throw e; }
    this.poster.set(r.id, { byte: d.length, besok: 0, nyckel: r.nyckel, kod: r.kod, gammal: false }); this.besok(r.id);
  }
  /** spelaren gav upp resan */
  bort(id: string): void { this.poster.delete(id); rmSync(this.fil(id), { force: true }); rmSync(this.fil(id, 'tmp'), { force: true }); }
  /** Resorna som ingen har besökt på 90 dygn. Anropas någon gång per dygn, aldrig för en resa som är öppen: ett besök räknas medan den spelas */
  stada(): number { let n = 0; const nu = this.val.datum(); for (const [id, x] of this.poster) if (nu - x.besok > this.gr.sparas) { this.bort(id); n++; } return n; }

  private packaUpp(id: string): Sparadresa {
    const r = JSON.parse(gunzipSync(readFileSync(this.fil(id)), { maxOutputLength: this.gr.storst }).toString('utf8')) as Sparadresa;
    if (r.id !== id || !Number.isFinite(r.skapad) || typeof r.S !== 'object' || r.S === null || [r.nyckel, r.kod].some(x => !/^[0-9a-f]{64}$/.test(x))) throw new Error('fel innehåll');
    return r;
  }
  private trasig(id: string): void { this.poster.delete(id); try { renameSync(this.fil(id), this.fil(id, 'trasig')); } catch { /* ligger kvar till nästa start */ } this.val.logg(`Resan ${id} gick inte att läsa och är undanlagd`); }
  private lasAlla(): void {
    const nu = this.val.datum();
    for (const namn of readdirSync(this.val.mapp)) {
      const vag = `${this.val.mapp}/${namn}`, id = /^([a-z0-9]{6})\.resa$/.exec(namn)?.[1];
      let s; try { s = statSync(vag); if (namn.endsWith('.tmp') || (namn.endsWith('.trasig') && nu - s.mtimeMs > 7 * DYGN)) { rmSync(vag, { force: true }); continue; } } catch { continue; }
      if (!id) continue;
      if (nu - s.mtimeMs > this.gr.sparas) { rmSync(vag, { force: true }); continue; }
      try { const r = this.packaUpp(id); this.poster.set(id, { byte: s.size, besok: s.mtimeMs, nyckel: r.nyckel, kod: r.kod, gammal: r.format !== RESFORMAT || r.ver !== this.val.ver }); }
      catch (e) { if ((e as { code?: string }).code === 'EACCES' || (e as { code?: string }).code === 'EMFILE') this.val.logg(`Resan ${id} gick inte att öppna och ligger kvar`); else this.trasig(id); }
    }
    this.val.logg(`Sparade resor: ${this.antal}`);
  }
}
