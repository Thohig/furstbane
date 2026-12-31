// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Insynen: hela läget som text, bredvid det en viss spelare får se, och vad som skiljer mellan två steg. Bara för den som felsöker.
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { Band, beskriv, foljare } from './band.mjs';
import { klocktext } from './klockor.mjs';
import { klockorna, vantarPa } from './lage.mjs';

const RIKE = ['Kungariket', 'Bergariket', 'Dödsriket', 'Skogsriket'];
/** rader med lika breda spalter */
export function tabell(rubriker, rader) {
  if (!rader.length) return '  (inga)\n'; const alla = [rubriker, ...rader].map(r => r.map(x => String(x ?? ''))), bredd = rubriker.map((_, k) => Math.max(...alla.map(r => r[k].length)));
  return alla.map(r => `  ${r.map((x, k) => x.padEnd(bredd[k])).join('  ').trimEnd()}\n`).join('');
}
const agare = p => (p < 0 ? 'vild' : `${p}`), trupper = u => (u ?? []).map(x => `${x.n} ${x.t}`).join(', ');
const namnet = x => (typeof x === 'string' ? x : x?.k ?? '');

/** Kartan, två tecken per ruta: marken och det som står där. relik visas bara i hela läget */
export function karta(S, W) {
  const vad = new Map(); const satt = (i, t) => { if (i >= 0) vad.set(i, t); };
  for (const x of S.sites) if (!x.done) satt(x.i, x.kind === 'chest' ? 'k' : x.kind === 'ruin' ? 'r' : 's'); for (const c of S.cities) satt(c.i, c.owner < 0 ? 'S' : 'ABCD'[c.owner]); for (const a of S.armies) satt(a.i, a.owner < 0 ? 'v' : `${a.owner}`); if (S.relic >= 0) satt(S.relic, '*');
  const mark = { g: '.', f: 'f', h: 'h', m: '^', w: '~', '?': ' ' }; let ut = `        ${Array.from({ length: W }, (_, k) => (k % 5 ? '   ' : String(k).padEnd(3))).join('')}\n`;
  for (let r = 0; r * W < S.map.length; r++) ut += `  ${String(r * W).padStart(4)}  ${r & 1 ? ' ' : ''}${Array.from({ length: W }, (_, k) => `${mark[S.map[r * W + k]] ?? '?'}${vad.get(r * W + k) ?? ' '} `).join('').trimEnd()}\n`;
  return `${ut}  mark: . gräs  f skog  h kulle  ^ berg  ~ vatten  tomt okänt.  0-3 fursten har en armé  v vild trupp  A-D stad som tillhör 0-3  S fri stad  k kista  r ruin  s skurk  * reliken\n  numret till vänster är radens första ruta\n`;
}
function hjaltens(S, a) { const h = a.hero && S.players[a.owner]?.heroes.find(x => x.id === a.hero); return h ? `${namnet(h.name)} (${h.klass}, nivå ${h.lvl}${h.fm?.length ? `, bär ${h.fm.join(' ')}` : ''})` : a.vill ? `skurk ${namnet(a.vill)}` : a.odjur ? `odjur ${a.odjur}` : ''; }
function order(a, mal) { return [a.path?.length ? `går till ${mal?.[a.id] ?? a.path.at(-1)} (${a.path.length} steg)` : '', a.dig ? 'gräver' : '', a.mot >= 0 ? `anfaller ${a.mot}` : '', a.val ? `uppdrag: ${a.val}` : '', a.kop ? `köper ${a.kop.f}` : ''].filter(Boolean).join(', '); }
const armeer = (S, mal) => tabell(['armé', 'ägare', 'ruta', 'hjälte', 'trupper', 'order'], S.armies.map(a => [a.id, agare(a.owner), a.i, hjaltens(S, a), trupper(a.units), order(a, mal)]));
const furstar = S => tabell(['furste', 'rike', 'spelas av', 'guld', 'kartbitar', 'hjältar borta'], S.players.map((q, p) => [p, RIKE[q.fac], q.typ === 'manniska' ? 'människa' : 'datorn', q.gold, `${q.pieces.length}${q.pieces.length && q.pieces[0] != null ? ` (${q.pieces.join(' ')})` : ''}`, q.heroes.filter(h => h.back > 0).map(h => `${h.name} ${h.by != null ? `fånge hos ${h.by}` : `${h.back} turer`}`).join(', ')]));
const stader = S => tabell(['stad', 'ruta', 'ägare', 'att köpa'], S.cities.map(c => [namnet(c.name), c.i, agare(c.owner), Object.entries(c.stock ?? {}).filter(([, n]) => n >= 1).map(([t, n]) => `${Math.floor(n)} ${t}`).join(', ')]));
const falt = (b, W = b.W) => { const rad = r => Array.from({ length: W }, (_, k) => { const i = r * W + k, x = b.st.find(q => q.pos === i && q.n > 0); return (x ? `${x.side ? 'F' : 'A'}${x.id}` : [...b.obs].includes(i) ? '##' : '.').padEnd(4); }).join(''); return Array.from({ length: b.H }, (_, r) => `    ${r & 1 ? '  ' : ''}${rad(r).trimEnd()}\n`).join(''); };
export const stridtext = b => `strid på ruta ${b.i}, runda ${b.round}, ${b.done ? `avgjord: ${{ A: 'anfallaren vann', D: 'försvararen vann', T: 'oavgjort' }[b.done]}` : 'pågår'}. ${agare(b.ao)} (${b.hn[0] ?? 'ingen hjälte'}, mana ${b.mana[0] ?? 'dold'}) mot ${agare(b.dp)} (${b.hn[1] ?? 'ingen hjälte'}, mana ${b.mana[1] ?? 'dold'})\n${falt(b)}${tabell(['trupp', 'sida', 'slag', 'antal', 'förstas liv', 'ruta', 'verkan till runda'], b.st.map(x => [x.id, x.side ? 'försvarar' : 'anfaller', x.t, `${x.n} av ${x.n0}`, x.hp, x.pos, ['bless', 'curse', 'stone', 'hold', 'root'].filter(k => x[k] >= b.round && x[k]).map(k => `${k} ${x[k]}`).join(', ')]))}`;

/** Hela läget. s är steget ur Uppspelare.steg */
export function helaText(v, s) {
  const { d } = s, { S } = d.l, E = v.Engine.motorFor(S), del = (rubrik, t) => `${rubrik}\n${t}\n`;
  return [
    del(`TUR ${S.turn}, fas ${d.paus ? 'paus, under ' : ''}${d.fas}${S.win ? `, vann: ${S.win.p} (${S.win.how})` : ''}`, `  väntar på: ${s.vantar.join('; ') || 'inget'}\n  klockor: ${s.klockor.map(k => `${k.namn} ${k.kvar} s`).join(', ') || 'inga'}\n`),
    del('KARTAN', karta(S, E.W)), del('FURSTAR', furstar(S)), del('ARMÉER OCH ORDER', armeer(S, d.l.mal)), del('STÄDER', stader(S)),
    del('RELIKEN OCH DET DOLDA', `  reliken ligger på ruta ${S.relic}\n  föremål som ingen har hittat: ${S.gomda.join(' ') || 'inga'}\n  odjur som inte har kommit: ${S.odjur.join(' ') || 'inga'}\n  uppdrag: ${S.upp.filter(q => !q.slut).map(q => `${q.typ} ${q.namn ?? ''} ruta ${q.i}`).join(', ') || 'inga'}\n  köpmannen: ${S.kop ? `ruta ${S.kop.i}, ${(S.kop.varor ?? []).filter(Boolean).join(' ')}` : 'finns inte'}\n`),
    ...d.strider.map((x, k) => del(`STRID ${k + 1}`, `  ${stridtext(x.b)}  kan styras: ${x.kan.join(' ')}, lämnad till datorn: ${x.av.join(' ')}, missade rundor: ${x.missade.join(' ')}\n  order som väntar: ${JSON.stringify(x.givet)}\n`)),
    del('SLUMPEN I STEGET', tabell(['ström', 'antal tal', 'de första'], s.slump.map(([e, n]) => { const f = new v.Slump(d.nyckel).strom(e); return [e, n, Array.from({ length: Math.min(4, n) }, () => f().toFixed(6)).join(' ')]; }))),
    ...(s.fel ? [del('FEL', s.fel)] : []), ...(s.logg.length ? [del('SERVERNS LOGG', `  ${s.logg.join('\n  ')}\n`)] : []),
  ].join('\n');
}
/** Det spelare p får se: vyn som servern skulle skicka nu, och det som skickades i steget */
export function spelarText(v, s, p) {
  const { d } = s, del = (rubrik, t) => `${rubrik}\n${t}\n`, h = new v.Slump(d.nyckel); if (!d.l.manniskor.includes(p)) return `Spelare ${p} är datorn och får inget.\n`;
  const skickat = del('SKICKAT TILL SPELAREN I STEGET', s.ut.filter(([q]) => q === p).map(([, t]) => `  ${t.length > 1500 ? `${t.slice(0, 1500)} … (${t.length} tecken)` : t}\n`).join('') || '  (inget)\n');
  if (d.fas === 'slut') return `${del('PARTIET ÄR SLUT', '  spelaren får se hela landet\n')}\n${skickat}`;
  const S = v.somParti(v.vyFor(h, d.l, p)), E = v.Engine.motorFor(S), ratt = new Map([...d.l.bas.armies, ...d.l.S.armies].map(a => [h.alias(p, a.id), a.id]));
  for (const a of S.armies) a.id = ratt.get(a.id) ?? a.id;
  const mal = Object.fromEntries(S.armies.map(a => [a.id, a.mal ?? a.path?.at(-1)]));
  return [
    del(`SPELARE ${p} SER, tur ${S.turn}`, `  fursten har guldet ${S.players[p].gold}. Arméerna har sina riktiga nummer här, spelaren får andra\n${d.fas === 'strid' ? '  marschen är gången: vyn är från turens början, och resten skickades som marsch och strid\n' : ''}`),
    del('KARTAN', karta(S, E.W)), del('FURSTAR', furstar(S)), del('ARMÉER OCH ORDER', armeer(S, mal)), del('STÄDER', stader(S)),
    del('UPPDRAG OCH FYND', `  ${JSON.stringify(v.vyFor(h, d.l, p).upp)}\n  frågor: ${JSON.stringify(v.fragorFor(h, d.l.S, p, d.svar).map(q => q.fraga))}\n`),
    ...d.strider.filter(x => (x.b.ao === p || x.b.dp === p) && d.val[p] === x.b.i).map(x => del('SPELARENS STRID', `  ${stridtext(v.stridsvy(x.b, p))}`)), skickat,
  ].join('\n');
}

/** Vad som skiljer mellan två värden, som [väg, före, efter]. Listor med id jämförs på id, så att en borttagen armé inte flyttar alla andra */
export function skillnad(a, b, vag = '', ut = []) {
  if (Object.is(a, b)) return ut; const obj = x => x !== null && typeof x === 'object';
  if (!obj(a) || !obj(b) || Array.isArray(a) !== Array.isArray(b)) { ut.push([vag, a, b]); return ut; }
  const idn = l => Array.isArray(l) && l.length && l.every(x => obj(x) && 'id' in x) && new Set(l.map(x => x.id)).size === l.length, tom = l => Array.isArray(l) && !l.length;
  if ((idn(a) || tom(a)) && (idn(b) || tom(b))) {
    const B = new Map(b.map(x => [x.id, x])), A = new Map(a.map(x => [x.id, x])); for (const id of new Set([...A.keys(), ...B.keys()])) skillnad(A.get(id), B.get(id), `${vag}[id ${id}]`, ut);
    const bada = l => l.map(x => x.id).filter(id => A.has(id) && B.has(id)).join(); if (bada(a) !== bada(b)) ut.push([`${vag} (ordningen)`, bada(a), bada(b)]); return ut;
  }
  // en väg eller en lista med tal som har fått en annan längd visas hel, inte tal för tal
  if (Array.isArray(a) && a.length !== b.length && ![...a, ...b].some(obj)) { ut.push([vag, a, b]); return ut; }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) skillnad(a[k], b[k], Array.isArray(a) ? `${vag}[${k}]` : vag ? `${vag}.${k}` : k, ut); return ut;
}
const kort = x => { const t = x === undefined ? '(finns inte)' : JSON.stringify(x); return t.length > 160 ? `${t.slice(0, 160)} …` : t; };
/** bas är en kopia från turens början och andrad bara ett klockslag. De tas med sist, så att de inte skymmer resten */
export function skillnadText(a, b, hogst = 200) {
  const L = skillnad(a, b), sist = ([v]) => /^l\.bas\b|^andrad$/.test(v), alla = [...L.filter(x => !sist(x)), ...L.filter(sist)];
  return alla.length ? `${alla.slice(0, hogst).map(([v, x, y]) => `  ${v}: ${kort(x)}  ->  ${kort(y)}\n`).join('')}${alla.length > hogst ? `  … och ${alla.length - hogst} till\n` : ''}` : '  inget skiljer\n';
}

/** Spelar upp ett band ett steg i taget. Varje steg räknas fram en gång ur bandet, från början, och sparas packat, så att bakåt går lika fort som framåt */
export class Uppspelare {
  constructor(v, bandet) { this.v = v; this.bandet = bandet; this.klara = []; this.band = null; this.forsta = null; this.folj = foljare(); }
  get sista() { return this.bandet.steg.length - 1; }
  fram(n) {
    while (this.klara.length <= n && this.klara.length <= this.sista) {
      const s = this.bandet.steg[this.klara.length]; if (!s) break;
      if (!this.band) this.band = new Band(this.v, this.bandet.huvud); else this.band.kor(s.e, s.nu);
      const r = this.band.resultat, olika = this.folj(s, r); if (olika && !this.forsta) this.forsta = { n: r.n, e: s.e, ...olika };
      const { d } = this.band; this.klara.push({ n: r.n, tur: d.l.S.turn, fas: d.fas, runda: Math.max(0, ...d.strider.map(x => x.b.round)), text: beskriv(s.e), fel: !!r.fel, summa: r.summa, stammer: !olika, packat: deflateRawSync(JSON.stringify({ n: r.n, d, ut: r.ut, slump: r.slump, logg: r.logg, fel: r.fel, vantar: vantarPa(this.band), klockor: klockorna(this.band) }), { level: 1 }) });
    }
    return this.klara[Math.min(n, this.klara.length - 1)];
  }
  steg(n) { return JSON.parse(inflateRawSync(this.fram(Math.max(0, n)).packat).toString()); }
  rad(n) { const { packat: _, ...r } = this.fram(n); return r; }
}
export const skiljerText = x => `steg ${x.n} (${beskriv(x.e)}) blir inte som ${x.server ? 'på servern' : 'på bandet'}.\n${x.server ? `  ${x.server}. ${x.sedan === undefined ? '' : `Kontrollsumman stämde senast i steg ${x.sedan}, så skillnaden kom i steg ${x.sedan + 1}–${x.n}`}\n` : ''}${x.lage.length ? `  i läget skiljer: ${x.lage.join(', ')}\n` : ''}${x.ut ? `  det som skickas till spelarna skiljer. På bandet skickades: ${x.utslag?.join(', ') || 'inget'}\n` : ''}${x.slump ? `  slumptalen skiljer. På bandet: ${JSON.stringify(x.slump.fore)}, nu: ${JSON.stringify(x.slump.nu)}\n` : ''}${x.klockor.map(([k, a, b]) => `  klockan ${k}: på bandet ${klocktext(a)}, nu ${klocktext(b)}\n`).join('')}${x.felet && !x.server ? `  på bandet: ${x.felet.fore || 'inget fel'}\n  nu: ${x.felet.nu || 'inget fel'}\n` : ''}${x.fel ? `  felet kom här: ${x.fel}\n` : ''}`;
