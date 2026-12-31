// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Serverns händelselogg (<partiet>.handelser, skriven av server/handelser.ts) som ett band, så att resten av verktyget kan spela upp den.
//
//   lasLogg(fil)       alla delar i filen. En del är från en start av servern till nästa, och börjar med nyckeln eller med hela läget
//   grupper(logg)      delar i rad som samma version av servern skrev. De spelas upp i ett svep, med omstarterna som egna steg
//   halen(g)           var i gruppen det saknas händelser, i ord
//   bandAv(logg, g)    gruppen som ett band: {huvud, steg, hal, anm}. steg[n].kontroll är serverns kontrollsumma, där det finns en
//
// FILEN INNEHÅLLER PARTINYCKELN och allt dolt i partiet.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { sha } from './version.mjs';
import { kopia } from './band.mjs';

/** högsta formatet som verktyget kan läsa */
const FORMAT = 1;
export const arLogg = (fil, text) => fil.endsWith('.handelser') || /^\s*\{"logg":\d/.test(text);

const sistaTur = d => d.rader.findLast(r => r.tur)?.tur ?? d.tur;
/** Saknas något mellan två delar? Varje gång partiet sparas får raden en kontrollsumma, och servern börjar om från det sparade.
 *  Den nya delen ska alltså börja med den sista summan i den förra. Annars hände något som aldrig kom med */
function skarv(a, b) {
  const summor = [a, ...a.rader].map(x => x.s).filter(Boolean); if (b.orsak !== 'lucka' && b.s === summor.at(-1)) return null;
  const fran = sistaTur(a), turer = `Loggen slutar i tur ${fran} och fortsätter i tur ${b.tur}`;
  return { efter: a.rader.length, vad: b.orsak === 'lucka' ? `servern kunde inte skriva allt. ${turer}` : summor.includes(b.s) ? `servern började om från ett äldre läge än loggens sista. ${turer}` : `det som hände sedan, före omstarten, finns inte i loggen. ${turer}` };
}

export function lasLogg(fil) {
  const id = basename(fil).split('.')[0], delar = [], anm = []; let del = null, startrad = '', utan = 0, halva = 0, trasig = false; const text = readFileSync(fil, 'utf8'), rader = text.split('\n');
  // servern dog mitt i en rad, eller så är filen skadad. Saknas något före en hel rad syns det på numren, och före en ny del på kontrollsumman
  const daligRad = k => { trasig = true; if (k < rader.length - 1) halva++; };
  rader.forEach((rad, k) => {
    if (!rad) return; let x; try { x = JSON.parse(rad); } catch { /* halv */ } if (!x || typeof x !== 'object') return daligRad(k);
    if (x.logg) {
      if (rad === startrad) return; // skriven två gånger, när disken var full första gången
      if (x.logg > FORMAT) throw new Error(`loggen har format ${x.logg}, men verktyget läser högst ${FORMAT}. Använd verktyget från en nyare version`);
      trasig = false; del = { ...x, rader: [], avbrott: null }; startrad = rad; delar.push(del);
      if (x.slag === 'lage') try { del.d = JSON.parse(inflateRawSync(Buffer.from(x.d, 'base64')).toString()); } catch { del.d = null; del.avbrott = { efter: 0, vad: 'läget som delen börjar med går inte att läsa' }; }
      return;
    }
    if (!del) { utan++; return; } if (del.avbrott) return;
    if (x.tak) { del.avbrott = { efter: del.rader.length, vad: 'loggen var full, så inget mer skrevs' }; return; }
    if (!Number.isInteger(x.n) || !x.e) return daligRad(k);
    if (x.n <= del.rader.length) { if (JSON.stringify(del.rader[x.n - 1]) !== JSON.stringify(x)) daligRad(k); return; } // samma rad två gånger är ofarligt
    if (x.n > del.rader.length + 1) { del.avbrott = { efter: del.rader.length, vad: `händelserna ${del.rader.length + 1}–${x.n - 1} saknas` }; return; }
    del.rader.push(x); trasig = false;
  });
  if (trasig && del && !del.avbrott) del.avbrott = { efter: del.rader.length, vad: 'den sista raden är halv eller går inte att läsa' };
  delar.forEach((d, k) => { if (k && !delar[k - 1].avbrott) delar[k - 1].avbrott = skarv(delar[k - 1], d); });
  if (utan) anm.push(`Loggens början saknas: ${utan} händelser före den första hela delen går inte att spela upp.`); if (halva) anm.push(`${halva} rader går inte att läsa.`);
  if (!delar.length) throw new Error('loggen har ingen hel början, så inget i den går att spela upp');
  return { id, delar, anm };
}
/** går gruppens första läge att läsa? Annars finns inget att börja från */
export const lasbar = g => g[0].slag !== 'lage' || !!g[0].d;
export function grupper({ delar }) { const ut = []; for (const d of delar) { const g = ut.at(-1); if (g && g[0].kod === d.kod && lasbar(g) && lasbar([d])) g.push(d); else ut.push([d]); } return ut; }

/** nyckeln som sidan loggar in med, som i lage.mjs. Loggen har inga namn och inga inloggningar, så människorna får nya */
const FRO = 1, sidhash = p => sha(sha(`felsok sida ${FRO} ${p}`, 32), 64);
/** platserna med påhittade namn och nycklar i den ordning servern skriver fälten */
const platser = l => l.map(({ typ, rike, ...x }, p) => ({ typ, rike, namn: typ === 'manniska' ? [p, p] : null, nyckelhash: typ === 'manniska' ? sidhash(p) : null, ...x }));
const laget = del => ({ ...kopia(del.d), platser: platser(del.d.platser) });

/** hålen i gruppen, med stegens nummer i bandet */
export function halen(g) {
  let vid = 0; return g.flatMap((d, k) => { vid += d.rader.length + (k ? 1 : 0); return d.avbrott ? [`efter steg ${vid} är det ett hål: ${d.avbrott.vad}. ${k === g.length - 1 ? `Delen gäller till och med steg ${vid}.` : `Steg ${vid + 1} börjar om från läget då.`}`] : []; });
}
const slutet = logg => `Loggen slutar i tur ${sistaTur(logg.delar.at(-1))}. Hände något efter den sista raden syns det inte här.`;

export function bandAv(logg, grupp) {
  const [a] = grupp; if (!lasbar(grupp)) throw new Error('den delen av loggen börjar med ett läge som inte går att läsa');
  const huvud = { fro: FRO, logg: true, datum: a.datum, version: { kod: a.kod, ver: a.ver, protokoll: a.protokoll }, start: a.slag === 'skapa' ? { slag: 'skapa', nyckel: a.nyckel, start: { ...a.start, platser: platser(a.start.platser) } } : { slag: 'lage', d: laget(a), ...(a.med ? { med: a.med } : null) } };
  const steg = [{ n: 0, nu: 0, e: { t: 'start' }, kontroll: a.s, logg: true }]; let nu = 0;
  grupp.forEach((del, k) => {
    // tiden mellan delarna är klockslagen. Går datorns klocka fel går tiden ändå aldrig bakåt
    const fran = Math.max(nu, del.datum - a.datum);
    if (k) steg.push({ n: steg.length, nu: nu = fran, e: { t: 'omstart', orsak: del.orsak, stangd: grupp[k - 1].rader.at(-1)?.e.t === 'stang', ...(grupp[k - 1].avbrott ? { hal: true } : null), d: laget(del), ...(del.med ? { med: del.med } : null) }, kontroll: del.s, logg: true });
    for (const r of del.rader) steg.push({ n: steg.length, nu: nu = Math.max(nu, fran + r.ms), e: r.e, kontroll: r.s, fel: r.fel ?? '', nej: r.nej, logg: true });
  });
  const hal = halen(grupp); return { huvud, steg, hal, anm: [...logg.anm, ...hal.map(t => `OBS: ${t}`), slutet(logg)] };
}

const klocka = ms => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
const turer = g => { const t = [g[0].tur, ...g.flatMap(d => [d.tur, ...d.rader.map(r => r.tur).filter(Boolean)])]; return `tur ${Math.min(...t)}–${Math.max(...t)}`; };
/** Vad loggen har och vad som fattas, i ord. koder är versionens egna nummer */
export function loggtext(logg, G, vald, koder) {
  const ut = [...logg.anm];
  G.forEach((g, k) => {
    const n = g.reduce((a, d) => a + d.rader.length + 1, 0), dar = koder.includes(g[0].kod);
    ut.push(`Del ${k + 1} av ${G.length}: ${turer(g)}, steg 0–${n - 1}, från ${klocka(g[0].datum)}, serverns version ${g[0].kod}${dar ? ', samma som här' : ''}${k === vald ? '  <- den här spelas upp' : ''}`);
    for (const t of halen(g)) ut.push(`  ${t}`);
    if (k && g[0].orsak) ut.push(`  börjar när ${g[0].orsak === 'lucka' ? 'loggen gick att skriva igen' : 'servern hade startat om'}`);
    if (!dar) ut.push(`  den här delen kräver serverns version ${g[0].kod}. ${k === vald ? 'Koden här är en annan, så partiet kan bli ett annat.' : ''} Välj den med --version=<commit>${G.length > 1 ? ` --del=${k + 1}` : ''}`);
  });
  if (logg.delar[0].slag === 'lage') ut.push(`Partiet är äldre än loggen, som börjar i tur ${logg.delar[0].tur}.`);
  ut.push(slutet(logg)); return ut.join('\n');
}
