// Tavernan i Den tomma tronen: spelbordet med gästen mitt emot, Högst vinner, Tretton och rykten. Reglerna står i delat/taverna.ts, och servern slår alla tärningar. Här ritas bara det som redan har hänt.
import { txt } from './ord.js';
import { TAVERNA } from './delat/taverna.js';
/** rummet efter trakten: värdshuset, bergssalen, kryptan eller trädet. De vilda trakterna delar på dem */
const RUM = {kungariket:0, bergariket:1, dodsriket:2, skogsriket:3, oknen:0, kusten:0, snolandet:1, trasket:2, ruinlandet:2};
/** bordets bortre kant och gästens höjd, i andelar av bildens höjd */
const KANT = [.70, .69, .695, .595], GAST = [.44, .36, .40, .40];
const PRICK = {1:[[0, 0]], 2:[[-1, -1], [1, 1]], 3:[[-1, -1], [0, 0], [1, 1]], 4:[[-1, -1], [1, -1], [-1, 1], [1, 1]], 5:[[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6:[[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]};
const tarning = (n, k) => `<svg class="ta" viewBox="-30 -30 60 66" style="--v:${[-9, 7, -3, 11, -6][k % 5]}deg" aria-hidden="true"><path d="M-22-14v36q0 6 6 6h32q6 0 6-6v-36z" fill="#a88f62" stroke="#14080c" stroke-width="3.5"/><rect x="-22" y="-24" width="44" height="42" rx="7" fill="#eddfb8" stroke="#14080c" stroke-width="3.5"/>${PRICK[n].map(([x, y]) => `<circle cx="${x * 11.5}" cy="${y * 11.5 - 3}" r="4.3" fill="#3a1016"/>`).join('')}</svg>`;
const sum = l => l.reduce((a, b) => a + b, 0), vanta = ms => new Promise(r => setTimeout(r, ms)), stilla = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/** k: {get s(), stad(), trakt(), sak(slag), satsbara(), order(o), ljud}. order svarar med händelserna, eller med texten om den nekades */
export function nyTaverna(k) {
  const d = document.createElement('div'); d.id = 'taverna'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.append(d);
  let sak = 0, medSak = false, insats = TAVERNA.insatser[0], svar = '', bord = {jag:[], gast:[]}, rullar = false, fore = null, rum = 0;
  const rad = (vem, l) => `<div class="rad ${vem}" ${l.length ? '' : 'hidden'}><b>${txt('tav.' + vem)} ${rullar ? '' : sum(l)}</b><span role="img" aria-label="${l.join(', ')}">${l.map((n, i) => tarning(n, i + (vem === 'gast' ? 2 : 0))).join('')}</span></div>`;
  function rita(fokus) {
    const s = k.s, t = s.taverna; if (!t) return T.stang(true); const guld = s.players[0].gold, sp = t.spel, slut = t.kvar < 1;
    const saker = k.satsbara(), vald = saker.find(x => x.id === sak); if (!vald) sak = 0; const nej = g => rullar || slut || (medSak ? !vald || t.bors < vald.varde * g : guld < insats || t.bors < insats * g), spel = (o, g) => `<button data-tav="${o}" class="go" ${nej(g) ? 'disabled' : ''}>${txt('tav.' + o)}<small>${txt('tav.' + o + '.odds')}</small></button>`;
    d.querySelector('.topp').innerHTML = `<h1>${txt('tav.rubrik', {stad:k.stad().name})}</h1><span class="guld">${txt('skarm.guld', {n:Math.round(guld)})}</span><button data-tav="stang" ${sp || rullar ? 'disabled' : ''}>${txt('knapp.stang')}</button>`;
    d.querySelector('.tarn').innerHTML = rad('gast', bord.gast) + rad('jag', bord.jag); d.querySelector('.tarn').classList.toggle('rullar', rullar); d.querySelector('.svar').innerHTML = rullar ? '' : svar;
    d.querySelector('.val').innerHTML = sp ? `<div class="knp"><button data-tav="sla" class="go" ${rullar ? 'disabled' : ''}>${txt('tav.sla')}</button><button data-tav="nog" ${rullar ? 'disabled' : ''}>${txt('tav.nog', {n:sum(sp.jag)})}</button></div><p class="hjalp">${txt(sp.sak ? 'tav.sak.pagar' : 'tav.pagar', {n:sp.insats, sak:sp.sak ? k.sak(sp.sak.f) : '', vinst:Math.round(sp.insats * TAVERNA.tretton)})}</p>`
      : `<div class="ins" role="group" aria-label="${txt('tav.insats')}"><span>${txt('tav.insats')}</span><button data-med aria-pressed="${medSak}" ${rullar ? 'disabled' : ''}>${txt('tav.foremal')}</button>${medSak ? (saker.length ? '<div class="saker">' + saker.map(x => `<button data-sak="${x.id}" aria-pressed="${x.id === sak}" ${rullar || t.bors < x.varde ? 'disabled' : ''}>${x.namn}<small>${txt('tav.vard', {n:x.varde})}</small></button>`).join('') + '</div>' : `<i>${txt('tav.foremal.tomt')}</i>`) : TAVERNA.insatser.map(n => `<button data-ins="${n}" aria-pressed="${n === insats}" ${rullar || guld < n || t.bors < n ? 'disabled' : ''}>${n}</button>`).join('')}</div><div class="knp">${spel('hogst', 1)}${spel('tretton', TAVERNA.tretton)}<button data-tav="rykte" ${rullar || guld < TAVERNA.rykte ? 'disabled' : ''}>${txt('tav.rykte')}<small>${txt('tav.rykte.pris', {n:TAVERNA.rykte})}</small></button></div><p class="hjalp">${slut ? txt('nej.kvall') : txt('tav.bors', {n:t.bors, kvar:t.kvar})}</p>`;
    lagg(); if (fokus) (d.querySelector('.val .go:not(:disabled)') || d.querySelector('button:not(:disabled)'))?.focus({focusVisible:false, preventScroll:true});
  }
  /** bilden ligger mot rummets nederkant, så att bordet alltid syns. Gästen sitter vid bordets bortre kant */
  function lagg() { const r = d.querySelector('.rum'), b = r.clientWidth, h = r.clientHeight, H = Math.max(h, b * 9 / 16) /* täcker rummet */, st = r.style; st.setProperty('--hojd', H + 'px'); st.setProperty('--kant', (1 - KANT[rum]) * H + 'px'); st.setProperty('--gast', GAST[rum] * H + 'px'); }
  async function kor(o) {
    if (rullar) return; const r = await k.order(o); if (typeof r === 'string') { svar = r; return rita(true); } const h = r.find(x => ['hogst', 'kast', 'tretton', 'tavrykte'].includes(x.typ)); if (!h) return rita(true);
    if (h.typ === 'tavrykte') { svar = txt('tav.hort', {slag:txt('tav.slag.' + h.slag)}); k.ljud?.spela('insats'); return rita(true); }
    const tag = h.sak && !(h.vinst > 0) ? 'tav.sak.' : 'tav.', sn = h.sak ? k.sak(h.sak) : ''; const a = h.jag ? sum(h.jag) : 0, g = h.gast ? sum(h.gast) : 0, n = Math.abs(h.vinst || 0); bord = {jag:h.jag, gast:h.gast || []};
    svar = h.typ === 'kast' ? txt('tav.har', {n:a}) : h.typ === 'hogst' ? txt(tag + (a === g ? 'lika' : h.vinst > 0 ? 'vann' : 'forlorade'), {a, b:g, n, sak:sn}) : a > TAVERNA.mal ? txt(tag + 'over', {a, n, sak:sn}) : g > TAVERNA.mal ? txt('tav.gastover', {b:g, n}) : txt(tag + (a === g ? 'lika' : h.vinst > 0 ? 'vann' : 'forlorade'), {a, b:g, n, sak:sn});
    k.ljud?.spela('tarning'); if (!stilla()) { rullar = true; rita(); await vanta(620); rullar = false; } if (d.hidden) return; if (h.typ !== 'kast') k.ljud?.spela(h.vinst > 0 ? 'vann' : h.vinst < 0 ? 'forlorade' : 'lika'); rita(true);
  }
  const T = {
    get oppen() { return !d.hidden; },
    oppna() {
      if (!k.s.taverna) return; if (d.hidden) fore = document.activeElement; rum = RUM[k.trakt()] ?? 0; const sp = k.s.taverna.spel; bord = {jag:sp ? sp.jag : [], gast:[]}; svar = txt(sp ? 'tav.har' : 'tav.valkommen', {n:sp ? sum(sp.jag) : 0}); if (k.s.players[0].gold < insats) insats = TAVERNA.insatser[0];
      const b = `resan/taverna/taverna-${rum}`; d.innerHTML = `<div class="rum"><img class="vy" src="${b}.webp" srcset="${b}-liten.webp 1440w, ${b}.webp 2560w" sizes="max(100vw, 130vh)" alt=""><img class="figur" src="resan/taverna/gast-${rum}.webp" alt=""><div class="tarn"></div></div><header class="topp"></header><footer><p class="svar" role="status"></p><div class="val"></div></footer>`;
      d.setAttribute('aria-label', txt('tav.rubrik', {stad:k.stad().name})); d.hidden = false; k.ljud?.in(); rita(true);
    },
    stang(anda) { if (d.hidden || rullar || !anda && k.s.taverna?.spel) return; d.hidden = true; k.ljud?.ut(); d.innerHTML = ''; fore?.isConnected && fore.focus({preventScroll:true}); },
  };
  d.addEventListener('click', e => { const q = e.target.closest('button')?.dataset; if (!q) return; if ('med' in q) { medSak = !medSak; rita(); d.querySelector('[data-med]')?.focus(); return; } if (q.sak) { sak = +q.sak; rita(); d.querySelector(`[data-sak="${sak}"]`)?.focus(); return; } if (q.ins) { insats = +q.ins; rita(); d.querySelector(`[data-ins="${insats}"]`)?.focus(); return; } const o = q.tav; if (!o) return; if (o === 'stang') T.stang(); else kor(o === 'hogst' || o === 'tretton' ? medSak ? {o:o + 'sak', id:sak} : {o, insats} : {o}); });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); return T.stang(); } if (e.key !== 'Tab') return; const l = [...d.querySelectorAll('button:not(:disabled)')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length]?.focus(); });
  addEventListener('resize', () => { if (!d.hidden) lagg(); }); return T;
}
