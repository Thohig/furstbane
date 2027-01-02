// Tinget i Den tomma tronen, efter den godkända skissen: trakternas röster, Köpfursten, varningarna och slutet. Reglerna står i delat/ting.ts, och servern avgör.
import { har, satRival, txt } from './ord.js'; import { skalet, slagetAvKung } from './delat/kroning.js';
const skold = (farg, g) => `<svg class="skold" viewBox="0 0 76 92" aria-hidden="true"><path d="M4 4h68v46q0 28-34 40Q4 78 4 50z" fill="${farg}" stroke="#14080c" stroke-width="5"/>${g}</svg>`;
const SKOLD = {
  kungariket:skold('#a8262b', '<path d="M20 52l-4-24 12 11 10-17 10 17 12-11-4 24z" fill="#f4c542" stroke="#14080c" stroke-width="3"/>'),
  skogsriket:skold('#2f6b3a', '<path d="M38 18l17 26H45l11 14H42v12h-8V58H20l11-14H21z" fill="#c98b2b" stroke="#14080c" stroke-width="3"/>'),
  kusten:skold('#27607a', '<path d="M14 40q12-12 24 0t24 0M14 54q12-12 24 0t24 0" fill="none" stroke="#e9f4ee" stroke-width="6" stroke-linecap="round"/>'),
  bergariket:skold('#2d4f86', '<path d="M18 24h40v15H45v31H31V39H18z" fill="#c77b41" stroke="#14080c" stroke-width="3" stroke-linejoin="round"/>'),
  dodsriket:skold('#5b3a78', '<path d="M48 17a25 25 0 1 0 8 42 29 29 0 0 1-8-42z" fill="#e6dcc2" stroke="#14080c" stroke-width="3" stroke-linejoin="round"/>'),
  profetissan:skold('#6b3a48', '<path d="M38 10c3 11 15 15 15 28a15 15 0 0 1-30 0c0-7 5-10 6-17 4 2 5 5 5 8 4-5 5-12 4-19z" fill="#ffd27a" stroke="#14080c" stroke-width="3" stroke-linejoin="round"/>'),
  marsken:skold('#4c5a42', '<path d="M34 12h8v44h-8zM22 50h32v7H22zM34 57h8v14h-8z" fill="#cdd5dc" stroke="#14080c" stroke-width="3" stroke-linejoin="round"/>'),
  kopfursten:skold('#1f6f62', '<circle cx="29" cy="34" r="11" fill="#f4c542" stroke="#14080c" stroke-width="3"/><circle cx="47" cy="34" r="11" fill="#f4c542" stroke="#14080c" stroke-width="3"/><circle cx="38" cy="52" r="11" fill="#f4c542" stroke="#14080c" stroke-width="3"/>'),
};
/** k: {get s(), stad(), gor(order), nyResa()} */
export function nyttTing(k) {
  const d = document.createElement('div'); d.id = 'ting'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.append(d); let svar = '', fore = null, sedd = false;
  const dagar = n => txt('ting.dagar', {n}), namn = t => txt('trakt.' + t), rad = l => l.map(namn).join(', ');
  function trakt(t) {
    const v = k.s.bok.ting, ord = k.s.bok.stod[t] || 0, min = v.dina.includes(t), hans = v.rival.roster.includes(t), under = min ? 'ting.fast' : hans ? 'ting.hans' : v.rival.baner.includes(t) ? 'ting.baner' : v.rival.rykte === t ? 'ting.rykte' : 'ting.fri';
    return `<section class="tr${min ? ' min' : hans ? ' hans' : ''}">${SKOLD[t]}<h2>${namn(t)}</h2><div class="stod" aria-hidden="true">${[1, 2, 3].map(n => `<i${n <= ord ? ' class="full"' : ''}></i>`).join('')}</div><p>${txt('stod.' + ord)}</p><small>${txt(under)}</small></section>`;
  }
  /** trakterna reser sig en i taget och säger varför, med det som hjälten har gjort */
  function kroningen(x) {
    const gjort = k.s.bok.uppdrag, nej = Object.keys(k.s.bok.stod).filter(t => !x.med.includes(t)), sager = t => { const q = skalet(gjort, t); if (!q) return txt('kron.annat'); const n = `kron.${q.id}.${q.val}`; return txt(har(`${n}.${t}`) ? `${n}.${t}` : n); };
    return `<main class="kron"><div class="krona">${SKOLD.kungariket}</div><h1>${txt('kron.rubrik')}</h1><p class="slaget">${txt('kron.slag.' + slagetAvKung(gjort))}</p><p>${txt('kron.dag', {dag:x.dag})}</p><ul>${x.med.map((t, i) => `<li style="--n:${i}">${SKOLD[t]}<div><h2>${namn(t)}</h2><p>${sager(t)}</p></div></li>`).join('')}</ul>${nej.length ? `<small>${txt('kron.nej', {trakter:rad(nej)})}</small>` : ''}<div class="knp"><button data-ting="stang" class="go">${txt('ting.vidare')}</button><button data-ting="ny">${txt('slut.ny')}</button></div></main>`;
  }
  function slutet(x) {
    if (x.vem === 'du') return kroningen(x); return `<main class="slut"><div>${SKOLD[x.vem]}<h1>${txt('ting.forlorade')}</h1><p>${txt('ting.forlorade.text', {dag:x.dag, trakter:rad(x.med)})}</p><div class="knp"><button data-ting="ny" class="go">${txt('slut.ny')}</button><a href="index.html">${txt('hem')}</a></div></div></main>`;
  }
  function rita() {
    const s = k.s, v = s.bok.ting, marsk = v.rival.vem === 'marsken', prof = v.rival.vem === 'profetissan', slut = s.resa.slut, r = v.rival; if (slut && !sedd) { d.innerHTML = slutet(slut); } else {
      const iStad = !!k.stad(), kan = iStad && !slut;
      d.innerHTML = `<main><header><h1>${txt('ting.rubrik')}</h1><button data-ting="stang">${txt('knapp.stang')}</button></header>${r.ting !== null ? `<p class="varn"><b>${txt('ting.varning', {dag:r.ting})}</b> ${txt('ting.kvar', {n:Math.max(0, r.ting - s.turn), av:v.racker})}</p>` : ''}<p class="svar" role="status">${svar}</p>
<div class="trakter">${Object.keys(s.bok.stod).map(trakt).join('')}</div><section class="rival"><img src="resan/${r.vem}.webp" alt="" width="132" height="132"><div><h2>${txt('ting.namn')}</h2><p>${txt(r.ting !== null ? 'ting.om.ting' : 'ting.om')} ${r.ting === null && r.rykte ? txt('ting.sags', {trakt:namn(r.rykte)}) : ''}</p></div></section>
<div class="knp"><button data-ting="kalla" class="go" ${kan ? '' : 'disabled'}>${txt('ting.kalla')}</button>${marsk ? `<button data-ting="envig" ${v.kanUtmana ? '' : 'disabled'}>${txt('ting.envig')}</button><button data-ting="avtal" ${v.kanAvtala ? '' : 'disabled'}>${txt('ting.avtal')}</button>` : prof ? `<button data-ting="tala" ${v.kanTala ? '' : 'disabled'}>${txt('ting.tala')}</button><button data-ting="valsigna" ${v.kanValsignas ? '' : 'disabled'}>${txt('ting.valsigna')}</button>` : `<button data-ting="bevis" ${v.kanAvsloja ? '' : 'disabled'}>${txt('ting.bevis')}</button>`}</div><p class="hjalp">${iStad ? txt('ting.regel', {n:v.racker}) : txt('ting.istad')}${marsk ? ' ' + txt('ting.envig.hur') + ' ' + txt('ting.avtal.hur') : prof ? ' ' + txt('ting.tala.hur', {n:v.forklarade}) + ' ' + txt('ting.valsigna.hur') : v.kanAvsloja ? '' : ' ' + txt('ting.bevis.saknas')}</p></main>`; }
    d.setAttribute('aria-label', d.querySelector('h1').textContent); (d.querySelector('button.go:not(:disabled)') || d.querySelector('button')).focus({focusVisible:false, preventScroll:true}); d.scrollTop = 0;
  }
  const T = {
    get oppen() { return !d.hidden; }, oppna(t = '') { if (d.hidden) fore = document.activeElement; svar = t; d.hidden = false; rita(); },
    stang() { if (d.hidden || k.s.resa.slut && k.s.resa.slut.vem !== 'du') return; if (k.s.resa.slut) sedd = true; d.hidden = true; svar = ''; fore?.isConnected && fore.focus({preventScroll:true}); },
    /** det viktiga öppnar tinget av sig självt. Rykten och banér räcker det att berätta om */
    visa(h) { const x = h.find(q => ['slut', 'ting', 'avslojad', 'rivalting', 'envigvann', 'avtal', 'talade', 'valsignad'].includes(q.typ)); if (!x) return; if (x.typ === 'slut') sedd = false; T.oppna(x.typ === 'ting' ? txt('ting.racktinte', {trakter:rad(x.svar.filter(q => q.for !== 'du').map(q => q.trakt))}) : x.typ === 'envigvann' ? txt('h.envigvann', {trakt:namn(x.trakt)}) : x.typ === 'talade' ? txt('h.talade', {trakt:namn(x.trakt)}) : x.typ === 'valsignad' ? txt('h.valsignad', {trakt:namn(x.trakt), hennes:namn(x.hennes)}) : x.typ === 'avtal' ? txt('h.avtal', {dag:x.dag}) : x.typ === 'avslojad' ? txt('ting.avslojad') : ''); },
    start() { satRival(k.s.bok.ting.rival.vem); if (k.s.resa.slut && k.s.resa.slut.vem !== 'du') T.oppna(); else sedd = !!k.s.resa.slut; },
  };
  d.addEventListener('click', e => { const v = e.target.closest('[data-ting]')?.dataset.ting; if (!v) return; if (v === 'stang') T.stang(); else if (v === 'ny') k.nyResa(); else { if (v === 'envig') T.stang(); k.gor({o:{kalla:'ting', bevis:'avsloja', envig:'envig', avtal:'avtal', tala:'tala', valsigna:'valsigna'}[v]}); } });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); return T.stang(); } if (e.key !== 'Tab') return; const l = [...d.querySelectorAll('button:not(:disabled),a')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length]?.focus(); });
  return T;
}
