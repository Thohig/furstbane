// Neutrala vakter med eget utseende efter miljön: goblinerna i öknen, träsket och grottorna är Fjällhundar, Ormyngel och Blekkrypare.
// Bara utseende och namn. Slagen har exakt goblinernas siffror, servern och motorn känner inte till dem, och order går på truppens nummer. Skurkar, odjur, stadsvakter och furstarnas egna gobliner rörs inte.
interface Vaktvy { /** Byter slag i ett meddelande från servern, på plats. Svarar med samma meddelande */ klad<T>(m: T, E: { U: { [t: string]: unknown } } | null): T }
interface Vaktdel { ny(): Vaktvy; /** Den lilla bilden i panelerna: figuren ur stridens ark. Svarar nej om slaget inte är ett av de tre */ bild(c: HTMLCanvasElement, t: string, reserv: () => void): boolean }
(() => {
const SLAG: { [tecken: string]: string } = {o:'fjallhund', t:'ormyngel', u:'blekkryp'}, FRAN = 'goblin';
type Nod = { [k: string]: unknown };
const arNod = (x: unknown): x is Nod => !!x && typeof x === 'object';
/** en egen för varje koppling: miljöns text och städerna kommer med vyn och gäller sedan för striderna */
function ny(): Vaktvy {
  let text = '', stader = new Set<number>();
  const slag = (i: unknown) => typeof i === 'number' && !stader.has(i) ? SLAG[text[i] ?? ''] : undefined;
  const byt = (l: unknown, t: string | undefined, sida?: number) => { if (t && Array.isArray(l)) for (const q of l) if (arNod(q) && q.t === FRAN && (sida === undefined || q.side === sida)) q.t = t; };
  function las(x: unknown): void { if (!arNod(x)) return; if (typeof x.miljo === 'string' && x.miljo) text = x.miljo; if (Array.isArray(x.cities)) stader = new Set(x.cities.flatMap(c => arNod(c) && typeof c.i === 'number' ? [c.i] : [])); }
  function ga(x: unknown): void {
    if (Array.isArray(x)) { if (arNod(x[0])) for (const y of x) ga(y); return; } if (!arNod(x)) return;
    if (x.owner === -1 && !x.vill && !x.odjur) byt(x.units, slag(x.i));
    if (Array.isArray(x.st) && !x.vill && !x.odjur) { const z = x.ao === -1 ? 0 : x.dp === -1 ? 1 : -1; if (z >= 0) byt(x.st, slag(x.i), z); return; }
    if (Array.isArray(x.part) && Array.isArray(x.trupper)) { x.part.forEach((p, z) => { if (arNod(p) && !p.jag && (p.rike == null || p.rike === -1) && !p.hjalte && !p.skurk && !p.odjur) byt((x.trupper as unknown[])[z], slag(x.ruta)); }); return; }
    for (const k in x) if (typeof x[k] === 'object') ga(x[k]);
  }
  return {klad(m, E) {
    if (E) for (const t of Object.values(SLAG)) if (!Object.hasOwn(E.U, t)) Object.defineProperty(E.U, t, {value:E.U[FRAN], enumerable:false});
    if (arNod(m)) { las(m.vy); las(m.nytt); las(m.S); ga(m); } return m;
  }};
}
const ARK: { [t: string]: HTMLImageElement } = {};
function bild(c: HTMLCanvasElement, t: string, reserv: () => void): boolean {
  const m = (globalThis as unknown as { STRID_DATA?: { figurer: { [t: string]: { w: number; h: number; C: number } } } }).STRID_DATA?.figurer[t]; if (!Object.values(SLAG).includes(t) || !m) return false;
  const im = ARK[t] ||= new Image(), q = c.getContext('2d')!; c.width = c.height = 128; c.classList.add('ikon');
  const rita = () => { const k = im.naturalWidth / (m.w * m.C), s = 120 / Math.max(m.w, m.h); q.clearRect(0, 0, 128, 128); q.drawImage(im, 0, 0, m.w * k, m.h * k, 64 - m.w * s / 2, 64 - m.h * s / 2, m.w * s, m.h * s); };
  if (im.complete && im.naturalWidth) rita(); else { im.addEventListener('load', rita, {once:true}); im.addEventListener('error', () => { c.classList.remove('ikon'); reserv(); }, {once:true}); if (!im.src) im.src = `strid/${t}.webp`; }
  return true;
}
(globalThis as unknown as { Vakter: Vaktdel }).Vakter = {ny, bild};
})();
