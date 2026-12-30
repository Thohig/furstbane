// Händelseloggen: en fil per parti, <id>.handelser, bredvid partiets fil och med samma rättigheter. En rad per händelse, som läggs till och aldrig skrivs om.
// Samma händelser i samma ordning ger samma parti, eftersom all slump kommer ur partinyckeln. Därför räcker det med starten och det som kom utifrån.
// Så läses den: verktyg/ i repot, som aldrig följer med i det som läggs ut. Servern läser den aldrig själv.
//
//   Startrad   {"logg":1,"kod":…,"slag":"skapa" eller "lage",…}   inleder en del: ett nytt parti, eller hela läget efter en omstart eller en lucka
//   Händelse   {"n":1,"ms":…,"e":{…},"tur":…,"s":…}               n räknas från 1 i varje del. s är kontrollsumman när läget sparades i steget
//   {"tak":true}                                                  filen är full, och inget mer skrivs
//
// FILEN INNEHÅLLER PARTINYCKELN och allt dolt. Den får aldrig skickas till en klient, och inget ur den skrivs i systemets logg.
// Den innehåller inget om personen: ingen adress, ingen inloggning och inget namn. Platsens nummer är allt.
// Avvisade meddelanden räknas bara. Det som en klient hittar på hamnar alltså aldrig i filen.
//
// Loggen är mindre viktig än partiet. Den skrivs samlat en gång i sekunden utan att något väntar på disken, och går det inte att skriva spelas det vidare.
import { createHash } from 'node:crypto';
import { appendFileSync, constants, readdirSync, rmSync, statSync, utimesSync } from 'node:fs';
import { open } from 'node:fs/promises';
import { deflateRawSync } from 'node:zlib';
import { PROTOKOLL } from '../delat/protokoll.ts';
import type { Granser, Tider } from '../delat/tal.ts';
import type { Sparat } from './lager.ts';
import type { TillParti } from './rum.ts';

export const LOGGFORMAT = 1;
const SKRIV = 1000, FORSOK = 5000, VILA = 60_000, STADA = 3600_000;
/** så mycket får vänta i minnet när disken inte tar emot, per parti och i allt */
const KO = 128 << 10, KOER = 4 << 20;

/** Det som ändrar ett parti. nej är ett avvisat meddelande som ändå räknas som att spelaren är där: bara sorten sparas */
export type Skedd = { t: 'anslut' | 'bruten'; p: number } | { t: 'ta'; p: number; m: TillParti } | { t: 'nej'; p: number; m: string } | { t: 'klocka'; k: string } | { t: 'plan' } | { t: 'stang' };
/** Partiet som loggen ser det. text är det sparade läget, null om något är osparat */
export interface Titt { d: Sparat; text: string | null; ansluten: readonly boolean[]; borta: readonly boolean[] }
type Laget = 'pagar' | 'vilar' | 'slut';

const utanPerson = (platser: Sparat['platser']) => platser.map(({ namn: _, nyckelhash: _h, ...x }) => x);
/** Kontrollsumman på läget så som det sparas, utan klockslag och utan det som hör till personen */
export function kontrollsumma(text: string, platser: Sparat['platser']): string {
  return createHash('sha256').update(JSON.stringify(utanPerson(platser))).update(text.slice(text.indexOf(',"fas":'))).digest('hex').slice(0, 12);
}
/** allt som ett meddelande kan ändra, utom order: de svarar nej när de inte gäller */
const avtryck = (d: Sparat): string => JSON.stringify([d.paus, d.fas, d.l.S.turn, d.platser, d.val, d.svar, d.strider.map(x => [x.b.round, x.av, x.missade, x.givet])]);

/** Ett partis logg */
export class Partibok {
  private b: Bocker; private id: string;
  /** ny: inget skrivet sedan servern startade. lucka: händelser har gått förlorade, och nästa del börjar med hela läget. tak: full */
  private skede: 'ny' | 'igang' | 'lucka' | 'tak' | 'borta' = 'ny';
  private n = 0; private noll = 0; private tur = 0;
  private text: string | null = null;
  /** något är skrivet sedan den senaste kontrollsumman */
  private oppet = false;
  private nejade = 0; private nejad = false;
  private e: Skedd | null = null; private fore = '';
  private tidigast = 0;
  constructor(b: Bocker, id: string) { this.b = b; this.id = id; }

  /** Partiet får aldrig falla för loggens skull. Går något fel här slutar bara loggen */
  private trygg(f: () => void): void { try { f(); } catch (e) { this.skede = 'borta'; this.e = null; this.b.val.logg(`Händelseloggen för ett parti slutar: ${(e as { name?: string }).name ?? 'fel'}`); } }
  nytt(t: Titt): void { this.trygg(() => this.nyttParti(t)); }
  borja(t: Titt, e: Skedd): void { this.trygg(() => this.innan(t, e)); }
  klart(t: Titt, fel = ''): void { this.trygg(() => this.efter(t, fel)); }

  /** ett nytt parti, när det första steget är klart */
  private nyttParti({ d, text }: Titt): void {
    this.b.bort(this.id);
    const { id, installning, nyckel } = d;
    this.start(d, text, { s: kontrollsumma(text!, d.platser), slag: 'skapa', nyckel, start: { id, installning, platser: d.platser.map(({ namn: _, nyckelhash: _h, taget: _t, villTillbaka: _v, missade: _m, klar: _k, aktiv: _a, ...x }) => x) } });
  }
  private lage({ d, text, ansluten, borta }: Titt): void {
    const nu = JSON.stringify({ ...d, platser: utanPerson(d.platser), marschtid: false }), packat = deflateRawSync(nu).toString('base64');
    this.start(d, text, { s: kontrollsumma(nu, d.platser), slag: 'lage', orsak: this.skede === 'lucka' ? 'lucka' : 'omstart', ...(this.skede === 'lucka' ? { med: { ansluten, borta } } : null), d: packat });
  }
  private start(d: Sparat, text: string | null, mer: object): void {
    this.n = 0; this.noll = this.b.val.nu(); this.tur = d.l.S.turn; this.text = text; this.oppet = false; this.nejade = 0; this.skede = 'igang';
    const rad = { logg: LOGGFORMAT, kod: this.b.val.kod, ver: d.ver, format: d.format, protokoll: PROTOKOLL, datum: this.b.val.datum(), tur: this.tur, antal: d.platser.length, manniskor: d.platser.filter(x => x.typ === 'manniska').length, ...mer };
    // alltid en ny rad först: den förra kan ha blivit halv när processen dog
    this.lagg(`\n${JSON.stringify(rad)}\n`, true);
  }
  private lagg(rad: string, start = false): void { if (!this.b.lagg(this.id, this, rad, start)) this.skede = 'tak'; }

  /** före steget */
  private innan(t: Titt, e: Skedd): void {
    this.e = null;
    if (this.skede === 'tak' || this.skede === 'borta') return;
    if (this.skede !== 'igang') {
      // den som ingen har rört sedan starten får ingen del för att servern stängs. Efter en lucka behövs ett läge där allt är sparat
      if (e.t === 'stang' || t.text === null || this.b.val.nu() < this.tidigast) return;
      this.lage(t);
      if ((this.skede as string) !== 'igang') return; // fick inte plats
    }
    this.e = e; this.nejad = false;
    if (e.t === 'ta') this.fore = avtryck(t.d);
  }
  /** servern svarade nej på meddelandet */
  nej(): void { this.nejad = true; }
  /** efter steget. fel: det gav ett fel, och partiet gick tillbaka till det sparade */
  private efter({ d, text }: Titt, fel: string): void {
    let e = this.e; this.e = null;
    if (!e || this.skede !== 'igang') return;
    // efter ett fel är läget det sparade men pausat, och har ingen egen summa
    const sparat = !fel && text !== null && text !== this.text;
    if (text !== null) this.text = text;
    if (e.t === 'ta' && !fel && !(e.m.t === 'o' && !this.nejad) && e.m.t !== 'lamna') {
      if (this.fore === avtryck(d)) { if (this.nejad) this.nejade++; return; }
      if (this.nejad) e = { t: 'nej', p: e.p, m: e.m.t };
    }
    if (e.t === 'klocka' && e.k.startsWith('spara') && !this.oppet) return; // inget har hänt sedan förra gången
    const tur = d.l.S.turn;
    const rad = { n: ++this.n, ms: Math.round(this.b.val.nu() - this.noll), e, ...(tur !== this.tur ? { tur } : null), ...(sparat ? { s: kontrollsumma(text, d.platser) } : null), ...(this.nejade ? { nej: this.nejade } : null), ...(fel ? { fel } : null) };
    this.tur = tur; this.nejade = 0; this.oppet = !sparat;
    this.lagg(`${JSON.stringify(rad)}\n`);
    this.b.laget(this.id, d.fas === 'slut' ? 'slut' : d.paus ? 'vilar' : 'pagar');
  }
  /** Något ur loggen är borta, på disken eller i kön. Nästa del börjar tidigast om så länge */
  lucka(om = 0): void { if (this.skede === 'igang' || this.skede === 'lucka') { this.skede = 'lucka'; this.tidigast = Math.max(this.tidigast, this.b.val.nu() + om); } }
  /** partiets fil är borttagen. Loggen för ett parti som är slut ligger kvar en tid */
  kasta(behall: boolean): void { this.skede = 'borta'; this.e = null; if (behall) this.b.laget(this.id, 'slut'); else this.b.bort(this.id); }
}

export interface Bokval { mapp: string; kod: string; granser: Granser; tider: Tider; logg(text: string): void; nu(): number; datum(): number }
interface Post { byte: number; andrad: number; laget: Laget; bok: Partibok | null }
/** Det som väntar på att skrivas. start: filen får skapas */
interface Ko { text: string; start: boolean }

/** Alla partiers loggar: skrivningen, taken och gallringen */
export class Bocker {
  val: Bokval;
  private poster = new Map<string, Post>();
  private ko = new Map<string, Ko>();
  private byte = 0;
  private timer: Timer | null = null;
  private skriver: Promise<void> | null = null;
  private vilaTill = 0; private klagaIgen = -Infinity;
  constructor(val: Bokval) { this.val = val; setInterval(() => this.stada(), STADA).unref(); }
  private fil(id: string): string { return `${this.val.mapp}/${id}.handelser`; }

  /** Vid starten: de loggar som finns. partier: de som har kvar sin fil */
  las(partier: ReadonlySet<string>): void {
    try {
      for (const namn of readdirSync(this.val.mapp)) {
        const id = /^([a-z0-9]{6})\.handelser$/.exec(namn)?.[1]; if (!id) continue;
        try {
          const { size, mtimeMs } = statSync(this.fil(id)), nu = this.val.datum();
          // datorns klocka gick före när den skrevs: annars blev den aldrig för gammal
          if (mtimeMs > nu) utimesSync(this.fil(id), nu / 1000, nu / 1000);
          this.poster.set(id, { byte: size, andrad: Math.min(mtimeMs, nu), laget: partier.has(id) ? 'vilar' : 'slut', bok: null }); this.byte += size;
        } catch { /* nästa start */ }
      }
    } catch { /* ingen mapp */ }
    this.stada(); this.plats(0);
  }
  /** de som är slut tas bort när de är för gamla */
  stada(): void { const nu = this.val.datum(); for (const [id, x] of this.poster) if (x.laget === 'slut' && nu - x.andrad > this.val.tider.handelserSparas) this.bort(id); }
  bort(id: string): void {
    const x = this.poster.get(id); if (x) { this.byte -= x.byte; this.poster.delete(id); x.bok?.lucka(); }
    this.ko.delete(id);
    try { rmSync(this.fil(id), { force: true }); } catch { /* blir för gammal och tas bort vid en senare start */ }
  }
  laget(id: string, laget: Laget): void { const x = this.poster.get(id); if (x) x.laget = laget; }

  private aldst(laget: Laget, utom?: string): string | undefined {
    let b: string | undefined, nar = Infinity;
    for (const [id, x] of this.poster) if (x.laget === laget && id !== utom && x.andrad < nar) { b = id; nar = x.andrad; }
    return b;
  }
  /** Gör plats: de äldsta avslutade först, sedan de som har vilat längst. Aldrig ett partis som pågår */
  private plats(behov: number, utom?: string): boolean {
    while (this.byte + behov > this.val.granser.handelserByte) { const id = this.aldst('slut', utom) ?? this.aldst('vilar', utom); if (id === undefined) return false; this.bort(id); }
    return true;
  }
  /** Lägger en rad i kön. Svarar falskt när partiets fil är full */
  lagg(id: string, bok: Partibok, rad: string, start: boolean): boolean {
    let x = this.poster.get(id); const { handelserPerParti } = this.val.granser, byte = Buffer.byteLength(rad), full = (x?.byte ?? 0) + byte > handelserPerParti - 100;
    if (full) rad = '{"tak":true}\n';
    if (full && (x?.byte ?? Infinity) > handelserPerParti - 100) return false; // det står redan, också efter en omstart
    const n = full ? rad.length : byte;
    if (!this.plats(n, id)) { this.glom(id); bok.lucka(VILA); return true; }
    if (!x) this.poster.set(id, x = { byte: 0, andrad: 0, laget: 'pagar', bok });
    x.bok = bok; x.byte += n; x.andrad = this.val.datum(); this.byte += n;
    const k = this.ko.get(id);
    if (k) { k.text += rad; k.start ||= start; } else this.ko.set(id, { text: rad, start });
    if (this.ko.get(id)!.text.length > KO || [...this.ko.values()].reduce((a, y) => a + y.text.length, 0) > KOER) { this.glom(id); bok.lucka(VILA); return true; }
    this.vack();
    return !full;
  }
  /** släng det som väntar */
  private glom(id: string): void { const k = this.ko.get(id), x = this.poster.get(id); this.ko.delete(id); if (k && x) { const n = Buffer.byteLength(k.text); x.byte -= n; this.byte -= n; } }

  private vack(): void { if (!this.timer && !this.skriver && this.ko.size) this.timer = setTimeout(() => { this.timer = null; this.skriver = this.skriv().finally(() => { this.skriver = null; this.vack(); }); }, Math.max(SKRIV, this.vilaTill - this.val.nu())).unref(); }
  private async skriv(): Promise<void> {
    for (const id of [...this.ko.keys()]) {
      const k = this.ko.get(id); if (!k) continue; const { text, start } = k;
      try {
        // utan O_CREAT: är filen borta ska en ny del börja med hela läget
        const f = await open(this.fil(id), start ? 'a' : constants.O_APPEND | constants.O_WRONLY, 0o600);
        try { await f.appendFile(text); } finally { await f.close(); }
        this.skrivet(id, k, text);
      } catch (e) { if (!this.misslyckat(id, k, e)) return; }
      // partiet togs bort medan vi skrev
      if (!this.poster.has(id)) try { rmSync(this.fil(id), { force: true }); } catch { /* blir för gammal */ }
    }
  }
  private skrivet(id: string, k: Ko, text: string): void {
    k.text = k.text.slice(text.length); k.start = false;
    if (this.ko.get(id) !== k) { const x = this.poster.get(id), n = Buffer.byteLength(text); if (x) { x.byte += n; this.byte += n; } } // slängt medan det skrevs, men det kom fram
    else if (!k.text) this.ko.delete(id);
  }
  /** Svarar sant om resten av kön ska provas nu */
  private misslyckat(id: string, k: Ko, e: unknown): boolean {
    const kod = (e as { code?: string }).code, nu = this.val.nu(), bok = this.poster.get(id)?.bok;
    if (nu >= this.klagaIgen) { this.klagaIgen = nu + STADA; this.val.logg(`Händelseloggen gick inte att skriva: ${kod ?? 'okänt fel'}`); } // aldrig felets text: den har filens namn
    if (kod === 'ENOSPC' || kod === 'EDQUOT') {
      // en del av texten kan ha kommit fram: resten börjar på en ny rad, och den som läser hoppar över det som kom två gånger
      this.nyRad(id, k); this.vilaTill = nu + FORSOK; return false;
    }
    if (this.ko.get(id) !== k) return true;
    if (kod === 'ENOENT' && !k.start) { this.bort(id); return true; } // någon har tagit bort filen
    this.glom(id); bok?.lucka(VILA); return true;
  }
  private nyRad(id: string, k: Ko): void { if (k.text.startsWith('\n')) return; k.text = `\n${k.text}`; const x = this.poster.get(id); if (x && this.ko.get(id) === k) { x.byte++; this.byte++; } }
  /** Skriver allt som väntar innan servern stängs. Fastnar disken väntar den högst två sekunder */
  async tom(): Promise<void> {
    await Promise.race([this.skriver ?? Promise.resolve(), new Promise<void>(r => { setTimeout(r, 2000).unref(); })]);
    if (this.skriver) for (const [id, k] of this.ko) this.nyRad(id, k); // en skrivning som fastnade kan ha skrivit en halv rad
    this.skrivNu();
  }
  /** Samma sak direkt. För stängningen och proven */
  skrivNu(): void {
    for (const [id, k] of [...this.ko]) try { if (!k.start) statSync(this.fil(id)); appendFileSync(this.fil(id), k.text, { mode: 0o600 }); this.skrivet(id, k, k.text); } catch { this.ko.delete(id); }
  }
  /** Ett parti gick inte att spara. Är disken full får loggarna lämna plats, i samma ordning som i plats(), till sist även de som pågår. Svarar sant om det är värt att försöka igen */
  trangt(e: unknown): boolean {
    if (!['ENOSPC', 'EDQUOT'].includes((e as { code?: string }).code ?? '')) return false;
    this.vilaTill = this.val.nu() + VILA;
    for (const laget of ['slut', 'vilar', 'pagar'] as const) {
      const bort = [...this.poster].filter(([, x]) => x.laget === laget && x.byte); if (!bort.length) continue;
      for (const [id, x] of bort) { this.bort(id); x.bok?.lucka(VILA); }
      return true;
    }
    return false;
  }
}
