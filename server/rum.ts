// Öppna spel och väntrum: vem som sitter var, inställningarna, starten och nycklarna till platserna.
// Filen vet inget om nätet och inget om reglerna. Nätet (index.ts) ger en Klient per förbindelse, och själva
// partiet kommer från en Partifabrik. Tiden går genom Klocka, så att proven slipper vänta.
//
// ---- Gränssnittet mot partiet (parti.ts och lager.ts, steg S2 och S3)
// Hallen äger nycklarna, namnen och vem som är ansluten. Partiet känner bara spelarnumret p, och 0 är inte speciellt.
// 1. När någon startar anropas fabrik.skapa(start). Riken är då utdelade och tomma platser är borta eller datorer.
// 2. Hallen anropar anslut(p) för varje ansluten människa, både vid starten och när någon kommer tillbaka. Partiet
//    svarar med vy (och marsch, strid, fragor, slut) genom start.ut(p, meddelande). ut till någon som inte är
//    ansluten försvinner tyst. anslut(p) kan komma två gånger utan bruten(p) emellan, när en ny flik tar över platsen.
// 3. bruten(p) när förbindelsen bryts. ta(p, m) för varje meddelande, redan kontrollerat till formen. lamna kommer
//    också den vägen, och efter det är p inte ansluten.
// 4. start.klar() när partiet ska glömmas: nycklarna slutar gälla.
// 5. Sparade partier läggs in med hall.aterta(). Då behövs Partiplats.namn och nyckelhash från filen. Servern anropar
//    fabrik.aterta(hall) en gång, innan den börjar lyssna. Nycklar till partier från en äldre version går till hall.gamla().
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { ledigtNamn } from '../delat/namn.ts';
import type { FranKlient, FranServer, In, Kod, Langd, Niva, Namn, Tomma } from '../delat/protokoll.ts';
import type { Granser, Tider } from '../delat/tal.ts';
import { KODTECKEN } from '../delat/protokoll.ts';

export interface Klocka { nu(): number; /** svarar med en funktion som avbryter */ om(ms: number, f: () => void): () => void }

/** En förbindelse som har sagt hej. send stänger själv efter hejda. */
export interface Klient {
  /** bara i minnet, för gränserna */
  ip: string;
  namn: Namn;
  send(m: FranServer): void;
}

export type TillParti = Exclude<FranKlient, { t: 'hej' | 'skapa' | 'mot-datorn' | 'ga-in' | 'rike' | 'val' | 'starta' }>;
export interface Partiplats { typ: 'manniska' | 'ai'; rike: number; namn: Namn | null; nyckelhash: string | null }
export interface Utgang { ut(p: number, m: FranServer): void; klar(): void }
export interface Partistart extends Utgang {
  id: string;
  installning: { antal: number; tomma: Tomma; langd: Langd; /** saknas i partier från före valet: normal */ niva?: Niva; /** Ödets kort. Saknas i partier utan dem */ odet?: boolean };
  /** i spelarordning: platser[p] */
  platser: Partiplats[];
}
/** Bara en människa från början. Ett parti där de andra har lämnat räknas inte hit */
export const arEnsam = (platser: readonly { typ: 'manniska' | 'ai' }[]): boolean => platser.filter(x => x.typ === 'manniska').length === 1;
export interface Parti {
  /** pausat eller slut */
  readonly pausad: boolean;
  readonly avgjort: boolean;
  /** klockslaget när partiet senast sparades */
  readonly andrad: number;
  anslut(p: number): void;
  bruten(p: number): void;
  ta(p: number, m: TillParti): void;
  /** servern stänger: spara och stanna klockorna */
  stang(): void | Promise<void>;
  /** glöm partiet och ta bort det som är sparat */
  kasta(): void;
}
export interface Partifabrik {
  /** motorns VER */
  readonly ver: number;
  skapa(start: Partistart): Parti;
  /** Att skapa ett parti tar lika lång tid som när datorn tänker. Starten av ett parti mot datorn väntar därför på sin tur i samma kö. Svarar med en funktion som avbryter. Utan kö görs det direkt */
  iKo?(f: () => void): () => void;
  /** läs in de sparade partierna */
  aterta?(hall: Pick<Hall, 'aterta' | 'gamla'>): void;
}

export interface Listrad { id: string; vard: Namn; antal: number; inne: number; tomma: Tomma; langd: Langd; niva: Niva }

/** Högst max gånger per tid och adress. Räknar bara det som släpps igenom. */
export class Takt {
  private tider = new Map<string, number[]>();
  private max: number; private ms: number; private nu: () => number;
  private stadat = 0;
  /** är gränsen nådd? Räknar inget */
  full(vem: string): boolean { return (this.tider.get(vem) ?? []).filter(t => t > this.nu() - this.ms).length >= this.max; }
  constructor(max: number, ms: number, nu: () => number) { this.max = max; this.ms = ms; this.nu = nu; }
  ta(vem: string): boolean {
    const nu = this.nu(), kvar = (l: number[]) => l.filter(t => t > nu - this.ms);
    // högst en städning per period, annars kostar varje anrop mer ju fler adresser som kommer
    if (nu - this.stadat > this.ms) { this.stadat = nu; for (const [k, l] of this.tider) if (!kvar(l).length) this.tider.delete(k); }
    const l = kvar(this.tider.get(vem) ?? []);
    this.tider.set(vem, l);
    if (l.length >= this.max) return false;
    l.push(nu);
    return true;
  }
}

interface Plats {
  hem: Rum | Pagaende;
  namn: Namn; hash: string; ip: string;
  klient: Klient | null;
  /** bara i väntrummet */
  rike: number | null;
  avbrytBort: (() => void) | null;
}
interface Rum {
  slag: 'rum'; id: string; skapare: string;
  antal: number; tomma: Tomma; langd: Langd; niva: Niva; odet: boolean;
  /** bara människornas platser */
  platser: (Plats | null)[];
  /** en privat match har en kod och står inte i listan. Annars null */
  kod: string | null;
  /** furstar som datorn spelar från början, utöver platserna. Alltid 0 i ett öppet spel */
  datorer: number;
  vard: Plats;
  start: { nar: number; avbryt: () => void } | null;
  avbrytStilla: () => void;
}
interface Pagaende { slag: 'parti'; id: string; ensam: boolean; platser: (Plats | null)[]; parti: Parti }

export interface Hallval { fabrik: Partifabrik; klocka: Klocka; tider: Tider; granser: Granser; logg(text: string): void }

const sha = (nyckel: string) => createHash('sha256').update(nyckel).digest('hex');
const TECKEN = 'abcdefghijklmnopqrstuvwxyz0123456789';
const blanda = <T>(l: T[]): T[] => { for (let i = l.length - 1; i > 0; i--) { const j = randomInt(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };

export class Hall {
  private val: Hallval;
  private rum = new Map<string, Rum>();
  private partier = new Map<string, Pagaende>();
  private nycklar = new Map<string, Plats>();
  /** nycklar till partier som inte går att fortsätta sedan reglerna ändrades */
  private uppdaterade = new Set<string>();
  /** alla som har sagt hej, och platsen de sitter på */
  private klienter = new Map<Klient, { plats: Plats | null; avbryt: (() => void) | null; /** ett parti mot datorn väntar på att skapas. Avbryter det */ start: (() => void) | null }>();
  private skapade: Takt;
  private ensamStartade: Takt;
  private felKoder: Takt;
  private stanger = false;

  constructor(val: Hallval) {
    this.val = val;
    this.skapade = new Takt(val.granser.skapadePerTimme, 60 * 60_000, val.klocka.nu);
    this.felKoder = new Takt(val.granser.felKoderPerTimme, 60 * 60_000, val.klocka.nu);
    this.ensamStartade = new Takt(val.granser.ensamStartadePerTimme, 60 * 60_000, val.klocka.nu);
  }

  // ---- utåt
  get antalKlienter(): number { return this.klienter.size; }
  /** partier: de med flera människor som pågår. ensamma: de mot datorn som pågår. pausade: alla som vilar eller är slut */
  rakna(): { partier: number; ensamma: number; rum: number; pausade: number } {
    let partier = 0, ensamma = 0, pausade = 0;
    for (const p of this.partier.values()) if (p.parti.pausad) pausade++; else if (p.ensam) ensamma++; else partier++;
    return { partier, ensamma, rum: this.rum.size, pausade };
  }
  /** De öppna spelen, det senaste först. Privata matcher, fulla rum, och rum där ingen är ansluten, står inte med. */
  lista(): Listrad[] {
    return [...this.rum.values()].reverse()
      .filter(r => r.kod === null && r.platser.includes(null) && r.platser.some(x => x?.klient))
      .map(r => ({ id: r.id, vard: r.vard.namn, antal: r.antal, inne: inne(r).length, tomma: r.tomma, langd: r.langd, niva: r.niva }));
  }

  hej(k: Klient, nyckel?: string): void {
    if (this.stanger) { k.send({ t: 'hejda', kod: 'omstart' }); return; }
    const plats = nyckel === undefined ? undefined : this.nycklar.get(sha(nyckel));
    if (nyckel !== undefined && !plats && this.uppdaterade.has(sha(nyckel))) { k.send({ t: 'hejda', kod: 'uppdaterad' }); return; }
    // den som fortsätter ett pausat parti mot datorn behöver en ledig plats, och gränsen per adress gäller även då. Nyckeln gäller fortfarande, så det går att försöka igen
    const hem = plats?.hem, g = this.val.granser;
    if (hem?.slag === 'parti' && hem.ensam && hem.parti.pausad && !hem.parti.avgjort && (this.rakna().ensamma >= g.ensammaIgen || pagar(this.ensammas(k.ip)) >= g.ensamPagaendePerAdress)) { k.send({ t: 'hejda', kod: 'fullt' }); return; }
    this.klienter.set(k, { plats: null, avbryt: null, start: null });
    if (nyckel !== undefined && !plats) k.send({ t: 'nej', kod: 'nyckel' });
    if (!plats) {
      k.namn = this.nyttNamn(k);
      this.utanPlats(k);
      k.send({ t: 'valkommen', namn: k.namn, parti: null });
      return;
    }
    if (plats.klient) {
      const gammal = plats.klient;
      this.klienter.delete(gammal);
      gammal.send({ t: 'hejda', kod: 'annan-flik' });
    }
    k.namn = plats.namn;
    this.satt(k, plats);
    k.send({ t: 'valkommen', namn: k.namn, parti: plats.hem.id });
    if (plats.hem.slag === 'rum') this.andrat(plats.hem); else plats.hem.parti.anslut(plats.hem.platser.indexOf(plats));
  }

  /** förbindelsen är bruten */
  bort(k: Klient): void {
    const har = this.klienter.get(k);
    if (!har) return;
    har.avbryt?.(); har.start?.();
    this.klienter.delete(k);
    const plats = har.plats;
    if (!plats) return;
    plats.klient = null;
    if (plats.hem.slag === 'parti') { plats.hem.parti.bruten(plats.hem.platser.indexOf(plats)); return; }
    plats.avbrytBort = this.val.klocka.om(this.val.tider.rumBruten, () => this.lamnaRum(plats));
    this.andrat(plats.hem);
  }

  /** ett meddelande som redan är kontrollerat till formen, allt utom hej */
  ta(k: Klient, m: Exclude<FranKlient, { t: 'hej' }>): void {
    const har = this.klienter.get(k), nej = (kod: Kod) => k.send({ t: 'nej', kod });
    if (!har) return;
    const plats = har.plats;
    if (!plats) {
      this.utanPlats(k);
      if (har.start) { if (m.t === 'lamna') { har.start(); har.start = null; } else nej('fas'); return; } // ett parti i taget per förbindelse
      const kod = m.t === 'skapa' ? this.skapa(k, m) : m.t === 'mot-datorn' ? this.koa(k, m) : m.t === 'ga-in' ? this.gaIn(k, m.id) : m.t === 'ga-in-kod' ? this.gaInKod(k, m.kod) : 'fas';
      if (kod) nej(kod);
      return;
    }
    const hem = plats.hem;
    if (hem.slag === 'parti') {
      const p = hem.platser.indexOf(plats);
      switch (m.t) {
        case 'skapa': case 'mot-datorn': case 'ga-in': case 'ga-in-kod': case 'rike': case 'val': case 'starta': nej('fas'); return;
        case 'lamna': plats.klient = null; this.utanPlats(k); break;
      }
      hem.parti.ta(p, m);
      return;
    }
    const varden = hem.vard === plats;
    switch (m.t) {
      case 'rike':
        if (m.rike !== null && inne(hem).some(x => x !== plats && x.rike === m.rike)) return nej('rike');
        plats.rike = m.rike;
        break;
      case 'val': {
        if (!varden) return nej('vard');
        const med = inne(hem), datorer = hem.kod === null ? 0 : m.datorer ?? hem.datorer, platser = m.antal - datorer;
        if (platser < Math.max(2, med.length)) return nej('fullt');
        // färre platser: de som sitter längst bak flyttar fram, annars sitter alla kvar
        if (hem.platser.slice(platser).some(Boolean)) hem.platser = med;
        hem.platser = Array.from({ length: platser }, (_, i) => hem.platser[i] ?? null);
        hem.antal = m.antal; hem.datorer = datorer; if (hem.kod === null) hem.tomma = m.tomma; hem.langd = m.langd; hem.niva = m.niva; hem.odet = !!m.odet;
        break;
      }
      case 'starta': {
        if (!varden) return nej('vard');
        const kod = this.starta(hem);
        if (kod) nej(kod);
        return;
      }
      case 'lamna': this.lamnaRum(plats); return;
      default: return nej('fas');
    }
    this.andrat(hem);
  }

  /** Lägg in ett sparat parti. Alla är frånkopplade tills de kommer med sin nyckel. */
  aterta(id: string, platser: Partiplats[], skapa: (u: Utgang) => Parti): void {
    this.laggIn(id, arEnsam(platser), hem => platser.map(x => (x.namn && x.nyckelhash
      ? { hem, namn: x.namn, hash: x.nyckelhash, ip: '', klient: null, rike: x.rike, avbrytBort: null } : null)), skapa);
  }

  /** SHA-256 av nycklarna. Den som kommer med en sådan får veta att partiet är från en äldre version */
  gamla(hashar: readonly string[]): void { for (const x of hashar) this.uppdaterade.add(x); }

  async stang(): Promise<void> {
    this.stanger = true;
    for (const r of this.rum.values()) {
      r.start?.avbryt(); r.avbrytStilla();
      for (const x of inne(r)) { x.avbrytBort?.(); x.klient?.send({ t: 'nej', kod: 'borta' }); }
    }
    this.rum.clear();
    // alla får veta genast, och ingen order tas emot medan partierna sparas
    for (const [k, har] of [...this.klienter]) { har.avbryt?.(); har.start?.(); this.klienter.delete(k); k.send({ t: 'hejda', kod: 'omstart' }); }
    await Promise.all([...this.partier.values()].map(async p => {
      try { await p.parti.stang(); } catch (e) { this.val.logg(`Partiet ${p.id} gick inte att stänga: ${felText(e)}`); }
    }));
  }

  // ---- väntrummet
  private skapa(k: Klient, m: In<'skapa'>): Kod | null {
    const g = this.val.granser;
    if (this.rum.size >= g.rum || this.fulltMedPartier()) return 'server-full';
    if ([...this.rum.values()].filter(r => r.skapare === k.ip).length >= g.oppnaPerAdress) return 'manga';
    const datorer = m.privat ? m.datorer ?? 0 : 0;
    if (m.antal - datorer < 2) return 'form';
    if (!this.skapade.ta(k.ip)) return 'manga';
    const r = {
      slag: 'rum', id: this.nyttId(), skapare: k.ip, antal: m.antal, langd: m.langd, niva: m.niva, odet: !!m.odet,
      // i en privat match har värden valt hur många datorn spelar, så en plats där ingen kommer står tom
      kod: m.privat ? this.nyKod() : null, datorer, tomma: m.privat ? 'tom' : m.tomma,
      platser: Array<Plats | null>(m.antal - datorer).fill(null), start: null, avbrytStilla: () => {},
    } as Omit<Rum, 'vard'> as Rum;
    this.rum.set(r.id, r);
    r.vard = this.nyPlats(k, r, 0);
    r.vard.rike = m.rike;
    this.andrat(r);
    return null;
  }

  /** Starten väntar på sin tur, så att många på en gång aldrig stoppar de partier som pågår. Gränserna prövas när den kommer fram */
  private koa(k: Klient, m: In<'mot-datorn'>): null {
    const har = this.klienter.get(k)!, f = () => {
      har.start = null;
      const kod = this.motDatorn(k, m);
      if (kod) k.send({ t: 'nej', kod });
    };
    if (this.val.fabrik.iKo) har.start = this.val.fabrik.iKo(f); else f();
    return null;
  }
  /** partierna mot datorn som den här adressen har, sparade och pågående */
  private ensammas(ip: string): Pagaende[] { return [...this.partier.values()].filter(p => p.ensam && p.platser.some(x => x?.ip === ip)); }
  /** Ett parti mot datorn börjar utan väntrum. De andra rikena lottas */
  private motDatorn(k: Klient, m: In<'mot-datorn'>): Kod | null {
    const g = this.val.granser, egna = this.ensammas(k.ip);
    if (this.rakna().ensamma >= g.ensamma) return 'server-full';
    if (pagar(egna) >= g.ensamPagaendePerAdress) return 'manga';
    // samma adress får inte fylla lagret med partier som ingen fortsätter: då försvinner de som är slut och sedan det som har vilat längst. Aldrig ett
    // från en annan adress, men flera spelare bakom samma adress delar på platserna
    const over = egna.length + 1 - g.ensammaPerAdress;
    const vilar = egna.filter(p => p.parti.pausad).sort((a, b) => +b.parti.avgjort - +a.parti.avgjort || a.parti.andrad - b.parti.andrad).slice(0, Math.max(0, over));
    if (vilar.length < over) return 'manga';
    if (!this.ensamStartade.ta(k.ip)) return 'manga';
    for (const p of vilar) p.parti.kasta();
    const riken = blanda([0, 1, 2, 3].filter(f => f !== m.rike)), nyckel = randomBytes(16).toString('hex'), hash = sha(nyckel);
    if (m.rike !== null) riken.unshift(m.rike);
    const platser = riken.slice(0, m.antal).map((rike, i): Partiplats => (i ? { typ: 'ai', rike, namn: null, nyckelhash: null } : { typ: 'manniska', rike, namn: k.namn, nyckelhash: hash }));
    let p: Pagaende;
    try { p = this.nyttParti(this.nyttId(), { antal: m.antal, tomma: 'ai', langd: m.langd, niva: m.niva, ...(m.odet ? { odet: true } : null) }, platser, hem => platser.map(x => (x.typ === 'manniska' ? { hem, namn: k.namn, hash, ip: k.ip, klient: null, rike: x.rike, avbrytBort: null } : null))); } catch (e) {
      this.val.logg(`Partiet gick inte att skapa: ${felText(e)}`);
      return 'server-full';
    }
    this.satt(k, p.platser[0]!);
    k.send({ t: 'valkommen', namn: k.namn, nyckel, parti: p.id });
    p.parti.anslut(0);
    return null;
  }

  private gaIn(k: Klient, id: string): Kod | null {
    const p = this.partier.get(id);
    if (p) return p.ensam ? 'borta' : 'startat'; // ett parti mot datorn finns inte för någon annan
    const r = this.rum.get(id);
    if (!r || r.kod !== null) return 'borta'; // en privat match finns bara för den som har koden
    return this.taPlats(k, r);
  }
  /** Fel kod räknas per adress. Den som har nått gränsen får inte veta om nästa kod var rätt */
  private gaInKod(k: Klient, kod: string): Kod | null {
    if (this.felKoder.full(k.ip)) return 'manga';
    const r = [...this.rum.values()].find(x => x.kod === kod);
    if (!r) { this.felKoder.ta(k.ip); return 'kod'; }
    return this.taPlats(k, r);
  }
  private taPlats(k: Klient, r: Rum): Kod | null {
    const ledig = r.platser.indexOf(null);
    if (ledig < 0) return 'fullt';
    if (inne(r).filter(x => x.ip === k.ip).length >= this.val.granser.platserPerAdress) return 'manga';
    // bara när alla namn är slut kan någon därinne heta likadant
    if (inne(r).some(x => lika(x.namn, k.namn))) k.namn = ledigtNamn(inne(r).map(x => x.namn), randomInt);
    this.nyPlats(k, r, ledig);
    this.andrat(r);
    return null;
  }

  private nyPlats(k: Klient, r: Rum, i: number): Plats {
    const nyckel = randomBytes(16).toString('hex');
    const plats: Plats = { hem: r, namn: k.namn, hash: sha(nyckel), ip: k.ip, klient: null, rike: null, avbrytBort: null };
    r.platser[i] = plats;
    this.nycklar.set(plats.hash, plats);
    this.satt(k, plats);
    k.send({ t: 'valkommen', namn: k.namn, nyckel, parti: r.id });
    return plats;
  }

  private lamnaRum(plats: Plats): void {
    const r = plats.hem;
    if (r.slag !== 'rum') return;
    plats.avbrytBort?.();
    this.nycklar.delete(plats.hash);
    if (plats.klient) this.utanPlats(plats.klient);
    const i = r.platser.indexOf(plats);
    r.platser[i] = null;
    // rollen går till nästa i ordning, helst en som är ansluten
    const nasta = [...r.platser.slice(i), ...r.platser.slice(0, i)].filter(x => x !== null);
    if (!nasta.length) { this.stangRum(r); return; }
    if (r.vard === plats) r.vard = nasta.find(x => x.klient) ?? nasta[0];
    this.andrat(r);
  }

  /** något hände i rummet: nedräkningen rättas och alla får veta */
  private andrat(r: Rum): void {
    const { klocka, tider } = this.val;
    r.avbrytStilla();
    r.avbrytStilla = klocka.om(tider.rumStilla, () => this.stangRum(r));
    const fullt = !r.platser.includes(null);
    if (!fullt) { r.start?.avbryt(); r.start = null; }
    else if (!r.start) this.raknaNed(r);
    const platser = r.platser.map(x => ({ namn: x?.namn ?? null, rike: x?.rike ?? null, ansluten: !!x?.klient }));
    r.platser.forEach((x, jag) => x?.klient?.send({
      t: 'rum', id: r.id, jag, vard: r.platser.indexOf(r.vard), antal: r.antal, tomma: r.tomma, langd: r.langd, niva: r.niva, odet: r.odet, ...(r.kod === null ? null : { kod: r.kod, datorer: r.datorer }),
      kvar: r.start ? Math.max(0, Math.ceil(r.start.nar - klocka.nu())) : null, platser,
    }));
  }
  private raknaNed(r: Rum): void {
    const { klocka, tider } = this.val;
    r.start = { nar: klocka.nu() + tider.autostart, avbryt: klocka.om(tider.autostart, () => {
      r.start = null;
      const kod = this.starta(r);
      if (!kod) return;
      for (const x of inne(r)) x.klient?.send({ t: 'nej', kod });
      this.andrat(r); // försöker igen om en stund
    }) };
  }
  private stangRum(r: Rum): void {
    r.start?.avbryt(); r.avbrytStilla();
    this.rum.delete(r.id);
    for (const x of inne(r)) {
      x.avbrytBort?.();
      this.nycklar.delete(x.hash);
      if (x.klient) { x.klient.send({ t: 'nej', kod: 'borta' }); this.utanPlats(x.klient); }
    }
  }

  // ---- starten
  private starta(r: Rum): Kod | null {
    if (inne(r).length < 2) return 'ensam';
    if (this.fulltMedPartier()) return 'server-full';
    const lediga = blanda([0, 1, 2, 3].filter(f => !inne(r).some(x => x.rike === f)));
    const med = [...(r.tomma === 'tom' ? inne(r) : r.platser), ...Array<null>(r.datorer).fill(null)];
    const platser = med.map((x): Partiplats => ({
      typ: x ? 'manniska' : 'ai', rike: x?.rike ?? lediga.pop()!, namn: x?.namn ?? null, nyckelhash: x?.hash ?? null,
    }));
    let p: Pagaende;
    try {
      p = this.nyttParti(r.id, { antal: r.antal, tomma: r.datorer ? 'ai' : r.tomma, langd: r.langd, niva: r.niva, ...(r.odet ? { odet: true } : null) }, platser, () => med);
    } catch (e) {
      this.val.logg(`Partiet gick inte att skapa: ${felText(e)}`);
      return 'server-full';
    }
    r.start?.avbryt(); r.avbrytStilla();
    this.rum.delete(r.id);
    for (const x of inne(r)) { x.avbrytBort?.(); x.avbrytBort = null; x.hem = p; }
    med.forEach((x, i) => {
      if (!x?.klient) return;
      try { p.parti.anslut(i); } catch (e) { this.val.logg(`Partiet ${p.id} gav fel: ${felText(e)}`); } // de andra ska med ändå
    });
    return null;
  }

  private nyttParti(id: string, installning: Partistart['installning'], platser: Partiplats[], sitter: (hem: Pagaende) => (Plats | null)[]): Pagaende {
    return this.laggIn(id, arEnsam(platser), sitter, u => this.val.fabrik.skapa({ ...u, id, installning, platser }));
  }
  private laggIn(id: string, ensam: boolean, platser: (hem: Pagaende) => (Plats | null)[], skapa: (u: Utgang) => Parti): Pagaende {
    const p = { slag: 'parti', id, ensam, platser: [] as (Plats | null)[] } as Omit<Pagaende, 'parti'> as Pagaende;
    p.platser = platser(p);
    p.parti = skapa({
      ut: (i, m) => p.platser[i]?.klient?.send(m),
      klar: () => {
        if (!this.partier.delete(id)) return;
        for (const x of p.platser) if (x) { this.nycklar.delete(x.hash); if (x.klient) this.utanPlats(x.klient); x.klient = null; }
      },
    });
    this.partier.set(id, p);
    for (const x of p.platser) if (x) this.nycklar.set(x.hash, x);
    return p;
  }

  // ---- smått
  private satt(k: Klient, plats: Plats): void {
    const har = this.klienter.get(k)!;
    har.avbryt?.(); har.avbryt = null; har.plats = plats;
    plats.avbrytBort?.(); plats.avbrytBort = null;
    plats.klient = k; plats.ip = k.ip;
  }
  /** klienten har ingen plats, och kopplas ned om den inte skaffar en */
  private utanPlats(k: Klient): void {
    const har = this.klienter.get(k);
    if (!har) return;
    har.avbryt?.();
    har.plats = null;
    har.avbryt = this.val.klocka.om(this.val.tider.utanPlats, () => { this.klienter.delete(k); k.send({ t: 'hejda', kod: 'stilla' }); });
  }
  private fulltMedPartier(): boolean { return this.rakna().partier >= this.val.granser.partier; }
  private nyttNamn(ny: Klient): Namn {
    const andra = [...this.klienter.keys()].filter(k => k !== ny).map(k => k.namn);
    return ledigtNamn([...andra, ...[...this.nycklar.values()].map(x => x.namn)], randomInt);
  }
  private nyKod(): string {
    for (;;) {
      const kod = Array.from({ length: 8 }, () => KODTECKEN[randomInt(KODTECKEN.length)]).join('');
      if (![...this.rum.values()].some(r => r.kod === kod)) return kod;
    }
  }
  private nyttId(): string {
    for (;;) {
      const id = Array.from({ length: 6 }, () => TECKEN[randomInt(TECKEN.length)]).join('');
      if (!this.rum.has(id) && !this.partier.has(id)) return id;
    }
  }
}

const inne = (r: Rum): Plats[] => r.platser.filter(x => x !== null);
const pagar = (l: Pagaende[]) => l.filter(p => !p.parti.pausad).length;
const lika = (a: Namn, b: Namn) => a[0] === b[0] && a[1] === b[1];
export const felText = (e: unknown): string => (e instanceof Error ? e.message : String(e));
