// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Ett parti i önskat läge: nytt och framspelat av datorn, serverns sparade fil, ett gammalt parti ur webbläsaren eller ett band.
import { existsSync, readFileSync } from 'node:fs';
import { avslutar, Band, Levande, beskriv, kopia, lasBand } from './band.mjs';
import { arLogg, lasLogg } from './logg.mjs';
import { sha } from './version.mjs';

export const RIKEN = ['kungariket', 'bergariket', 'dodsriket', 'skogsriket'];
/** nyckeln som sidan loggar in med. Bara för partier här på datorn, och densamma för samma frö så att två körningar går att jämföra */
export const sidnyckel = (fro, p) => sha(`felsok sida ${fro} ${p}`, 32);

export function nyttHuvud(v, { fro = 1, furstar = 4, manniskor = 1, rike = 0, langd = 'normal', niva = 'normal', tider = v.TIDER }) {
  const riken = [0, 1, 2, 3].map(k => (rike + k) % 4).slice(0, furstar);
  const platser = riken.map((r, p) => (p < manniskor ? { typ: 'manniska', rike: r, namn: [p, p], nyckelhash: sha(sidnyckel(fro, p), 64) } : { typ: 'ai', rike: r, namn: null, nyckelhash: null }));
  return { fro, start: { slag: 'skapa', nyckel: sha(`felsok ${fro}`, 64), start: { id: 'felsok', installning: { antal: furstar, tomma: 'ai', langd, niva }, platser } }, tider, granser: v.GRANSER };
}

/** Datorn spelar alla platser, genom samma meddelanden som sidan skickar, tills till(l) är sant eller partiet är slut. Svarar om det blev så */
export function spelaFram(l, till, val) {
  try { return fram(l, till, val); } catch (e) {
    const s = l.steg.findLast(s => s.fel); throw new Error(`${e.message}${s ? `\nSteg ${s.n} (${beskriv(s.e)}) gav felet: ${s.fel}` : ''}${l.fil ? `\nBandet dit: ${l.fil}` : ''}`, { cause: e });
  }
}
function fram(l, till, { hogst = 20_000 } = {}) {
  const b = l.band, kor = e => l.kor(e), alla = b.d.l.manniskor; for (const p of alla) if (!b.anslutna.has(p)) kor({ t: 'anslut', p });
  for (let k = 0; k < hogst; k++) {
    b.lugn(kor); const { d, parti } = b; if (till(b)) return true; if (d.fas === 'slut' || b.borta) return false;
    const tur = d.l.S.turn, ta = (p, m) => kor({ t: 'ta', p, m: { tur, ...m } });
    if (d.fas === 'order') {
      const p = alla.find(q => parti.spelar(q) && !d.platser[q].klar);
      if (p === undefined) throw new Error(`partiet står still i tur ${tur}: ${vantarPa(b).join(', ')}`);
      if (d.l.S.players[p].typ !== 'ai') kor({ t: 'dator', p }); ta(p, { t: 'klar', pa: true }); continue;
    }
    const v = alla.find(p => d.val[p] === -1); if (v !== undefined) { ta(v, { t: 'valj', i: egna(b, v)[0].b.i }); continue; }
    const s = d.strider.flatMap(x => [0, 1].flatMap(z => (parti.styr(x, z) ? [[x, parti.agare(x, z)]] : [])))[0]; if (s) { ta(s[1], { t: 'auto', i: s[0].b.i }); continue; }
    const q = alla.flatMap(p => parti.fragor(p).map(f => [p, f]))[0]; if (!q) throw new Error(`partiet står still i tur ${tur}: ${vantarPa(b).join(', ')}`);
    const { h, nr, typ } = q[1].fraga; ta(q[0], { t: 'svar', h, nr, typ, val: parti.tyst(q[0], q[1]).val });
  }
  throw new Error('partiet kom aldrig fram');
}
const egna = (b, p) => b.d.strider.filter(x => [0, 1].some(z => x.kan[z] && b.parti.agare(x, z) === p));
/** en strid som spelare p själv får styra väntar på order eller på att väljas */
export const harStrid = (b, p = b.d.l.manniskor[0]) => b.d.fas === 'strid' && egna(b, p).some(x => !x.b.done && (b.d.val[p] === -1 || b.d.val[p] === x.b.i && [0, 1].some(z => b.parti.styr(x, z) && b.parti.agare(x, z) === p)));

/** Vad partiet väntar på just nu, en rad per sak. Tomt och inga klockor betyder att det har fastnat */
export function vantarPa(b) {
  const { d, parti } = b, ut = [], vem = p => `spelare ${p}`; if (b.borta) return ['partiet är borttaget']; if (d.fas === 'slut') return ['partiet är slut']; if (d.paus) ut.push('partiet är pausat tills en spelare ansluter eller gör något');
  if (!parti.nagon) ut.push('ingen är ansluten, så partiet står still');
  if (d.fas === 'order') { if (d.attPlanera.length) ut.push(`datorn ska ge order åt ${d.attPlanera.map(vem).join(' och ')}`); d.platser.forEach((x, p) => { if (parti.spelar(p) && !x.klar) ut.push(`${vem(p)} har inte sagt klar`); }); } else {
    d.val.forEach((x, p) => { if (x === -1) ut.push(`${vem(p)} ska välja strid`); });
    for (const x of d.strider) if (!x.b.done) { const s = parti.saknas(x); ut.push(`striden på ruta ${x.b.i} runda ${x.b.round + 1}: ${s.length ? `order från ${s.map(z => vem(parti.agare(x, z))).join(' och ')}` : 'inget, den borde räknas'}`); }
    for (const p of d.l.manniskor) for (const q of parti.fragor(p)) ut.push(`${vem(p)} har en fråga om ${q.fraga.typ === 'kista' ? 'en kista' : 'full packning'}`);
  }
  return ut;
}
/** partiets klockor med namn och sekunder kvar */
export const klockorna = b => [b.parti.ur, b.parti.liv].flatMap(u => [...(u?.tider ?? [])].map(([namn]) => ({ namn, kvar: Math.round((u.kvar(namn) ?? 0) / 1000) })));

/** Till vilket steg? var: {steg, tur, runda, handelse}. Räknas på bandet utan att spela upp det. Turen är stegets tur, så bandet spelas bara när det behövs */
export function stopp({ steg, tur, runda, handelse }) {
  if (steg == null && tur == null && runda == null && !handelse) return null;
  return (r, s, b) => (steg == null || r.n >= steg) && (tur == null || b.d.l.S.turn >= tur) && (runda == null || b.d.fas === 'strid' && b.d.strider.some(x => x.b.round >= runda)) && (!handelse || passar(r, handelse));
}
/** händelsen är ett ord ur stegets beskrivning, sorten på ett meddelande som skickades, eller fel */
export const passar = (r, ord) => (ord === 'fel' ? !!r.fel : beskriv(r.e).includes(ord) || (r.ut ?? []).some(([, t]) => t.startsWith(`{"t":"${ord}"`)));

/** Vad är det för fil? Svarar {slag: 'band' | 'logg' | 'server' | 'webblasare', x} */
export function lasFil(fil) {
  if (!existsSync(fil)) throw new Error(`filen finns inte: ${fil}`);
  const text = readFileSync(fil, 'utf8'); if (/^\{"felsok":/.test(text)) return { slag: 'band', x: lasBand(fil) }; if (arLogg(fil, text)) return { slag: 'logg', x: lasLogg(fil) };
  let x; try { x = JSON.parse(text); if (typeof x === 'string') x = JSON.parse(x); } catch { throw new Error('filen är varken ett band eller JSON'); }
  if (x?.nyckel && x.l?.S && x.platser) return { slag: 'server', x };
  if (x?.S?.players && x.S.map) return { slag: 'webblasare', x };
  throw new Error('filen är varken ett band, serverns sparade parti eller ett parti ur webbläsaren ({S, report})');
}
/** serverns fil som start på ett band. Nycklarna byts, så att sidan här kan logga in. Partinyckeln och allt annat är som det var */
export function serverHuvud(v, d, { fro = 1, tider = v.TIDER } = {}) {
  if (d.format !== v.FORMAT || d.l.S.v !== v.Engine.VER) throw new Error(`partiet har filformat ${d.format} och regelversion ${d.l.S.v}, men den här versionen läser ${v.FORMAT} och ${v.Engine.VER}. Välj versionen partiet spelades i med --version=<commit>`);
  const x = kopia(d); x.platser.forEach((q, p) => { if (q.nyckelhash) q.nyckelhash = sha(sidnyckel(fro, p), 64); });
  return { fro, start: { slag: 'lage', d: x }, tider, granser: v.GRANSER };
}
/**
 * Ett parti från det gamla ensamspelet som parti på servern, vid början av samma tur. Kartan, arméerna och allt annat är detsamma, men slumpen är en annan:
 * ensamspelet drog den ur S.rng, servern ur partinyckeln. Vill man ha exakt samma fortsättning öppnas det i webbläsaren, som förut.
 */
export function webbHuvud(v, { S: gammal, jag = 0 }, { fro = 1, tider = v.TIDER } = {}) {
  if (gammal.v !== v.Engine.VER) throw new Error(`partiet har regelversion ${gammal.v}, men den här versionen läser ${v.Engine.VER}. Välj en annan med --version=<commit>`);
  if (gammal.win) throw new Error('partiet är slut. Öppna det i webbläsaren i stället, utan --server');
  const langd = gammal.karta?.langd ?? 'normal', h = nyttHuvud(v, { fro, langd, tider }), { nyckel, start } = h.start;
  start.platser = gammal.players.map((q, p) => (p === jag ? { ...start.platser[0], rike: q.fac } : { typ: 'ai', rike: q.fac, namn: null, nyckelhash: null }));
  const b = new Band(v, h), d = kopia(b.d), S = kopia(gammal);
  S.karta ??= d.l.S.karta; S.rng = null; S.players.forEach((q, p) => { q.typ = p === jag ? 'manniska' : 'ai'; q.plats = p; }); for (const q of S.ask ?? []) q.p ??= jag;
  const l = { S, bas: S, manniskor: [jag], mal: {}, malBas: {}, minne: S.players.map(() => []), minneEfter: null, losen: [], miljo: v.Miljo ? v.Miljo.for(S, S.karta.W, S.karta.H) : d.l.miljo }; v.borjaTur(l);
  // miljön skickas bara genom vyn, aldrig i läget
  delete S.miljo; Object.assign(d, { l, attPlanera: S.players.flatMap((_, p) => (p === jag ? [] : [p])) }); d.nyckel = nyckel;
  return { fro, start: { slag: 'lage', d }, tider, granser: v.GRANSER };
}
/** Ett band som börjar som ett annat och går vidare därifrån. Det sista steget är ofta att servern stängde, med ctrl-c. Det spelas aldrig om: då skulle partiet vara stängt.
 *  I serverns logg kan servern ha stängt mitt i och startat igen. Då är nästa steg omstarten, och partiet går vidare */
export function fortsatt(v, { huvud, steg: alla }, till, val) {
  const slut = alla.findIndex((s, k) => avslutar(s) && alla[k + 1]?.e.t !== 'omstart'), steg = slut < 0 ? alla : alla.slice(0, slut), sista = steg.findLast(s => !s.ofullstandigt); till ??= (_, s) => s === sista;
  const { felsok: _, gjord: _g, version: _v, logg: _l, ...h } = huvud, l = new Levande(v, h, val); let vid = till(l.band.resultat, steg[0], l.band) ? steg[0] : null;
  if (!vid) for (const s of steg.slice(1)) { const r = l.kor(s.e, s.nu); if (r && till(r, s, l.band)) { vid = s; break; } }
  if (!vid) throw new Error(`bandet når aldrig dit. Det slutar i tur ${l.band.d.l.S.turn}, steg ${l.band.n}${slut < 0 ? '' : `. I steg ${slut} avslutades partiet (${beskriv(alla[slut].e)}), och därefter går det inte att spela`}`);
  if (avslutar(vid)) throw new Error(`i steg ${vid.n} stängde servern, så där går det inte att spela. Den startade igen i steg ${vid.n + 1}`);
  return l;
}
