// Skärmen för utrustning och handel, efter den godkända skissen. Ritar bara, och läser läget på nytt varje gång. Allt som ändrar något är knappar med data- som sida.mjs tar hand om.
import { txt } from './ord.js';
export function nySkarm(o) {
  const e = document.createElement('div'); e.id = 'skarm'; e.hidden = true; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); document.body.append(e);
  let vy = 'utrustning', flik = 'foremal', vald = null, kasta = 0, fran = null; const bild = new Map(); // vald: {id} ur ryggsäcken eller {plats} på kroppen
  const c = f => `<canvas data-sy="${f}"></canvas>`, knapp = (d, t, mer = '') => `<button class="fl ${mer}" ${d}>${t}</button>`;
  const huvud = (rub, flikar) => `<header><h1>${rub}</h1>${flikar}<span class="guld hog">${txt('skarm.guld', {n:Math.round(o.s.players[0].gold)})}</span>${knapp('data-sk="stang"', txt('knapp.stang'))}</header><p class="svar" role="status">${K.svar}</p>`;
  const packning = () => o.U.packningFor(o.s, o.hjalte()), iVaska = id => packning().vaska.find(x => x.id === id);

  function utrustning() {
    const h = o.hjalte(), p = packning(), a = o.arme(); if (vald?.id && !iVaska(vald.id)) vald = null;
    const sak = vald?.id ? iVaska(vald.id) : vald?.plats ? p.pa[vald.plats] : null, mal = vald?.plats || (sak && o.U.SITTER[sak.f]);
    const plats = k => { const x = p.pa[k]; return `<button class="plats ${x ? '' : 'tom'} ${mal === k ? 'mal' : ''}" data-sk="plats-${k}" ${x ? 'draggable="true"' : ''} aria-pressed="${vald?.plats === k}">${x ? c(x.f) + `<b>${o.sak(x.f)[0]}</b>` : `<b>${txt('skarm.tom')}</b>`}<small>${o.PLATS[k]}${x?.last ? ', ' + txt('skarm.last') : ''}</small></button>`; };
    const vaska = Array.from({length:o.U.TAL.vaska}, (_, i) => { const x = p.vaska[i]; return x ? `<button class="r ${vald?.id === x.id ? 'vald' : ''} ${vald?.plats && o.U.SITTER[x.f] !== vald.plats ? 'passarej' : ''}" data-sk="sak-${x.id}" draggable="true" aria-pressed="${vald?.id === x.id}" aria-label="${o.sak(x.f)[0]}">${c(x.f)}${x.last ? `<i>${txt('skarm.last')}</i>` : ''}</button>` : '<div class="r tom"></div>'; }).join('');
    let info = `<p>${txt('skarm.peka')}</p>`, knp = '';
    if (sak) {
      const [namn, verkan] = o.sak(sak.f), pa = vald.id ? p.pa[mal] : null, lika = pa && pa.f === sak.f;
      info = `${c(sak.f)}<div><b style="font-size:20px">${namn}</b><p>${o.PLATS[o.U.SITTER[sak.f]]}${sak.het ? ', ' + txt('skarm.stold') : ''}.${pa ? ' ' + txt('skarm.byts', {sak:o.sak(pa.f)[0]}) : ''}</p>${lika ? `<p>${txt('skarm.likadan')}</p>` : vald.id ? `<p class="plus">+ ${verkan}</p>${pa ? `<p class="minus">− ${o.sak(pa.f)[1]}</p>` : ''}` : `<p>${verkan}</p>`}</div>`;
      const las = knapp(`data-las="${sak.id}" data-pa="${sak.last ? 0 : 1}"`, txt(sak.last ? 'skarm.lasupp' : 'skarm.las'));
      knp = vald.id ? knapp(`data-pa="${sak.id}"`, txt('skarm.tapa'), 'pa') + las + (o.U.namngiven(sak.f) ? '' : kasta === sak.id ? knapp(`data-slang="${sak.id}"`, txt('skarm.slangsant')) : knapp('data-sk="kasta"', txt('skarm.slang'), sak.last ? 'av' : '')) : knapp(`data-av="${vald.plats}"`, txt('skarm.taav'), 'pa') + las;
    } else if (vald?.plats) info = `<p>${txt('skarm.platstom', {plats:o.PLATS[vald.plats]})} ${p.vaska.some(x => o.U.SITTER[x.f] === vald.plats) ? txt('skarm.valj') : txt('skarm.passarej')}</p>`;
    return huvud(txt('skarm.utrustning'), knapp('disabled style="opacity:1"', h.name, 'pa')) + `<div class="tre"><section class="k"><div class="docka"><div class="sp">${plats('vapen')}${plats('rustning')}${plats('stovlar')}</div><div class="fig"><canvas data-fig></canvas><b>${h.name}</b><small>${txt('skarm.ledarskap', {niva:h.lvl, leder:Math.round(o.E.lead(a.units)), tak:o.E.cap(o.s, a)})}</small></div><div class="sp">${plats('smycke')}${plats('baner')}${plats('balte')}</div></div></section>
<section class="k ho"><h2>${txt('skarm.vaska', {n:p.vaska.length, av:o.U.TAL.vaska})}</h2><div class="vaska" data-vaska>${vaska}</div><div class="sak">${info}</div><div class="knp">${knp}</div></section></div>`;
  }
  const vara = (f, namn, under, knp, av) => `<div class="vara ${av ? 'av' : ''}">${f ? c(f) : '<span></span>'}<div><b>${namn}</b><small>${under}</small></div><span>${knp}</span></div>`;
  const FLIK = {
    trupper() { const s = o.s, a = o.arme(), t = o.stad(); return [`<h2>${txt('skarm.varva')}</h2>${t.can.map(q => { const k = o.R.kopMax(o.E, s, q) || 0; return vara('', o.T('trupp.' + q), `${txt('skarm.finns', {pris:o.E.price(q), n:Math.floor(t.stock[q])})}`, knapp(`data-kop="${q}" ${k ? '' : 'disabled'}`, txt('skarm.kopn', {n:1})) + (k > 1 ? knapp(`data-alla="${q}"`, txt('skarm.kopn', {n:k})) : '')); }).join('')}`, `<h2>${txt('skarm.arme')}</h2><p>${txt('skarm.leder', {leder:Math.round(o.E.lead(a.units)), tak:o.E.cap(s, a)})}</p>${a.units.map(u => vara('', o.trupp(u.t, u.n), '', '')).join('')}`]; },
    foremal() { const s = o.s, b = s.utr.bodar[s.cities.indexOf(o.stad())] || {varor:[], fylld:s.turn}, p = packning(), fullt = p.vaska.length >= o.U.TAL.vaska, kvar = o.U.TAL.dagar - (s.turn - b.fylld), guld = s.players[0].gold, trakt = s.varld.trakter[s.varld.ruta[o.arme().i]].namn;
      return [`<h2>${txt('skarm.varor')}</h2><small style="color:#dcc3a4">${txt('skarm.nya', {n:kvar})}</small>${b.varor.map(x => { const pris = o.U.kopPris(x), nej = guld < pris ? txt('skarm.rad') : fullt ? txt('skarm.full') : ''; return vara(x.f, o.sak(x.f)[0], `${o.PLATS[o.U.SITTER[x.f]]}. ${nej || (x.ater ? txt('skarm.salde') : o.sak(x.f)[1])}`, knapp(`data-vara="${x.id}" ${nej ? 'disabled' : ''}`, txt(x.ater ? 'skarm.kopigen' : 'skarm.kopn', {n:pris})), nej); }).join('') || `<p>${txt('skarm.slutsald')}</p>`}`,
        `<h2>${txt('skarm.dinvaska', {n:p.vaska.length, av:o.U.TAL.vaska})}</h2>${p.vaska.map(x => { const nej = x.last ? txt('skarm.lastej') : o.U.namngiven(x.f) ? txt('skarm.namngiven') : x.het && trakt !== 'kusten' ? txt('skarm.het') : ''; return vara(x.f, o.sak(x.f)[0], nej || o.PLATS[o.U.SITTER[x.f]], nej ? '' : knapp(`data-salj="${x.id}"`, txt('skarm.salj', {n:o.U.saljPris(x)})), nej); }).join('') || `<p>${txt('skarm.tomvaska')}</p>`}`]; },
    kvarter() { const s = o.s, a = o.arme(), K_ = s.resa.kvarter[s.cities.indexOf(o.stad())] || []; return [`<h2>${txt('skarm.vantar')}</h2>${K_.map(u => vara('', o.trupp(u.t, u.n), '', knapp(`data-hamta="${u.t}" ${o.E.canAdd(s, a, u.t) ? '' : 'disabled'}`, txt('skarm.hamta')))).join('') || `<p>${txt('skarm.ingen')}</p>`}`, `<h2>${txt('skarm.arme')}</h2>${a.units.map(u => vara('', o.trupp(u.t, u.n), '', knapp(`data-lamna="${u.t}" ${a.units.length > 1 ? '' : 'disabled'}`, txt('skarm.lamna')))).join('')}`]; },
    hamn() { const s = o.s, L = o.R.batar(o.E, s); return [`<h2>${txt('skarm.batar')}</h2>${L.map(x => vara('', s.cities[x.stad].name, txt('skarm.dagar', {n:x.dagar}), knapp(`data-bat="${x.stad}" ${s.players[0].gold >= x.pris ? '' : 'disabled'}`, txt('skarm.res', {n:x.pris})))).join('') || `<p>${txt('skarm.ingenbat')}</p>`}`, `<h2>${txt('skarm.hamn')}</h2><p>${txt('skarm.hamntext')}</p>`]; },
  };
  function stad() {
    const s = o.s, k = s.cities.indexOf(o.stad()), F = ['trupper', 'foremal', 'kvarter', ...(s.varld.hamn.includes(k) ? ['hamn'] : [])].map(id => [id, txt('flik.' + id)]); if (!F.some(x => x[0] === flik)) flik = 'foremal';
    const [v, h] = FLIK[flik](); return huvud(s.cities[k].name, F.map(([id, t]) => knapp(`data-sk="flik-${id}" aria-pressed="${flik === id}"`, t, flik === id ? 'pa' : '')).join('')) + `<div class="tre"><section class="k">${v}</section><section class="k">${h}</section></div>`;
  }
  function figuren() {
    const k = e.querySelector('[data-fig]'), h = o.hjalte(), id = window.Stridshjalte?.finns(h.name, o.s.players[0].fac), D = id && window.STRID_DATA.hjaltar.figurer[id]; if (!k || !D) return;
    const rita = b => { k.width = D.w; k.height = D.h; k.getContext('2d').drawImage(b, 0, 0, D.w, D.h, 0, 0, D.w, D.h); }, b = bild.get(id) || new Image(); if (bild.has(id) && b.complete) return rita(b); bild.set(id, b); b.onload = () => k.isConnected && rita(b); b.src = 'strid/' + D.fil;
  }
  const nyckel = b => b && ['data-sk', 'data-pa', 'data-av', 'data-las', 'data-vara', 'data-salj', 'data-kop', 'data-alla', 'data-lamna', 'data-hamta'].filter(a => b.hasAttribute(a)).map(a => `[${a}="${b.getAttribute(a)}"]`).join('');
  const K = {
    svar:'', get oppen() { return !e.hidden; },
    rita() { if (vy === 'stad' && !o.stad()) return K.stang(); const n = e.contains(document.activeElement) && nyckel(document.activeElement), rull = [...e.querySelectorAll('.k')].map(x => x.scrollTop); e.innerHTML = `<main>${vy === 'stad' ? stad() : utrustning()}</main>`; e.setAttribute('aria-label', e.querySelector('h1').textContent); window.Foremalvy.mala(e); figuren(); [...e.querySelectorAll('.k')].forEach((x, i) => { x.scrollTop = rull[i] || 0; }); (n && e.querySelector(n + ':not(:disabled)') || e.querySelector('[data-sk=stang]')).focus({preventScroll:true}); },
    oppna(v) { vy = v; vald = null; kasta = 0; K.svar = ''; e.hidden = false; K.rita(); }, stang() { if (e.hidden) return; e.hidden = true; document.querySelector(`[data-oppna=${vy}]`)?.focus({preventScroll:true}); },
  };
  e.addEventListener('click', ev => { const d = ev.target.closest('[data-sk]')?.dataset.sk; if (!d) { kasta = 0; return; } const [v, x] = d.split('-'); K.svar = ''; kasta = v === 'kasta' ? vald.id : 0; if (v === 'stang') return K.stang(); if (v === 'flik') flik = x; if (v === 'plats') vald = {plats:x}; if (v === 'sak') vald = {id:+x}; K.rita(); });
  // dra och släpp är en genväg för dator och platta. Allt går lika bra med klick
  e.addEventListener('dragstart', ev => { fran = ev.target.closest('[data-sk]')?.dataset.sk || null; ev.dataTransfer.setData('text/plain', fran || ''); });
  const till = ev => { if (!fran) return null; const [v, x] = fran.split('-'), p = ev.target.closest('.plats')?.dataset.sk?.split('-')[1]; if (v === 'sak' && p && o.U.SITTER[iVaska(+x)?.f] === p) return {o:'pa', id:+x}; if (v === 'plats' && ev.target.closest('[data-vaska]')) return {o:'av', plats:x}; return null; };
  e.addEventListener('dragover', ev => { if (till(ev)) ev.preventDefault(); }); e.addEventListener('drop', ev => { const f = till(ev); ev.preventDefault(); fran = null; if (f) { vald = null; o.handel(f); } });
  return K;
}
