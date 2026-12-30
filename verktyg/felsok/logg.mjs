// Serverns händelselogg (<partiet>.handelser, skriven av server/handelser.ts) som ett band, så att resten av verktyget kan spela upp den.
//
//   lasLogg(fil)       alla delar i filen. En del är från en start av servern till nästa, och börjar med nyckeln eller med hela läget
//   grupper(logg)      delar i rad som samma version av servern skrev. De spelas upp i ett svep, med omstarterna som egna steg
//   bandAv(logg, g)    gruppen som ett band: {huvud, steg}. steg[n].kontroll är serverns kontrollsumma, där det finns en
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

export function lasLogg(fil) {
  const id = basename(fil).split('.')[0], delar = [], anm = []; let del = null, startrad = '', utan = 0, halva = 0; const text = readFileSync(fil, 'utf8'), rader = text.split('\n');
  rader.forEach((rad, k) => {
    if (!rad) return; let x; try { x = JSON.parse(rad); } catch { if (k < rader.length - 1) halva++; return; } // servern dog mitt i en rad, eller så är filen skadad. Saknas något syns det på numren
    if (x.logg) {
      if (rad === startrad) return; // skriven två gånger, när disken var full första gången
      if (x.logg > FORMAT) throw new Error(`loggen har format ${x.logg}, men verktyget läser högst ${FORMAT}. Använd verktyget från en nyare version`);
      del = { ...x, rader: [], avbrott: null }; startrad = rad; delar.push(del);
      if (x.slag === 'lage') try { del.d = JSON.parse(inflateRawSync(Buffer.from(x.d, 'base64')).toString()); } catch { del.d = null; del.avbrott = { efter: 0, vad: 'läget som delen börjar med går inte att läsa' }; }
      return;
    }
    if (!del) { utan++; return; } if (del.avbrott) return;
    if (x.tak) { del.avbrott = { efter: del.rader.length, vad: 'loggen var full, så inget mer skrevs' }; return; }
    if (!Number.isInteger(x.n) || !x.e || x.n <= del.rader.length) return; // dubbletter
    if (x.n > del.rader.length + 1) { del.avbrott = { efter: del.rader.length, vad: `händelserna ${del.rader.length + 1}–${x.n - 1} saknas` }; return; }
    del.rader.push(x);
  });
  if (utan) anm.push(`Loggens början saknas: ${utan} händelser före den första hela delen går inte att spela upp.`); if (halva) anm.push(`${halva} rader går inte att läsa.`);
  if (!delar.length) throw new Error('loggen har ingen hel början, så inget i den går att spela upp');
  return { id, delar, anm };
}
export function grupper({ delar }) { const ut = []; for (const d of delar) { const g = ut.at(-1); if (g && g[0].kod === d.kod && !(d.slag === 'lage' && !d.d)) g.push(d); else ut.push([d]); } return ut; }

/** nyckeln som sidan loggar in med, som i lage.mjs. Loggen har inga namn och inga inloggningar, så människorna får nya */
const FRO = 1, sidhash = p => sha(sha(`felsok sida ${FRO} ${p}`, 32), 64);
/** platserna med påhittade namn och nycklar i den ordning servern skriver fälten */
const platser = l => l.map(({ typ, rike, ...x }, p) => ({ typ, rike, namn: typ === 'manniska' ? [p, p] : null, nyckelhash: typ === 'manniska' ? sidhash(p) : null, ...x }));
const laget = del => ({ ...kopia(del.d), platser: platser(del.d.platser) });

export function bandAv(logg, grupp) {
  const [a] = grupp; if (a.slag === 'lage' && !a.d) throw new Error('den delen av loggen börjar med ett läge som inte går att läsa');
  const huvud = { fro: FRO, logg: true, datum: a.datum, version: { kod: a.kod, ver: a.ver, protokoll: a.protokoll }, start: a.slag === 'skapa' ? { slag: 'skapa', nyckel: a.nyckel, start: { ...a.start, platser: platser(a.start.platser) } } : { slag: 'lage', d: laget(a), ...(a.med ? { med: a.med } : null) } };
  const steg = [{ n: 0, nu: 0, e: { t: 'start' }, kontroll: a.s, logg: true }]; let nu = 0;
  grupp.forEach((del, k) => {
    // tiden mellan delarna är klockslagen. Går datorns klocka fel går tiden ändå aldrig bakåt
    const fran = Math.max(nu, del.datum - a.datum);
    if (k) steg.push({ n: steg.length, nu: nu = fran, e: { t: 'omstart', orsak: del.orsak, stangd: grupp[k - 1].rader.at(-1)?.e.t === 'stang', d: laget(del), ...(del.med ? { med: del.med } : null) }, kontroll: del.s, logg: true });
    for (const r of del.rader) steg.push({ n: steg.length, nu: nu = Math.max(nu, fran + r.ms), e: r.e, kontroll: r.s, felet: r.fel ?? '', nej: r.nej, logg: true });
  });
  return { huvud, steg };
}

const klocka = ms => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
const turer = g => { const t = [g[0].tur, ...g.flatMap(d => [d.tur, ...d.rader.map(r => r.tur).filter(Boolean)])]; return `tur ${Math.min(...t)}–${Math.max(...t)}`; };
/** Vad loggen har och vad som fattas, i ord. koder är versionens egna nummer */
export function loggtext(logg, G, vald, koder) {
  const ut = [...logg.anm];
  G.forEach((g, k) => {
    const n = g.reduce((a, d) => a + d.rader.length + 1, 0), sist = g.at(-1), dar = koder.includes(g[0].kod);
    ut.push(`Del ${k + 1} av ${G.length}: ${turer(g)}, steg 0–${n - 1}, från ${klocka(g[0].datum)}, serverns version ${g[0].kod}${dar ? ', samma som här' : ''}${k === vald ? '  <- den här spelas upp' : ''}`);
    let vid = 0; for (const d of g) { vid += d.rader.length + (d === g[0] ? 0 : 1); if (d.avbrott) ut.push(`  efter steg ${vid} är det ett hål: ${d.avbrott.vad}.${d === sist ? ` Delen gäller till och med steg ${vid}.` : ' Nästa steg börjar om från läget då.'}`); }
    if (k && g[0].orsak) ut.push(`  börjar när ${g[0].orsak === 'lucka' ? 'loggen gick att skriva igen' : 'servern hade startat om'}`);
    if (!dar) ut.push(`  den här delen kräver serverns version ${g[0].kod}. ${k === vald ? 'Koden här är en annan, så partiet kan bli ett annat.' : ''} Välj den med --version=<commit>${G.length > 1 ? ` --del=${k + 1}` : ''}`);
  });
  if (logg.delar[0].slag === 'lage') ut.push(`Partiet är äldre än loggen, som börjar i tur ${logg.delar[0].tur}.`);
  return ut.join('\n');
}
