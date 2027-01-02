// Den tomma tronen: resan, kartan och striden. Servern bestämmer allt, sidan visar det. Körs av aventyr.html, och lokalt genom verktyg/provresa/server.mjs.
import { ganger } from './delat/foljeslagare.js'; import { nej, txt } from './ord.js'; import { nyttTing } from './ting.js'; import { nyTaverna } from './taverna.js'; import { nyttTavljud } from './tavljud.js'; import './foremal.js'; import { nyaRoster } from './rost.js'; import { RESPROTOKOLL } from './delat/resprotokoll.js';
import { medVarelser } from './delat/varelser.js'; import { medForemal } from './delat/nyaforemal.js'; import * as R from './delat/resa.js'; import * as U from './delat/utrustning.js'; import { nySkarm } from './skarm.js'; import { ritaKarta } from './karta.js'; import { bokHtml, nyttSamtal } from './samtal.js'; import { anslut } from './natet.js'; import { somResparti } from './delat/resklient.js'; import { franOrd, tillOrd } from './delat/resekod.js';
const $ = id => document.getElementById(id), T = window.Sprak.t, E0 = medForemal(medVarelser(window.Engine)), NYCKEL = 'tomma-tronen-nyckel', KOD = 'tomma-tronen-kod', ORD = 'tomma-tronen-ord', vanta = ms => new Promise(r => setTimeout(r, ms));
const TRAKT = new Proxy({}, {get:(_, n) => txt('trakt.' + String(n))}), PLATS = new Proxy({}, {get:(_, n) => txt('plats.' + String(n))});
const fraga = new URLSearchParams(location.search); let s = {}, framme, uppe = false; const forsta = new Promise(r => { framme = r; });
// samma objekt hela tiden: kartan läser det och ser själv vad som har blivit känt
const tagIn = vy => { Object.assign(s, somResparti(vy)); s.miljo = s.varld.miljo; s.marken = s.bok.marken; };
const lagra = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} }, hamta = k => { try { return localStorage.getItem(k); } catch { return null; } };
if (fraga.has('ny')) { lagra(NYCKEL, null); lagra(KOD, null); }
const nat = anslut({adress:document.querySelector('meta[name=furstbane-server]').content, v:RESPROTOKOLL, ordet:() => hamta(ORD), ver:E0.VER, nyckel:() => hamta(NYCKEL), sparaNyckel:(n, kod) => { lagra(NYCKEL, n); if (kod) lagra(KOD, kod); }, pa:{
  resa(m) { tagIn(m.vy); $('dorr').hidden = true; if (!uppe) return framme(); V = E.vis(s, 0); $('kodruta').hidden = true; if (m.nyckel) return location.reload(); panel(); m_rita(); }, nat() { if (uppe) saga([nej('nat')]); else $('dorrfel').textContent = nej('nat'); }, last(fel) { $('dorr').hidden = false; $('dorrform').hidden = false; $('dorrfel').textContent = fel ? txt('dorr.fel') : ''; $('ordin').focus(); },
  manga() { $('dorr').hidden = false; $('dorrfel').textContent = nej('manga'); },
  ingen(kod) { if (kod === 'ny' || !uppe && (kod === 'borta' || kod === 'gammal')) return nat.sag({t:'resa-ny', rike:+fraga.get('rike') || 0}); $('kodfel').textContent = nej(kod); if (uppe) saga([nej(kod)]); else { $('dorr').hidden = false; $('dorrform').hidden = true; $('dorrfel').textContent = nej(kod); } },
}});
$('dorrform').onsubmit = e => { e.preventDefault(); const o = $('ordin').value.trim(); if (!o) return; lagra(ORD, o); nat.las(o); };
await forsta; uppe = true; const m_rita = () => window.m?.rita();
const E = E0.skapaMotor(s.karta); /* vägens dagar räknas på det som är kvar av dagens marsch */ const KE = {...E, turerFor:(_, a, vag) => R.dagarFor(E, s, vag).map(d => d + 1)}; let V = E.vis(s, 0), anim = null, hov = -1, upptagen = false, visar = null;
const arme = () => s.armies.find(a => a.owner === 0 && a.hero), hjalte = () => s.players[0].heroes[0], stad = () => s.cities.find(c => c.i === arme().i), trupp = (t, n) => T('trupp.' + t + '.n', {n}), sak = f => { const x = E.foremalText(f); return [window.Foremalvy.ord(x.namn), window.Foremalvy.ord(x.verkan)]; };
/** under ett samtal är kartan fri bara ovanför rutan */ const samtalstopp = () => document.querySelector('#samtal:not([hidden]) .sruta')?.getBoundingClientRect().top ?? innerHeight;
const m = window.m = window.Varldskarta.ny({ruta:$('mapw'), motor:() => KE, parti:() => s, lugn:false, pekare:matchMedia('(hover:hover)').matches, marg:() => ({l:0, r:0, t:0, b:innerHeight - samtalstopp()}), friyta:() => ({l:0, r:innerWidth, t:0, b:samtalstopp()}),
  hinder:() => [...document.querySelectorAll(samtalstopp() < innerHeight ? '.sruta' : '.p:not([hidden])')].map(e => e.getBoundingClientRect()), reserv:t => saga([t]),
  lage:() => ({S:s, V, jag:0, motor:KE, trakt:s.varld.ruta, arme:arme(), plan:!anim, val:arme().i, peka:anim ? -1 : hov, vag:!anim && hov >= 0 ? R.vagTill(E, s, hov) : null, anim})});
/** händelserna tonar bort efter en stund, så att kartan blir fri */
let tystnar = 0, truppUppe = false;
const saga = r => { $('logg').innerHTML = r.slice(-5).map(x => `<p>${x}</p>`).join(''); $('logg').hidden = !r.length; $('logg').classList.remove('borta'); clearTimeout(tystnar); tystnar = setTimeout(() => $('logg').classList.add('borta'), 12000); };
const SAGT = {rykte:h => ({trakt:TRAKT[h.trakt]}), baner:h => ({trakt:TRAKT[h.trakt]}), rivalrost:h => ({trakt:TRAKT[h.trakt]}), rostbyte:h => ({trakt:TRAKT[h.trakt]}), rivalting:h => ({dag:h.dag}), tinginstallt:() => ({}), dag:h => ({dag:h.dag}), hinder:() => ({}), trott:() => ({}), seger:() => ({}), avvarjt:() => ({}), nederlag:() => ({}), seglade:h => ({pris:h.pris, dagar:h.dagar}), stad:h => ({stad:s.cities[h.stad].name}), guld:h => ({n:h.n, slag:txt('slag.' + h.slag)}), folk:h => ({trupp:trupp(h.t, h.n)}), sak:h => ({sak:sak(h.f)[0]}), fullt:h => ({sak:sak(h.f)[0]}), fogat:h => ({sak:sak(h.f)[0]}), forbannad:h => ({sak:sak(h.f)[0], vad:txt('forb.' + h.f)}), timglas:() => ({}), flojt:() => ({}), djur:() => ({}), rok:() => ({}), klattrat:() => ({}), bakhall:h => ({vem:txt('bakhall.' + h.vem)}), skyddad:() => ({})};
const text = h => SAGT[h.typ] ? txt('h.' + (h.typ === 'stad' && h.ny ? 'nystad' : h.typ), SAGT[h.typ](h)) : '';
/** de som reser med, och i en stad den som väntar där */
function foljet() {
  const nr = s.cities.indexOf(stad()); return (s.sallskap || []).filter(f => f.med || f.stad === nr).map(f => `<div class="foljer"><canvas data-por="${f.vem}"></canvas><div><b>${f.vem[0].toUpperCase() + f.vem.slice(1)}</b><small>${txt('folj.lit.' + f.ord)}</small><small class="hjalp">${txt('folj.' + f.vem + '.hjalp')}</small></div>${nr >= 0 ? `<button data-folj="${f.vem}" data-med="${f.med ? '' : 1}">${txt(f.med ? 'folj.lamna' : 'folj.tamed')}</button>` : ''}</div>`).join('');
}
$('hjalt').addEventListener('click', e => { const q = e.target.closest('[data-folj]'); if (q) gor({o:'folj', vem:q.dataset.folj, med:!!q.dataset.med}); });
function panel() {
  const a = arme(), h = hjalte(), t = s.varld.trakter[s.varld.ruta[a.i]], p = U.packningFor(s, h);
  $('topp').innerHTML = `<span>${txt('topp.dag')} <b>${s.turn}</b></span><span>${txt('topp.guld')} <b>${Math.round(s.players[0].gold)}</b></span><span>${txt('topp.marsch')} <b>${Math.floor(s.resa.kvar)}</b></span><span class="trakt">${txt('topp.trakt', {trakt:TRAKT[t.namn], fara:txt('fara.' + t.fara)})}</span>${s.bok.ting.rival.ting !== null ? `<button data-tinget="1">${txt('ting.dagar', {n:Math.max(0, s.bok.ting.rival.ting - s.turn)})}</button>` : ''}`;
  $('hjalt').innerHTML = `<details${truppUppe ? ' open' : ''}><summary><h2>${h.name}</h2></summary><div class="mer"><div>${txt('hjalte.niva', {n:h.lvl, leder:Math.round(E.lead(a.units)), tak:E.cap(s, a)})}<br><small>${txt('tyngd.' + R.tyngd(E, s))}</small></div>${a.units.map(u => `<div>${trupp(u.t, u.n)}</div>`).join('')}</div></details>${foljet()}<button data-oppna="utrustning">${txt('knapp.utrustning', {n:p.vaska.length})}</button>`;
  $('hjalt').firstChild.ontoggle = e => { truppUppe = e.target.open; };
  for (const c of $('hjalt').querySelectorAll('[data-por]')) window.Stridshjalte.portratt(c, c.dataset.por, 1, 'vila', Math.min(3, devicePixelRatio || 1));
  const c = stad(), tal = s.bok.val.map(x => `<button data-tala="${x.id}" style="width:100%;margin-top:8px">${txt(`u.${x.id}.namn`)}</button>`).join(''); if (visar === 'strid') return; $('ruta').hidden = !c && !tal; if (!c && !tal) { if (skarm.oppen) skarm.rita(); return; } $('ruta').innerHTML = (c ? `<h2>${c.name}</h2><button data-oppna="stad" class="go" style="width:100%">${txt('knapp.stad')}</button>` : '') + tal; if (skarm.oppen) skarm.rita();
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
  try { const r = await nat.order(order); if (r.t === 'resa-nej') { saga([nej(r.kod)]); return; } tagIn(r.vy); await visaSvar(fore, r.h); } finally { upptagen = false; }
}
async function visaSvar(fore, r) {
  const g = r.find(x => x.typ === 'gick'); if (g) await gang(fore, g.steg); V = E.vis(s, 0); hov = -1; saga(r.map(text).filter(Boolean)); if (r.some(x => x.typ === 'nederlag' || x.typ === 'seglade')) m.till(arme().i); else m.visa(arme().i); m.rita(); panel(); if (s.resa.strid) { await samtal.visa(r.filter(x => x.typ === 'uppdrag' && x.steg !== 'framme')); strid(); } else samtal.visa(r).then(() => ting.visa(r)); /* väntar inte: ett svar i dialogen är en ny order */
}
// ---- striden i den riktiga stridsvyn. Ordern är datorns förslag tills du ändrar dem. Går bilderna inte att hämta avgör datorn
const FARG = [['#e0423a', '#8f1d22'], ['#3a8bf0', '#1f4f98'], ['#a066e6', '#5a2f93'], ['#19b39c', '#0c6358']], VILD = ['#b8ad9c', '#665d52'], VY = window.Stridsvy, laddad = VY.ladda().then(() => 1, () => 0);
/* autostrid: rundorna spelas en efter en tills striden är slut eller spelaren tar över. hopp: resten avgörs direkt */ let auto = false, hopp = false, tempo = hamta('baner-relik-3-tempo') === '2' ? 2 : 1; let flyttar = null, skyddar = false; /* Tyra: 0 när truppen ska väljas, sedan truppens id. skyddar: Ragna väntar på vilken trupp */ let vy = null, order = {}, kast = null, kor = false, b = null, slutet = null; // b: striden så som den visas. slutet: svaret på den sista rundan
async function strid() {
  const h = hjalte(); b = s.resa.strid; slutet = null; auto = hopp = false; visar = 'strid'; $('ruta').hidden = true; $('dag').disabled = true;
  const ok = await laddad && await VY.behov(b.st.map(x => x.t)).then(() => 1, () => 0); if (!ok) return avgor();
  await Promise.resolve(VY.miljo?.(window.Miljo.pa(s, b.i, E.W, E.H) || '')).catch(() => 0); $('falt').hidden = false; vy?.stopp();
  const hid = window.Stridshjalte?.finns(h.name, s.players[0].fac), h_ = hid ? {id:hid, rike:s.players[0].fac} : null;
  vy = window.fvy = VY.ny($('falt').querySelector('canvas'), b, {miljo:window.Miljo.pa(s, b.i, E.W, E.H) || '', farg:[FARG[s.players[0].fac], VILD], zoner:(w, hh) => [{x:0, y:hh - 76, w, h:76}], hjaltar:[h_, null]}); vy.start(); planera();
}
function planera() {
  const slut = !!b.done; kast = null; flyttar = null; skyddar = false; ber = null; if (slut) auto = false; autoknappar(); $('fkor').textContent = txt(slut ? 'knapp.tillbaka' : 'knapp.runda'); $('fkor').disabled = false; vy.ui.planerar = !slut && !auto;
  if (slut) { const r = txt(b.done === 'A' ? 'strid.seger' : b.done === 'D' ? 'strid.nederlag' : 'strid.ingen'); vy.slut(r, b.broke != null ? txt('strid.brast') : txt('strid.efter', {n:b.round})); $('fmsg').textContent = r + '.'; $('fmagi').innerHTML = ''; return; }
  order = E.aiBattle(b, 0); delete order.spell; Object.assign(vy.ui, {sida:0, vald:E.alive(b, 0)[0].id, order, satta:{}, magi:null}); if (auto) { $('fmagi').innerHTML = ''; $('fmsg').textContent = txt('strid.auto'); return; } magin(); $('fmsg').textContent = txt('strid.plan', {n:b.round + 1, av:E.ROUNDS});
}
function autoknappar() { const slut = !!b.done; $('fkor').hidden = auto; $('fse').hidden = $('fauto').hidden = slut; $('fse').textContent = txt(auto ? 'knapp.taover' : 'knapp.autostrid'); $('fse').setAttribute('aria-pressed', auto); $('fauto').textContent = txt(auto ? 'knapp.slutet' : 'knapp.auto'); $('ftempo').hidden = !auto; $('ftempo').textContent = tempo + '×'; $('ftempo').setAttribute('aria-label', txt('knapp.tempo') + ' ' + tempo + '×'); }
/** det som pekas ut när en följeslagare ska hjälpa. direkt: inget */
const PEKAR = {faelan:'egen', selma:'fiende', hilma:'fiende', osric:'direkt', isolde:'direkt', grim:'ruta', saga:'direkt'}; let ber = null;
const kanBe = f => hjalper(f) && (f !== 'selma' || !b.round) && (f !== 'isolde' || b.st.some(x => x.side === 0 && x.n <= 0));
const hjalper = f => { const q = s.sallskap?.find(x => x.vem === f && x.med); return !!q && (s.resa.hjalpt || []).filter(x => x === f).length < ganger(f, !!q.saker?.pa.vapen); }, hjalpknapp = (f, pa) => `<button class="fhjalp" data-hjalp="${f}" aria-pressed="${pa}"><canvas data-por="${f}"></canvas>${txt('strid.' + f)}</button>`;
function magin() { $('fmagi').innerHTML = (hjalper('tyra') && !b.round ? hjalpknapp('tyra', flyttar !== null) : '') + (hjalper('ragna') ? hjalpknapp('ragna', skyddar) : '') + Object.keys(PEKAR).filter(kanBe).map(f => hjalpknapp(f, ber === f)).join('') + E.spellsOf(s.players[0].fac).filter(k => E.canCast(b, 0, k)).map(k => `<button data-magi="${k}" aria-pressed="${kast === k || order.spell?.s === k}">${T('magi.' + k)} ${E.SPELL[k].cost}</button>`).join(''); for (const c of $('fmagi').querySelectorAll('[data-por]')) window.Stridshjalte.portratt(c, c.dataset.por, 1, 'vila', Math.min(3, devicePixelRatio || 1)); }
$('fmagi').onclick = e => { const f = e.target.closest('button')?.dataset.hjalp; if (f && !kor && PEKAR[f]) { const pa = ber !== f; kast = flyttar = null; skyddar = false; vy.ui.magi = null; if (PEKAR[f] === 'direkt') return folj({o:'hjalp', vem:f}, f); ber = pa ? f : null; magin(); $('fmsg').textContent = pa ? txt(`strid.${f}.vem`) : txt('strid.plan', {n:b.round + 1, av:E.ROUNDS}); return; } if (f && !kor) { ber = null; const pa = f === 'tyra' ? flyttar === null : !skyddar; flyttar = f === 'tyra' && pa ? 0 : null; skyddar = f === 'ragna' && pa; kast = null; vy.ui.magi = null; magin(); $('fmsg').textContent = f === 'tyra' && flyttar !== null ? txt('strid.tyra.vem') : skyddar ? txt('strid.ragna.vem') : txt('strid.plan', {n:b.round + 1, av:E.ROUNDS}); return; } const k = e.target.closest('button')?.dataset.magi; if (!k || kor) return; flyttar = null; skyddar = false; ber = null; const bort = kast === k || order.spell?.s === k; kast = null; delete order.spell; if (!bort) if (E.SPELL[k].on.startsWith('alla')) order.spell = {s:k}; else kast = k; vy.ui.magi = kast; magin(); $('fmsg').textContent = kast ? txt(E.SPELL[k].on === 'vän' ? 'strid.pekaegen' : 'strid.pekafiende') : bort ? txt('strid.ingenmagi') : txt('strid.kastas', {magi:T('magi.' + k)}); };
const taRunda = ny => { for (const x of ny.st) { const g = b.st.find(q => q.id === x.id); if (g) Object.assign(g, x); else b.st.push(x); } Object.assign(b, {...ny, st:b.st}); };
$('fkor').onclick = () => { if (kor || auto) return; if (b.done) return klarStrid(); rundan(); };
$('ftempo').onclick = () => { tempo = 3 - tempo; lagra('baner-relik-3-tempo', String(tempo)); vy?.tempo(tempo); autoknappar(); };
$('fse').onclick = async () => { if (b.done) return; if (auto) { auto = false; autoknappar(); $('fmsg').textContent = txt('strid.taover'); return; } if (kor) return; auto = true; hopp = false; autoknappar(); $('fmsg').textContent = txt('strid.auto');
  const v = vy; while (auto && !b.done && vy === v) if (!await rundan()) { auto = false; autoknappar(); return; } if (hopp && vy === v) { auto = false; if (b.done) klarStrid(); else avgor(); } };
/** spelar en runda. Svarar om den gick att köra */
async function rundan() { kor = true; $('fkor').disabled = true; vy.ui.planerar = false; $('fmagi').innerHTML = '';
  const {spell, ...ord} = order, r = await nat.order({o:'runda', ord, ...(spell ? {magi:spell} : null)}); if (r.t === 'resa-nej') { kor = false; planera(); $('fmsg').textContent = nej(r.kod); return false; }
  taRunda(r.strid); if (r.strid.done) slutet = r; else { tagIn(r.vy); s.resa.strid = b; } const spelas = vy.spela(r.runda, {tempo}); if (hopp) vy.hoppa(); await spelas; kor = false; if (hopp) return true; planera(); if (r.runda.some(e => e.k === 'heal' && e.id === e.tid && b.st.find(x => x.id === e.tid)?.t === 'benvakt')) $('fmsg').textContent = txt('reser'); return true; }
async function folj(order, vem) { kor = true; if (vem === 'saga') await VY.behov(['varg']).catch(() => 0); const r = await nat.order(order); kor = false; if (r.t === 'resa-nej') { $('fmsg').textContent = nej(r.kod); return; } taRunda(r.strid); tagIn(r.vy); s.resa.strid = b; vy.synk(); planera(); $('fmsg').textContent = txt('strid.' + vem + '.klart'); }
async function avgor() { if (kor) return; kor = true; const r = await nat.order({o:'avgor'}); kor = false; if (r.t === 'resa-nej') { saga([nej(r.kod)]); $('fmsg').textContent = nej(r.kod); return; } slutet = r; klarStrid(); }
$('fauto').onclick = () => { if (!auto) return avgor(); hopp = true; auto = false; vy.hoppa(); };
function klarStrid() { const r = slutet, fore = arme().i; vy?.stopp(); vy = null; $('falt').hidden = true; visar = null; $('dag').disabled = false; slutet = null; tagIn(r.vy); visaSvar(fore, r.h); }
{ const c = $('falt').querySelector('canvas'); c.onmousemove = e => { if (vy) vy.ui.hover = vy.ruta(e.clientX, e.clientY); }; c.onmouseleave = () => { if (vy) vy.ui.hover = -1; };
  c.onclick = e => { if (!vy || kor || b.done) return; const i = vy.ruta(e.clientX, e.clientY), u = vy.ui; if (i < 0) return; const q = b.st.find(x => x.n > 0 && x.pos === i);
    if (ber) { if (PEKAR[ber] === 'ruta' ? !q && !b.obs.includes(i) : q?.side === (PEKAR[ber] === 'egen' ? 0 : 1)) folj({o:'hjalp', vem:ber, ...(q ? {trupp:q.id} : {till:i})}, ber); return; }
    if (skyddar) { if (q?.side === 0) folj({o:'skydda', trupp:q.id}, 'ragna'); return; }
    if (flyttar !== null) { if (q?.side === 0) { flyttar = u.vald = q.id; return; } if (!flyttar || q) return; return folj({o:'flytta', trupp:flyttar, till:i}, 'tyra'); }
    if (kast) { if (!q || (E.SPELL[kast].on === 'vän') !== (q.side === 0)) return; order.spell = {s:kast, t:q.id}; kast = null; u.magi = null; magin(); $('fmsg').textContent = txt('strid.kastas', {magi:T('magi.' + order.spell.s)}); return; }
    if (q && q.side === 0) { if (u.vald === q.id) { order[q.id] = {to:q.pos}; u.satta[q.id] = 1; } u.vald = q.id; } else if (u.vald != null && !b.obs.includes(i)) { order[u.vald] = q ? {target:q.id} : {to:i}; u.satta[u.vald] = 1; } }; }
const handel = async o => { if (upptagen) return; upptagen = true; try { const r = await nat.order(o), fel = r.t === 'resa-nej' ? nej(r.kod) : '', sagt = fel ? [fel] : (r.h || []).map(text).filter(Boolean); skarm.svar = sagt.join(' '); saga(sagt); if (!fel) { tagIn(r.vy); V = E.vis(s, 0); m.rita(); } } finally { upptagen = false; } panel(); if (skarm.oppen) skarm.rita(); };
document.addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d || upptagen || s.resa.strid) return; const a = arme(), slag = (o, slag, n) => handel({o, slag, n});
  if (d.tinget) { $('bok').hidden = true; return ting.oppna(); } if (d.tala) return samtal.tala(d.tala); if (d.dit) { $('bok').hidden = true; return m.till(+d.dit); } if (d.taverna) { skarm.stang(); return taverna.oppna(); } if (d.oppna) return skarm.oppna(d.oppna); if (d.las) return handel({o:'las', id:+d.las, pa:d.pa === '1'}); if (d.foljsak) return handel({o:'foljsak', vem:d.vem, gor:d.foljsak, id:+d.id}); if (d.foljskot) return handel({o:'foljskot', vem:d.vem, sjalv:d.foljskot === '1'}); if (d.foga) return handel({o:'foga', id:+d.foga}); if (d.slang) return handel({o:'slang', id:+d.slang}); if (d.bat) { skarm.stang(); gor({o:'segla', stad:+d.bat}); }
  else if (d.lamna) slag('lamna', d.lamna, a.units.find(u => u.t === d.lamna).n); else if (d.hamta) slag('hamta', d.hamta, Math.min(s.resa.kvarter[s.cities.indexOf(stad())].find(x => x.t === d.hamta).n, E.canAdd(s, a, d.hamta))); else if (d.kop) slag('kop', d.kop, 1); else if (d.alla) slag('kop', d.alla, R.kopMax(E, s, d.alla));
  else if (d.vara) handel({o:'vara', id:+d.vara}); else if (d.salj) handel({o:'salj', id:+d.salj}); else if (d.pa) handel({o:'pa', id:+d.pa}); else if (d.av) handel({o:'av', plats:d.av}); });
const tavljud = nyttTavljud(hamta), taverna = nyTaverna({ljud:tavljud, get s() { return s; }, stad, trakt:() => s.varld.trakter[s.varld.ruta[arme().i]].namn, async order(o) { if (upptagen) return ''; upptagen = true; try { const r = await nat.order(o); if (r.t === 'resa-nej') return nej(r.kod); tagIn(r.vy); panel(); return r.h; } finally { upptagen = false; } }});
const ting = nyttTing({get s() { return s; }, stad, gor, nyResa() { lagra(SEDD, null); nat.sag({t:'resa-ny', rike:0}); }});
const rost = nyaRoster(hamta, lagra), rreg = $('rostreg'); rreg.value = rost.styrka; rreg.oninput = () => { rost.styrka = rreg.value; }; rreg.onchange = () => rost.sag((s.sallskap || []).find(x => x.med)?.vem || 'tyra', '"' + txt('rost.prov') + '"');
const samtal = nyttSamtal({rost, m, arme, get s() { return s; }, gor}); $('bBok').onclick = () => { $('bokin').innerHTML = bokHtml(s.bok); $('bok').hidden = false; $('bokStang').focus(); }; $('bokStang').onclick = () => { $('bok').hidden = true; $('bBok').focus(); };
// ---- resekoden
$('bKod').onclick = () => { $('bok').hidden = true; const k = hamta(KOD); $('kodnu').textContent = k ? tillOrd(k, window.Sprak.sprak) : txt('kod.saknas'); $('kodfel').textContent = ''; $('kodin').value = ''; $('kodruta').hidden = false; $('kodin').focus(); };
$('kodstang').onclick = () => { $('kodruta').hidden = true; $('bBok').focus(); };
$('kodform').onsubmit = e => { e.preventDefault(); const k = franOrd($('kodin').value); if (!k) { $('kodfel').textContent = txt('kod.form', {ord:tillOrd('0-1-2-3', window.Sprak.sprak)}); return; } nat.sag({t:'resa-kod', kod:k}); lagra(KOD, k); };
// ---- hjältens karta. Det som är nytt sedan förra gången tonas in
const SEDD = 'tomma-tronen-karta'; let kartan = null;
function kartdata(sett) { return {W:E.W, H:E.H, map:s.map, road:s.road, seen:sett, ruta:s.varld.ruta, trakter:s.varld.trakter.map(t => t.namn), arme:arme().i, upp:s.bok.uppdrag.flatMap(u => u.mal), rykten:s.rykten || [], platser:s.sites.filter(p => sett[p.i]),
  stader:s.cities.flatMap((c, k) => c.i >= 0 && sett[c.i] ? [{i:c.i, n:c.name, cap:c.cap, b:s.resa.besokt.includes(k)}] : [])}; }
/** på små skärmar och nära rullas kartan. Hjälten hamnar i mitten */
function tillHjalten() { const c = $('over').querySelector('canvas'), hyl = $('kartrulle'), [x, y] = kartan.mitt(arme().i), k = c.clientWidth / c.width; hyl.scrollLeft = x * k - hyl.clientWidth / 2; hyl.scrollTop = y * k - hyl.clientHeight / 2; }
$('overNara').onclick = e => { const n = $('kartrulle').classList.toggle('nara'); e.currentTarget.setAttribute('aria-pressed', n); e.currentTarget.textContent = txt(n ? 'karta.hela' : 'karta.nara'); tillHjalten(); };
function oversikt() {
  const c = $('over').querySelector('canvas'), nu = s.seen[0]; let forr = null; try { const [fro, t] = JSON.parse(hamta(SEDD) || '[]'); if (fro === s.seed && t.length === nu.length) forr = [...t].map(Number); } catch {} lagra(SEDD, JSON.stringify([s.seed, nu.map(x => x ? 1 : 0).join('')]));
  kartan = ritaKarta(kartdata(nu), TRAKT); c.width = kartan.c.width; c.height = kartan.c.height; const g = c.getContext('2d'), ritad = kartan, nytt = forr && nu.some((x, i) => x && !forr[i]) && !matchMedia('(prefers-reduced-motion:reduce)').matches;
  tillHjalten();
  if (!nytt) { g.drawImage(kartan.c, 0, 0); return; } const gammal = ritaKarta(kartdata(forr), TRAKT).c, t0 = performance.now();
  (function steg() { if (kartan !== ritad || $('over').hidden) return; const t = Math.min(1, Math.max(0, (performance.now() - t0 - 250) / 1100)); g.globalAlpha = 1; g.drawImage(gammal, 0, 0); g.globalAlpha = t; g.drawImage(ritad.c, 0, 0); g.globalAlpha = 1; if (t < 1) requestAnimationFrame(steg); })();
}
$('over').querySelector('canvas').onclick = e => { if (!kartan) return; const c = e.target, r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * c.width, y = (e.clientY - r.top) / r.height * c.height; let b = -1, bd = 24; for (let i = 0; i < E.N; i++) if (s.seen[0][i]) { const p = kartan.mitt(i), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = i; } } if (b >= 0) { $('over').hidden = true; m.till(b); } };
$('bOver').onclick = () => { if (upptagen) return; $('over').hidden = false; oversikt(); $('overStang').focus(); }; $('overStang').onclick = () => { $('over').hidden = true; }; addEventListener('keydown', e => { if (e.key === 'Escape') { $('over').hidden = true; $('bok').hidden = true; $('kodruta').hidden = true; skarm.stang(); } });
$('dag').onclick = () => gor({o:'dag'});
const w = $('mapw'), ptr = new Map(); let rort = 0, nyp = 0;
w.addEventListener('pointerdown', e => { m.stanna(); w.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) rort = 0; });
w.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) { const h = m.ruta(e.clientX, e.clientY); if (h !== hov) { hov = h; m.rita(); } return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); rort += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (nyp) m.zooma(d / nyp, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); nyp = d; } else if (rort > 8) m.flytta(dx, dy); });
w.addEventListener('pointerup', e => { const med = ptr.delete(e.pointerId); nyp = 0; if (med && rort <= 8) { const i = m.ruta(e.clientX, e.clientY); if (i >= 0 && i !== arme().i) gor({o:'ga', i}); } }); w.addEventListener('pointercancel', e => { ptr.delete(e.pointerId); nyp = 0; });
w.addEventListener('wheel', e => { e.preventDefault(); m.zooma(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX, e.clientY); }, {passive:false}); addEventListener('resize', () => { vy?.storlek(); m.storlek(); m.rita(); });
const skarm = nySkarm({E, R, U, sak, trupp, T, PLATS, get s() { return s; }, arme, hjalte, stad, handel});
window.prov = {rost, tavljud, ritaom:panel, skarm, taverna, samtal, ting, nat, get V() { return V; }, get s() { return s; }, E, R, gor, arme, get upptagen() { return upptagen; }}; panel(); saga([txt('start')]); await m.oppna(s, 0, arme().i); m.till(arme().i, true); if (s.resa.strid) strid(); else if (s.taverna?.spel) taverna.oppna(); ting.start(); window.prov.klar = true;
// uppdraget i hemstaden börjar redan när resan skapas
if (s.turn === 1 && !s.resa.segrar && arme().i === s.cities.find(c => c.cap && c.i === arme().i)?.i) samtal.visa(s.bok.uppdrag.filter(u => u.steg === 1 && !u.n || u.steg === 2 && !u.av).map(u => ({typ:'uppdrag', id:u.id, steg:'nytt'})));
