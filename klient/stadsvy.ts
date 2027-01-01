// Stadsvyn: rikets stad målad i helskärm, med trupperna som går att köpa på gården. Öppnas när spelaren pekar på en egen stad.
// Den ligger i samma kantlager som kartan. Läget, hjältarna, det valda och Klar står kvar på sina platser, och knapparna styrs av panel() i index.html.
// Bara spelarens egna städer visas, så ägarens rike är alltid spelarens. En erövrad stad säljer ägarens trupper (canOf i engine.js) och får därför ägarens vy.
// Saknas bilden visas den gamla rutan.
/** En trupp ur stridens ark: första rutan i c, och delen som syns */
interface Stadsfigur { c: HTMLCanvasElement; x: number; y: number; w: number; h: number; ppu: number }
declare var Stadsvy: {
  starta(f: () => Panellage): void; glom(): void;
  /** sant om vyn visas */
  oppna(i: Ruta): boolean;
  /** h är det som annars hade visats i rutan */
  panel(h: string, l: Panellage): string;
  efter(): void;
  /** stadens ruta medan vyn syns */
  readonly oppen: Ruta | null;
};
(function (root: typeof globalThis) {
'use strict';
const MAPP = 'img/stad/', $ = (s: string) => document.querySelector<HTMLElement>(s), txt = (k: string, d?: Textdata) => root.Sprak.t(k, d);
// figurernas höjd i förhållande till gården, i bildpunkter per meter vid 160 punkters höjd, och ljuset i varje rike
const HOJD = 160, PPM = 66, LJUS = ['#f3dfc4', '#e6e4e6', '#d6d2ea', '#ecdfc0'];
let hamta: () => Panellage = null!, oppen: Ruta | null = null, lamnad: Ruta | null = null, nu: Panellage = null!; const ark: { [t: string]: Promise<Stadsfigur | null> | null } = {}, fel: { [rike: number]: number } = {};
// gick bilden inte att hämta visas den gamla rutan, och ett nytt försök görs tidigast efter en stund
const NYTT = 15000, saknas = (f: number) => fel[f] != null && performance.now() - fel[f] < NYTT;

const liten = () => Math.min(innerWidth, innerHeight) <= 600;
const fil = (f: number) => `${MAPP}stad-${f}${liten() ? '-liten' : ''}.webp`;
const egen = (l: Panellage, i: Ruta) => { const c = l.E.cityAt(l.S, i); return c && c.owner === l.jag ? c : null; };

// ---- öppna och stänga. oppna svarar sant om vyn visas
function oppna(i: Ruta) { const l = hamta && hamta(); if (!l || oppen === i || !egen(l, i) || saknas(l.S.players[l.jag].fac)) return false; oppen = i; lamnad = null; return true; }
function stang() { const l = hamta(), i = oppen, a = l.hero(); if (l.varv != null) l.slapp(); oppen = null; if (a) { lamnad = i; l.panel(); l.redraw(); } else l.select(null); if (i != null) l.karta.visa(i); $('#map')!.focus({preventScroll:true}); }
// vyn gäller bara så länge staden är vald
const pa = (l: Panellage) => oppen != null && l.plan && l.sel && l.sel.i === oppen && !l.flik && !!egen(l, oppen) && !saknas(l.S.players[l.jag].fac);

// ---- figurerna ur stridens ark: första rutan, beskuren till det som syns
function figur(t: string): Promise<Stadsfigur | null> {
  if (ark[t]) return ark[t]!; const m = root.STRID_DATA && STRID_DATA.figurer[t]; if (!m) return ark[t] = Promise.resolve(null);
  return ark[t] = new Promise(r => { const b = new Image(); b.onerror = () => { ark[t] = null; r(null); }; b.src = `strid/${t}.webp`; b.onload = () => {
    const c = document.createElement('canvas'), w = Math.min(m.w, b.naturalWidth), h = Math.min(m.h, b.naturalHeight); c.width = w; c.height = h; const q = c.getContext('2d', {willReadFrequently:true})!; if (m.vand < 0) { q.translate(w, 0); q.scale(-1, 1); } q.drawImage(b, 0, 0, w, h, 0, 0, w, h);
    const d = q.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    r({c, x:x0, y:y0, w:x1 - x0 + 1, h:y1 - y0 + 1, ppu:m.ppu}); }; });
}
async function rita(cv: HTMLCanvasElement, t: string, f: number) {
  const a = await figur(t), W = cv.clientWidth, H = cv.clientHeight; if (!cv.isConnected || !W || !H) return; if (!a) { const k = cv.nextElementSibling as HTMLElement | null; if (k) { cv.remove(); k.hidden = false; } return; }
  const d = Math.min(2, root.devicePixelRatio || 1), s = Math.min(PPM * H / HOJD / a.ppu, W * .98 / a.w, H * .95 / a.h), w = a.w * s, h = a.h * s, x = (W - w) / 2, fot = H - H * .035; cv.width = W * d; cv.height = H * d; const q = cv.getContext('2d')!; q.scale(d, d);
  q.save(); q.translate(W / 2, fot - H * .01); q.scale(1, .16); const g = q.createRadialGradient(0, 0, 0, 0, 0, w * .56); g.addColorStop(0, 'rgba(12,6,10,.62)'); g.addColorStop(.6, 'rgba(12,6,10,.36)'); g.addColorStop(1, 'rgba(12,6,10,0)'); q.fillStyle = g; q.fillRect(-w, -w, 2 * w, 2 * w); q.restore();
  // samma varma ton som i striden
  const o = document.createElement('canvas'); o.width = Math.ceil(w * d); o.height = Math.ceil(h * d); const p = o.getContext('2d')!; p.imageSmoothingQuality = 'high'; p.drawImage(a.c, a.x, a.y, a.w, a.h, 0, 0, o.width, o.height); p.globalCompositeOperation = 'multiply'; p.fillStyle = LJUS[f]; p.fillRect(0, 0, o.width, o.height); p.globalCompositeOperation = 'destination-in'; p.drawImage(a.c, a.x, a.y, a.w, a.h, 0, 0, o.width, o.height);
  q.drawImage(o, x, fot - h, w, h);
}

// ---- innehållet på högerkanten. h är det som annars hade visats i rutan
function kort(l: Panellage, c: Stad, t: Truppslag) {
  const {S, E, a} = l, m = a ? E.buyMax(S, a, t) : 0, n = Math.floor(c.stock[t]), f = l.skills(t);
  const vild = root.Handel.kortrad(l, t);
  return `<div class="buy svk${vild ? ' svlego' : ''}${a && m < 1 ? ' svej' : ''}"><span class="svfig" data-kop="${t}"><canvas data-fig="${t}"></canvas><canvas data-s="${t}" hidden></canvas></span><div class="svt g"><span class="svn"><b>${l.truppnamn(t)}</b><small data-fk="vara"><em>${txt('stadsvy.pris', {g:E.price(t)})}</em> <i>${txt('stadsvy.lager', {n})}</i> <i>${txt('stadsvy.led', {l:E.U[t].lead})}</i></small>${f ? `<small class="svf">${f}</small>` : ''}${vild}</span>${a ? `<span class="svb"><button data-b="${t}" data-n="1" aria-label="${txt('aria.kop', {trupper:l.trupper(1, t)})}" ${m < 1 ? 'disabled' : ''}>1</button><button data-b="${t}" data-n="${m}" aria-label="${txt('stad.max', {n:m})}: ${l.truppnamn(t)}" ${m < 1 ? 'disabled' : ''}>${txt('stad.max', {n:m})}</button></span>` : ''}</div></div>`;
}
function panel(h: string, l: Panellage) {
  nu = l; if (!pa(l)) { if (!l.sel || l.sel.i !== oppen) oppen = null; if (lamnad != null && (!l.sel || l.sel.i !== lamnad || !l.a)) lamnad = null; visaBild(false); return lamnad != null && !l.flik && l.varv == null ? '' : h; }
  visaBild(true); const {S, E, jag, a} = l, c = E.cityAt(S, oppen!)!, q = S.players[jag];
  if (l.varv === oppen) return `<section class="g svInfo svVal">${h}</section>`;
  const g = E.garrison(S, jag, c.i), pris = E.hireCost(S, jag), fullt = q.heroes.length >= E.MAXH;
  return `<section class="g svInfo"><h2>${c.name}</h2><p data-fk="inkomst">${txt('stad.inkomst', {g:Math.floor(c.inc * (q.fac === 0 ? 1.2 : 1))})}</p><p class="svvakt" data-fk="vakt">${g ? txt('stad.vakt', {trupper:l.list(g.units)}) : txt('stad.ovaktad')}</p>${a ? '' : `<p class="svutan">${txt('stad.utan')}</p>`}<div class="svkn"><button id="kH" data-fk="varva" ${fullt || q.gold < pris ? 'disabled' : ''}>${fullt ? txt('stad.fullt', {n:E.MAXH}) : txt('stad.varva', {g:pris})}</button>${root.Handel.knappar(l)}</div></section><div class="svKop" role="group" aria-label="${txt('stad.kopkort', {stad:c.name})}">${c.can.map(t => kort(l, c, t)).join('')}</div>`;
}
// när panel() har satt sina knappar
function efter() {
  const l = nu, ut = $('#svUt')!; if (!l) return; const ppa = pa(l), s = $('#kSida')!; ut.hidden = !ppa;
  if (!ppa) { // på kartan: vägen in till staden där den valda hjälten står
    const c = l.plan && l.a && egen(l, l.a.i); if (!c || saknas(l.S.players[l.jag].fac) || l.flik || l.varv != null) return;
    const b = document.createElement('button'); b.className = 'svin'; b.textContent = txt('stadsvy.in', {stad:c.name}); b.onclick = e => { if (!oppna(c.i)) return; l.panel(); if (!e.detail) $('#svUt')!.focus({preventScroll:true}); };
    if (s.hidden || s.lastElementChild!.classList.contains('hdr')) { let r = $('#kVald .row'); if (!r) { r = document.createElement('div'); r.className = 'row'; $('#kVald')!.append(r); } r.append(b); } else s.querySelector('h2')!.after(b); return; }
  const info = s.querySelector('.svInfo'), x = $('#kX2'); if (info && x) { info.prepend(x); if (l.varv == null) { x.setAttribute('aria-label', txt('stadsvy.karta')); x.onclick = stang; } }
  for (const p of document.querySelectorAll('#kVald>p.mut')) if (p.textContent === txt('order.peka')) p.remove(); // målet pekas ut på kartan
  const f = l.S.players[l.jag].fac; s.querySelectorAll<HTMLCanvasElement>('[data-fig]').forEach(c => rita(c, c.dataset.fig!, f));
  // målen på kartan syns inte härifrån: nybörjarhjälpens tips om att gå ut tystnar så länge, eftersom det söker .ledig
  document.querySelectorAll('#kHj .ledig').forEach(b => b.classList.replace('ledig', 'svledig'));
  // ett klick på figuren är samma sak som knappen 1
  s.querySelectorAll<HTMLElement>('[data-kop]').forEach(e => { const b = s.querySelector<HTMLButtonElement>(`[data-b="${e.dataset.kop}"][data-n="1"]`); if (b && !b.disabled) { e.classList.add('svkan'); e.title = b.getAttribute('aria-label')!; e.onclick = () => b.click(); } });
  s.querySelectorAll<HTMLElement>('.vemlista [data-j]').forEach(b => { const n = b.dataset.j!.toLowerCase(), H = root.STRID_DATA && STRID_DATA.hjaltar && STRID_DATA.hjaltar.figurer[n], c = b.querySelector('canvas'); if (H && H.portratt && c) { const i = new Image(); i.alt = ''; i.className = 'svport'; i.onload = () => c.replaceWith(i); i.src = 'strid/' + H.portratt.fil; } const e = document.createElement('em'); e.textContent = txt('stadsvy.pris', {g:l.E.hireCost(l.S, l.jag)}); b.append(e); });
}

// ---- bilden, som laddas först när den behövs
let ram: HTMLDivElement, bild: HTMLImageElement;
function visaBild(v: boolean) {
  const app = $('#app')!; if (app.classList.contains('svpa') !== v) { app.classList.toggle('svpa', v); $('#mapw')!.inert = v; } ram.hidden = !v; if (!v) return;
  const f = nu.S.players[nu.jag].fac, u = fil(f); ram.dataset.rike = f as unknown as string; if (bild.dataset.fil === u) return; bild.dataset.fil = u; ram.classList.remove('klar');
  bild.onload = () => ram.classList.add('klar'); bild.onerror = () => { fel[f] = performance.now(); bild.dataset.fil = ''; const l = hamta(), i = oppen; oppen = null; l.panel(); if (i != null && l.sel) { l.redraw(); l.karta.visa(i); } }; bild.src = u;
}
function starta(f: () => Panellage) {
  hamta = f; ram = document.createElement('div'); ram.id = 'svBild'; ram.hidden = true; bild = new Image(); bild.alt = ''; ram.append(bild); $('#mapw')!.after(ram);
  const ut = document.createElement('button'); ut.id = 'svUt'; ut.hidden = true; ut.onclick = stang; const lapp = () => { ut.textContent = txt('stadsvy.karta'); }; lapp(); $('#bEnd')!.before(ut); new MutationObserver(lapp).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  // kartan ligger kvar under vyn: ingen plats på den syns, och tangenterna ska inte flytta den
  const l = f(), plats = l.karta.plats; l.karta.plats = i => ram.hidden ? plats(i) : [NaN, NaN];
  addEventListener('keydown', e => { if (ram.hidden || !$('#dlg')!.hidden || !$('#start')!.hidden || (e.target as Element).closest && (e.target as Element).closest('#nyTips')) return; if (/^Arrow/.test(e.key)) e.stopImmediatePropagation(); if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); if (hamta().varv != null) $('#kX2')!.click(); else stang(); } }, true);
  let t: number; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (!ram.hidden) hamta().panel(); }, 120); });
}
// glom: hjälten eller staden väljs på nytt, och då kommer köplistan tillbaka
root.Stadsvy = {starta, glom() { lamnad = null; }, oppna, panel, efter, get oppen() { return ram && !ram.hidden ? oppen : null; }};
})(window);
