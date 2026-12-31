// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Bandet: allt som händer ett parti på servern, ett steg i taget, och samma parti igen ur bandet.
//
// Partiet på servern (Partimotor i server/parti.ts) ändras bara av det som kommer utifrån: någon ansluter, skickar ett meddelande eller försvinner,
// eller en tid går ut. Slumpen kommer ur partinyckeln. Antecknas de händelserna i ordning, med klockan stilla under varje, blir partiet exakt detsamma igen.
//
//   Band      steg för steg: kor(händelse) → {n, e, nu, summa, delar, ut, slump, fel}. Används både när partiet spelas och när det spelas upp
//   Levande   ett Band med den riktiga klockan, som servern (hallen) använder som ett vanligt parti. Skriver varje steg till en fil
//   lasBand   läser filen, spela spelar upp den och hittar första steget som skiljer
//
// Filen har en rad med starten och sedan två rader per steg: händelsen skrivs före steget, summorna efter. Hänger sig servern syns därför vid vilket.
// FILEN INNEHÅLLER PARTINYCKELN och hela läget. Den hör hemma på den egna datorn.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { klockorna } from './klockor.mjs';
import { sha } from './version.mjs';
import { kontrollsumma } from '../../server/handelser.ts';

export const BANDFORMAT = 2, DATUM = 1_800_000_000_000;
export const kopia = x => JSON.parse(JSON.stringify(x));

/** läget i delar, så att det går att säga var två lägen skiljer sig: fas, l.S.armies, l.bas … */
export function delar(d) {
  const ut = {}, lagg = (namn, x) => { if (x !== undefined) ut[namn] = JSON.stringify(x); };
  for (const [k, x] of Object.entries(d)) if (k !== 'l') lagg(k, x);
  for (const [k, x] of Object.entries(d.l)) if (k !== 'S') lagg(`l.${k}`, x);
  for (const [k, x] of Object.entries(d.l.S)) lagg(`l.S.${k}`, x);
  return ut;
}
const summor = d => Object.fromEntries(Object.entries(delar(d)).map(([k, t]) => [k, sha(t, 8)]));
/** felets egen text, utan var i koden det kom: raderna där flyttas av varje ändring */
const felrad = t => (t ? t.split(/\n\s+at /)[0] : '');
/** det som skiljer mellan två uppsättningar summor */
export const andrade = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);

export class Band {
  /** huvud: {start: {slag: 'skapa', start, nyckel} eller {slag: 'lage', d}, tider, granser}. mottagare får {ut(p, m), klar()} */
  constructor(v, huvud, mottagare = null) {
    this.v = v; this.huvud = huvud = { ...huvud, tider: { ...v.TIDER, ...huvud.tider }, granser: { ...v.GRANSER, ...huvud.granser } }; this.mottagare = mottagare;
    this.nu = 0; this.n = -1; this.nr = 0; this.tider = new Map(); this.logg = []; this.utkorg = []; this.drag = []; this.anslutna = new Set(); this.borta = false; this.stack = ''; this.vidTid = null;
    const s = huvud.start, datum0 = huvud.datum ?? (s.slag === 'lage' ? s.d.andrad : DATUM), lager = new v.Minneslager();
    const klocka = { nu: () => this.nu, om: (ms, f) => { const id = this.nr++; this.tider.set(id, { nar: this.nu + ms, ms, f }); this.vidTid?.(); const bort = () => { this.tider.delete(id); }; bort.klocka = id; return bort; } };
    const val = { klocka, tider: huvud.tider, granser: huvud.granser, logg: t => { if (!t.startsWith('Partierna sparas inte')) this.logg.push(t); }, lager, datum: () => datum0 + this.nu, nyckel: () => s.nyckel };
    const utgang = { ut: (p, m) => { this.utkorg.push([p, JSON.stringify(m)]); this.mottagare?.ut(p, m); }, klar: () => { this.borta = true; this.mottagare?.klar(); } };
    // ett parti ur ett läge. med: vilka som var anslutna, när loggen började mitt i
    this.ur = (d, med) => {
      this.tider.clear(); this.anslutna.clear(); this.parti = new v.Partimotor({ ...val, ko: new v.Tankeko(klocka) }, utgang, kopia(d), false); if (!med) return; const p = this.parti;
      med.ansluten.forEach((x, q) => { p.ansluten[q] = x; p.borta[q] = med.borta[q]; if (x) this.anslutna.add(q); }); p.visa();
    };
    this.resultat = this.matt({ t: 'start' }, () => { if (s.slag === 'skapa') this.parti = v.nyFabrik(val).skapa({ ...kopia(s.start), ...utgang }); else this.ur(s.d, s.med); }, true); this.spara();
  }
  /** servern skriver bara felets text i loggen. Här vill vi veta var det kom */
  spara() { const p = this.parti, steg = p.steg; p.steg = f => { try { steg.call(p, f); } catch (e) { this.stack = e.stack; throw e; } }; }
  get d() { return this.parti.d; }

  matt(e, gor, kasta = false) {
    this.logg = []; this.utkorg = this.utanfor ?? []; this.utanfor = null; this.drag = []; this.stack = ''; let fel = '';
    this.v.vidDrag = etikett => { const s = this.drag.at(-1); if (s?.[0] === etikett) s[1]++; else this.drag.push([etikett, 1]); };
    try { gor(); } catch (x) { if (kasta) throw x; fel = x.stack; } finally { this.v.vidDrag = null; }
    this.n++; const D = summor(this.d), ut = this.utkorg; this.utkorg = [];
    // skickas något mellan två steg har någon rört partiet förbi bandet. Det läggs på nästa
    const r = { n: this.n, e, nu: this.nu, delar: D, klockor: klockorna(this.parti), borta: this.borta, ut, slump: this.drag, logg: this.logg, fel: fel || this.stack };
    r.utsumma = sha(JSON.stringify(ut), 8); r.summa = sha(JSON.stringify([D, r.utsumma, r.slump, r.klockor, felrad(r.fel)]), 16);
    if (this.huvud.logg) r.kontroll = kontrollsumma(JSON.stringify({ ...this.d, marschtid: false }), this.d.platser);
    return this.resultat = r;
  }

  /** en händelse. nu är partiets tid i millisekunder */
  kor(e, nu = this.nu) {
    this.nu = nu; const p = this.parti; let saknas = '';
    const r = this.matt(e, () => {
      switch (e.t) {
        case 'anslut': this.anslutna.add(e.p); p.anslut(e.p); break;
        case 'bruten': this.anslutna.delete(e.p); p.bruten(e.p); break;
        case 'ta': if (e.m.t === 'lamna') this.anslutna.delete(e.p); p.ta(e.p, kopia(e.m)); break;
        case 'tid': {
          // samma klocka igen, på namnet. Går den ut vid en annan tid här har kontrollsumman redan sagt det. Datorns tänkande har inget namn, och det finns högst en sådan åt gången
          const id = [...this.tider].find(([id, t]) => (e.namn ? this.namn(id) === e.namn : t.nar === e.nar && !this.namn(id)))?.[0];
          if (id === undefined) { saknas = `klockan ${e.namn ?? 'för datorns tänkande'} gick ut på bandet men finns inte här`; break; }
          const { f } = this.tider.get(id); this.tider.delete(id); f(); break;
        }
        // ur serverns händelselogg: klockorna har namn, och datorns tänkande är ett eget steg
        case 'klocka': {
          const ur = [p.ur, p.liv].find(u => u.tider.has(e.k)); if (!ur) { if (e.k.startsWith('spara')) p.spara(); else saknas = `klockan ${e.k} går inte här`; break; }
          const t = ur.tider.get(e.k); t.avbryt?.(); ur.tider.delete(e.k); t.f(); break;
        }
        case 'plan': if (!p.avbrytPlan) { saknas = 'datorn hade inget att tänka på här'; break; } p.avbrytPlan(); p.planera(); break;
        // ett meddelande som servern avvisade. Loggen har bara sorten, så det blir ett som alltid avvisas: fel tur
        case 'nej': p.ta(e.p, { t: e.m, tur: 0, nr: 0, o: 'stopp', a: 1, pa: true, i: 0, runda: 0, ord: {}, h: 0, typ: 'kista', val: 'guld' }); break;
        case 'omstart': this.ur(e.d, e.med); this.spara(); break;
        // datorn ger orderna åt en människa, när verktyget spelar fram ett läge
        case 'dator': this.v.planeraDator(p.d.l, e.p); break;
        // läget ändrades förbi bandet, till exempel av en uppställning i bildverktyget. gor: servern hade också hunnit reagera
        case 'ingrepp': if (e.gor) p.gor(() => { p.d = kopia(e.d); }); else p.d = kopia(e.d); break;
        case 'stang': p.stang(); break;
        case 'kasta': p.kasta(); break;
        default: throw new Error(`okänd händelse på bandet: ${e.t}`);
      }
    });
    if (saknas) r.fel ||= saknas;
    return r;
  }
  /** partiets namn på en klocka, till exempel order|3. undefined för datorns tänkande */
  namn(id) { for (const u of [this.parti.ur, this.parti.liv]) for (const [namn, t] of u?.tider ?? []) if (t.avbryt?.klocka === id) return namn; return undefined; }
  /** nästa klocka som går ut, eller null */
  nasta() { let b = null, id; for (const [k, t] of this.tider) if (!b || t.nar < b.nar) { b = { nar: t.nar, ms: t.ms }; id = k; } return b && { namn: this.namn(id), ...b }; }
  /** kör det som är ute redan nu, till exempel datorns tänkande */
  lugn(kor = e => this.kor(e)) { for (let k = 0, n; (n = this.nasta()) && n.nar <= this.nu; k++) { if (k > 5000) throw new Error('klockorna tar aldrig slut'); kor({ t: 'tid', ...n }); } }
}

/** Händelsen på en rad */
export function beskriv(e) {
  const m = e.m;
  switch (e.t) {
    case 'start': return 'partiet börjar'; case 'anslut': return `spelare ${e.p} ansluter`; case 'bruten': return `spelare ${e.p} tappar förbindelsen`;
    case 'tid': return e.namn ? `klockan ${e.namn} på ${+(e.ms / 1000).toFixed(1)} s går ut` : 'datorn tänker'; case 'dator': return `datorn ger order åt spelare ${e.p}`; case 'ingrepp': return 'läget ändrat av verktyget'; case 'stang': return 'servern stänger'; case 'kasta': return 'partiet kastas';
    case 'klocka': return `klockan ${e.k} går ut`; case 'plan': return 'datorn tänker'; case 'nej': return `spelare ${e.p}: ${e.m} avvisas`; case 'omstart': return e.orsak === 'lucka' ? 'loggen börjar igen efter ett hål' : `${e.stangd ? 'servern startar igen' : 'servern startar igen efter att ha dött'}${e.hal ? ', efter ett hål i loggen' : ''}`;
    case 'ta': { const { t, o, nr, tur, ...mer } = m; return `spelare ${e.p}: ${t === 'o' ? `order ${o}` : t} ${JSON.stringify(mer)}`; }
    default: return e.t;
  }
}

const nya = (forra, nu) => Object.fromEntries(andrade(forra, nu).map(k => [k, nu[k] ?? null]));
/** Steget då servern stängde eller partiet togs bort. Efter det svarar partiet inte, om inte nästa steg är att servern startade om */
export const avslutar = s => s.e.t === 'stang' || !!s.borta;
/** Raderna i filen för ett steg. Bara de summor och klockor som har ändrats skrivs */
const fore = (n, nu, e) => `${JSON.stringify({ n, nu, e })}\n`;
const efter = (r, forra) => `${JSON.stringify({ n: r.n, s: r.summa, d: nya(forra?.delar ?? {}, r.delar), k: nya(forra?.klockor ?? {}, r.klockor), u: r.utsumma, ut: r.ut.map(([p, t]) => `${p} ${/^\{"t":"([^"]+)"/.exec(t)?.[1]}`), r: r.slump, ...(r.borta ? { borta: true } : null), ...(r.fel ? { fel: r.fel } : null), ...(r.logg.length ? { logg: r.logg } : null) })}\n`;

export class Levande {
  /** fil: hit skrivs bandet. klocka: {nu, om}, annars datorns. steg: händelser som ska köras först, ur ett annat band */
  constructor(v, huvud, { fil = null, mottagare = null } = {}) {
    this.v = v; this.fil = fil; this.steg = []; this.ko = []; this.kors = false; this.vack = null; this.gar = false; this.lyssnare = new Set();
    this.huvud = { felsok: BANDFORMAT, gjord: new Date().toISOString(), version: { text: v.text, kod: v.kod, ver: v.Engine.VER, protokoll: v.PROTOKOLL, tider: v.TIDER, granser: v.GRANSER }, ...huvud, tider: { ...v.TIDER, ...huvud.tider }, granser: { ...v.GRANSER, ...huvud.granser } };
    if (fil) { writeFileSync(fil, `${JSON.stringify(this.huvud)}\n`, { mode: 0o600 }); this.skriv(fore(0, 0, { t: 'start' })); }
    this.band = new Band(v, this.huvud, mottagare); this.klart({ t: 'start' }, 0, this.band.resultat);
    this.band.vidTid = () => { if (this.gar && !this.kors) this.stall(); };
  }
  skriv(t) { if (this.fil) appendFileSync(this.fil, t); }
  klart(e, nu, r) { this.skriv(efter(r, this.senast)); this.senast = r; this.steg.push({ n: r.n, nu, e, summa: r.summa, delar: r.delar, klockor: r.klockor, utsumma: r.utsumma, slump: r.slump, ut: r.ut.map(([p]) => p), fel: r.fel }); for (const f of this.lyssnare) f(r); }
  /** en händelse vid partiets tid nu. Har något ändrat läget sedan förra steget antecknas det först */
  kor(e, nu = this.band.nu) {
    if (this.kors) { this.ko.push(e); return null; } // något partiet skickade kom tillbaka som en händelse
    this.kors = true; let r;
    try {
      const b = this.band;
      if (andrade(this.senast.delar, summor(b.d)).length || b.utkorg.length) {
        // läget är redan ändrat här. Vid uppspelningen läggs det in som det är
        const x = { t: 'ingrepp', d: kopia(b.d), ...(b.utkorg.length ? { gor: true } : null) }; this.skriv(fore(b.n + 1, b.nu, x)); b.utanfor = b.utkorg; this.klart(x, b.nu, b.matt(x, () => {}));
      }
      this.skriv(fore(b.n + 1, nu, e)); r = b.kor(e, nu); this.klart(e, nu, r);
    } finally { this.kors = false; }
    if (this.gar) this.stall();
    if (this.ko.length) this.kor(this.ko.shift(), nu);
    return r;
  }
  // ---- den riktiga tiden
  tid() { return Math.max(this.band.nu, performance.now() - this.noll); }
  starta() { this.noll = performance.now() - this.band.nu; this.gar = true; this.stall(); }
  stall() {
    clearTimeout(this.vack); const n = this.band.nasta(); if (!n || !this.gar) return;
    // som serverns klocka: det som redan har kommit över nätet läses först. setTimeout klarar högst 24 dygn
    this.vack = setTimeout(() => setImmediate(() => { if (!this.gar) return; const x = this.band.nasta(); if (x && x.nar <= this.tid()) this.kor({ t: 'tid', ...x }, this.tid()); else this.stall(); }), Math.min(2 ** 31 - 1, Math.max(0, n.nar - this.tid())));
  }
  stanna() { this.gar = false; clearTimeout(this.vack); }
  /** partiet så som hallen vill ha det (Parti i server/rum.ts) */
  parti() {
    const p = this.band.parti, h = e => { this.kor(e, this.gar ? this.tid() : this.band.nu); };
    return { get pausad() { return p.pausad; }, get avgjort() { return p.avgjort; }, get andrad() { return p.andrad ?? p.d.andrad; }, anslut: q => h({ t: 'anslut', p: q }), bruten: q => h({ t: 'bruten', p: q }), ta: (q, m) => h({ t: 'ta', p: q, m: kopia(m) }), stang: () => { h({ t: 'stang' }); this.stanna(); }, kasta: () => { h({ t: 'kasta' }); this.stanna(); } };
  }
}

/** En fabrik som spelar in varje parti den skapar. Resten av servern märker ingen skillnad. vid(levande) anropas för varje parti */
export function inspelande(v, { tider, granser, nyckel, fil = () => null, vid = () => {} }) {
  const partier = new Map();
  return {
    ver: v.Engine.VER, partier,
    iKo: f => { const t = setTimeout(f, 0); return () => clearTimeout(t); },
    skapa(start) {
      const { ut, klar, ...ren } = start, id = start.id;
      const l = new Levande(v, { start: { slag: 'skapa', start: ren, nyckel: nyckel() }, tider, granser }, { fil: fil(id), mottagare: { ut, klar: () => { partier.delete(id); klar(); } } });
      partier.set(id, l.band.parti); vid(l); l.starta(); return l.parti();
    },
  };
}

// ---- uppspelningen
export function lasBand(fil) {
  const rader = readFileSync(fil, 'utf8').split('\n').filter(Boolean), steg = []; let delar = {}, klockor = {}, huvud;
  const lagg = (forra, x) => { const ut = { ...forra }; for (const [k, y] of Object.entries(x)) if (y === null) delete ut[k]; else ut[k] = y; return ut; };
  rader.forEach((rad, k) => {
    let x; try { x = JSON.parse(rad); } catch { if (k === rader.length - 1) return; throw new Error(`rad ${k + 1} i bandet går inte att läsa`); } // den sista kan vara halv
    if (!k) { huvud = x; if (x?.felsok !== BANDFORMAT) throw new Error('filen är inget band från felsökningsläget, eller från en annan version av det'); return; }
    // varje steg har två rader, i ordning. Bara det sista får sakna den andra: då slutade servern mitt i steget
    const trasigt = vad => { throw new Error(`bandet är skadat: ${vad} (rad ${k + 1})`); }, sist = steg.at(-1);
    if (x.e) {
      if (sist?.ofullstandigt) trasigt(`resultatet av steg ${sist.n} saknas`); if (x.n !== steg.length) trasigt(`steg ${steg.length} väntades men här står steg ${x.n}`);
      steg[x.n] = { n: x.n, nu: x.nu, e: x.e, ofullstandigt: true }; return; }
    if (!sist?.ofullstandigt || sist.n !== x.n) trasigt(`resultatet av steg ${x.n} hör inte till steget före`); const s = sist;
    delar = lagg(delar, x.d); klockor = lagg(klockor, x.k);
    delete s.ofullstandigt; Object.assign(s, { summa: x.s, delar, klockor, utsumma: x.u, utslag: x.ut, slump: x.r, borta: x.borta, fel: x.fel });
  });
  if (!huvud) throw new Error('filen är tom');
  return { huvud, steg };
}
/** vad som skiljer mellan steget på bandet och samma steg nu. null om inget */
export function skiljer(s, r) {
  if (!s || s.ofullstandigt) return null;
  const fore = s.logg ? s.fel : felrad(s.fel), nu = felrad(r.fel);
  if (s.logg) {
    // serverns logg har bara en summa på läget, och bara när det sparades. Felen ska också vara desamma. Servern skrev bara felets text, utan sorten före
    const sammaFel = fore ? !!nu && (fore === 'fel' || nu.endsWith(fore)) : !nu, server = !sammaFel ? (!fore ? 'servern fick inget fel här' : `servern fick ett ${nu ? 'annat ' : ''}fel här: ${fore}`) : s.kontroll && s.kontroll !== r.kontroll ? 'kontrollsumman är en annan än serverns' : '';
    return server ? { lage: [], klockor: [], fel: r.fel, felet: sammaFel ? null : { fore, nu }, ut: false, slump: null, server } : null;
  }
  if (s.summa === r.summa) return null;
  return { lage: andrade(s.delar, r.delar), klockor: andrade(s.klockor, r.klockor).map(k => [k, s.klockor[k], r.klockor[k]]), fel: r.fel, felet: fore === nu ? null : { fore, nu }, ut: s.utsumma !== r.utsumma, utslag: s.utslag, slump: JSON.stringify(s.slump) !== JSON.stringify(r.slump) ? { fore: s.slump, nu: r.slump } : null };
}
/** skiljer steg för steg, som också minns när serverns kontrollsumma senast stämde: sedan */
export function foljare() { let sedan; return (s, r) => { const x = skiljer(s, r); if (x?.server) x.sedan = sedan; else if (s?.kontroll) sedan = s.n; return x; }; }
/** Spelar upp stegen. vid(r, s) efter varje steg, svarar den sant slutar uppspelningen. Svarar med bandet där det står och första skillnaden */
export function spela(v, { huvud, steg }, { till = Infinity, vid = () => false, foreSteg = () => {} } = {}) {
  foreSteg(steg[0]); const b = new Band(v, huvud); let forsta = null; const folj = foljare();
  const kolla = r => { const s = steg[r.n], x = folj(s, r); if (x && !forsta) forsta = { n: r.n, e: s.e, ...x }; return vid(r, s, b); };
  if (kolla(b.resultat)) return { band: b, forsta };
  for (const s of steg.slice(1)) { if (!s || s.n > till) break; foreSteg(s); if (kolla(b.kor(s.e, s.nu))) break; }
  return { band: b, forsta };
}
