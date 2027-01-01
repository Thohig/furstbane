// En förbindelse till resan i Den tomma tronen: meddelandena i delat/resprotokoll.ts till Resor och tillbaka, och gränserna per adress. index.ts äger själva förbindelsen.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { RESPROTOKOLL } from '../delat/resprotokoll.ts';
import type { ResIn, Reskod, ResUt } from '../delat/resprotokoll.ts';
import { Reselager } from './reselager.ts';
import { Resor } from './resrum.ts';
import type { Resrum } from './resrum.ts';
import { felText, Takt } from './rum.ts';
import type { Klocka } from './rum.ts';

/** en kod som följde med utläggningen: bara saltet och summan, se deploy/lagg-kod.mjs */
export interface Inbyggd { salt: string; summa: string }
/** samma sak står i deploy/lagg-kod.mjs, och prov/verktyg/laggkod.prov.mjs jämför dem */
export const summa = (t: string, salt = ''): string => createHash('sha256').update(salt + t.normalize('NFC').toLowerCase().replace(/[\s-]+/g, ' ').trim()).digest('hex');
const MIN = 60_000, DYGN = 24 * 60 * MIN;
export const RESGRANSER = { nyaPerTimme: 10, felKoderPerTimme: 20, oppnaPerAdress: 6, oppna: 80, /** utan resa på förbindelsen */ utanResa: 5 * MIN };
export interface Resval { mapp: string; ver: number; klocka: Klocka; logg(text: string): void; datum?: () => number; granser?: Partial<typeof RESGRANSER>; /** filen med koden till läget. Saknas filen är läget stängt. Utan las är det öppet, bara för prov och den egna datorn */ las?: string; /** gäller när filen saknas */ lasInbyggd?: Inbyggd | null }
export interface Resklient { ip: string; send(m: ResUt): void; stang(varfor: string): void }
interface Har { rum: Resrum | null; /** har rätt kod till läget */ inne: boolean; slutaVanta: () => void }

export class Resnat {
  private val: Resval; private gr: typeof RESGRANSER; private lager: Reselager; private resor: Resor; private nya: Takt; private felKoder: Takt;
  private klienter = new Map<Resklient, Har>(); private sluta: () => void = () => {};
  constructor(val: Resval) {
    const datum = val.datum ?? (() => Date.now()); this.val = val; this.gr = { ...RESGRANSER, ...val.granser };
    this.lager = new Reselager({ mapp: val.mapp, ver: val.ver, logg: val.logg, datum }); this.resor = new Resor(this.lager, val.ver, datum);
    this.nya = new Takt(this.gr.nyaPerTimme, 60 * MIN, val.klocka.nu); this.felKoder = new Takt(this.gr.felKoderPerTimme, 60 * MIN, val.klocka.nu); this.stada();
  }
  /** så många som reser just nu */
  get antal(): number { let n = 0; for (const x of this.klienter.values()) if (x.rum) n++; return n; }
  stang(): void { this.sluta(); for (const k of [...this.klienter.keys()]) this.bort(k); }
  /** en gång per dygn. De öppna räknas som besökta först */
  private stada(): void {
    this.sluta = this.val.klocka.om(DYGN, () => { try { for (const x of this.klienter.values()) if (x.rum) this.lager.besok(x.rum.id); const n = this.lager.stada(); if (n) this.val.logg(`${n} resor hade inte besökts på länge och är borttagna`); } catch (e) { this.val.logg(`Städningen av resor gav fel: ${felText(e)}`); } this.stada(); });
  }
  /** Koden läses varje gång, så att den går att byta utan att starta om servern. Den får aldrig stå i loggen */
  private koden(): ((ord: string) => boolean) | null {
    let t = ''; try { t = readFileSync(this.val.las!, 'utf8').trim(); } catch { /* ingen fil */ }
    const i = this.val.lasInbyggd; return t ? ord => summa(ord) === summa(t) : i ? ord => summa(ord, i.salt) === i.summa : null;
  }
  hej(k: Resklient): void {
    const last = this.val.las !== undefined; if (last && !this.koden()) { k.send({ t: 'resa-nej', kod: 'stangt' }); return k.stang('stängt'); }
    const har: Har = { rum: null, inne: !last, slutaVanta: () => {} }; this.klienter.set(k, har); this.vanta(k, har); k.send({ t: 'resa-valkommen', last });
  }
  bort(k: Resklient): void { const x = this.klienter.get(k); if (!x) return; x.slutaVanta(); this.klienter.delete(k); if (x.rum) this.resor.stang(x.rum); }
  private vanta(k: Resklient, x: Har): void { x.slutaVanta(); x.slutaVanta = this.val.klocka.om(this.gr.utanResa, () => k.stang('stilla')); }
  private lamna(k: Resklient, x: Har): void { if (x.rum) this.resor.stang(x.rum); x.rum = null; this.vanta(k, x); }
  /** Plats för en resa till? Den som redan har en öppen på förbindelsen byter bara */
  private plats(k: Resklient, x: Har): Reskod | null {
    if (x.rum) return null; let egna = 0; for (const [q, y] of this.klienter) if (y.rum && q.ip === k.ip) egna++;
    return egna >= this.gr.oppnaPerAdress ? 'manga' : this.antal >= this.gr.oppna ? 'fullt' : null;
  }
  private borja(k: Resklient, x: Har, rum: Resrum, mer: { nyckel?: string; kod?: string } = {}): void {
    if (x.rum && x.rum !== rum) this.resor.stang(x.rum);
    // samma resa i en annan flik eller på en annan enhet: den senaste gäller
    for (const [q, y] of this.klienter) if (q !== k && y.rum?.id === rum.id) { y.rum = null; this.vanta(q, y); q.send({ t: 'resa-nej', kod: 'tagen' }); }
    x.slutaVanta(); x.rum = rum; k.send({ t: 'resa', vy: rum.vy(), ...mer });
  }
  ta(k: Resklient, m: ResIn): void {
    const x = this.klienter.get(k), nej = (kod: Reskod, nr?: number): void => k.send({ t: 'resa-nej', kod, ...(nr === undefined ? null : { nr }) }); if (!x) return;
    if (!x.inne && m.t !== 'resa-las') return nej('last', m.t === 'resa-o' ? m.nr : undefined);
    switch (m.t) {
      case 'resa-las': {
        if (x.inne) return k.send({ t: 'resa-valkommen', last: false }); if (this.felKoder.full(k.ip)) return nej('manga');
        const ratt = this.koden(); if (!ratt?.(m.ord)) { this.felKoder.ta(k.ip); return nej('last'); }
        x.inne = true; return k.send({ t: 'resa-valkommen', last: false });
      }
      case 'resa-hej': return nej('fas');
      case 'resa-ny': {
        const hinder = this.plats(k, x); if (hinder) return nej(hinder); if (!this.nya.ta(k.ip)) return nej('manga');
        const r = this.resor.ny(m.rike as 0, m.namn); return r ? this.borja(k, x, r.rum, { nyckel: r.nyckel, kod: r.kod }) : nej('fullt');
      }
      case 'resa-nyckel': { const hinder = this.plats(k, x); if (hinder) return nej(hinder); const r = this.resor.medNyckel(m.nyckel); return typeof r === 'string' ? nej(r) : this.borja(k, x, r); }
      case 'resa-kod': {
        if (this.felKoder.full(k.ip)) return nej('manga'); const hinder = this.plats(k, x); if (hinder) return nej(hinder);
        const r = this.resor.medKod(m.kod); if (r === 'borta') { this.felKoder.ta(k.ip); return nej('kod'); } return r === 'gammal' ? nej('gammal') : this.borja(k, x, r.rum, { nyckel: r.nyckel });
      }
      case 'resa-o': {
        if (!x.rum) return nej('fas', m.nr); const { t: _t, nr, ...o } = m;
        try { const r = x.rum.order(o); return 'fel' in r ? nej(r.fel, nr) : k.send({ t: 'resa-svar', nr, ...r }); }
        catch (e) { this.val.logg(`En order i en resa gav fel: ${felText(e)}`); return nej('fel', nr); }
      }
      case 'resa-lamna': this.lamna(k, x); return k.send({ t: 'resa-slut' });
      case 'resa-ge-upp': if (!x.rum) return nej('fas'); this.resor.geUpp(x.rum); x.rum = null; this.vanta(k, x); return k.send({ t: 'resa-slut' });
    }
  }
}
export { RESPROTOKOLL };
