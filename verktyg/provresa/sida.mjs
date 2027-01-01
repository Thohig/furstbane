// Provsidan för resan. Texterna står här, eftersom sidan aldrig läggs ut. Riktiga texter läggs i språktabellerna när skärmen är godkänd.
import * as R from '/motor/resa.ts'; import * as U from '/motor/utrustning.ts';
const $ = id => document.getElementById(id), T = window.Sprak.t, E0 = window.Engine, NYCKEL = 'provresa-1', vanta = ms => new Promise(r => setTimeout(r, ms));
const TRAKT = {kungariket:'Kungariket', bergariket:'Bergariket', dodsriket:'Dödsriket', skogsriket:'Skogsriket', oknen:'Öknen', snolandet:'Snölandet', trasket:'Träsket', ruinlandet:'Ruinlandet', kusten:'Kusten'}, FARA = ['', 'lugn', 'orolig', 'farlig', 'mycket farlig', 'dödlig'];
const SLAG = {ruin:'ruinen', lager:'lägret', gravplats:'graven', kista:'kistan', unik:'den sällsamma platsen'}, PLATS = {vapen:'Vapen', rustning:'Rustning', stovlar:'Stövlar', smycke:'Smycke', baner:'Banér', balte:'Bälte'};
const NEJ = {strid:'Striden måste avgöras först.', vag:'Dit finns ingen känd väg.', okand:'Det går inte.', guld:'Guldet räcker inte.', fullt:'Ryggsäcken är full.', namngiven:'Den säljer man inte.', het:'Ingen här vill röra stöldgods.', last:'Den är låst.', ledarskap:'Trupperna blir då för många att leda.', bod:'Boden är stängd.'};
const sl = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fraga = new URLSearchParams(location.search), fro = +fraga.get('fro') || 0; let s = null; try { s = !fro && JSON.parse(localStorage.getItem(NYCKEL)); } catch {} if (!s) s = R.nyResa(E0, sl(fro || Date.now() % 1e6), +fraga.get('rike') || 0);
const E = E0.skapaMotor(s.karta); /* vägens dagar räknas på det som är kvar av dagens marsch */ const KE = {...E, turerFor:(_, a, vag) => R.dagarFor(E, s, vag).map(d => d + 1)}; s.miljo = s.varld.miljo; let V = E.vis(s, 0), anim = null, hov = -1, upptagen = false, visar = null;
const arme = () => s.armies.find(a => a.owner === 0 && a.hero), hjalte = () => s.players[0].heroes[0], stad = () => s.cities.find(c => c.i === arme().i), trupp = (t, n) => T('trupp.' + t + '.n', {n}), sak = f => { const x = E.foremalText(f); return [window.Foremalvy.ord(x.namn), window.Foremalvy.ord(x.verkan)]; };
const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify(s)); } catch {} };
const m = window.m = window.Varldskarta.ny({ruta:$('mapw'), motor:() => KE, parti:() => s, lugn:false, pekare:matchMedia('(hover:hover)').matches, marg:() => ({l:0, r:0, t:0, b:0}), friyta:() => ({l:0, r:innerWidth, t:0, b:innerHeight}),
  hinder:() => [...document.querySelectorAll('.p:not([hidden])')].map(e => e.getBoundingClientRect()), reserv:t => saga([t]),
  lage:() => ({S:s, V, jag:0, motor:KE, arme:arme(), plan:!anim, val:arme().i, peka:anim ? -1 : hov, vag:!anim && hov >= 0 ? R.vagTill(E, s, hov) : null, anim})});
const saga = r => { $('logg').innerHTML = r.slice(-5).map(x => `<p>${x}</p>`).join(''); $('logg').hidden = !r.length; };
const text = h => ({hinder:'En vakt spärrar vägen.', trott:'Hjälten slår läger för natten.', framme:'', dag:`Dag ${h.dag}.`, strid:'', seger:'Seger!', avvarjt:'Ingen vann. Båda drog sig tillbaka.', nederlag:`Nederlag. Tre dagar senare samlas halva armén hemma.`,
  stad:h.typ === 'stad' ? `${h.ny ? 'Ny stad' : 'Framme i'}: ${s.cities[h.stad].name}.` : '', guld:h.typ === 'guld' ? `${h.n} guld i ${SLAG[h.slag]}.` : '', folk:h.typ === 'folk' ? `${trupp(h.t, h.n)} följer med.` : '', sak:h.typ === 'sak' ? `Hittade ${sak(h.f)[0]}.` : '', fullt:h.typ === 'fullt' ? `${sak(h.f)[0]} ligger kvar, ryggsäcken är full.` : ''})[h.typ] || '';
function panel() {
  const a = arme(), h = hjalte(), t = s.varld.trakter[s.varld.ruta[a.i]], p = U.packningFor(s, h);
  $('topp').innerHTML = `<span>Dag <b>${s.turn}</b></span><span>Guld <b>${Math.round(s.players[0].gold)}</b></span><span>Marsch <b>${Math.floor(s.resa.kvar)}</b></span><span>${TRAKT[t.namn]}, ${FARA[t.fara]}</span>`;
  $('hjalt').innerHTML = `<h2>${h.name}</h2><div>Nivå ${h.lvl}, leder ${Math.round(E.lead(a.units))} av ${E.cap(s, a)}</div>${a.units.map(u => `<div>${trupp(u.t, u.n)}</div>`).join('')}<h2 style="margin-top:10px">Utrustning</h2>${U.KROPP.map(k => p.pa[k] ? `<div class="rad"><span>${sak(p.pa[k].f)[0]}<small>${PLATS[k]}: ${sak(p.pa[k].f)[1]}</small></span><button data-av="${k}">Ta av</button></div>` : '').join('') || '<small>Inget på kroppen</small>'}<h2 style="margin-top:10px">Ryggsäck ${p.vaska.length}/12</h2>${p.vaska.map(x => `<div class="rad"><span>${sak(x.f)[0]}<small>${sak(x.f)[1]}${x.het ? ', stöldgods' : ''}</small></span><button data-pa="${x.id}">Ta på</button></div>`).join('')}`;
  const c = stad(); if (visar === 'strid') return; $('ruta').hidden = !c; if (!c) return; const b = R.boden(E, s);
  $('ruta').innerHTML = `<h2>${c.name}</h2>${c.can.map(t => { const k = R.kopMax(E, s, t); return `<div class="rad"><span>${T('trupp.' + t)}<small>${E.price(t)} guld, ${Math.floor(c.stock[t])} finns</small></span><span><button data-kop="${t}" ${k ? '' : 'disabled'}>1</button> <button data-alla="${t}" ${k ? '' : 'disabled'}>${k || 0}</button></span></div>`; }).join('')}<h2 style="margin-top:12px">Boden</h2>${b.varor.map(x => `<div class="rad"><span>${sak(x.f)[0]}<small>${sak(x.f)[1]}</small></span><button data-vara="${x.id}" ${s.players[0].gold >= U.kopPris(x) ? '' : 'disabled'}>${U.kopPris(x)}</button></div>`).join('')}${p.vaska.length ? `<h2 style="margin-top:12px">Sälj</h2>${p.vaska.map(x => `<div class="rad"><span>${sak(x.f)[0]}</span><button data-salj="${x.id}">${U.saljPris(x)}</button></div>`).join('')}` : ''}`;
}
/** spelar upp stegen, från läget före ordern */
async function gang(fore, steg) {
  if (!steg.length) return; const a = {...arme(), i:fore}, n = steg.length, armies = [...s.armies.filter(x => x.owner !== 0), a]; const V2 = V; let fran = fore;
  anim = {armies, cities:s.cities, steps:steg.map((to, k) => { const r = {a:a.id, from:fran, to, t0:k / n, t1:(k + 1) / n}; fran = to; return r; }), t:0, clash:[]};
  const t0 = performance.now(), tid = Math.min(2400, 240 * n); let k = -1; while (anim.t < 1) { anim.t = Math.min(1, (performance.now() - t0) / tid); const j = Math.min(n - 1, Math.floor(anim.t * n)); if (j !== k) { k = j; m.visa(steg[j]); } m.rita(); await new Promise(requestAnimationFrame); } V = V2; anim = null;
}
async function gor(order) {
  if (upptagen) return; upptagen = true; const fore = arme().i, r = order();
  try { if (!Array.isArray(r)) { saga([NEJ[r.fel] || 'Det går inte.']); return; }
    const g = r.find(x => x.typ === 'gick'); if (g) await gang(fore, g.steg); V = E.vis(s, 0); saga(r.map(text).filter(Boolean)); if (r.some(x => x.typ === 'nederlag')) m.till(arme().i); else m.visa(arme().i); m.rita(); if (s.resa.strid) strid(); else spara(); panel();
  } finally { upptagen = false; }
}
function strid() {
  const b = s.resa.strid, d = b.st.filter(x => x.side === 1), e = b.st.filter(x => x.side === 0); visar = 'strid'; $('ruta').hidden = false; $('dag').disabled = true;
  $('ruta').innerHTML = `<h2>Strid</h2><p>${e.map(x => trupp(x.t, x.n)).join(', ')}</p><p>mot</p><p>${d.map(x => trupp(x.t, x.n)).join(', ')}</p><button class="go" id="slass">Slåss</button><p><small>I provet avgör datorn striden.</small></p>`;
  $('slass').onclick = () => { E.autoBattle(s, b); visar = null; $('dag').disabled = false; gor(() => R.efterStrid(E, s)); };
}
const handel = f => { const fel = f(); saga(fel ? [NEJ[fel.fel || fel] || 'Det går inte.'] : []); if (!fel) { V = E.vis(s, 0); m.rita(); spara(); } panel(); };
document.addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d || upptagen || s.resa.strid) return; const a = arme(), t = s.varld.trakter[s.varld.ruta[a.i]].namn;
  if (d.kop) handel(() => R.kopTrupp(E, s, d.kop, 1)); else if (d.alla) handel(() => R.kopTrupp(E, s, d.alla, R.kopMax(E, s, d.alla))); else if (d.vara) handel(() => U.kopVara(s, a, +d.vara)); else if (d.salj) handel(() => U.saljSak(s, a, +d.salj, t)); else if (d.pa) handel(() => U.taPa(E, s, a, +d.pa)); else if (d.av) handel(() => U.taAv(E, s, a, d.av)); });
// ---- översikten: bara det som hjälten har sett. Trakternas namn skrivs ut när minst en tiondel är sedd
const MARK = {w:[38, 78, 104], m:[150, 142, 134], h:[128, 112, 74], f:[58, 84, 48], g:[132, 128, 62]}, TON = {o:[196, 130, 74], n:[214, 224, 236], a:[92, 82, 92], t:[84, 92, 52], h:[142, 98, 128], s:[40, 66, 38], r:[122, 138, 118], k:[176, 162, 120], p:[150, 146, 146], g:[96, 82, 84], b:[88, 74, 66], u:[92, 92, 100]};
function oversikt() {
  const c = $('over').querySelector('canvas'), K = 16, DX = K * .866 * 2, DY = K * 1.5, g = (c.width = (E.W + .5) * DX, c.height = (E.H - 1) * DY + 2 * K, c.getContext('2d')), sett = s.seen[0], mitt = i => [(i % E.W + .5 + ((i / E.W | 0) & 1) * .5) * DX, (i / E.W | 0) * DY + K];
  const hex = (i, farg) => { const [x, y] = mitt(i); g.fillStyle = farg; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + Math.sin(k * Math.PI / 3) * (K + .7), y + Math.cos(k * Math.PI / 3) * (K + .7)); g.fill(); }, prick = (i, r, farg) => { const [x, y] = mitt(i); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = farg; g.fill(); g.lineWidth = 3; g.strokeStyle = '#1c110b'; g.stroke(); };
  g.fillStyle = '#1a1118'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < E.N; i++) if (sett[i]) { const b = MARK[s.map[i]], t = s.map[i] !== 'w' && TON[s.miljo[i]], f = s.road[i] ? [188, 140, 88] : t ? b.map((v, k) => v * .4 + t[k] * .6) : b; hex(i, `rgb(${f.map(Math.round).join()})`); }
  g.textAlign = 'center'; s.varld.trakter.forEach((t, k) => { let n = 0, a = 0, x = 0, y = 0; for (let i = 0; i < E.N; i++) if (s.varld.ruta[i] === k) { a++; if (sett[i]) { const p = mitt(i); n++; x += p[0]; y += p[1]; } } if (n < a * .1) return; g.font = '600 52px "Grenze Gotisch",serif'; g.lineWidth = 9; g.strokeStyle = '#1c110bcc'; g.strokeText(TRAKT[t.namn], x / n, y / n); g.fillStyle = '#f6e7cb'; g.fillText(TRAKT[t.namn], x / n, y / n); });
  for (const p of s.sites) if (sett[p.i] && !p.done) prick(p.i, 8, '#f4efe2'); for (const q of s.cities) if (sett[q.i]) prick(q.i, q.cap ? 17 : 12, '#f4c542'); prick(arme().i, 16, '#d8322e');
  c.onclick = e => { const r = c.getBoundingClientRect(), k = Math.min(r.width / c.width, r.height / c.height), x = (e.clientX - r.left - (r.width - c.width * k) / 2) / k, y = (e.clientY - r.top - (r.height - c.height * k) / 2) / k; let b = -1, bd = 1e9; for (let i = 0; i < E.N; i++) if (sett[i]) { const p = mitt(i), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = i; } } if (b >= 0 && bd < 6 * K) { $('over').hidden = true; m.till(b); } };
}
$('bOver').onclick = () => { if (upptagen) return; $('over').hidden = false; oversikt(); $('overStang').focus(); }; $('overStang').onclick = () => { $('over').hidden = true; }; addEventListener('keydown', e => { if (e.key === 'Escape') $('over').hidden = true; });
$('dag').onclick = () => gor(() => R.nyDag(E, s));
const w = $('mapw'), ptr = new Map(); let rort = 0, nyp = 0;
w.addEventListener('pointerdown', e => { m.stanna(); w.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) rort = 0; });
w.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) { const h = m.ruta(e.clientX, e.clientY); if (h !== hov) { hov = h; m.rita(); } return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); rort += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (nyp) m.zooma(d / nyp, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); nyp = d; } else if (rort > 8) m.flytta(dx, dy); });
w.addEventListener('pointerup', e => { const med = ptr.delete(e.pointerId); nyp = 0; if (med && rort <= 8) { const i = m.ruta(e.clientX, e.clientY); if (i >= 0 && i !== arme().i) gor(() => R.ga(E, s, i)); } }); w.addEventListener('pointercancel', e => { ptr.delete(e.pointerId); nyp = 0; });
w.addEventListener('wheel', e => { e.preventDefault(); m.zooma(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX, e.clientY); }, {passive:false}); addEventListener('resize', () => { m.storlek(); m.rita(); });
window.prov = {get s() { return s; }, E, R, gor, arme, get upptagen() { return upptagen; }}; panel(); saga(['Peka på kartan för att gå. Dra för att se dig om.']); await m.oppna(s, 0, arme().i); m.till(arme().i, true); if (s.resa.strid) strid(); window.prov.klar = true;
