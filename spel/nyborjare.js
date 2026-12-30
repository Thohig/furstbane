// Nybörjarhjälpen: tips i rätt ögonblick, första målen och flikarna i reglerna. Följer koncept/nyborjarhjalp.md.
// Allt tipsen vet kommer ur syn(), som bara läser det spelaren på plats jag själv ser. Inget här ändrar partiet eller drar slumptal.
// Avstängt: ingen klocka går, inget läggs i sidan och inget räknas ut.
(function (root) {
'use strict';
const NYCKEL = 'furstbane-tips', RISK = 50;     // RISK: under så många procents vinstchans varnar tipset
const PER_TUR = 2, FORSTA_TUR = 3;              // högst så många nya tips på kartan samma tur. Varningen om risk räknas inte
const SETT = 1500, PAUS = 700;                  // så länge måste ett tips som avbryts av turens slut ha synts för att räknas som visat, och pausen mellan två tips (ms)
const MAL = ['kop', 'stad', 'hjalte', 'bit'];

// ---- vad spelaren ser. chans är klientens förhandsbesked, som bara räknar på synliga trupper
function syn({S, V, jag, E, sel, varv, handel, upp, chans}) {
  const q = S.players[jag], egna = S.armies.filter(a => a.owner === jag && a.hero), namn = a => E.hero(S, a.hero).name, vald = sel && sel.a != null ? egna.find(a => a.id === sel.a) : null;
  const stad = vald && S.cities.find(c => c.i === vald.i && c.owner === jag), mal = a => a.path[a.path.length - 1];
  const hd = root.Handel ? root.Handel.tips({S, E, jag}) : {vakt:[], kopman:null, lego:[]}; // stadsvakten, köpmannen och legoknektarna
  return {handel:hd, lista:handel || null, tur:S.turn, fred:E.FRED, brutit:!!S.brott[jag], guld:q.gold, maxH:E.MAXH, bitar:q.pieces.length, allaBitar:E.DIG, finns:E.PIECES, varvar:varv != null, sel:sel ? sel.i : null,
    hjaltar:q.heroes.length, pris:E.hireCost(S, jag), stader:S.cities.filter(c => c.owner === jag).map(c => c.i),
    fangar:q.heroes.filter(h => h.by != null && h.back > 1).map(h => ({id:h.id, namn:h.name})),
    vald:vald && {id:vald.id, i:vald.i, gar:vald.path.length > 0, kan:!!stad && stad.can.some(t => E.buyMax(S, vald, t) > 0)},
    egna:egna.map(a => ({id:a.id, i:a.i, namn:namn(a), till:a.path.length ? mal(a) : null, ledig:!a.path.length && !a.dig && !a.val, trupper:a.units.length > 0, bar:(E.foremalAv(S, jag, E.hero(S, a.hero)) || []).length, chans:a.path.length && a.units.length ? chans(a, mal(a)) : null})),
    // var städerna ligger och vem som äger dem vet alla
    neutrala:vald ? S.cities.filter(c => c.owner < 0).map(c => [E.dist(vald.i, c.i), c.i]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]) : [],
    uppdrag:(upp || []).filter(u => u.eget == null && !egna.some(a => a.path.length && mal(a) === u.i)).map(u => u.i)};
}
// striden som spelaren styr. Alla trupper på fältet är synliga för båda sidor, men fiendens mana läses aldrig
function synStrid({F, E}) {
  const x = F && F.big; if (!x || !x.ctl || !x.vy || F.busy || F.auto || x.b.done) return null; const b = x.b, z = x.side, leva = s => b.st.filter(q => q.n > 0 && q.side === s), B = E.BNB;
  // går det att anfalla samma fiende från två rutor som inte ligger intill varandra?
  const mina = leva(z).filter(q => !E.U[q.t].shot).map(q => Object.keys(E.reach(b, q)).map(Number)); let flank = null;
  for (const f of leva(1 - z)) { if (flank) break; for (let i = 0; i < mina.length && !flank; i++) for (let j = i + 1; j < mina.length && !flank; j++) for (const p of mina[i]) if (B[f.pos].includes(p) && mina[j].some(r => r !== p && B[f.pos].includes(r) && !B[p].includes(r))) { flank = f.pos; break; } }
  return {runda:b.round, sida:z, andrat:Object.keys(x.set).length > 0, skold:leva(z).some(q => !E.U[q.t].shot && x.ord[q.id] && x.ord[q.id].to === q.pos), magi:E.spellsOf(b.fac[z]).some(k => E.canCast(b, z, k)), kastar:F.hjo === z || !!F.fire || !!x.ord.spell, flank};
}

// ---- tipsen, det viktigaste först. nar ger textens data så länge tipset gäller, annars null. mal är vad det pekar på, den första som syns används. info: inget att göra, försvinner vid nästa tryck. gjort: spelaren har gjort det tipset säger, och då kommer det inte tillbaka hur kort det än syntes
const ja = (v, d = {}) => v ? d : null;
const KARTA = [
  {id:'fange', info:1, nar:L => ja(L.fangar[0], L.fangar[0]), mal:(L, d) => [{el:`#kHj [data-r="${d.id}"]`}, {el:'#kHj button:disabled'}]},
  {id:'risk', extra:1, nar:L => { const a = L.egna.find(a => a.chans != null && a.chans < RISK); return a ? {id:a.id, i:a.till} : null; }, mal:(L, d) => [{hex:d.i}, {el:`#kHj [data-h="${d.id}"]`}]},
  {id:'fred', info:1, nar:L => ja(!L.brutit && (L.tur === L.fred - 1 || L.tur === L.fred), {n:L.fred}), mal:L => [...L.stader.map(i => ({hex:i})), {el:'#tCity'}]},
  {id:'vem', nar:L => ja(L.varvar, {n:L.maxH}), mal:() => [{el:'#kSida .vemlista'}]},
  {id:'kop', nar:L => ja(L.vald && L.vald.kan && !L.varvar && !L.vald.gar), mal:() => [{el:'#kSida .buy', alla:1}]},
  {id:'hjalte', fritt:1, gjort:L => L.egna.some(a => a.till != null), nar:L => ja(L.tur <= 2 && L.egna.length && L.egna.every(a => a.till == null) && !L.varvar), mal:L => [...L.neutrala.map(i => ({hex:i})), {el:'#kHj .ledig'}]},
  {id:'turer', info:1, nar:L => ja(L.egna.some(a => a.till != null)), mal:L => L.egna.filter(a => a.till != null).map(a => ({hex:a.till}))},
  {id:'bit', info:1, nar:L => ja(L.bitar > 0 && L.bitar < L.allaBitar, L.allaBitar < L.finns ? {n:L.allaBitar, alla:L.finns, text:'bit.nog'} : {n:L.allaBitar}), mal:() => [{el:'#bSkatt'}, {el:'#tPc'}, {el:'#bMer'}]},
  {id:'foremal', gjort:(L, d) => L.vald && L.vald.id === d.id, nar:L => { const a = L.egna.find(a => a.bar); return ja(a && !(L.vald && L.vald.id === a.id), a); }, mal:(L, d) => [{el:`#kHj [data-h="${d.id}"]`}]},
  {id:'tva', nar:L => ja(L.tur > 1 && L.hjaltar === 1 && L.guld >= L.pris && L.stader.length && !L.varvar), mal:L => [{el:'#kH'}, ...L.stader.map(i => ({hex:i}))]},
  {id:'uppdrag', gjort:L => L.uppdrag.includes(L.sel), nar:L => ja(L.uppdrag.length && !L.vald && !L.uppdrag.includes(L.sel)), mal:L => L.uppdrag.map(i => ({hex:i, upp:1}))},
  // guldet: när det finns pengar över efter fredens första turer, och när något går att köpa
  {id:'vakt', gjort:L => L.lista === 'vakt', nar:L => ja(L.tur >= 5 && L.guld >= 400 && L.handel.vakt.length && !L.lista && !L.varvar), mal:L => [{el:'#kV'}, ...L.handel.vakt.map(i => ({hex:i}))]},
  {id:'kopman', gjort:L => L.sel === L.handel.kopman, nar:L => ja(L.tur >= 3 && L.handel.kopman != null && L.sel !== L.handel.kopman), mal:L => [{hex:L.handel.kopman}]},
  {id:'lego', gjort:L => L.handel.lego.includes(L.sel), nar:L => ja(L.tur >= 2 && L.handel.lego.length && !L.handel.lego.includes(L.sel)), mal:L => L.handel.lego.map(i => ({hex:i}))},
  {id:'still', gjort:(L, d) => L.vald && L.vald.id === d.id, nar:L => { const a = L.egna.find(a => a.ledig && a.trupper); return ja(a && (L.egna.some(b => b.till != null) || L.tur > 1 && L.egna.length === 1) && !(L.vald && L.vald.id === a.id), a); }, mal:(L, d) => [{el:`#kHj [data-h="${d.id}"]`}]},
];
const STRID = [
  {id:'pilar', gjort:L => L.andrat, nar:L => ja(L.runda === 0 && !L.andrat, L.skold ? {text:'skold'} : {}), mal:() => [{el:'#bRound'}]},
  {id:'mana', gjort:L => L.kastar, nar:L => ja(L.magi && !L.kastar), mal:L => [{el:`#hjl .s${L.sida}`}]},
  {id:'flank', info:1, nar:L => ja(L.flank != null), mal:L => [{falt:L.flank}]},
];
// vilka tips som gäller nu, för provet i Node
const galler = (L, strid) => (strid ? STRID : KARTA).filter(t => t.nar(L)).map(t => t.id);

// ---- vad som är sett. Går det inte att spara gäller det tills sidan stängs
let minne = {av:0, sedda:[], mal:null, malAv:0};
const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify(minne)); } catch (e) {} };
function las() { try { const m = JSON.parse(localStorage.getItem(NYCKEL)); if (m && typeof m === 'object') minne = {av:m.av ? 1 : 0, sedda:Array.isArray(m.sedda) ? m.sedda.filter(x => typeof x === 'string') : [], mal:m.mal && Array.isArray(m.mal.klart) ? m.mal : null, malAv:m.malAv ? 1 : 0}; } catch (e) {} }

let sagt, o = null, klocka = 0, bild = 0, akt = null, senast = 0, antal = {tur:null, n:0, runda:null}, ruta, ring, streck, lista, chanser = new Map();
const txt = (k, d) => root.Sprak.t(k, d), $ = s => document.querySelector(s), nu = () => performance.now();

// ---- första målen. klart sparas per parti, så att en stad som har gått förlorad ändå räknas
function malen(S, jag) {
  if (!minne.mal || minne.mal.fro !== S.seed) minne.mal = {fro:S.seed, klart:[], tur:0}; const m = minne.mal, q = S.players[jag], nya = [S.cities.filter(c => c.owner === jag).length > 1 && 'stad', q.heroes.length > 1 && 'hjalte', q.pieces.length > 0 && 'bit'].filter(k => k && !m.klart.includes(k));
  if (nya.length) { m.klart.push(...nya); if (m.klart.length === MAL.length) m.tur = S.turn; spara(); } return m;
}
function ritaMalen(l) {
  const S = l.S, m = S && l.phase === 'plan' && $('#start').hidden && !minne.malAv ? malen(S, l.jag) : null, visa = m && S.turn <= l.E.FRED && !(m.klart.length === MAL.length && S.turn > m.tur);
  if (!visa) { if (lista) lista.hidden = true; return; }
  if (!lista) { lista = document.createElement('section'); lista.id = 'nyMal'; lista.className = 'g'; $('#kHj').after(lista); lista.addEventListener('click', e => { if (e.target.closest('button')) { minne.malAv = 1; spara(); lista.hidden = true; } }); }
  lista.hidden = false; const n = m.klart.length, nasta = MAL.find(k => !m.klart.includes(k)), sig = root.Sprak.sprak + m.klart.join(); if (lista.dataset.sig === sig) return; lista.dataset.sig = sig;
  lista.setAttribute('aria-labelledby', 'nyMalH'); lista.innerHTML = `<h3 id="nyMalH">${txt('tips.mal.rubrik')} <span>${n}/${MAL.length}</span></h3><p>${nasta ? txt('tips.mal.' + nasta) : ''}</p><ul>${MAL.map(k => `<li class="${m.klart.includes(k) ? 'klar' : ''}">${txt('tips.mal.' + k)}${m.klart.includes(k) ? `<span class="dold"> ${txt('tips.mal.klart')}</span>` : ''}</li>`).join('')}</ul><button aria-label="${txt('knapp.stang')}: ${txt('tips.mal.rubrik')}">×</button>`;
}
// klienten säger till när spelaren har köpt trupper
function kopt() { const l = o && !minne.av && o(); if (!l || !l.S) return; const m = malen(l.S, l.jag); if (!m.klart.includes('kop')) { m.klart.push('kop'); if (m.klart.length === MAL.length) m.tur = l.S.turn; spara(); } if (akt && akt.t.id === 'kop') klart(true); }

// ---- var saker finns på skärmen: [vänster, överkant, höger, nederkant]
const lada = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), yta = a => Math.max(0, a[2] - a[0]) * Math.max(0, a[3] - a[1]), vidga = (a, m) => [a[0] - m, a[1] - m, a[2] + m, a[3] + m];
const mitt = r => { const x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2; return [x - 1, y - 1, x + 1, y + 1]; };
const syns = e => (e.offsetParent !== null || getComputedStyle(e).position === 'fixed') && e.getClientRects().length > 0 && !e.closest('[hidden]');
const hinder = l => [...document.querySelectorAll(l.F ? '#btw .g, #btw .hud button, #trupp button' : '#app .g, #app .hud button')].filter(e => syns(e) && !e.classList.contains('dold')).map(e => ({r:lada(e), knapp:e.tagName === 'BUTTON', go:e.classList.contains('go')})).filter(h => yta(h.r) > 9);
function element(m) {
  const L = [...document.querySelectorAll(m.el)].filter(syns); if (!L.length) return null; let r = null;
  for (const e of m.alla ? L : L.slice(0, 1)) { let a = lada(e); for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1) { const b = lada(p); a = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; } if (a[2] - a[0] < 12 || a[3] - a[1] < 12) continue; r = r ? [Math.min(r[0], a[0]), Math.min(r[1], a[1]), Math.max(r[2], a[2]), Math.max(r[3], a[3])] : a; }
  return r && r[2] > 8 && r[3] > 8 && r[0] < innerWidth - 8 && r[1] < innerHeight - 8 ? {r} : null;
}
function hex(l, m, H) {
  const W = l.E.W, i = m.hex, p = l.plats(i), a = l.plats(i % W ? i - 1 : i + 1), b = l.plats(i >= W ? i - W : i + W); if (![...p, ...a, ...b].every(Number.isFinite)) return null;
  const w = Math.max(22, Math.abs(a[0] - p[0]) * .5), h = Math.max(16, Math.abs(b[1] - p[1]) * .667), r = [p[0] - w, p[1] - h, p[0] + w, p[1] + h]; if (r[0] < 0 || r[1] < 0 || r[2] > innerWidth || r[3] > innerHeight || H.some(x => over(x.r, vidga(r, -4)) > yta(r) * .12)) return null;
  if (m.upp) { const q = [r[0] - w * .35, Math.max(2, r[1] - h * 1.35), r[2] + w * .1, r[3]]; if (H.some(x => over(x.r, q) > yta(q) * .3)) return null; return {r:q, skydd:[q[0] - 6, q[1] - 6, q[2] + 6, q[3] + 6]}; } /* uppdragets märke sitter ovanför rutan */
  return {r, rund:1, skydd:[r[0] - 6, r[1] - h, r[2] + 6, r[3] + 6 + h * .75]}; // skydd: även märket ovanför och namnskylten under
}
// en trupp på slagfältet: rutorna i ett glest rutnät som stridsvyn säger hör till den
function falt(l, m) {
  const v = l.F && l.F.big && l.F.big.vy; if (!v || !v.ruta) return null; let r = null; for (let y = 60; y < innerHeight - 40; y += 12) for (let x = 8; x < innerWidth; x += 12) if (v.ruta(x, y) === m.falt) r = r ? [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], x), Math.max(r[3], y)] : [x, y, x, y]; return r && r[2] - r[0] > 12 ? {r:vidga(r, 8)} : null;
}
const hitta = (l, L, d, t, H) => { for (const m of t.mal(L, d)) { const p = m.el ? element(m) : m.falt != null ? falt(l, m) : hex(l, m, H); if (p) return {...p, m}; } return null; };

// ---- rutan. Den läggs där den täcker minst, aldrig över det den pekar på och helst inte över Klar
function bygg() {
  if (ruta) return; ruta = document.createElement('div'); ruta.id = 'nyTips'; ruta.setAttribute('role', 'group'); ruta.setAttribute('aria-label', txt('tips.rubrik')); ring = document.createElement('div'); ring.id = 'nyRing'; streck = document.createElement('div'); streck.id = 'nyStreck'; for (const e of [ring, streck]) e.setAttribute('aria-hidden', 'true'); document.body.append(ring, streck, ruta);
  ruta.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const l = o && o(); if (b.dataset.av) { satt(false); if (l) l.toast(txt('tips.avslagna')); } else klart(true); if (!e.detail) tillbaka(l); });
  ruta.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); klart(true); tillbaka(o && o()); } });
}
// den som stänger med tangentbordet hamnar på kartan eller slagfältet, inte i tomma intet
function tillbaka(l) { const e = l && l.F && l.F.big ? l.F.big.cv : $('#map'); if (e) e.focus({preventScroll:true}); }
// på en smal skärm är kartan bara en glipa mellan panelerna. Ska spelaren leta på kartan får rutan inte ligga i glipan
function glipa() { if (innerWidth > 680) return []; const k = (L, i, f, a) => f(a, ...L.map(q => $(q)).filter(e => e && syns(e)).map(e => lada(e)[i])), t = k(['#kHj', '#nyMal'], 3, Math.max, 0), n = k(['#kVald', '#kSida', '#kHand'], 1, Math.min, innerHeight); return n > t ? [{r:[0, t, innerWidth, n], knapp:true, glipa:1}] : []; }
// samma sak i striden: i ett litet fönster ska rutan inte ligga på slagfältet. Mäts en gång per strid och fönster, för fältet flyttar sig aldrig under striden
let falten = null;
function slagfalt(l) {
  const v = (innerWidth <= 680 || innerHeight <= 620) && l.F && l.F.big && l.F.big.vy; if (!v || !v.ruta) return []; if (falten && falten.v === v && falten.w === innerWidth && falten.h === innerHeight) return falten.r;
  let r = null; for (let y = 60; y < innerHeight; y += 16) for (let x = 8; x < innerWidth; x += 16) if (v.ruta(x, y) >= 0) r = r ? [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], x), Math.max(r[3], y)] : [x, y, x, y]; if (!r) return []; falten = {v, w:innerWidth, h:innerHeight, r:[{r:[r[0], r[1] - 28, r[2], r[3]], knapp:true, glipa:1}]}; return falten.r; // 28: vingar som slår når högre än träffytan
}
function placera(p, H) {
  const w = ruta.offsetWidth, h = ruta.offsetHeight, W = innerWidth, Hh = innerHeight, sk = p.skydd || vidga(p.r, 6), cx = (p.r[0] + p.r[2]) / 2, cy = (p.r[1] + p.r[3]) / 2; let b = null; const m = 8, sx = Math.max(6, (W - w - 2 * m) / 60), sy = Math.max(6, (Hh - h - 2 * m) / 50);
  for (let y = m; y <= Hh - h - m + .5; y += sy) for (let x = m; x <= W - w - m + .5; x += sx) { const a = [x, y, x + w, y + h]; if (over(a, sk) > 0) continue; const dx = Math.max(p.r[0] - a[2], a[0] - p.r[2], 0), dy = Math.max(p.r[1] - a[3], a[1] - p.r[3], 0); let k = Math.hypot(dx, dy) * 9 + Math.hypot(x + w / 2 - cx, y + h / 2 - cy); for (const q of H) { const v = over(a, q.r); if (v) k += v * (q.go ? 9 : q.knapp ? .9 : .35) + (q.go ? 4000 : 0) + (q.knapp && !q.glipa && (W <= 680 || over(a, mitt(q.r))) ? 1500 : 0); if (!over(p.r, q.r) && over([Math.min(kl(cx, a[0], a[2]), cx) - 2, Math.min(kl(cy, a[1], a[3]), cy) - 2, Math.max(kl(cx, a[0], a[2]), cx) + 2, Math.max(kl(cy, a[1], a[3]), cy) + 2], q.r)) k += 500; } if (!b || k < b.k) b = {k, x, y}; }
  return b;
}
function visaRingen(p, r) {
  const s = vidga(p.r, p.rund ? 2 : 4); Object.assign(ring.style, {left:s[0] + 'px', top:s[1] + 'px', width:s[2] - s[0] + 'px', height:s[3] - s[1] + 'px'}); ring.classList.toggle('rund', !!p.rund); ring.hidden = false;
  const a = [kl((s[0] + s[2]) / 2, r[0] + 14, r[2] - 14), kl((s[1] + s[3]) / 2, r[1] + 10, r[3] - 10)], c = [kl(a[0], s[0], s[2]), kl(a[1], s[1], s[3])]; if (p.rund) { const mx = (s[0] + s[2]) / 2, my = (s[1] + s[3]) / 2, v = Math.atan2(a[1] - my, a[0] - mx); c[0] = mx + Math.cos(v) * (s[2] - s[0]) / 2; c[1] = my + Math.sin(v) * (s[3] - s[1]) / 2; }
  const e = [kl(c[0], r[0], r[2]), kl(c[1], r[1], r[3])], d = Math.hypot(c[0] - e[0], c[1] - e[1]); streck.hidden = d < 5 || d > 50; Object.assign(streck.style, {left:e[0] + 'px', top:e[1] + 'px', width:d + 'px', transform:`rotate(${Math.atan2(c[1] - e[1], c[0] - e[0])}rad)`});
}
const kl = (v, a, b) => Math.max(a, Math.min(b, v));
function gom() { if (ruta) ruta.hidden = ring.hidden = streck.hidden = true; if (akt && akt.fran) { akt.tid += nu() - akt.fran; akt.fran = 0; } cancelAnimationFrame(bild); bild = 0; }
// klart: tipset har gjort sitt. Avbryts det av att turen eller rundan tar slut innan det har hunnit läsas får det komma tillbaka
function klart(sakert) { if (!akt) return; const a = akt, tid = a.tid + (a.fran ? nu() - a.fran : 0); gom(); akt = null; senast = nu(); if (sakert || tid >= SETT) { if (!minne.sedda.includes(a.t.id)) minne.sedda.push(a.t.id); spara(); } else if (!a.t.extra) antal.n = Math.max(0, antal.n - 1); }

function visa(l, p) {
  bygg(); const s = root.Sprak.sprak + akt.t.id + JSON.stringify(akt.d); if (ruta.dataset.sig !== s) { ruta.dataset.sig = s; const t = txt('tips.' + (akt.d.text || akt.t.id), akt.d); if (sagt) sagt.textContent = t; ruta.innerHTML = `<p>${t}</p><button class="nyx" aria-label="${txt('knapp.stang')}">×</button><button class="nyav" data-av="1">${txt('tips.inga')}</button>`; akt.pos = null; }
  ruta.hidden = false; if (!akt.fran) akt.fran = nu(); akt.p = p; if (!bild) folj(); /* läggs på plats direkt, annars blinkar rutan till i hörnet */
}
// följer målet när kartan rullas eller panelerna ändras. Medan målet rör sig ligger rutan still, och täcker den då målet göms den
function folj() {
  bild = 0; const l = o && o(); if (!akt || !l || ruta.hidden) return; const H = hinder(l), p = akt.p.m.falt != null ? akt.p : hitta(l, akt.L, akt.d, akt.t, H); if (!p) { gom(); return; }
  const sig = [...p.r, innerWidth, innerHeight, ruta.offsetHeight, ...H.flatMap(h => h.r)].map(Math.round).join(); if (sig !== akt.sig) { akt.sig = sig; akt.ror = nu(); }
  if (!akt.pos || nu() - akt.ror > 140 && akt.lagd !== sig) { const b = placera(p, akt.strid ? [...H, ...slagfalt(l)] : akt.t.fritt && !p.rund ? [...H, ...glipa()] : H); akt.lagd = sig; akt.pos = b; }
  const q = akt.pos, r = q && [q.x, q.y, q.x + ruta.offsetWidth, q.y + ruta.offsetHeight], tacker = !q || over(r, p.r) > 0; ruta.classList.toggle('bort', tacker); if (q) { ruta.style.left = q.x + 'px'; ruta.style.top = q.y + 'px'; visaRingen(p, r); } if (tacker) streck.hidden = true;
  bild = requestAnimationFrame(folj);
}

function gang() {
  const l = o && o(); if (!l || minne.av) return; ritaMalen(l); if (!l.S || $('.sv.fler') || !$('#dlg').hidden || !$('#start').hidden || document.hidden) return gom();
  const strid = !!l.F, L = strid ? synStrid(l) : l.phase === 'plan' ? syn({...l, chans:(a, i) => chans(l, a, i)}) : null; if (akt && (!L || akt.strid !== strid)) { if (!L && strid === akt.strid && strid && l.F && !l.F.busy && !l.F.auto) return gom(); klart(); } if (!L) return gom();
  if (akt) { const d = akt.t.nar(L); if (!d) return klart(!!(akt.t.gjort && akt.t.gjort(L, akt.d))); if (strid && (l.F.hjo != null || l.F.fire)) return gom(); akt.d = d; akt.L = L; const p = hitta(l, L, d, akt.t, hinder(l)); return p ? visa(l, p) : gom(); }
  if (nu() - senast < PAUS || strid && (l.F.hjo != null || l.F.fire)) return; // spelaren väljer en magi eller läser om hjälten
  const nyckel = strid ? l.F : l.S.turn; if (antal.tur !== nyckel || strid && antal.runda !== L.runda) antal = {tur:nyckel, runda:strid ? L.runda : null, n:0}; const full = antal.n >= (strid ? 1 : L.tur === 1 ? FORSTA_TUR : PER_TUR);
  const H = hinder(l); for (const t of strid ? STRID : KARTA) { if (minne.sedda.includes(t.id) || full && !t.extra) continue; const d = t.nar(L), p = d && hitta(l, L, d, t, H); if (!p) continue; if (!t.extra) antal.n++; akt = {t, d, L, strid, tid:0, fran:0, pos:null}; return visa(l, p); }
}
const chans = (l, a, i) => { const k = [l.S.seed, l.S.turn, a.id, i, a.units.map(u => u.t + u.n)].join(); if (!chanser.has(k)) { if (chanser.size > 60) chanser.clear(); chanser.set(k, l.chans(a, i)); } return chanser.get(k); };
// ett tryck någon annanstans avslutar ett tips där det inte finns något att göra
function tryck(e) { if (/^(Tab|Shift)$/.test(e.key || '')) return; if (akt && akt.t.info && akt.fran && nu() - akt.fran + akt.tid > SETT && !(ruta && ruta.contains(e.target))) klart(); }

function pa() { if (klocka || !o) return; sagt = document.createElement('div'); sagt.id = 'nySagt'; sagt.className = 'dold'; sagt.setAttribute('role', 'status'); document.body.append(sagt); /* läses upp av skärmläsare, och måste finnas innan texten kommer */ klocka = setInterval(gang, 200); addEventListener('pointerdown', tryck, true); addEventListener('keydown', tryck, true); }
function av() { clearInterval(klocka); klocka = 0; removeEventListener('pointerdown', tryck, true); removeEventListener('keydown', tryck, true); akt = null; gom(); for (const e of [ruta, ring, streck, lista, sagt]) if (e) e.remove(); ruta = ring = streck = lista = sagt = null; }
function satt(v) { minne.av = v ? 0 : 1; if (v) minne.malAv = 0; spara(); v ? pa() : av(); }
function omstart() { minne = {...minne, sedda:[], malAv:0}; antal = {tur:null, n:0, runda:null}; akt = null; gom(); satt(true); }

// lage() ger {S, V, jag, E, sel, varv, upp, F, phase, chans(armé, ruta), plats(ruta), toast(text)}
function starta(lage) { o = lage; las(); if (!minne.av) pa(); }

// ---- reglerna i flikar. Alla ligger i samma ruta, så att den inte byter höjd
const flikar = d => `<div class="nyflik"><div role="tablist" aria-label="${txt('knapp.regler')}">${Object.keys(d).map((k, n) => `<button role="tab" id="nyf-${k}" aria-controls="nyp-${k}" aria-selected="${!n}" tabindex="${n ? -1 : 0}">${txt('flik.' + k)}</button>`).join('')}</div><div class="nysidor">${Object.keys(d).map((k, n) => `<div role="tabpanel" tabindex="0" id="nyp-${k}" aria-labelledby="nyf-${k}" class="${n ? 'av' : ''}"><ul>${d[k].map(r => `<li>${r}</li>`).join('')}</ul></div>`).join('')}</div></div>`;
const val = () => `<div class="nyval"><label class="chk"><input type="checkbox" id="nyPa" ${minne.av ? '' : 'checked'}>${txt('tips.visa')}</label><button id="nyOm" ${minne.sedda.length || minne.malAv ? '' : 'hidden'}>${txt('tips.omstart')}</button></div>`;
function koppla(d) {
  const T = [...d.querySelectorAll('.nyflik [role=tab]')], valj = (t, fok) => { for (const x of T) { const p = x === t; x.setAttribute('aria-selected', p); x.tabIndex = p ? 0 : -1; d.querySelector('#' + x.getAttribute('aria-controls')).classList.toggle('av', !p); } if (fok) t.focus({preventScroll:true}); };
  T.forEach((t, n) => { t.onclick = () => valj(t); t.onkeydown = e => { const m = {ArrowRight:(n + 1) % T.length, ArrowLeft:(n + T.length - 1) % T.length, Home:0, End:T.length - 1}[e.key]; if (m != null) { e.preventDefault(); valj(T[m], true); } }; });
  const p = d.querySelector('#nyPa'), k = d.querySelector('#nyOm'); if (p) p.onchange = () => satt(p.checked); if (k) k.onclick = () => { omstart(); p.checked = true; k.hidden = true; p.focus({preventScroll:true}); };
}
// vantar: tipset kommer att visas, så klienten behöver inte säga samma sak
const vantar = id => !!klocka && !minne.sedda.includes(id);
root.Nyborjare = {starta, vantar, kopt, flikar, val, koppla, satt, syn, synStrid, galler, get pa() { return !!klocka; }, get aktivt() { return akt && akt.fran ? akt.t.id : null; }, get sedda() { return [...minne.sedda]; }};
if (typeof module !== 'undefined') module.exports = root.Nyborjare;
})(typeof globalThis !== 'undefined' ? globalThis : this);
