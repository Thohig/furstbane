// Provsidan för resan. Texterna står här, eftersom sidan aldrig läggs ut. Riktiga texter läggs i språktabellerna när skärmen är godkänd.
import * as R from '/delat/resa.ts'; import * as U from '/delat/utrustning.ts'; import { nySkarm } from '/prov/skarm.mjs'; import { bokHtml, nyttSamtal, SAMTAL } from '/prov/samtal.mjs'; import { anslut } from '/prov/natet.mjs'; import { somResparti } from '/delat/resklient.ts'; import { franOrd, tillOrd } from '/delat/resekod.ts';
const $ = id => document.getElementById(id), T = window.Sprak.t, E0 = window.Engine, NYCKEL = 'provresa-nyckel', KOD = 'provresa-kod', vanta = ms => new Promise(r => setTimeout(r, ms));
const TRAKT = {kungariket:'Kungariket', bergariket:'Bergariket', dodsriket:'Dödsriket', skogsriket:'Skogsriket', oknen:'Öknen', snolandet:'Snölandet', trasket:'Träsket', ruinlandet:'Ruinlandet', kusten:'Kusten'}, FARA = ['', 'lugn', 'orolig', 'farlig', 'mycket farlig', 'dödlig'];
const SLAG = {ruin:'ruinen', lager:'lägret', gravplats:'graven', kista:'kistan', unik:'den sällsamma platsen'}, PLATS = {vapen:'Vapen', rustning:'Rustning', stovlar:'Stövlar', smycke:'Smycke', baner:'Banér', balte:'Bälte'};
const NEJ = {strid:'Striden måste avgöras först.', vag:'Dit finns ingen känd väg.', okand:'Det går inte.', guld:'Guldet räcker inte.', fullt:'Ryggsäcken är full.', namngiven:'Den säljer man inte.', het:'Ingen här vill röra stöldgods.', last:'Den är låst.', ledarskap:'Trupperna blir då för många att leda.', bod:'Boden är stängd.', nat:'Ingen förbindelse med servern. Försöker igen.', fas:'Resan är inte öppen.', hamn:'Dit går ingen båt.', borta:'Resan finns inte kvar på servern.', gammal:'Resan är från en äldre version och går inte att fortsätta.', kod:'Ingen resa har den koden.', manga:'För många försök. Vänta en stund.', tagen:'Resan är öppen på en annan plats. Ladda om för att ta tillbaka den hit, eller använd resekoden.', stangt:'Servern sparar inga resor.', 'ladda-om':'Det finns en ny version. Ladda om sidan.'};
const fraga = new URLSearchParams(location.search); let s = {}, framme, uppe = false; const forsta = new Promise(r => { framme = r; });
// samma objekt hela tiden: kartan läser det och ser själv vad som har blivit känt
const tagIn = vy => { Object.assign(s, somResparti(vy)); s.miljo = s.varld.miljo; };
const lagra = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} }, hamta = k => { try { return localStorage.getItem(k); } catch { return null; } };
if (fraga.has('ny')) { lagra(NYCKEL, null); lagra(KOD, null); }
const nat = anslut({adress:`ws://${location.hostname}:${+location.port + 1000}/furstbane`, v:1, ver:E0.VER, nyckel:() => hamta(NYCKEL), sparaNyckel:(n, kod) => { lagra(NYCKEL, n); if (kod) lagra(KOD, kod); }, pa:{
  resa(m) { tagIn(m.vy); if (!uppe) return framme(); V = E.vis(s, 0); $('kodruta').hidden = true; if (m.nyckel) return location.reload(); panel(); m_rita(); }, nat(ok) { if (uppe) saga([NEJ.nat]); },
  ingen(kod) { if (kod === 'ny' || !uppe && (kod === 'borta' || kod === 'gammal')) return nat.sag({t:'resa-ny', rike:+fraga.get('rike') || 0}); $('kodfel').textContent = NEJ[kod] || kod; saga([NEJ[kod] || 'Det går inte.']); },
}}); await forsta; uppe = true; const m_rita = () => window.m?.rita();
const E = E0.skapaMotor(s.karta); /* vägens dagar räknas på det som är kvar av dagens marsch */ const KE = {...E, turerFor:(_, a, vag) => R.dagarFor(E, s, vag).map(d => d + 1)}; let V = E.vis(s, 0), anim = null, hov = -1, upptagen = false, visar = null;
const arme = () => s.armies.find(a => a.owner === 0 && a.hero), hjalte = () => s.players[0].heroes[0], stad = () => s.cities.find(c => c.i === arme().i), trupp = (t, n) => T('trupp.' + t + '.n', {n}), sak = f => { const x = E.foremalText(f); return [window.Foremalvy.ord(x.namn), window.Foremalvy.ord(x.verkan)]; };
/** under ett samtal är kartan fri bara ovanför rutan */ const samtalstopp = () => document.querySelector('#samtal:not([hidden]) .sruta')?.getBoundingClientRect().top ?? innerHeight;
const m = window.m = window.Varldskarta.ny({ruta:$('mapw'), motor:() => KE, parti:() => s, lugn:false, pekare:matchMedia('(hover:hover)').matches, marg:() => ({l:0, r:0, t:0, b:innerHeight - samtalstopp()}), friyta:() => ({l:0, r:innerWidth, t:0, b:samtalstopp()}),
  hinder:() => [...document.querySelectorAll(samtalstopp() < innerHeight ? '.sruta' : '.p:not([hidden])')].map(e => e.getBoundingClientRect()), reserv:t => saga([t]),
  lage:() => ({S:s, V, jag:0, motor:KE, trakt:s.varld.ruta, arme:arme(), plan:!anim, val:arme().i, peka:anim ? -1 : hov, vag:!anim && hov >= 0 ? R.vagTill(E, s, hov) : null, anim})});
const saga = r => { $('logg').innerHTML = r.slice(-5).map(x => `<p>${x}</p>`).join(''); $('logg').hidden = !r.length; };
const text = h => ({hinder:'En vakt spärrar vägen.', trott:'Hjälten slår läger för natten.', framme:'', dag:`Dag ${h.dag}.`, strid:'', seglade:`Båten kostade ${h.pris} guld och tog ${h.dagar} ${h.dagar === 1 ? 'dag' : 'dagar'}.`, seger:'Seger!', avvarjt:'Ingen vann. Båda drog sig tillbaka.', nederlag:`Nederlag. Tre dagar senare samlas halva armén hemma.`,
  stad:h.typ === 'stad' ? `${h.ny ? 'Ny stad' : 'Framme i'}: ${s.cities[h.stad].name}.` : '', guld:h.typ === 'guld' ? `${h.n} guld i ${SLAG[h.slag]}.` : '', folk:h.typ === 'folk' ? `${trupp(h.t, h.n)} följer med.` : '', sak:h.typ === 'sak' ? `Hittade ${sak(h.f)[0]}.` : '', fullt:h.typ === 'fullt' ? `${sak(h.f)[0]} ligger kvar, ryggsäcken är full.` : ''})[h.typ] || '';
function panel() {
  const a = arme(), h = hjalte(), t = s.varld.trakter[s.varld.ruta[a.i]], p = U.packningFor(s, h);
  $('topp').innerHTML = `<span>Dag <b>${s.turn}</b></span><span>Guld <b>${Math.round(s.players[0].gold)}</b></span><span>Marsch <b>${Math.floor(s.resa.kvar)}</b></span><span>${TRAKT[t.namn]}, ${FARA[t.fara]}</span>`;
  $('hjalt').innerHTML = `<h2>${h.name}</h2><div>Nivå ${h.lvl}, leder ${Math.round(E.lead(a.units))} av ${E.cap(s, a)}<br><small>${{latt:'Lätt armé: 1 mer i marsch', vanlig:'Vanlig marsch', full:'Full armé: 2 mindre i marsch'}[R.tyngd(E, s)]}</small></div>${a.units.map(u => `<div>${trupp(u.t, u.n)}</div>`).join('')}<button data-oppna="utrustning" style="margin-top:10px;width:100%">Utrustning och ryggsäck ${p.vaska.length}/12</button>`;
  const c = stad(), tal = s.bok.val.map(x => `<button data-tala="${x.id}" style="width:100%;margin-top:8px">${SAMTAL[x.id].namn}</button>`).join(''); if (visar === 'strid') return; $('ruta').hidden = !c && !tal; if (!c && !tal) { if (skarm.oppen) skarm.rita(); return; } $('ruta').innerHTML = (c ? `<h2>${c.name}</h2><button data-oppna="stad" class="go" style="width:100%">Gå in i staden</button>` : '') + tal; if (skarm.oppen) skarm.rita();
}
/** spelar upp stegen, från läget före ordern */
async function gang(fore, steg) {
  if (!steg.length) return; const a = {...arme(), i:fore}, n = steg.length, armies = [...s.armies.filter(x => x.owner !== 0), a]; const V2 = V; let fran = fore;
  anim = {armies, cities:s.cities, steps:steg.map((to, k) => { const r = {a:a.id, from:fran, to, t0:k / n, t1:(k + 1) / n}; fran = to; return r; }), t:0, clash:[]};
  const t0 = performance.now(), tid = Math.min(2400, 240 * n); let k = -1; while (anim.t < 1) { anim.t = Math.min(1, (performance.now() - t0) / tid); const j = Math.min(n - 1, Math.floor(anim.t * n)); if (j !== k) { k = j; m.visa(steg[j]); } m.rita(); await new Promise(requestAnimationFrame); } V = V2; anim = null;
}
/** skickar ordern och visar svaret */
async function gor(order) {
  if (upptagen) return; upptagen = true; const fore = arme().i;
  try { const r = await nat.order(order); if (r.t === 'resa-nej') { saga([NEJ[r.kod] || 'Det går inte.']); return; } tagIn(r.vy); await visaSvar(fore, r.h); } finally { upptagen = false; }
}
async function visaSvar(fore, r) {
  const g = r.find(x => x.typ === 'gick'); if (g) await gang(fore, g.steg); V = E.vis(s, 0); hov = -1; saga(r.map(text).filter(Boolean)); if (r.some(x => x.typ === 'nederlag' || x.typ === 'seglade')) m.till(arme().i); else m.visa(arme().i); m.rita(); panel(); if (s.resa.strid) { await samtal.visa(r.filter(x => x.typ === 'uppdrag' && x.steg !== 'framme')); strid(); } else samtal.visa(r);
}
// ---- striden i den riktiga stridsvyn. Ordern är datorns förslag tills du ändrar dem. Går bilderna inte att hämta avgör datorn
const FARG = [['#e0423a', '#8f1d22'], ['#3a8bf0', '#1f4f98'], ['#a066e6', '#5a2f93'], ['#19b39c', '#0c6358']], VILD = ['#b8ad9c', '#665d52'], VY = window.Stridsvy, laddad = VY.ladda().then(() => 1, () => 0);
let vy = null, order = {}, kast = null, kor = false, b = null, slutet = null; // b: striden så som den visas. slutet: svaret på den sista rundan
async function strid() {
  const h = hjalte(); b = s.resa.strid; slutet = null; visar = 'strid'; $('ruta').hidden = true; $('dag').disabled = true;
  const ok = await laddad && await VY.behov(b.st.map(x => x.t)).then(() => 1, () => 0); if (!ok) return avgor();
  await Promise.resolve(VY.miljo?.(window.Miljo.pa(s, b.i, E.W, E.H) || '')).catch(() => 0); $('falt').hidden = false; vy?.stopp();
  const hid = window.Stridshjalte?.finns(h.name, s.players[0].fac), h_ = hid ? {id:hid, rike:s.players[0].fac} : null;
  vy = window.fvy = VY.ny($('falt').querySelector('canvas'), b, {miljo:window.Miljo.pa(s, b.i, E.W, E.H) || '', farg:[FARG[s.players[0].fac], VILD], zoner:(w, hh) => [{x:0, y:hh - 76, w, h:76}], hjaltar:[h_, null]}); vy.start(); planera();
}
function planera() {
  const slut = !!b.done; kast = null; $('fauto').hidden = slut; $('fkor').textContent = slut ? 'Tillbaka till kartan' : 'Kör rundan'; $('fkor').disabled = false; vy.ui.planerar = !slut;
  if (slut) { const r = b.done === 'A' ? 'Seger' : b.done === 'D' ? 'Nederlag' : 'Ingen vann'; vy.slut(r, b.broke != null ? 'Moralen brast' : `Efter ${b.round} rundor`); $('fmsg').textContent = r + '.'; $('fmagi').innerHTML = ''; return; }
  order = E.aiBattle(b, 0); delete order.spell; Object.assign(vy.ui, {sida:0, vald:E.alive(b, 0)[0].id, order, satta:{}, magi:null}); magin(); $('fmsg').textContent = `Runda ${b.round + 1} av ${E.ROUNDS}. Peka på en egen trupp och sedan på en ruta eller en fiende.`;
}
function magin() { $('fmagi').innerHTML = E.spellsOf(s.players[0].fac).filter(k => E.canCast(b, 0, k)).map(k => `<button data-magi="${k}" aria-pressed="${kast === k || order.spell?.s === k}">${T('magi.' + k)} ${E.SPELL[k].cost}</button>`).join(''); }
$('fmagi').onclick = e => { const k = e.target.closest('button')?.dataset.magi; if (!k || kor) return; const bort = kast === k || order.spell?.s === k; kast = null; delete order.spell; if (!bort) if (E.SPELL[k].on.startsWith('alla')) order.spell = {s:k}; else kast = k; vy.ui.magi = kast; magin(); $('fmsg').textContent = kast ? `Peka på en ${E.SPELL[k].on === 'vän' ? 'egen trupp' : 'fiende'}.` : bort ? 'Ingen magi den här rundan.' : T('magi.' + k) + ' kastas när rundan körs.'; };
const taRunda = ny => { for (const x of ny.st) { const g = b.st.find(q => q.id === x.id); if (g) Object.assign(g, x); else b.st.push(x); } Object.assign(b, {...ny, st:b.st}); };
$('fkor').onclick = async () => { if (kor) return; if (b.done) return klarStrid(); kor = true; $('fkor').disabled = true; vy.ui.planerar = false; $('fmagi').innerHTML = '';
  const {spell, ...ord} = order, r = await nat.order({o:'runda', ord, ...(spell ? {magi:spell} : null)}); if (r.t === 'resa-nej') { kor = false; planera(); $('fmsg').textContent = NEJ[r.kod] || 'Det går inte.'; return; }
  taRunda(r.strid); if (r.strid.done) slutet = r; else { tagIn(r.vy); s.resa.strid = b; } await vy.spela(r.runda, {tempo:1}); kor = false; planera(); };
async function avgor() { if (kor) return; kor = true; const r = await nat.order({o:'avgor'}); kor = false; if (r.t === 'resa-nej') { saga([NEJ[r.kod] || 'Det går inte.']); $('fmsg').textContent = NEJ[r.kod] || ''; return; } slutet = r; klarStrid(); }
$('fauto').onclick = avgor;
function klarStrid() { const r = slutet, fore = arme().i; vy?.stopp(); vy = null; $('falt').hidden = true; visar = null; $('dag').disabled = false; slutet = null; tagIn(r.vy); visaSvar(fore, r.h); }
{ const c = $('falt').querySelector('canvas'); c.onmousemove = e => { if (vy) vy.ui.hover = vy.ruta(e.clientX, e.clientY); }; c.onmouseleave = () => { if (vy) vy.ui.hover = -1; };
  c.onclick = e => { if (!vy || kor || b.done) return; const i = vy.ruta(e.clientX, e.clientY), u = vy.ui; if (i < 0) return; const q = b.st.find(x => x.n > 0 && x.pos === i);
    if (kast) { if (!q || (E.SPELL[kast].on === 'vän') !== (q.side === 0)) return; order.spell = {s:kast, t:q.id}; kast = null; u.magi = null; magin(); $('fmsg').textContent = T('magi.' + order.spell.s) + ' kastas när rundan körs.'; return; }
    if (q && q.side === 0) { if (u.vald === q.id) { order[q.id] = {to:q.pos}; u.satta[q.id] = 1; } u.vald = q.id; } else if (u.vald != null && !b.obs.includes(i)) { order[u.vald] = q ? {target:q.id} : {to:i}; u.satta[u.vald] = 1; } }; }
const handel = async o => { if (upptagen) return; upptagen = true; try { const r = await nat.order(o), fel = r.t === 'resa-nej' ? NEJ[r.kod] || 'Det går inte.' : ''; skarm.svar = fel; saga(fel ? [fel] : []); if (!fel) { tagIn(r.vy); V = E.vis(s, 0); m.rita(); } } finally { upptagen = false; } panel(); if (skarm.oppen) skarm.rita(); };
document.addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d || upptagen || s.resa.strid) return; const a = arme(), slag = (o, slag, n) => handel({o, slag, n});
  if (d.tala) return samtal.tala(d.tala); if (d.dit) { $('bok').hidden = true; return m.till(+d.dit); } if (d.oppna) return skarm.oppna(d.oppna); if (d.las) return handel({o:'las', id:+d.las, pa:d.pa === '1'}); if (d.slang) return handel({o:'slang', id:+d.slang}); if (d.bat) { skarm.stang(); gor({o:'segla', stad:+d.bat}); }
  else if (d.lamna) slag('lamna', d.lamna, a.units.find(u => u.t === d.lamna).n); else if (d.hamta) slag('hamta', d.hamta, Math.min(s.resa.kvarter[s.cities.indexOf(stad())].find(x => x.t === d.hamta).n, E.canAdd(s, a, d.hamta))); else if (d.kop) slag('kop', d.kop, 1); else if (d.alla) slag('kop', d.alla, R.kopMax(E, s, d.alla));
  else if (d.vara) handel({o:'vara', id:+d.vara}); else if (d.salj) handel({o:'salj', id:+d.salj}); else if (d.pa) handel({o:'pa', id:+d.pa}); else if (d.av) handel({o:'av', plats:d.av}); });
const samtal = nyttSamtal({m, arme, get s() { return s; }, gor}); $('bBok').onclick = () => { $('bokin').innerHTML = bokHtml(s.bok); $('bok').hidden = false; $('bokStang').focus(); }; $('bokStang').onclick = () => { $('bok').hidden = true; $('bBok').focus(); };
// ---- resekoden
$('bKod').onclick = () => { const k = hamta(KOD); $('kodnu').textContent = k ? tillOrd(k, 'sv') : 'Koden visades när resan började, på den enhet där den skapades.'; $('kodfel').textContent = ''; $('kodin').value = ''; $('kodruta').hidden = false; $('kodin').focus(); };
$('kodstang').onclick = () => { $('kodruta').hidden = true; $('bKod').focus(); };
$('kodform').onsubmit = e => { e.preventDefault(); const k = franOrd($('kodin').value); if (!k) { $('kodfel').textContent = 'Koden är fyra ord, till exempel korp-silver-bro-vinter.'; return; } nat.sag({t:'resa-kod', kod:k}); lagra(KOD, k); };
// ---- översikten: bara det som hjälten har sett. Trakternas namn skrivs ut när minst en tiondel är sedd
const MARK = {w:[38, 78, 104], m:[150, 142, 134], h:[128, 112, 74], f:[58, 84, 48], g:[132, 128, 62]}, TON = {o:[196, 130, 74], n:[214, 224, 236], a:[92, 82, 92], t:[84, 92, 52], h:[142, 98, 128], s:[40, 66, 38], r:[122, 138, 118], k:[176, 162, 120], p:[150, 146, 146], g:[96, 82, 84], b:[88, 74, 66], u:[92, 92, 100]};
function oversikt() {
  const c = $('over').querySelector('canvas'), K = 16, DX = K * .866 * 2, DY = K * 1.5, g = (c.width = (E.W + .5) * DX, c.height = (E.H - 1) * DY + 2 * K, c.getContext('2d')), sett = s.seen[0], mitt = i => [(i % E.W + .5 + ((i / E.W | 0) & 1) * .5) * DX, (i / E.W | 0) * DY + K];
  const hex = (i, farg) => { const [x, y] = mitt(i); g.fillStyle = farg; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + Math.sin(k * Math.PI / 3) * (K + .7), y + Math.cos(k * Math.PI / 3) * (K + .7)); g.fill(); }, prick = (i, r, farg) => { const [x, y] = mitt(i); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = farg; g.fill(); g.lineWidth = 3; g.strokeStyle = '#1c110b'; g.stroke(); };
  g.fillStyle = '#1a1118'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < E.N; i++) if (sett[i]) { const b = MARK[s.map[i]], t = s.map[i] !== 'w' && TON[s.miljo[i]], f = s.road[i] ? [188, 140, 88] : t ? b.map((v, k) => v * .4 + t[k] * .6) : b; hex(i, `rgb(${f.map(Math.round).join()})`); }
  g.textAlign = 'center'; s.varld.trakter.forEach((t, k) => { let n = 0, a = 0, x = 0, y = 0; for (let i = 0; i < E.N; i++) if (s.varld.ruta[i] === k) { a++; if (sett[i]) { const p = mitt(i); n++; x += p[0]; y += p[1]; } } if (n < a * .1) return; g.font = '600 52px "Grenze Gotisch",serif'; g.lineWidth = 9; g.strokeStyle = '#1c110bcc'; g.strokeText(TRAKT[t.namn], x / n, y / n); g.fillStyle = '#f6e7cb'; g.fillText(TRAKT[t.namn], x / n, y / n); });
  for (const p of s.sites) if (sett[p.i] && !p.done) prick(p.i, 8, '#f4efe2'); s.cities.forEach((q, k) => { if (!sett[q.i]) return; if (s.varld.hamn.includes(k)) prick(q.i, q.cap ? 23 : 18, '#6fb6dc'); prick(q.i, q.cap ? 17 : 12, '#f4c542'); }); prick(arme().i, 16, '#d8322e');
  c.onclick = e => { const r = c.getBoundingClientRect(), k = Math.min(r.width / c.width, r.height / c.height), x = (e.clientX - r.left - (r.width - c.width * k) / 2) / k, y = (e.clientY - r.top - (r.height - c.height * k) / 2) / k; let b = -1, bd = 1e9; for (let i = 0; i < E.N; i++) if (sett[i]) { const p = mitt(i), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = i; } } if (b >= 0 && bd < 6 * K) { $('over').hidden = true; m.till(b); } };
}
$('bOver').onclick = () => { if (upptagen) return; $('over').hidden = false; oversikt(); $('overStang').focus(); }; $('overStang').onclick = () => { $('over').hidden = true; }; addEventListener('keydown', e => { if (e.key === 'Escape') { $('over').hidden = true; $('bok').hidden = true; $('kodruta').hidden = true; skarm.stang(); } });
$('dag').onclick = () => gor({o:'dag'});
const w = $('mapw'), ptr = new Map(); let rort = 0, nyp = 0;
w.addEventListener('pointerdown', e => { m.stanna(); w.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) rort = 0; });
w.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) { const h = m.ruta(e.clientX, e.clientY); if (h !== hov) { hov = h; m.rita(); } return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); rort += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (nyp) m.zooma(d / nyp, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); nyp = d; } else if (rort > 8) m.flytta(dx, dy); });
w.addEventListener('pointerup', e => { const med = ptr.delete(e.pointerId); nyp = 0; if (med && rort <= 8) { const i = m.ruta(e.clientX, e.clientY); if (i >= 0 && i !== arme().i) gor({o:'ga', i}); } }); w.addEventListener('pointercancel', e => { ptr.delete(e.pointerId); nyp = 0; });
w.addEventListener('wheel', e => { e.preventDefault(); m.zooma(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX, e.clientY); }, {passive:false}); addEventListener('resize', () => { vy?.storlek(); m.storlek(); m.rita(); });
const skarm = nySkarm({E, R, U, sak, trupp, T, PLATS, get s() { return s; }, arme, hjalte, stad, handel});
window.prov = {skarm, samtal, nat, get V() { return V; }, get s() { return s; }, E, R, gor, arme, get upptagen() { return upptagen; }}; panel(); saga(['Peka på kartan för att gå. Dra för att se dig om.']); await m.oppna(s, 0, arme().i); m.till(arme().i, true); if (s.resa.strid) strid(); window.prov.klar = true;
// uppdraget i hemstaden börjar redan när resan skapas
if (s.turn === 1 && !s.resa.segrar && arme().i === s.cities.find(c => c.cap && c.i === arme().i)?.i) samtal.visa(s.bok.uppdrag.filter(u => u.steg === 1 && !u.n || u.steg === 2 && !u.av).map(u => ({typ:'uppdrag', id:u.id, steg:'nytt'})));
