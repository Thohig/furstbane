// Ödets kort och jokern på sidan: kortet som visas när det sägs, knapparna vid hjältarna, panelerna, märkena på kartan och vädret över den.
// Allt läses ur vyn från servern (S.odda, S.odet, S.stjarna och den egna jokern). Andras joker finns inte i vyn.
// Bilderna ligger i odet/ och görs av koncept/odeskort.py.
interface OdesvyApi {
  /** ett nytt parti: kortet får visas igen */
  nytt(): void;
  /** [rutan, sorten] för varje märke på kartan */
  rutor(S: Klientparti): [Ruta, Odestyp][];
  marke(g: Rita, typ: string, u?: number): void;
  /** vad som står om rutan när den pekas ut */
  rad(S: Klientparti, i: Ruta): string;
  /** knapparna under hjältarna */
  knappar(l: Panellage): string;
  /** högerpanelen när flik är odet eller joker, annars '' */
  panel(l: Panellage): string;
  /** kopplar knapparna, visar ett nytt kort och vädret. oppna byter flik, gjort ritar om */
  efter(l: Panellage, o: { oppna(flik: string): void; gjort(): void }): void;
  /** stänger kortet. Sant om det låg framme */
  stang(): boolean;
}
declare var Odesvy: OdesvyApi;
((root: typeof globalThis) => {
'use strict';
const txt = (k: string, d?: Textdata) => root.Sprak.t(k, d), MARKEN = ['storm', 'skord', 'pest', 'stjarna', 'dimma', 'marknad', 'uppror', 'joker'], JOKRAR: Jokerkort[] = ['ilmarsch', 'vapenvila', 'rykte'];
let bild: HTMLImageElement | null = null, visat = '', val = '', kort: HTMLElement | null = null, vader: HTMLElement | null = null, sno = 0;
const hamta = () => { if (!bild) { bild = new Image(); bild.onload = () => root.dispatchEvent(new Event('foremalbild')); bild.src = 'odet/marken.webp'; } return bild; };
const marke = (g: Rita, typ: string, u = 1) => { const b = hamta(), s = 43 * u; if (!b.naturalWidth) return; g.save(); g.imageSmoothingQuality = 'high'; g.drawImage(b, MARKEN.indexOf(typ) * 160, 0, 160, 160, -s / 2, -s / 2, s, s); g.restore(); };
const ikon = (typ: string) => `<i class="odm" style="background-position:${MARKEN.indexOf(typ) * 100 / (MARKEN.length - 1)}% 0"></i>`;
const galler = (S: Klientparti) => S.odet && S.turn >= S.odet.fran && S.turn <= S.odet.till ? S.odet.typ : null;

function rutor(S: Klientparti): [Ruta, Odestyp][] {
  const o = S.odet, L: [Ruta, Odestyp][] = (o && o.stader || []).map(i => [i, o!.typ]); const i = S.stjarna ?? (o && S.turn < o.fran ? o.i : null); if (i != null) L.push([i, 'stjarna']); return L;
}
const rad = (S: Klientparti, i: Ruta) => { const r = rutor(S).find(r => r[0] === i), sen = S.odet && S.turn < S.odet.fran; return !r ? '' : r[1] === 'stjarna' ? txt(S.stjarna === i ? 'ode.ruta.stjarna' : 'ode.ruta.stjarna.sen') : sen ? txt(`ode.ruta.${r[1]}.sen`) : r[1] === 'pest' ? txt('ode.ruta.pest') : ''; };
const nar = (S: Klientparti) => { const o = S.odet!, n = o.till - S.turn + 1; return S.turn < o.fran ? txt('ode.nasta') : n < 2 ? txt('ode.nu') : txt('ode.kvar', {n}); };
const regel = (l: Panellage) => { const o = l.S.odet!, R = l.E.REGEL, stad = (o.stader || []).map(i => l.E.cityAt(l.S, i)!.name); return txt(`ode.${o.typ}.text`, {n:o.till - o.fran + 1, p:Math.round((R.skordGuld - 1) * 100), d:R.dimSikt, stader:stad.length > 2 ? root.Sprak.lista([stad.slice(0, -1).join(', '), stad[stad.length - 1]]) : root.Sprak.lista(stad), stad:stad[0] || ''}); };
const kortet = (l: Panellage, h: string) => `<img src="odet/${l.S.odet!.typ}.webp" width="400" height="400" alt=""><div><small>${txt('ode.rubrik')}. ${nar(l.S)}</small><${h}>${txt('ode.' + l.S.odet!.typ)}</${h}><p>${regel(l)}</p>`;

// ---- jokern. Den går att ångra tills turen går
const min = (l: Panellage) => l.S.players[l.jag].joker, hjalten = (l: Panellage, id: number | undefined) => l.S.players[l.jag].heroes.find(h => h.id === id);
const jokerknapp = (l: Panellage) => { const j = min(l), rykte = j && j.k === 'rykte' && j.t + l.E.REGEL.ryktTurer >= l.S.turn; if (!l.S.odda || j && j.t !== l.S.turn && !rykte) return ''; return `<button class="ode${j ? ' spelad' : ''}" data-ode="joker" aria-pressed="${l.flik === 'joker'}">${ikon('joker')}<b>${txt(j ? 'joker.' + j.k : 'joker.rubrik')}</b><small>${txt(!j ? 'joker.kvar' : j.t === l.S.turn ? 'joker.spelad' : 'joker.galler')}</small></button>`; };
function jokerpanel(l: Panellage) {
  const j = min(l), nu = !j || j.t === l.S.turn, H = l.E.heroes(l.S, l.jag), h = j && hjalten(l, j.h);
  const val = (k: Jokerkort) => {
    const vald = !!j && j.k === k, hinder = k === 'vapenvila' ? l.E.jokerHinder(l.S, l.jag, k) : null;
    const knappar = k === 'vapenvila' ? `<button data-jk="${k}" aria-pressed="${vald}" ${hinder ? 'disabled' : ''}>${txt('joker.spela')}</button>` : H.map(a => `<button data-jk="${k}" data-ja="${a.id}" aria-pressed="${vald && j!.h === a.hero}" ${l.E.jokerHinder(l.S, l.jag, k, a) ? 'disabled' : ''}>${hjalten(l, a.hero)!.name}</button>`).join('');
    return `<div class="jkort" data-pa="${vald}"><img src="odet/${k}.webp" width="400" height="400" alt=""><div><b>${txt('joker.' + k)}</b><small>${txt(`joker.${k}.text`, {n:l.E.REGEL.ryktTurer})}${hinder === 'slutet' ? ' ' + txt('joker.slutet', {n:l.E.REGEL.jokerSist}) : ''}</small>${nu ? `<div class="row">${knappar}</div>` : ''}</div></div>`;
  };
  return `<h2>${txt('joker.rubrik')}</h2><p>${!j ? txt('joker.ingress') : h ? txt('joker.pa', {kort:txt('joker.' + j.k), namn:h.name}) : txt('joker.pa.alla', {kort:txt('joker.' + j.k)})}${j && nu ? ' ' + txt('joker.angratext') : ''}</p>${j && nu ? `<button data-jk="">${txt('joker.angra')}</button>` : ''}${(nu ? JOKRAR : [j!.k]).map(val).join('')}`;
}
const knappar = (l: Panellage) => !l.S.odda ? '' : (l.S.odet ? `<button class="ode" data-ode="odet" aria-pressed="${l.flik === 'odet'}">${ikon(l.S.odet.typ)}<b>${txt('ode.' + l.S.odet.typ)}</b><small>${nar(l.S)}</small></button>` : '') + jokerknapp(l);
const panel = (l: Panellage) => l.flik === 'odet' && l.S.odet ? `<div class="odp">${kortet(l, 'h2')}</div></div>` : l.flik === 'joker' && jokerknapp(l) ? jokerpanel(l) : '';
const stang = () => { const o = !!kort; if (kort) kort.remove(); kort = null; return o; };

// ---- vädret: snö medan stormen varar och dimma medan den ligger. Det tar inga tryck, och med minskad rörelse står det stilla
function visaVader(typ: string | null) {
  const v = typ === 'storm' || typ === 'dimma' ? typ : ''; if ((vader ? vader.dataset.typ : '') === v) return; cancelAnimationFrame(sno); if (vader) vader.remove(); vader = null; if (!v) return;
  const d = vader = document.createElement(v === 'storm' ? 'canvas' : 'div'); d.id = 'odevader'; d.dataset.typ = v; d.setAttribute('aria-hidden', 'true'); document.getElementById('mapw')!.append(d); if (v === 'storm') snoa(d as HTMLCanvasElement);
}
function snoa(c: HTMLCanvasElement) {
  const g = c.getContext('2d')!, lugn = matchMedia('(prefers-reduced-motion:reduce)').matches; let x = 7, forra = 0, b = 0, h = 0; const r = () => (x = x * 16807 % 2147483647) / 2147483647;
  const F = Array.from({length:150}, () => ({x:r(), y:r(), r:1.2 + r() * 2.4, v:.05 + r() * .07})), V = Array.from({length:9}, () => ({x:r() * 1.4, y:r(), l:90 + r() * 130, v:.22 + r() * .16}));
  const rita = (dt: number) => {
    if (b !== c.clientWidth || h !== c.clientHeight) { b = c.width = c.clientWidth; h = c.height = c.clientHeight; }
    g.clearRect(0, 0, b, h); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); for (const s of V) { s.x = (s.x + s.v * dt) % 1.4; const X = s.x * b - s.l, Y = s.y * h; g.moveTo(X, Y); g.quadraticCurveTo(X + s.l * .5, Y - 16, X + s.l, Y + 3); } g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); for (const f of F) { f.y = (f.y + f.v * dt) % 1; f.x = (f.x + f.v * 2.2 * dt) % 1; g.moveTo(f.x * b + f.r, f.y * h); g.arc(f.x * b, f.y * h, f.r, 0, 7); } g.fill();
  };
  if (lugn) { rita(0); new ResizeObserver(() => rita(0)).observe(c); return; }
  const steg = (t: number) => { sno = requestAnimationFrame(steg); if (t - forra < 30) return; const dt = Math.min(.1, (t - forra) / 1000); forra = t; if (document.getElementById('btw')!.hidden) rita(dt); }; sno = requestAnimationFrame(steg); // under striden syns inte kartan
}

function efter(l: Panellage, o: { oppna(flik: string): void; gjort(): void }) {
  const A = document.getElementById('app')!, S = l.S; visaVader(galler(S));
  A.querySelectorAll<HTMLElement>('[data-ode]').forEach(b => b.onclick = () => { stang(); o.oppna(b.dataset.ode!); });
  A.querySelectorAll<HTMLElement>('[data-jk]').forEach(b => b.onclick = async () => {
    const k = (b.dataset.jk || null) as Jokerkort | null, a = b.dataset.ja ? +b.dataset.ja : undefined, samma = b.getAttribute('aria-pressed') === 'true'; if (samma) return;
    if (!(await l.K.order({o:'joker', k, ...(a != null ? {a} : null)})).ok || !l.galler(l.K)) return; root.Ljud?.hor('order'); l.toast(k ? txt('joker.klart', {kort:txt('joker.' + k)}) : txt('joker.tillbaka')); o.gjort();
  });
  const nu = JSON.stringify([l.sel, l.varv, l.flik]); if (kort && nu !== val) stang(); // spelaren går vidare. Kortet går att läsa igen med knappen
  if (!l.plan) { stang(); return; } const n = S.odet && S.turn < S.odet.fran ? S.odet.typ + S.odet.fran : ''; if (!n || n === visat) return;
  visat = n; val = nu; stang(); kort = document.createElement('section'); kort.id = 'odekort'; kort.className = 'g'; kort.setAttribute('role', 'status'); kort.innerHTML = kortet(l, 'h2') + `<button class="go">${txt('ode.forstar')}</button></div>`; A.append(kort); kort.querySelector('button')!.onclick = () => { stang(); document.getElementById('map')!.focus({preventScroll:true}); };
}
// en annan knapp, till exempel menyn på telefon, får inte hamna bakom kortet
root.document?.addEventListener('click', e => { const b = e.target instanceof Element && e.target.closest('button'); if (kort && b && !kort.contains(b)) stang(); }, true);
root.Odesvy = {nytt() { visat = ''; stang(); visaVader(null); }, rutor, marke, rad, knappar, panel, efter, stang};
})(typeof window !== 'undefined' ? window : globalThis);
