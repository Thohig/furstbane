// Ett pågående parti: faser, klockor, val av strid, frågor, missade turer, paus och slut (PLAN.md avsnitt 4).
// Reglerna ligger i lage.ts och delat/, nätet och nycklarna i rum.ts. Den här filen bestämmer när något händer.
//
// Allt som ska överleva en omstart ligger i d (Sparat, se lager.ts). Resten är vem som är ansluten och vilka klockor som går.
// Varje händelse utifrån går genom gor(): ändra d → driv() för partiet så långt det går → visa() startar och stoppar klockor
// och skickar det som är nytt för var och en. Varken klockorna eller meddelandena sköts för hand någon annanstans: visa()
// räknar ut vad som ska gälla. Därför är en ny anslutning, en omstart och en vanlig tur samma sak.
//
// Ett parti mot datorn (ensam) är samma parti utan klockor: turen går när spelaren säger klar, datorn tar aldrig över, och den som lämnar pausar det.
//
// Partiet går aldrig vidare när ingen människa är ansluten: klockorna fryser genast, och efter 60 sekunder pausas partiet.
import { Engine } from '../delat/motor.ts';
import type { Foremalsnamn, Plats, Sida } from '../delat/motor.ts';
import { planeraDator, stridsorder, svaraOrder } from '../delat/order.ts';
import { kollaUt } from '../delat/protokoll.ts';
import type { FranServer, Kod, Lage, Ut } from '../delat/protokoll.ts';
import type { Granser, Tider } from '../delat/tal.ts';
import { fragorFor, garAttStyra, marschvy, motornsVal, rapportFor, rundvy, slutlage, stridsvy, vyFor } from '../delat/vy.ts';
import type { Fraga, Svar } from '../delat/vy.ts';
import { Tankeko, Ur } from './klocka.ts';
import type { Onskade } from './klocka.ts';
import { Bocker, Partibok } from './handelser.ts';
import type { Skedd, Titt } from './handelser.ts';
import { avslutaAlla, borjaTur, marschera, nyttParti, raknaRunda, skorda } from './lage.ts';
import { Fillager, FORMAT, Minneslager } from './lager.ts';
import type { Lager, Slag, Sparat } from './lager.ts';
import { arEnsam, felText } from './rum.ts';
import type { Klocka, Parti, Partifabrik, Partistart, TillParti, Utgang } from './rum.ts';
import { nyPartinyckel, Slump } from './slump.ts';

export interface Fabriksval {
  klocka: Klocka; tider: Tider; granser: Granser; logg(text: string): void;
  /** mappen för sparade partier. Utan den finns de bara i minnet */
  mapp?: string;
  /** händelseloggen i samma mapp, se handelser.ts. kod: vilken version av servern det är. Utan den skrivs ingen */
  handelser?: { kod: string };
  /** klockslag i millisekunder, för filernas ålder */
  datum?(): number;
  /** för proven */
  lager?: Lager; nyckel?(): string;
}
type Omgivning = Fabriksval & { lager: Lager; ko: Tankeko; datum(): number; bocker?: Bocker | null };

/** Det en ansluten spelare redan har fått, så att bara det nya skickas */
interface Visat { skede: string; lage: string; strid: string; fragor: Set<string> }
const inget = (): Visat => ({ skede: '', lage: '', strid: '', fragor: new Set() });
const VANTAR = -1;
/** så länge efter en misslyckad sparning görs ett nytt försök, om inget annat händer i partiet */
const SPARA_IGEN = 15_000;
const SIDOR: readonly Sida[] = [0, 1];

export class Partimotor implements Parti {
  d: Sparat;
  private u: Omgivning;
  private utgang: Utgang;
  private h: Slump;
  /** ur följer spelets gång och fryser när ingen är ansluten. liv är partiets egna tider: paus, glömska och sparande */
  private ur: Ur;
  private liv: Ur;
  /** partiet skapades med en enda människa */
  private ensam: boolean;
  private ansluten: boolean[];
  /** frånkopplad så länge att datorn sköter striden */
  private borta: boolean[];
  /** har inte varit ansluten sedan partiet startade, lästes in eller väcktes: får längre tid på sig */
  private vantas: boolean[];
  private visat: Visat[];
  private senastIgen: number[];
  /** går klockorna? Byts svaret, eller väcks partiet, höjs varv och alla tider skickas på nytt */
  private gar = false;
  private varv = 0;
  /** minsta tid på klockor som startar nu, efter en omstart eller paus */
  private golv = 0;
  private avbrytPlan: (() => void) | null = null;
  private sparas: '' | 'snart' | 'nu' = '';
  /** den senaste sparningen misslyckades */
  private osparat = false;
  /** det senast sparade läget, även när disken inte tog emot det */
  private senast = '';
  private upptagen = false;
  private ko: (() => void)[] = [];
  private stangt = false;
  private bok: Partibok | null;

  constructor(u: Omgivning, utgang: Utgang, d: Sparat, nytt: boolean) {
    this.u = u; this.utgang = utgang; this.d = d; this.ensam = arEnsam(d.platser);
    this.h = new Slump(d.nyckel);
    this.bok = u.bocker ? new Partibok(u.bocker, d.id) : null;
    this.ur = new Ur(u.klocka); this.liv = new Ur(u.klocka);
    const alla = <T>(f: () => T): T[] => d.platser.map(f);
    this.ansluten = alla(() => false); this.borta = alla(() => false); this.vantas = alla(() => true);
    this.visat = alla(inget); this.senastIgen = alla(() => -Infinity);
    if (nytt) this.sparas = 'nu'; else { this.golv = u.tider.fasEfterOmstart; this.senast = JSON.stringify(d); }
    if (!nytt) this.prova();
    this.steg(() => {});
    if (nytt) this.bok?.nytt(this.titt);
  }

  // ---- gränssnittet mot hallen
  /** ett parti som är slut räknas inte heller som i gång */
  get pausad(): boolean { return this.d.paus || this.d.fas === 'slut'; }
  get avgjort(): boolean { return this.d.fas === 'slut'; }
  get andrad(): number { return this.d.andrad; }
  anslut(p: Plats): void {
    this.gor(() => {
      this.ansluten[p] = true; this.borta[p] = false; this.vantas[p] = false; this.visat[p] = inget();
      this.styrIgen(p);
      if (this.d.paus && this.spelar(p)) this.vakna();
    }, { t: 'anslut', p });
  }
  bruten(p: Plats): void { this.gor(() => { this.ansluten[p] = false; }, { t: 'bruten', p }); }
  ta(p: Plats, m: TillParti): void { this.gor(() => { this.liv.bort('stilla'); this.svara(p, m); }, { t: 'ta', p, m }); }
  stang(): void | Promise<void> {
    if (this.stangt) return;
    this.bok?.borja(this.titt, { t: 'stang' });
    if (this.sparas || this.osparat) this.spara();
    this.stanna();
    this.bok?.klart(this.titt);
    return this.u.bocker?.tom();
  }
  /** Partiet ska glömmas */
  kasta(): void {
    if (this.stangt) return;
    this.stanna(); this.sparas = '';
    if (this.d.fas !== 'slut') this.tillAlla({ t: 'hejda', kod: 'gammalt' });
    try { this.u.lager.bort(this.d.id); } catch (e) { this.u.logg(`Partiet ${this.d.id} gick inte att ta bort: ${felText(e)}`); }
    this.bok?.kasta(this.d.fas === 'slut');
    this.utgang.klar();
  }

  // ---- motorrummet
  private get titt(): Titt { return { d: this.d, text: this.sparas ? null : this.senast, ansluten: this.ansluten, borta: this.borta }; }
  /** e är samma sak för händelseloggen: med e och läget före går steget att göra om */
  private gor(f: () => void, e: Skedd): void {
    if (this.stangt) return;
    if (this.upptagen) { this.ko.push(() => this.gor(f, e)); return; } // något vi skickade kom tillbaka som en händelse
    this.upptagen = true; let fel = '';
    this.bok?.borja(this.titt, e);
    try { this.steg(f); } catch (x) {
      fel = felText(x) || 'fel'; this.u.logg(`Partiet ${this.d.id} gav fel och går tillbaka till det sparade: ${fel}`);
      this.backa();
    } finally { this.upptagen = false; }
    this.bok?.klart(this.titt, fel);
    this.ko.shift()?.();
  }
  private steg(f: () => void): void {
    f(); this.driv(); this.visa();
    this.golv = 0; this.d.marschtid = false;
    if (this.sparas === 'nu') this.spara();
  }
  /** Efter ett fel är läget inte att lita på. Partiet pausas, så att samma fel inte kommer om och om igen av sig självt */
  private backa(): void {
    this.ur.tom(); this.liv.tom(); this.avbrytPlan?.(); this.avbrytPlan = null; this.sparas = '';
    try {
      this.d = JSON.parse(this.senast) as Sparat;
      this.d.paus = this.d.fas !== 'slut';
      this.visat = this.visat.map(inget);
      this.visa();
    } catch (e) {
      this.u.logg(`Partiet ${this.d.id} gick inte att rädda: ${felText(e)}`);
      this.kasta();
    }
  }
  private stanna(): void { this.stangt = true; this.ur.tom(); this.liv.tom(); this.avbrytPlan?.(); this.avbrytPlan = null; }
  private spara(): void {
    this.sparas = ''; this.liv.bort('spara');
    // aldrig bakåt: sparas partiet medan datorns klocka går efter skulle det annars räknas som för gammalt när klockan är rätt igen
    this.d.andrad = Math.max(this.d.andrad, this.u.datum());
    // full disk ska inte stoppa spelet
    const igen = this.osparat; this.osparat = false; this.senast = JSON.stringify({ ...this.d, marschtid: false }); // efter en omstart ritas ingen marsch
    const skriv = (): void => { try { this.u.lager.skriv(this.d.id, this.senast, this.pausad, this.ensam); } catch (e) { if (!this.u.bocker?.trangt(e)) throw e; skriv(); } }; // partiet går före loggarna
    try { skriv(); } catch (e) {
      this.osparat = true; if (!igen) this.u.logg(`Partiet ${this.d.id} gick inte att spara: ${felText(e)}`); // en rad i loggen, inte en per försök
      if (!this.stangt) this.liv.stall(this.livstider());
    }
  }
  /** tiden för att spara är ute */
  private sparaNu(k: string): void { this.bok?.borja(this.titt, { t: 'klocka', k }); this.spara(); this.bok?.klart(this.titt); }
  private snart(): void { this.sparas ||= 'snart'; }
  /** Går det inlästa partiet att visa? Kastar ett fel om filen är skadad */
  private prova(): void {
    const { d } = this;
    if (!['order', 'strid', 'slut'].includes(d.fas) || d.platser.length !== d.l.S.players.length) throw new Error('fel innehåll');
    for (const p of d.l.manniskor) {
      const alla: FranServer[] = d.fas === 'slut' ? [this.slut(p)] : [this.vy(p)];
      if (d.fas === 'strid') { alla.push(this.marsch(p)); for (const x of d.strider) if (this.tittar(x, p)) alla.push(this.stridFor(x, p)); }
      if (alla.some(m => kollaUt(JSON.parse(JSON.stringify(m))) !== null)) throw new Error('fel innehåll');
    }
  }

  // ---- vem gör vad
  /** en människa spelar platsen just nu, ansluten eller inte */
  private spelar(p: Plats): boolean { const x = this.d.platser[p]; return !!x && x.typ === 'manniska' && !x.taget; }
  private get nagon(): boolean { return this.ansluten.includes(true); }
  private allaValt(): boolean { return !this.d.val.includes(VANTAR); }
  private agare(x: Slag, z: Sida): Plats { return z ? x.b.dp : x.b.ao; }
  /** spelaren valde striden och får se den, även när datorn har tagit över. Mot datorn visas även turens enda strid när bara en stadsvakt försvarar */
  private tittar(x: Slag, p: Plats): boolean { return SIDOR.some(z => this.agare(x, z) === p && (x.kan[z] || this.ensam)) && this.d.val[p] === x.b.i; }
  /** servern väntar på spelarens order för sidan */
  private styr(x: Slag, z: Sida): boolean {
    const p = this.agare(x, z);
    return x.kan[z] && !x.av[z] && x.missade[z] < 2 && this.d.val[p] === x.b.i && this.spelar(p) && !this.borta[p];
  }
  /** mellan två människor börjar striden först när alla i partiet har valt. Annars skulle väntan visa att den andre har fler strider */
  private vantar(x: Slag): boolean { return x.kan[0] && x.kan[1] && !this.allaValt(); }
  /** någon kan fortfarande välja striden */
  private ovald(x: Slag): boolean { return SIDOR.some(z => x.kan[z] && this.d.val[this.agare(x, z)] === VANTAR); }
  private saknas(x: Slag): Sida[] { return SIDOR.filter(z => this.styr(x, z) && !x.givet[z]); }
  /** Spelarens obesvarade frågor. namn är frågans klocka */
  private fragor(p: Plats): (Fraga & { namn: string })[] {
    const { d } = this;
    if (d.fas !== 'strid' || !this.spelar(p)) return [];
    return fragorFor(this.h, d.l.S, p, d.svar).map(q => ({ ...q, namn: `fraga|${d.l.S.turn}|${p}|${q.h}|${q.fraga.typ}|${q.fraga.nr}` }));
  }
  /** Tiden gick ut: guldet, eller det motorn själv skulle lägga ifrån sig */
  private tyst(p: Plats, { h, fraga }: Fraga): Svar {
    return fraga.typ === 'kista' ? { p, h, typ: 'kista', val: 'guld' } : { p, h, typ: 'fynd', val: motornsVal(this.d.l.S, h, fraga.val) };
  }

  // ---- framåt
  private driv(): void {
    const { d } = this;
    while (!this.stangt && !d.paus && d.fas !== 'slut' && this.nagon) {
      if (d.fas === 'order') {
        if (d.attPlanera.length || (!d.tidUte && d.platser.some((x, p) => this.spelar(p) && !x.klar))) return;
        this.marschen();
      } else {
        for (const x of d.strider) this.slass(x);
        if (d.strider.some(x => !x.b.done)) return;
        if (!d.avslutat) {
          d.seger = avslutaAlla(this.h, d.l.S, d.strider.map(x => x.b), (nr, p) => { const x = d.strider[nr]; return this.tittar(x, p) && SIDOR.some(z => this.agare(x, z) === p && x.kan[z]); });
          d.avslutat = true; this.sparas = 'nu';
        }
        if (d.l.manniskor.some(p => this.fragor(p).length)) return;
        this.nyTur();
      }
      this.visa(); // varje fas ska synas, även när den är över direkt
    }
  }
  private marschen(): void {
    const { d, h } = this;
    d.platser.forEach((x, p) => { if (this.spelar(p)) x.missade = d.tidUte && !x.aktiv ? x.missade + 1 : 0; });
    const m = marschera(h, d.l);
    d.fas = 'strid'; d.marschtid = true; d.tak = d.avslutat = false; d.svar = [];
    d.marsch = d.platser.map((_, p) => (d.l.manniskor.includes(p) ? marschvy(h, d.l, m, p, null) : null));
    const kan = (b: Slag['b'], p: Plats) => this.spelar(p) && !this.borta[p] && garAttStyra(b, p);
    d.strider = m.strider.map(b => ({ b, kan: [kan(b, b.ao), kan(b, b.dp)], av: [false, false], missade: [0, 0], givet: [null, null] }));
    d.val = d.platser.map((_, p) => {
      const egna = d.strider.filter(x => SIDOR.some(z => x.kan[z] && this.agare(x, z) === p));
      if (egna.length) return egna.length > 1 ? VANTAR : egna[0].b.i;
      const alla = this.ensam ? d.strider.filter(x => !x.b.done && (x.b.ao === p || x.b.dp === p)) : [];
      return alla.length === 1 ? alla[0].b.i : null;
    });
    this.sparas = 'nu';
  }
  /** Räknar så många rundor som går utan att vänta på någon. Datorn spelar varje sida som ingen människa styr */
  private slass(x: Slag): void {
    const { S } = this.d.l;
    while (!x.b.done && !this.vantar(x) && !this.ovald(x) && !this.saknas(x).length) {
      const [a, b] = x.givet;
      SIDOR.forEach(z => { if (x.givet[z]?.ord) x.missade[z] = 0; });
      x.givet = [null, null];
      const ev = raknaRunda(this.h, S, x.b, stridsorder(x.b, 0, a?.ord, a?.magi), stridsorder(x.b, 1, b?.ord, b?.magi));
      const ser = SIDOR.filter(z => { const p = this.agare(x, z); return p >= 0 && this.tittar(x, p) && !!this.ansluten[p]; });
      if (ser.length) this.spara(); // även rundan ligger på disken innan någon ser den. Skrivs en gång per runda, och bara när någon tittar
      SIDOR.forEach(z => { const p = this.agare(x, z); if (p >= 0 && this.tittar(x, p)) this.ut(p, rundvy(x.b, ev, p, this.styr(x, z) && garAttStyra(x.b, p))); });
      this.sparas = 'nu';
    }
  }
  private nyTur(): void {
    const { d } = this, { l } = d;
    skorda(this.h, l, d.svar);
    d.rapporter = d.platser.map((_, p) => (l.manniskor.includes(p) ? rapportFor(l.S, p) : []));
    d.marsch = []; d.strider = []; d.val = []; d.svar = []; d.tak = d.avslutat = d.tidUte = false;
    this.sparas = 'nu';
    if (l.S.win) { d.fas = 'slut'; d.seger = d.seger.map(s => s && { ...s, sista: true }); return; }
    d.fas = 'order';
    d.platser.forEach((x, p) => {
      x.klar = x.aktiv = false;
      if (x.typ !== 'manniska') return;
      x.taget = !x.villTillbaka && (x.taget || x.missade >= 2);
      if (x.villTillbaka) x.missade = 0;
      x.villTillbaka = false;
      l.S.players[p].typ = x.taget ? 'ai' : 'manniska';
    });
    borjaTur(l);
    d.attPlanera = d.platser.flatMap((_, p) => (this.spelar(p) ? [] : [p]));
    // alla är övertagna: annars spelade datorn partiet till slut på några sekunder
    if (d.attPlanera.length === d.platser.length) this.pausa();
  }
  /** En furste i taget, så att servern hinner svara andra emellan */
  private planera = (): void => {
    this.avbrytPlan = null;
    this.gor(() => {
      const p = this.d.attPlanera.shift();
      if (p !== undefined) planeraDator(this.d.l, p);
      if (!this.d.attPlanera.length) this.sparas = 'nu';
    }, { t: 'plan' });
  };
  private pausa(): void { this.d.paus = true; this.sparas = 'nu'; }
  /** Fasen fortsätter där den var, med klockan om från början */
  private vakna(): void {
    this.d.paus = false; this.sparas = 'nu'; this.varv++;
    this.golv = this.u.tider.fasEfterOmstart;
    this.ansluten.forEach((x, p) => { if (!x) { this.vantas[p] = true; this.borta[p] = false; } });
  }
  private styrIgen(p: Plats): void {
    for (const x of this.d.strider) for (const z of SIDOR) if (this.agare(x, z) === p) x.missade[z] = 0;
  }

  // ---- från spelaren
  private svara(p: Plats, m: TillParti): void {
    const { d } = this, x = d.platser[p], tur = d.l.S.turn;
    const nej = (kod: Kod, nr?: number) => this.ut(p, nr === undefined ? { t: 'nej', kod } : { t: 'nej', kod, nr });
    if (m.t === 'igen') {
      const nu = this.u.klocka.nu();
      if (nu - this.senastIgen[p] >= this.u.tider.igen) { this.senastIgen[p] = nu; this.visat[p] = inget(); }
      return;
    }
    if (m.t === 'lamna') { this.ansluten[p] = false; if (this.ensam && m.kasta) this.kasta(); else if (d.fas !== 'slut') this.lamna(p); return; }
    if (d.fas === 'slut') { if (m.t === 'o') nej('fas', m.nr); else if (m.t === 'klar') nej('fas'); return; }
    if (d.paus && this.spelar(p)) this.vakna();
    // de som kommer för sent till en strid eller en fråga släpps tyst: tiden kan ha gått ut medan meddelandet var på väg
    switch (m.t) {
      case 'har':
        x.aktiv = true; this.snart(); this.styrIgen(p);
        if (d.paus) this.ater(p); // bara den övertagne kommer hit: då pågår inget, och platsen är spelarens direkt
        else if (x.taget || x.missade >= 2) x.villTillbaka = true;
        return;
      case 'o': {
        if (d.fas !== 'order' || !this.spelar(p) || x.klar) return nej('fas', m.nr);
        x.aktiv = true; this.snart();
        for (const svar of svaraOrder(this.h, d.l, p, m)) this.ut(p, svar);
        return;
      }
      case 'klar':
        if (d.fas !== 'order' || !this.spelar(p)) return nej('fas');
        if (m.tur !== tur) return nej('tur');
        x.klar = m.pa; x.aktiv = true; this.snart();
        return;
      case 'valj':
        if (d.fas !== 'strid' || m.tur !== tur || d.val[p] !== VANTAR) return;
        if (m.i !== null && !d.strider.some(s => s.b.i === m.i && SIDOR.some(z => s.kan[z] && this.agare(s, z) === p))) return nej('order');
        d.val[p] = m.i; this.snart();
        return;
      case 'strid': case 'auto': {
        const s = d.fas === 'strid' && m.tur === tur ? d.strider.find(y => y.b.i === m.i && !y.b.done) : undefined;
        const z = s && SIDOR.find(y => this.agare(s, y) === p && this.styr(s, y));
        if (!s || z === undefined) return;
        if (m.t === 'auto') s.av[z] = true;
        else if (m.runda === s.b.round + 1 && !s.givet[z]) s.givet[z] = m.magi ? { ord: m.ord, magi: m.magi } : { ord: m.ord };
        this.snart();
        return;
      }
      case 'svar': {
        const q = m.tur === tur ? this.fragor(p).find(y => y.fraga.h === m.h && y.fraga.typ === m.typ && y.fraga.nr === m.nr) : undefined;
        if (!q) return;
        if (m.typ === 'kista') d.svar.push({ p, h: q.h, typ: 'kista', val: m.val });
        else if (q.fraga.typ === 'fynd' && q.fraga.val.includes(m.val)) d.svar.push({ p, h: q.h, typ: 'fynd', val: m.val as Foremalsnamn });
        else return;
        this.snart();
        return;
      }
    }
  }
  private ater(p: Plats): void {
    const { d } = this, x = d.platser[p];
    x.taget = x.villTillbaka = false; x.missade = 0;
    d.l.S.players[p].typ = d.l.bas.players[p].typ = 'manniska';
    d.attPlanera = d.attPlanera.filter(y => y !== p);
    this.vakna();
  }
  /** Ett parti mot datorn väntar på spelaren. I andra tar datorn över direkt. Orderna gäller, och striden går inte att få tillbaka */
  private lamna(p: Plats): void {
    if (this.ensam) return this.pausa();
    const { d } = this, x = d.platser[p];
    x.taget = true; x.villTillbaka = false; this.sparas = 'nu';
    if (d.val[p] === VANTAR) d.val[p] = null;
    for (const s of d.strider) for (const z of SIDOR) if (this.agare(s, z) === p) s.av[z] = true;
  }

  // ---- klockorna
  /** Vilka tider som ska gå just nu, med full längd */
  private klockor(): Onskade {
    const { d } = this, { tider } = this.u, tur = d.l.S.turn, ut: Onskade = new Map(), marsch = d.marschtid ? tider.marsch : 0;
    if (!this.gar || d.paus || d.fas === 'slut') return ut;
    const satt = (namn: string, ms: number, f: () => void) => { ut.set(namn, [Math.max(ms, this.golv), () => this.gor(f, { t: 'klocka', k: namn })]); };
    d.platser.forEach((_, p) => {
      if (this.spelar(p) && !this.ansluten[p] && !this.borta[p]) satt(`bruten|${p}`, this.vantas[p] ? tider.fasEfterOmstart : tider.brutenIStrid, () => {
        this.borta[p] = true;
        if (this.d.val[p] === VANTAR) { this.d.val[p] = null; this.snart(); }
      });
    });
    if (d.fas === 'order') {
      if (!d.tidUte) satt(`order|${tur}`, (tur === 1 ? tider.orderForsta : tider.order) + marsch, () => { this.d.tidUte = true; this.sparas = 'nu'; });
      return ut;
    }
    if (!d.tak) satt(`tak|${tur}`, tider.stridTak + marsch, () => {
      const { d } = this;
      d.tak = true; this.sparas = 'nu';
      if (d.avslutat) return; // frågorna efter striderna får sina egna sekunder
      d.val = d.val.map(v => (v === VANTAR ? null : v));
      for (const x of d.strider) x.av = [true, true];
      for (const p of d.l.manniskor) for (let q = this.fragor(p)[0]; q; q = this.fragor(p)[0]) d.svar.push(this.tyst(p, q));
    });
    if (!this.allaValt()) satt(`val|${tur}`, tider.val + marsch, () => { this.d.val = this.d.val.map(v => (v === VANTAR ? null : v)); this.snart(); });
    d.strider.forEach((x, k) => {
      if (x.b.done || this.vantar(x) || !this.saknas(x).length) return;
      satt(this.rundnamn(x), x.b.round ? tider.runda + tider.uppspelning : tider.rundaForsta + marsch, () => {
        const y = this.d.strider[k];
        for (const z of this.saknas(y)) { y.missade[z]++; y.givet[z] = { ord: null }; }
        this.snart();
      });
    });
    for (const p of d.l.manniskor) for (const q of this.fragor(p)) satt(q.namn, tider.fraga + marsch, () => { this.d.svar.push(this.tyst(p, q)); this.snart(); });
    return ut;
  }
  private rundnamn(x: Slag): string { return `runda|${this.d.l.S.turn}|${x.b.i}|${x.b.round + 1}`; }
  /** Partiets egna tider. De går även när ingen är ansluten */
  private livstider(): Onskade {
    const { d } = this, { tider } = this.u, slut = d.fas === 'slut', ut: Onskade = new Map();
    const satt = (namn: string, ms: number, f: () => void) => { ut.set(namn, [Math.max(0, ms), f]); };
    // aldrig mer än hela tiden: har datorns klocka ställts tillbaka blir den annars längre än setTimeout klarar, och är då ute direkt
    const kvar = (ms: number) => Math.min(ms, d.andrad + ms - this.u.datum());
    if (this.sparas === 'snart') satt('spara', tider.spara, () => { if (!this.stangt && this.sparas) this.sparaNu('spara'); });
    else if (this.osparat) satt('spara igen', SPARA_IGEN, () => { if (!this.stangt && this.osparat) this.sparaNu('spara igen'); });
    if (slut && this.ensam && this.nagon) satt('avsked', tider.ensamEfterSlut, () => this.gor(() => this.tillAlla({ t: 'hejda', kod: 'stilla' }), { t: 'klocka', k: 'avsked' }));
    if (slut) { satt('glom', this.sparas ? tider.slutSparas : kvar(tider.slutSparas), () => this.kasta()); return ut; }
    if (d.paus) satt('gammal', this.sparas ? tider.pausatSparas : kvar(tider.pausatSparas), () => this.kasta());
    else {
      satt('langst', tider.langstaParti, () => this.gor(() => this.pausa(), { t: 'klocka', k: 'langst' }));
      if (!this.nagon) satt('ensam', tider.pausUtanAnslutna, () => this.gor(() => this.pausa(), { t: 'klocka', k: 'ensam' }));
    }
    // utan klocka är det ett meddelande som visar att någon är kvar. En glömd flik ska inte räknas som en spelare för alltid
    if (this.nagon && (d.paus || !this.gar)) satt('stilla', this.ensam ? tider.ensamUtanMeddelanden : tider.pausUtanMeddelanden, () => this.gor(() => { this.pausa(); this.tillAlla({ t: 'hejda', kod: 'stilla' }); }, { t: 'klocka', k: 'stilla' }));
    return ut;
  }

  // ---- till spelarna
  private ut(p: Plats, m: FranServer): void {
    if (!this.ansluten[p]) return;
    if (m.t === 'nej') this.bok?.nej();
    try { this.utgang.ut(p, m); } catch (e) { this.u.logg(`Ett meddelande gick inte att skicka: ${felText(e)}`); }
  }
  private tillAlla(m: FranServer): void { this.ansluten.forEach((_, p) => this.ut(p, m)); }

  private lage(): Lage {
    const { d } = this, tur = d.l.S.turn;
    return {
      fas: d.paus && d.fas !== 'slut' ? 'paus' : d.fas, tur, kvar: d.fas === 'strid' && d.tak ? 0 : this.ur.kvar(`${d.fas === 'order' ? 'order' : 'tak'}|${tur}`),
      platser: d.platser.map((x, p) => ({
        p, namn: x.namn, typ: x.taget ? 'ai' : x.typ, taget: x.taget, ansluten: this.ansluten[p], klar: d.fas === 'order' && (!this.spelar(p) || x.klar),
      })),
    };
  }
  /** segern hör till turen som var, så den väntar tills den nya har börjat */
  private vy(p: Plats): Ut<'vy'> { const { d } = this; return { t: 'vy', vy: vyFor(this.h, d.l, p), rapport: d.rapporter[p], seger: d.fas === 'order' ? d.seger[p] : null, lage: this.lage() }; }
  private slut(p: Plats): Ut<'slut'> { const { d } = this; return { t: 'slut', jag: p, S: slutlage(this.h, d.l.S, d.l.miljo), rapport: d.rapporter[p], seger: d.seger[p] }; }
  /** Samma marsch som första gången, men bara det som fortfarande går att svara på: styr och fragor följer läget nu */
  private marsch(p: Plats): Ut<'marsch'> {
    const { d } = this, v = d.val[p], fragor = this.fragor(p);
    return {
      ...d.marsch[p]!,
      egna: d.marsch[p]!.egna.map(b => ({ ...b, styr: d.strider.some(x => x.b.i === b.i && !x.b.done && SIDOR.some(z => this.agare(x, z) === p && x.kan[z] && (v === VANTAR || this.styr(x, z)))) })),
      fragor: fragor.map(q => q.fraga),
      kvar: v === VANTAR ? this.ur.kvar(`val|${d.l.S.turn}`) : fragor.length ? this.ur.kvar(fragor[0].namn) : null,
    };
  }
  private stridFor(x: Slag, p: Plats): Ut<'strid'> {
    const z = SIDOR.find(y => this.agare(x, y) === p)!, vantar = this.vantar(x);
    return { t: 'strid', strid: stridsvy(x.b, p, this.styr(x, z)), kvar: this.ur.kvar(vantar ? `val|${this.d.l.S.turn}` : this.rundnamn(x)), vantar };
  }

  /** Klockorna går när mer än en människa styr sin plats. De går också när den enda som styr har tappat förbindelsen men någon annan sitter kvar:
      då tas platsen över efter två missade turer och partiet pausas, i stället för att den som är kvar väntar i en halvtimme */
  private skaGa(): boolean {
    const styr = this.d.platser.flatMap((x, p) => (x.typ === 'manniska' && (!x.taget || x.villTillbaka) ? [p] : []));
    return styr.length > 1 || (styr.length === 1 && this.nagon && !this.ansluten[styr[0]]);
  }

  /** Klockorna ställs efter läget, och var och en får det som är nytt sedan sist */
  private visa(): void {
    if (this.stangt) return;
    if (this.sparas === 'nu') this.spara(); // först på disken, sedan till spelarna: en krasch får aldrig backa förbi en marsch som någon har sett
    const { d } = this, tur = d.l.S.turn, gar = this.skaGa();
    if (gar !== this.gar) { this.gar = gar; this.varv++; }
    this.ur.frys(!this.nagon);
    this.ur.stall(this.klockor()); this.liv.stall(this.livstider());
    if (d.fas === 'order' && d.attPlanera.length && !d.paus) this.avbrytPlan ??= this.u.ko.om(this.ensam, this.planera);
    else { this.avbrytPlan?.(); this.avbrytPlan = null; }
    if (!this.nagon) return;

    const lage = this.lage(), lagenyckel = JSON.stringify([{ ...lage, kvar: 0 }, this.varv]);
    for (const p of d.l.manniskor) {
      if (!this.ansluten[p]) continue;
      const v = this.visat[p], skede = d.fas === 'slut' ? 'slut' : `${tur}|${d.fas}`;
      if (v.skede !== skede) {
        if (d.fas === 'slut') { this.ut(p, { t: 'lage', lage }); this.ut(p, this.slut(p)); v.lage = lagenyckel; }
        else if (d.fas === 'order' || v.skede !== `${tur}|order`) { this.ut(p, this.vy(p)); v.lage = lagenyckel; }
        if (d.fas === 'strid') {
          const m = this.marsch(p); this.ut(p, m);
          // marschen har bara en tid. En fråga med en annan tid skickas en gång till nedan, med sin egen
          for (const q of this.fragor(p)) if (this.ur.kvar(q.namn) === m.kvar) v.fragor.add(`${q.namn}|${this.varv}`);
        }
        v.skede = skede; v.strid = '';
      }
      if (v.lage !== lagenyckel) { this.ut(p, { t: 'lage', lage }); v.lage = lagenyckel; }
      if (d.fas !== 'strid') { v.fragor.clear(); continue; }
      const x = d.strider.find(y => !y.b.done && this.tittar(y, p));
      if (x) {
        const m = this.stridFor(x, p), nyckel = JSON.stringify([x.b.i, x.b.round, m.vantar, m.strid.styr, this.varv]);
        // den som inte styr följer striden genom rundorna, och behöver den bara från början
        if (nyckel !== v.strid && (m.strid.styr || !v.strid)) { this.ut(p, m); v.strid = nyckel; }
      }
      for (const q of this.fragor(p)) {
        const nyckel = `${q.namn}|${this.varv}`;
        if (!v.fragor.has(nyckel)) { v.fragor.add(nyckel); this.ut(p, { t: 'fraga', ...q.fraga, kvar: this.ur.kvar(q.namn) }); }
      }
    }
  }
}

/** Den fabrik som hallen använder. partier finns för proven */
export function nyFabrik(val: Fabriksval): Partifabrik & { partier: Map<string, Partimotor>; bocker: Bocker | null } {
  const datum = val.datum ?? Date.now, partier = new Map<string, Partimotor>();
  const filer = val.mapp ? new Fillager({ mapp: val.mapp, granser: val.granser, tider: val.tider, logg: val.logg, datum }) : null;
  const lager: Lager = val.lager ?? filer ?? new Minneslager(), bocker = val.mapp && val.handelser ? new Bocker({ mapp: val.mapp, kod: val.handelser.kod, granser: val.granser, tider: val.tider, logg: val.logg, nu: val.klocka.nu, datum }) : null, u: Omgivning = { ...val, lager, ko: new Tankeko(val.klocka), datum, bocker };
  if (!filer && !val.lager) val.logg('Partierna sparas inte: ingen mapp är angiven');
  lager.kasta = id => { const p = partier.get(id); if (p) p.kasta(); else { lager.bort(id); bocker?.bort(id); } };
  const lagg = (id: string, utgang: Utgang, d: Sparat, nytt: boolean): Partimotor => {
    const p = new Partimotor(u, { ut: (q, m) => utgang.ut(q, m), klar: () => { partier.delete(id); utgang.klar(); } }, d, nytt);
    partier.set(id, p);
    return p;
  };
  return {
    ver: Engine.VER, partier, bocker, iKo: f => u.ko.om(true, f),
    skapa(start: Partistart): Parti {
      if (lager.fullt(arEnsam(start.platser))) throw new Error('inga fler partier får plats på disken');
      const nyckel = (val.nyckel ?? nyPartinyckel)(), l = nyttParti(new Slump(nyckel), start.platser.map(x => ({ typ: x.typ, rike: x.rike, ...(x.typ === 'ai' ? { niva: start.installning.niva } : null) })), start.installning.langd, !!start.installning.odet), nu = datum();
      return lagg(start.id, start, {
        format: FORMAT, ver: Engine.VER, id: start.id, skapad: nu, andrad: nu, nyckel, installning: { ...start.installning },
        platser: start.platser.map(x => ({ typ: x.typ, rike: x.rike, namn: x.namn, nyckelhash: x.nyckelhash, taget: false, villTillbaka: false, missade: 0, klar: false, aktiv: false })),
        fas: 'order', paus: false, l, attPlanera: start.platser.flatMap((x, p) => (x.typ === 'ai' ? [p] : [])), tidUte: false, marschtid: false,
        rapporter: start.platser.map(() => []), seger: start.platser.map(() => null), marsch: [], strider: [], val: [], svar: [], tak: false, avslutat: false,
      }, true);
    },
    aterta(hall): void {
      if (!filer) return;
      const { partier: sparade, gamla } = filer.lasAlla(Engine.VER);
      hall.gamla(gamla);
      bocker?.las(filer.finns);
      for (const d of sparade) {
        try { hall.aterta(d.id, d.platser, utgang => lagg(d.id, utgang, d, false)); } catch { filer.trasig(d.id); bocker?.laget(d.id, 'slut'); } // loggen gallras som ett avslutat partis
      }
    },
  };
}
