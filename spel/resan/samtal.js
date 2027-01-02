// Dialogen i Den tomma tronen, efter den godkända skissen. Replikerna står i texter-sv.js och texter-en.js under resa.u.<uppdrag>.
import { tycke } from './delat/foljeslagare.js';
import { har, stycken, txt } from './ord.js';
// vem: hjälten som ger porträttet. annan: någon annan berättar om uppdraget. malsomstart: samma text när du hör om det som inför valet. folj: följeslagaren som lägger sig i. kanner: om hjälten gillar valet
export const SAMTAL = {
  spejarna:{vem:'tyra', kanner:{sla:'ja'}},
  kvarnen:{vem:null},
  svardet:{vem:null},
  skogen:{vem:null},
  hjorten:{vem:null},
  skulden:{vem:'ragna', alltid:1, malsomstart:1, folj:'tyra', kanner:{slass:'ja',betala:'nej'}},
  fyren:{vem:null},
  kistan:{vem:null},
  odjuret:{vem:'faelan', alltid:1},
  passet:{vem:'hilma', alltid:1},
  graven:{vem:'isolde', alltid:1, annan:1},
  eldboken:{vem:'osric', alltid:1},
  tjansten:{vem:'selma'},
  porten:{vem:'grim', alltid:1},
  ylet:{vem:'saga', annan:1},
  gruvan:{vem:null},
  smedjan:{vem:null},
  byn:{vem:null},
  klockan:{vem:null},
  stolden:{vem:null, malsomstart:1},
  brunnsrost:{vem:null}, karavanen:{vem:null}, farjan:{vem:null}, regnet:{vem:null}, jagaren:{vem:null}, skidsparet:{vem:null}, biblioteket:{vem:null}, vagen:{vem:null},
  relikgrav:{vem:null},
  /* mötena på vägen */ duellen:{mote:1}, bron:{mote:1}, ryggsacken:{mote:1}, soldaterna:{mote:1}, brollopet:{mote:1}, kappan:{mote:1},
  relik:{vem:null, malsomstart:1},
  /* skurkarna talar själva först när hjälten har hittat dem */ gorm:{vem:'gorm', skurk:1, alltid:1, annan:1}, ysolda:{vem:'ysolda', skurk:1, alltid:1, annan:1}, morkna:{vem:'morkna', skurk:1, alltid:1, annan:1}, benkung:{vem:'benkung', skurk:1, alltid:1, annan:1},
  /* Profetissans tecken */ ljuset:{vem:null}, kallan:{vem:null}, faglarna:{vem:null},
};
const u = (id, k, d) => txt(`u.${id}.${k}`, d), finns = (id, k) => har(`u.${id}.${k}`), mal = id => stycken(`u.${id}.${SAMTAL[id].malsomstart ? 'start' : 'mal'}`);
const namnet = v => v[0].toUpperCase() + v.slice(1);
/** k: {m: kartan, arme(), get s(), gor(order)}. visa(steg) tar händelserna från servern och visar dem i tur och ordning */
export function nyttSamtal(k) {
  const d = document.createElement('div'); d.id = 'samtal'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.append(d); let ko = [], klar = null;
  const esc = t => String(t).replace(/[&<>]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;'})[c]);
  const sallskap = () => (k.s.sallskap || []).filter(x => x.med).map(x => x.vem), med = id => sallskap().includes(id), sager = (f, l) => `<div class="folj"><canvas data-por="${f}"></canvas><div>${l.map(t => txt('folj.' + f + '.' + t)).map((t, i) => (i || t[0] !== '"' ? '' : `<b>${namnet(f)}:</b> `) + esc(t)).join('<br>')}</div></div>`;
  function stang() { if (d.hidden) return; k.rost?.stopp(); d.hidden = true; document.body.classList.remove('samtalar'); k.m.till(k.arme().i); const f = klar; klar = null; f?.(); }
  const nasta = () => { const x = ko.shift(); if (x) rita(x); else stang(); };
  /** kartan får bara ytan ovanför rutan (samtalstopp i sida.mjs), så att hjälten och stadens skylt alltid syns */
  const flyttaKartan = () => k.m.till(k.arme().i, true);
  function rita({id, stycken, val, stod, dar, folk, annan, spar}) {
    const x = SAMTAL[id], harvem = !annan && !(spar && x.skurk) && (dar || x.alltid), por = harvem && x.vem && window.STRID_DATA.hjaltar.figurer[x.vem] ? x.vem : null, f = val && x.folj && med(x.folj) ? x.folj : null, bild = harvem && x.skurk ? `<img src="resan/${x.vem}.webp" alt="">` : por ? `<canvas data-por="${por}"></canvas>` : '';
    const hoger = v => { const a = [], h = `val.${v.id}.hoger`; for (const q of sallskap()) { const n = tycke(q, id, v.id); if (n) a.push(`<i class="${n > 0 ? 'ja' : 'nej'}">${txt(n > 0 ? 'samtal.gillar' : 'samtal.ogillar', {vem:namnet(q)})}</i>`); } if (v.kostar) a.push(txt('samtal.guld', {n:v.kostar})); if (v.strid) a.push(txt('samtal.strid')); if (v.tack) a.push(txt('samtal.tack', {n:v.tack})); if (finns(id, h)) { const c = x.kanner?.[v.id]; a.push(c ? `<i class="${c}">${esc(u(id, h))}</i>` : esc(u(id, h))); } for (const [l, n] of Object.entries(v.minns)) a.push(`<i class="${n > 0 ? 'ja' : 'nej'}">${txt(n > 0 ? 'samtal.gillar' : 'samtal.ogillar', {vem:txt('trakt.' + l)})}</i>`); return a.join(' · '); };
    d.innerHTML = `<div class="sruta${bild ? '' : ' utan'}">${bild && `<div class="por">${bild}</div>`}<h2 id="samtalnamn">${esc(annan ? u(id, 'titel') : !harvem ? u(id, 'namn') : x.skurk ? txt('skurk.' + x.vem) : x.vem ? namnet(x.vem) : u(id, 'titel'))}</h2>${harvem || annan ? `<small>${esc(u(id, 'namn'))} · ${esc(u(id, 'var'))}</small>` : ''}${stycken.map(t => `<p>${esc(t)}</p>`).join('')}${(stod || []).map(h => `<p class="stod"><b>${txt('trakt.' + h.trakt)}</b> ${txt('stod.' + h.ord)}.</p>`).join('')}${f ? `<div class="folj"><canvas data-por="${f}"></canvas><div><b>${namnet(f)}:</b> ${esc(u(id, 'folj'))}</div></div>` : ''}${[...new Set((folk || []).map(x => x[0]))].map(q => sager(q, folk.filter(x => x[0] === q).map(x => x[1]))).join('')}<div class="val">${val ? val.map(v => `<button data-svar="${v.id}"${v.rad ? '' : ' disabled'}><b>${esc(u(id, `val.${v.id}.namn`))}</b><span>${hoger(v)}</span></button>`).join('') + (x.mote ? `<button data-svar="vidare"><b>${txt('samtal.vidare')}</b></button>` : `<button data-svar=""><b>${txt('samtal.ga')}</b><span>${txt('samtal.igen')}</span></button>`) : `<button data-svar=""><b>${txt('samtal.fortsatt')}</b></button>`}</div></div>`;
    d.setAttribute('aria-labelledby', 'samtalnamn'); d.hidden = false; document.body.classList.add('samtalar'); for (const c of d.querySelectorAll('[data-por]')) window.Stridshjalte.portratt(c, c.dataset.por, 1, 'vila', Math.min(3, devicePixelRatio || 1)); flyttaKartan(); d.querySelector('button:not(:disabled)').focus({focusVisible:false});
    if (k.rost) { const ord = harvem && x.vem ? stycken.join(' ') : ''; if (/"/.test(ord)) k.rost.sag(x.vem, ord); else if (f) k.rost.sag(f, u(id, 'folj')); else if (folk?.length) k.rost.sag(folk[0][0], txt('folj.' + folk[0].join('.'))); else k.rost.stopp(); }
    d.onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.svar; if (!v) return nasta(); ko = []; stang(); k.gor({o:'valj', id, val:v}); };
  }
  d.addEventListener('keydown', e => { const l = [...d.querySelectorAll('button:not(:disabled)')], i = l.indexOf(document.activeElement); if (e.key === 'Escape') { e.stopPropagation(); nasta(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Tab') { e.preventDefault(); l[(i + (e.key === 'ArrowUp' || e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); } });
  addEventListener('resize', () => { if (!d.hidden) flyttaKartan(); });
  /** vad de som är med säger om valet. Den som går gör det i samma ruta */
  const folket = (x, h) => { const ut = []; for (const q of sallskap()) if (har(`folj.${q}.${x.id}.${x.val}`)) ut.push([q, `${x.id}.${x.val}`]); for (const y of h) if (y.typ === 'folj' && y.hur !== 'med') { if (y.hur === 'gick') ut.push([y.vem, `${x.id}.${x.val}`]); ut.push([y.vem, y.hur]); } return ut; };
  const valet = id => k.s.bok.val.find(x => x.id === id)?.val;
  return {get oppen() { return !d.hidden; }, stang() { ko = []; stang(); },
    /** öppnar valet där hjälten står */
    tala(id) { const val = valet(id); if (val) rita({id, stycken:mal(id), val}); },
    visa(h) { for (const x of h) { const t = SAMTAL[x.id];
        if (x.typ === 'teckenval') { const val = valet('faglarna'); if (val) ko.push({id:'faglarna', stycken:mal('faglarna'), val}); } else if (x.typ === 'mote') { const val = valet(x.id); if (val) ko.push({id:x.id, stycken:mal(x.id), val}); } else if (x.typ === 'forklarat') ko.push({id:x.slag, stycken:stycken(`u.${x.slag}.svar`), stod:h.filter(y => y.typ === 'stod')});
        else if (x.typ === 'upptackt') ko.push({id:x.id, stycken:[u(x.id, 'extra')]}); else if (x.typ === 'miste') ko.push({id:x.id, stycken:[u(x.id, `val.${x.val}.miss`)], val:valet(x.id)}); else if (x.typ === 'valt') ko.push({id:x.id, dar:!!t.vem, stycken:[u(x.id, `val.${x.val}.svar`), ...(x.fullt ? [txt('samtal.fullt')] : []), ...(x.dubbel ? [txt('samtal.dubbel')] : [])], stod:h.filter(y => y.typ === 'stod'), folk:folket(x, h)});
        else if (x.typ === 'uppdrag') { if (x.steg === 'framme') { const val = valet(x.id); if (val) { if (t.malsomstart) ko = ko.filter(y => y.id !== x.id); ko.push({id:x.id, stycken:mal(x.id), val}); } } else ko.push({id:x.id, dar:x.steg === 'nytt', spar:x.steg === 'spar', annan:x.steg === 'nytt' && !!t.annan, stycken:x.steg === 'nytt' ? stycken(`u.${x.id}.start`) : [u(x.id, `spar.${x.n - 1}`)]}); } }
      if (!ko.length || !d.hidden) return Promise.resolve(); return new Promise(r => { klar = r; nasta(); }); }};
}
/** uppdragsboken: det hjälten har hört, lovat och gjort */
export function bokHtml(b) {
  const tecken = (b.ting.tecken || []).filter(q => !q.klart), rad = q => { return `<div class="rad"><span><b>${u(q.id, 'namn')}</b><small>${q.steg === 3 ? txt('bok.klart', {dag:q.dag, val:u(q.id, `val.${q.val}.namn`)}) : q.steg === 1 ? txt('bok.spar', {n:q.n, av:q.av}) : txt('bok.kand')}</small></span>${q.mal.length ? `<button data-dit="${q.mal[0]}">${txt('bok.visa')}</button>` : ''}</div>`; }, l = b.uppdrag, tips = b.tips || [];
  const moten = `<button data-moten="${b.motenAv ? 1 : 0}" class="bokting">${txt(b.motenAv ? 'bok.motenpa' : 'bok.motenav')}</button>`;
  return `<button data-tinget="1" class="bokting">${txt('ting.knapp')}</button><div class="bokstod">${Object.entries(b.stod).map(([t, n]) => `<p><b>${txt('trakt.' + t)}</b> ${txt('stod.' + n)}</p>`).join('')}</div>${l.length || tips.length || tecken.length ? '' : `<p>${txt('bok.tom')}</p>`}${b.karta === undefined ? '' : `<p>${txt('bok.karta', {n:b.karta})}</p>`}${l.filter(u => u.steg < 3).map(rad).join('')}${tecken.map(q => `<div class="rad"><span><b>${u(q.slag, 'namn')}</b><small>${txt('bok.tecken')}</small></span><button data-dit="${q.i}">${txt('bok.visa')}</button></div>`).join('')}${tips.map(q => `<div class="rad"><span><b>${txt(q.tjuv ? 'bok.tjuv' : 'bok.tips')}</b><small>${txt('trakt.' + q.trakt)}</small></span><button data-dit="${q.i}">${txt('bok.visa')}</button></div>`).join('')}${l.some(u => u.steg === 3) ? `<h2 class="gjort">${txt('bok.gjort')}</h2>` + l.filter(u => u.steg === 3).map(rad).join('') : ''}${moten}`;
}
