// Resorna i Den tomma tronen: skapar, öppnar och kör spelarens order. Utan nät: index.ts skickar hit det som kommer och svaren tillbaka.
// Läget lämnar aldrig den här filen, bara vyn (delat/resvy.ts). Varje godtagen order sparas direkt, så att en omladdning aldrig ger nya tärningar.
import { randomBytes, randomInt } from 'node:crypto';
import { Engine } from '../delat/motor.ts';
import { medVarelser, runda } from '../delat/varelser.ts';
import { medForemal } from '../delat/nyaforemal.ts';
import type { Parti, Truppslag } from '../delat/motor.ts';
import { stridsorder } from '../delat/order.ts';
import { resvyFor } from '../delat/resvy.ts';
import type { Resvy } from '../delat/resvy.ts';
import type { Stridshandelse, Stridsvy } from '../delat/protokoll.ts';
import { KODORD } from '../delat/resprotokoll.ts';
import type { Resorder } from '../delat/resprotokoll.ts';
import { rundvy } from '../delat/vy.ts';
import { motena } from '../delat/moten.ts';
import * as R from '../delat/resa.ts';
import type { Handelse, Resparti } from '../delat/resa.ts';
import type { Rike } from '../motor/typer.ts';
import { avsloja, avtala, kallaTing, nyRival, tala, valsigna } from '../delat/ting.ts';
import { bytFolje, foljSaker, hjalpStrid, ragnaSkyddar, tyraFlyttar } from '../delat/foljeslagare.ts';
import * as T from '../delat/taverna.ts';
import type { Tavhinder } from '../delat/taverna.ts';
import * as U from '../delat/utrustning.ts';
import type { Hinder, Kroppsplats } from '../delat/utrustning.ts';
import { avtryck, RESFORMAT } from './reselager.ts';
import type { Reselager } from './reselager.ts';

/** KOPFURSTEN=0 stänger av Köpfursten i alla resor */
const RIVALEN_VILAR = process.env.KOPFURSTEN === '0';
/** en ny resa möter en av de tre rivalerna. RIVAL bestämmer vem i proven */
const RIVALER = ['kopfursten', 'marsken', 'profetissan'] as const;
const lottaRival = () => nyRival(RIVALER.find(r => r === process.env.RIVAL) ?? RIVALER[randomInt(RIVALER.length)]);

export type { Resorder };
export type Resfel = Hinder | Tavhinder['fel'] | 'slut' | 'vag' | 'hamn' | 'stad' | 'ogiltig';
/** h: det som hände, i ordning. runda: stridsrundan som spelades. klar: striden är slut, och h säger hur det gick */
export type Ressvar = { fel: Resfel } | { h: Handelse[]; runda?: Stridshandelse[]; /** striden efter rundan, även när den är slut */ strid?: Stridsvy; vy: Resvy };
export interface Nyresa { rum: Resrum; nyckel: string; kod: string; id: string; vy: Resvy }

const helt = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
medVarelser(Engine); medForemal(Engine);
const slaget = (t: unknown): t is Truppslag => typeof t === 'string' && Object.hasOwn(Engine.U, t);
const arFel = (x: unknown): x is { fel: Resfel } => typeof x === 'object' && x !== null && 'fel' in x;

/** En öppen resa. Ett fel kastas bara om motorn är trasig, och då gäller det som senast sparades */
export class Resrum {
  readonly id: string;
  private s: Resparti; private bild: number; private spara: (s: Resparti) => void;
  constructor(id: string, s: Resparti, bild: number, spara: (s: Resparti) => void) { this.id = id; this.s = s; this.bild = bild; this.spara = spara; }
  vy(): Resvy { return resvyFor(this.s, this.bild); }

  /** Kör ordern på en kopia. Går den inte, eller går den inte att spara, är läget som förut */
  order(o: Resorder): Ressvar {
    const s = JSON.parse(JSON.stringify(this.s)) as Resparti, r = this.utfor(s, o); if (arFel(r)) return r;
    const E = Engine.motorFor(s as Parti); if (!s.resa.strid) { R.boden(E, s); T.bordet(s); } // boden fylls på när hjälten kommer, så att vyn har varorna
    this.spara(s); this.s = s; return { ...r, vy: this.vy() };
  }
  private utfor(s: Resparti, o: Resorder): { fel: Resfel } | { h: Handelse[]; runda?: Stridshandelse[]; strid?: Stridsvy } {
    const E = Engine.motorFor(s as Parti), a = s.armies.find(x => x.owner === 0 && x.hero)!, b = s.resa.strid;
    const svar = (r: Handelse[] | { fel: Resfel } | Hinder | null): { fel: Resfel } | { h: Handelse[] } => (Array.isArray(r) ? { h: r } : r === null ? { h: [] } : typeof r === 'string' ? { fel: r } : r);
    if (o.o === 'runda' || o.o === 'avgor' || o.o === 'flytta' || o.o === 'skydda' || o.o === 'hjalp') {
      if (!b) return { fel: 'ogiltig' };
      if (o.o === 'flytta' || o.o === 'skydda') { const f = o.o === 'flytta' ? tyraFlyttar(s, b, o.trupp, o.till) : ragnaSkyddar(s, b, o.trupp); return f ?? { h: [], strid: rundvy(b, [], 0).strid }; }
      if (o.o === 'hjalp') return hjalpStrid(E, s, b, o.vem, { trupp: o.trupp, till: o.till }) ?? { h: [], strid: rundvy(b, [], 0).strid };
      if (o.o === 'avgor') { while (!b.done) runda(E, s, b, E.aiBattle(b, 0), E.aiBattle(b, 1)); return svar(R.efterStrid(E, s)); }
      const ev = runda(E, s, b, stridsorder(b, 0, o.ord, o.magi), E.aiBattle(b, 1)), { h: handelser, strid } = rundvy(b, ev, 0);
      if (!b.done) return { h: [], runda: handelser, strid };
      const r = svar(R.efterStrid(E, s)); return arFel(r) ? r : { ...r, runda: handelser, strid };
    }
    if (b) return { fel: 'strid' };
    if (s.resa.slut && s.resa.slut.vem !== 'du') return { fel: 'slut' };
    if (s.resa.taverna?.spel && o.o !== 'sla' && o.o !== 'nog') return { fel: 'spel' }; // insatsen ligger på bordet: partiet måste avgöras först
    switch (o.o) {
      case 'ga': return helt(o.i) ? svar(R.ga(E, s, o.i)) : { fel: 'ogiltig' };
      case 'valj': return svar(R.valj(E, s, o.id, o.val));
      case 'folj': return svar(bytFolje(s, o.vem, o.med));
      case 'foljsak': { const f = foljSaker(s, o.vem, { gor: o.gor, id: o.id }); if (!f) R.se(E, s); return svar(f?.fel ?? null); }
      case 'foljskot': { const f = foljSaker(s, o.vem, { gor: o.sjalv ? 'sjalv' : 'jag' }); if (!f) R.se(E, s); return svar(f?.fel ?? null); }
      case 'hogst': return svar(T.hogst(E, s, o.insats));
      case 'tretton': return svar(T.trettonBorja(E, s, o.insats));
      case 'hogstsak': return svar(T.hogstSak(E, s, o.id));
      case 'trettonsak': return svar(T.trettonSak(E, s, o.id));
      case 'sla': case 'nog': return svar(T.trettonVidare(E, s, o.o === 'sla'));
      case 'rykte': return svar(T.rykte(E, s));
      case 'ting': return svar(kallaTing(s));
      case 'avsloja': return svar(avsloja(s));
      case 'envig': return svar(R.envigen(E, s));
      case 'avtal': return svar(avtala(s));
      case 'tala': return svar(tala(s));
      case 'valsigna': return svar(valsigna(s));
      case 'dag': return svar(R.nyDag(E, s));
      case 'moten': { const m = motena(s); if (o.pa) delete m.av; else { m.av = true; m.nu = null; } return { h: [] }; }
      case 'stanna': R.stanna(s); return { h: [] };
      case 'segla': return helt(o.stad) ? svar(R.segla(E, s, o.stad)) : { fel: 'ogiltig' };
      case 'kop': return slaget(o.slag) ? svar(R.kopTrupp(E, s, o.slag, o.n)) : { fel: 'ogiltig' };
      case 'lamna': return slaget(o.slag) ? svar(R.lamna(s, o.slag, o.n)) : { fel: 'ogiltig' };
      case 'hamta': return slaget(o.slag) ? svar(R.hamta(E, s, o.slag, o.n)) : { fel: 'ogiltig' };
      case 'pa': { const f = U.taPa(E, s, a, o.id); return f ? { fel: f } : svar(R.tagenPa(E, s, o.id)); }
      case 'foga': { const f = U.foga(s, a, o.id); return svar(typeof f === 'string' ? f : [{ typ: 'fogat', f: f.f }]); }
      case 'av': return U.KROPP.includes(o.plats as Kroppsplats) ? svar(U.taAv(E, s, a, o.plats as Kroppsplats)) : { fel: 'ogiltig' };
      case 'las': return typeof o.pa === 'boolean' ? svar(U.las(s, a, o.id, o.pa)) : { fel: 'ogiltig' };
      case 'slang': return svar(U.slang(s, a, o.id));
      case 'vara': return svar(U.kopVara(s, a, o.id, 0, R.kopMer(s)));
      case 'salj': return svar(U.saljSak(s, a, o.id, s.varld.trakter[s.varld.ruta[a.i]].namn, 0, R.saljMer(s)));
      default: return { fel: 'ogiltig' };
    }
  }
}

const TECKEN = 'abcdefghijklmnopqrstuvwxyz0123456789', dra = (n: number): string => Array.from({ length: n }, () => TECKEN[randomInt(TECKEN.length)]).join('');
const nyNyckel = (): string => randomBytes(16).toString('hex'), nyKod = (): string => Array.from({ length: 4 }, () => randomInt(KODORD)).join('-');
/** bilden räknas ur id:t, så att kartan ser likadan ut varje gång utan att säga något om världens frö */
const bildFor = (id: string): number => Number.parseInt(avtryck(`bild ${id}`).slice(0, 7), 16);

export class Resor {
  private lager: Reselager; private ver: number; private datum: () => number; private oppna = new Map<string, Resrum>();
  constructor(lager: Reselager, ver: number, datum: () => number) { this.lager = lager; this.ver = ver; this.datum = datum; }

  /** null: det är fullt. Nyckeln stannar i webbläsaren, och koden visas för spelaren */
  ny(rike: Rike, namn?: string): Nyresa | null {
    if (this.lager.fullt()) return null;
    let id = dra(6); while (this.lager.finns(id)) id = dra(6);
    let kod = nyKod(); while (this.lager.hitta('kod', kod)) kod = nyKod();
    const nyckel = nyNyckel(), s = R.nyResa(Engine, () => randomInt(2 ** 32) / 2 ** 32, rike, namn); s.bok.rival = lottaRival(); s.bok.rival.vilar = RIVALEN_VILAR; R.boden(Engine.motorFor(s as Parti), s); T.bordet(s);
    const rum = this.rum(id, s, this.datum(), avtryck(nyckel), avtryck(kod)); this.skriv(id, s, this.datum(), avtryck(nyckel), avtryck(kod)); this.oppna.set(id, rum); return { rum, nyckel, kod, id, vy: rum.vy() };
  }
  /** Fortsätter på samma enhet. gammal: resan är från en annan version av reglerna */
  medNyckel(nyckel: string): Resrum | 'borta' | 'gammal' { const x = this.lager.hitta('nyckel', nyckel); return !x ? 'borta' : x.gammal ? 'gammal' : this.las(x.id); }
  /** Fortsätter på en annan enhet. Den får en ny nyckel, och den förra enheten kommer inte längre in utan koden. Den som anropar måste begränsa antalet försök */
  medKod(kod: string): { rum: Resrum; nyckel: string } | 'borta' | 'gammal' {
    const x = this.lager.hitta('kod', kod); if (!x) return 'borta'; if (x.gammal) return 'gammal';
    const r = this.lager.las(x.id); if (!r) return 'borta'; const nyckel = nyNyckel(), s = (r.S as Resparti); this.skriv(x.id, s, r.skapad, avtryck(nyckel), r.kod);
    const rum = this.rum(x.id, s, r.skapad, avtryck(nyckel), r.kod); this.oppna.set(x.id, rum); return { rum, nyckel };
  }
  /** rummet gäller fortfarande. En annan enhet kan ha tagit över med koden */
  galler(rum: Resrum): boolean { return this.oppna.get(rum.id) === rum; }
  /** spelaren gick. Resan ligger redan på disken */
  stang(rum: Resrum): void { if (this.galler(rum)) { this.lager.besok(rum.id); this.oppna.delete(rum.id); } }
  geUpp(rum: Resrum): void { if (this.galler(rum)) { this.oppna.delete(rum.id); this.lager.bort(rum.id); } }

  private las(id: string): Resrum | 'borta' {
    const r = this.lager.las(id); if (!r) return 'borta'; const S = r.S as Resparti; S.bok.rival ??= nyRival(); S.bok.rival.vilar = RIVALEN_VILAR; S.resa.slut ??= null; /* resor från före tinget */ if (!S.resa.strid) T.bordet(S); const rum = this.rum(id, r.S as Resparti, r.skapad, r.nyckel, r.kod); this.oppna.set(id, rum); return rum;
  }
  private rum(id: string, s: Resparti, skapad: number, nyckel: string, kod: string): Resrum {
    const rum: Resrum = new Resrum(id, s, bildFor(id), t => { if (!this.galler(rum)) throw new Error('resan är öppen på en annan plats'); this.skriv(id, t, skapad, nyckel, kod); }); return rum;
  }
  private skriv(id: string, S: Resparti, skapad: number, nyckel: string, kod: string): void { this.lager.skriv({ format: RESFORMAT, ver: this.ver, id, skapad, nyckel, kod, S }); }
}
