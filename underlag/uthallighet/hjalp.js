// Provets ögon i sidan. Läser spelet genom window.spel och Engine, ändrar aldrig partiet. Alla drag görs utifrån med riktiga klick och tangenter.
(() => {
const D0 = Date.now.bind(Date); Date.now = () => window.__fro != null ? window.__fro : D0();
let ramar = 0; (function f() { ramar++; requestAnimationFrame(f); })();
const syns = e => { if (!e || e.closest('[hidden]') || !e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05; };
const namn = e => !e ? 'inget' : (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '')) + (e.closest('#nyTips') ? ' i nyTips' : '');
const rullar = p => /(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1 || /(auto|scroll)/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1;
const rullare = e => { for (let p = e.parentElement; p; p = p.parentElement) if (rullar(p)) return p; return null; };
const prick = (e, rulla) => {
  const mitt = () => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
  const p = rullare(e); let [x, y, r] = mitt(), rullad = false;
  if (p) { const q = p.getBoundingClientRect(); if (y < q.top || y > q.bottom || x < q.left || x > q.right || y < 0 || y > innerHeight) { rullad = true; if (rulla) { e.scrollIntoView({block:'center', inline:'center'}); [x, y, r] = mitt(); } } }
  const t = (a, b) => { if (a < 0 || b < 0 || a >= innerWidth || b >= innerHeight) return false; const z = document.elementFromPoint(a, b); return !!z && (z === e || e.contains(z)); };
  if (t(x, y)) return {x, y, ok:true, rullad};
  const av = x < 0 || y < 0 || x >= innerWidth || y >= innerHeight ? 'utanför fönstret' : namn(document.elementFromPoint(x, y));
  for (let a = .1; a < 1; a += .2) for (let b = .1; b < 1; b += .2) { const u = r.left + r.width * a, v = r.top + r.height * b; if (t(u, v)) return {x:u, y:v, ok:true, delvis:true, av, rullad}; }
  return {x, y, ok:false, av, rullad, r:[r.left, r.top, r.right, r.bottom].map(Math.round)};
};
// kort parti har en egen motor: fråga alltid den som hör till partiet
const Engine = new Proxy({}, {get:(_, k) => { const G = globalThis.Engine, S = window.spel && spel.S; return (S && G.motorFor ? G.motorFor(S) : G)[k]; }}); window.Motor = Engine;
const kl = o => JSON.parse(JSON.stringify(o));
// vad senaste trycket verkligen träffade: figurerna rör sig, så rutan kan ha bytts mellan mätningen och trycket
addEventListener('click', e => { const v = window.spel && spel.F && spel.F.big && spel.F.big.vy; B.sista = {mal:namn(e.target), ruta:v ? v.ruta(e.clientX, e.clientY) : null, sen:spel && spel.F ? Math.round(performance.now() - (spel.F.slutade || -1e9)) : null, x:e.clientX, y:e.clientY}; }, true);
const B = window.B = {
  get ramar() { return ramar; }, syns, namn,
  lage() {
    const $ = s => document.querySelector(s), S = window.spel && spel.S; if (!window.spel) return {skarm:'laddar', sig:'laddar'};
    const F = spel.F, sl = $('.slutvy'), sv = $('.sv'); let skarm, mer = '';
    if (sl) { skarm = 'slut'; mer = syns(sl.querySelector('.sl-nytt')) ? 'klar' : 'vantar'; }
    else if (!$('#dlg').hidden) { const d = $('#dlg'); skarm = 'dlg'; mer = d.querySelector('.facs') ? 'rike' : d.querySelector('.stridsval') ? 'val' : d.querySelector('#dcan') ? 'regler' : d.querySelector('.vemlista') ? 'fynd' : d.querySelector('[data-v=l]') ? 'kista' : 'annat'; }
    else if (!$('#start').hidden) skarm = 'start';
    else if (sv) skarm = 'seger';
    else if (F) { skarm = 'strid'; mer = (F.busy ? 'gar' : F.L.every(x => x.b.done) ? 'over' : F.auto ? 'auto' : 'plan') + Math.max(...F.L.map(x => x.b.round)); B.strid = F.L.map(x => x.b); }
    else skarm = spel.phase === 'plan' ? 'plan' : spel.phase === 'over' ? 'over' : 'marsch';
    return {skarm, mer, tur:S ? S.turn : 0, karta:spel.MK ? spel.MK.lage : 'enkel', ramar, sig:[skarm, mer, S && S.turn, spel.MK && spel.MK.lage].join('|')};
  },
  punkt(sel, nr = 0) { const L = [...document.querySelectorAll(sel)].filter(syns), e = L[nr]; if (!e) return null; const p = prick(e, true); return {...p, av_:p.av, disabled:!!e.disabled, text:(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 60), antal:L.length}; },
  antal(sel) { return [...document.querySelectorAll(sel)].filter(e => syns(e) && !e.disabled).length; },
  // vad datorn hade gjort på spelarens plats: räknas på en kopia
  plan(stil) {
    const S = kl(spel.S), R = Engine.REGEL, f = {...R}; if (stil === 'relik') Object.assign(R, {aiGrav:420, aiMal:0, spana:1.6, aiSkurk:0}); if (stil === 'uppdrag') Object.assign(R, {aiKar:260, aiOdjur:260, aiSkurk:200});
    const fore = kl(S); try { Engine.aiPlan(S, 0); } finally { Object.assign(R, f); }
    const P = {hyr:null, losen:[], hj:[]}, q0 = fore.players[0], q = S.players[0];
    for (const h of q0.heroes) if (h.by != null && q.heroes.find(x => x.id === h.id).by == null) P.losen.push(h.id);
    if (q.heroes.length > q0.heroes.length) { const h = q.heroes[q.heroes.length - 1], a = S.armies.find(a => a.hero === h.id); P.hyr = {namn:h.name, i:a.i}; }
    for (const a of S.armies) if (a.owner === 0 && a.hero) { const g = fore.armies.find(b => b.id === a.id), kop = {}; for (const u of a.units) { const n = u.n - ((g && g.units.find(v => v.t === u.t) || {n:0}).n); if (n > 0) kop[u.t] = n; } P.hj.push({id:g ? a.id : null, i:a.i, kop, till:a.path.length ? a.path[a.path.length - 1] : null, val:a.val || null, dig:!!a.dig, styrka:Engine.lead(a.units)}); }
    return P;
  },
  hex(i) { const c = document.getElementById('map'), test = (x, y) => { if (x < 2 || y < 2 || x > innerWidth - 2 || y > innerHeight - 2) return false; const e = document.elementFromPoint(x, y); return e === c && spel.karta.ruta(x, y) === i; };
    const [x, y] = spel.plats(i); if (!Number.isFinite(x)) return {ok:false, x:null}; if (test(x, y)) return {ok:true, x, y}; for (let r = 6; r < 60; r += 6) for (let a = 0; a < 6.3; a += .5) { const u = x + r * Math.cos(a), v = y + r * Math.sin(a); if (test(u, v)) return {ok:true, x:u, y:v}; } return {ok:false, x, y, av:x >= 0 && y >= 0 && x < innerWidth && y < innerHeight ? namn(document.elementFromPoint(x, y)) : 'utanför'}; },
  friKarta() { const c = document.getElementById('map'), f = []; for (let y = 20; y < innerHeight; y += 30) for (let x = 20; x < innerWidth; x += 30) if (document.elementFromPoint(x, y) === c) f.push([x, y]); if (!f.length) return null; const m = f.reduce((a, p) => [a[0] + p[0] / f.length, a[1] + p[1] / f.length], [0, 0]); return {alla:f.length, mitt:f.reduce((a, p) => Math.hypot(p[0] - m[0], p[1] - m[1]) < Math.hypot(a[0] - m[0], a[1] - m[1]) ? p : a)}; },
  // en punkt i fältet som ger rutan i, helst med marginal åt alla håll: figurerna andas och träffytan rör sig någon punkt
  falt(i) { const x = spel.F && spel.F.big; if (!x || !x.vy) return null; const c = x.cv, P = [], ar = (u, y) => u > 0 && y > 0 && u < innerWidth && y < innerHeight && x.vy.ruta(u, y) === i && document.elementFromPoint(u, y) === c; for (let y = 4; y < innerHeight; y += 8) for (let u = 4; u < innerWidth; u += 8) if (ar(u, y)) P.push([u, y]); if (!P.length) return null;
    let b = null; for (const [u, y] of P) { let n = 0; for (const d of [4, 9, 14]) for (const [a, e] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (ar(u + a, y + e)) n++; if (!b || n >= b[2]) b = [u, y, n]; } if (b[2] < 7) B.trangt = (B.trangt || 0) + 1; return [b[0], b[1]]; },
  stridlage() { const F = spel.F; if (!F) return null; const x = F.act || F.big, b = x.b; return {busy:F.busy, auto:F.auto, ctl:!!x.ctl, sida:x.side, runda:b.round, done:b.done, mana:b.mana[x.side], hero:b.hero, pick:x.pick, ord:kl(x.ord || {}), egna:Engine.alive(b, x.side).map(q => ({id:q.id, pos:q.pos, t:q.t, n:q.n})), fi:Engine.alive(b, 1 - x.side).map(q => ({id:q.id, pos:q.pos, t:q.t, n:q.n})), kan:Engine.spellsOf(b.fac[x.side]).filter(k => Engine.canCast(b, x.side, k)).map(k => ({k, on:Engine.SPELL[k].on, cost:Engine.SPELL[k].cost})), n:F.L.length, fire:F.fire || null, reach:x.ctl && x.pick && !b.done ? Object.keys(Engine.reach(b, b.st.find(z => z.id === x.pick))).map(Number).filter(i => !b.st.some(z => z.n > 0 && z.pos === i)) : []}; },
  // ---- granskningar. Varje rad är [typ, text]
  texter() {
    const ut = [], en = Sprak.sprak === 'en'; for (const f of Sprak.fel) ut.push(['saknad text', f]);
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const namnen = B.egna = B.egna || new Set([...Engine.FAC.flatMap(f => f.heroes), 'Mörkna'].join(' ').split(' '));
    while (w.nextNode()) { const e = w.currentNode.parentElement; if (!e || /SCRIPT|STYLE/.test(e.tagName)) continue; const t = w.currentNode.textContent.trim(); if (!t || !syns(e)) continue;
      if (/undefined|NaN|\[object|\{\w+[?.}]|\bnull\b/.test(t) || /^[a-zåäö]+(\.[a-zåäö0-9]+)+$/.test(t)) ut.push(['konstig text', namn(e) + ': ' + t.slice(0, 80)]);
      if (en && /[åäöÅÄÖ]/.test(t)) { const rest = t.split(/[^A-Za-zåäöÅÄÖ]+/).filter(o => /[åäöÅÄÖ]/.test(o) && !spel.S.cities.some(c => c.name === o || c.name + 's' === o) && !namnen.has(o)); if (rest.length) ut.push(['svenska i engelskan', namn(e) + ': ' + t.slice(0, 80)]); } }
    return ut;
  },
  bilder() { const ut = []; for (const i of document.images) if (syns(i) && i.complete && !i.naturalWidth && i.getAttribute('src')) ut.push(['trasig bild', i.src.replace(/^.*?\/\/[^/]+/, '')]);
    for (const c of document.querySelectorAll('#app canvas[data-s],.sv canvas[data-tr]')) if (syns(c) && !c.classList.contains('ikon')) ut.push(['gammal ikon', c.dataset.s || c.dataset.tr]); return ut; },
  knappar() {
    const ut = [], rot = document.querySelector('.slutvy') || (!document.querySelector('#dlg').hidden && document.querySelector('#dlg')) || (!document.querySelector('#start').hidden && document.querySelector('#start')) || document.querySelector('.sv') || (spel.F ? document.querySelector('#btw') : document.querySelector('#app'));
    for (const e of rot.querySelectorAll('button,input')) { if (!syns(e) || e.disabled || e.closest('[inert]')) continue; if (!e.closest('#ljudpanel') && document.querySelector('#ljudpanel') && syns(document.querySelector('#ljudpanel'))) continue; const r = e.getBoundingClientRect(); if (r.width < 3) continue; const p = prick(e, false); if (p.rullad) continue; if (!p.ok) ut.push(['täckt knapp', namn(e) + ' «' + (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30) + '» av ' + p.av]); else if (p.delvis && !/^input$/.test(p.av)) ut.push(['delvis täckt knapp', namn(e) + ' av ' + p.av]);
      if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible' && e.tagName === 'BUTTON') ut.push(['avklippt text', namn(e) + ' «' + e.textContent.trim().slice(0, 40) + '»']); }
    if (document.documentElement.scrollWidth > innerWidth + 1) ut.push(['sidan är för bred', String(document.documentElement.scrollWidth)]); return ut;
  },
  siffror() {
    const ut = [], S = spel.S, E = Engine, q = S.players[0], $ = s => document.querySelector(s), t = s => ($(s) || {}).textContent, lika = (vad, a, b) => { if (String(a) !== String(b)) ut.push(['fel siffra', `${vad}: visar ${a}, motorn säger ${b}`]); }; if (spel.phase !== 'plan' || spel.F) return ut;
    lika('tur', t('#tTurn'), `${S.turn}/${E.MAXT}`); lika('guld', t('#tGold').replace(/[,\s]/g, ''), `${q.gold}(+${E.income(S, 0)})`); lika('städer', t('#tCity'), `${S.cities.filter(c => c.owner === 0).length}/${E.goal(S)}`); lika('kartbitar', t('#tPc'), `${q.pieces.length}/${q.pieces.length > E.DIG ? E.PIECES : E.DIG}`);
    const hk = document.querySelectorAll('#kHj button:not(.losen)'); lika('antal hjältar', hk.length, q.heroes.length); q.heroes.forEach((h, k) => { if (hk[k] && !hk[k].querySelector('b').textContent.startsWith(`${h.name} ${h.lvl}`)) ut.push(['fel siffra', 'hjälteknapp ' + hk[k].textContent]); });
    document.querySelectorAll('#kHj .losen').forEach(b => { const h = q.heroes.find(h => h.id === +b.dataset.r); if (!b.textContent.includes(E.ransom(h))) ut.push(['fel siffra', 'lösen ' + b.textContent]); });
    const sel = spel.sel, a = sel && sel.a && S.armies.find(a => a.id === sel.a);
    if (a && !$('#kVald').hidden) { const v = $('#kVald'), g = v.querySelectorAll('.enh .buy'); lika('truppslag', g.length, a.units.length); a.units.forEach((u, k) => { const s = g[k] && g[k].querySelector('b').textContent; if (s && +s.replace(/[^\d]/g, '') !== u.n && !(u.n === 1)) ut.push(['fel siffra', `trupp visar ${s}, motorn ${u.n} ${u.t}`]); }); const m = v.querySelector('p b[style]'); if (m) lika('ledarskap', m.textContent, E.lead(a.units)); }
    if (sel && a) for (const b of document.querySelectorAll('#kSida [data-b]')) { const m = E.buyMax(S, a, b.dataset.b); if (+b.dataset.n > 1 && +b.dataset.n !== m || b.disabled !== (m < 1)) ut.push(['fel siffra', `köpknapp ${b.dataset.b} ${b.dataset.n}, motorn ${m}`]); }
    let sp = null; try { sp = JSON.parse(localStorage.getItem('baner-relik-5')); } catch (e) {} if (!sp) ut.push(['sparning', 'inget sparat parti']); else if (JSON.stringify(sp.S) !== JSON.stringify(S)) { const x = JSON.parse(JSON.stringify(S)); ut.push(['sparning', 'skiljer sig i ' + Object.keys(x).filter(k => JSON.stringify(x[k]) !== JSON.stringify(sp.S[k])).join()]); }
    return ut;
  },
  motorn() {
    const ut = [], S = spel.S, E = Engine, u = (a, b) => ut.push(['motorns läge', a + (b ? ': ' + b : '')]);
    const nan = (o, v) => { if (typeof o === 'number' && !Number.isFinite(o)) u('inte ett tal', v); else if (o && typeof o === 'object') for (const k in o) nan(o[k], v + '.' + k); }; nan(S, 'S');
    S.players.forEach((q, p) => { if (q.gold < 0 || !Number.isInteger(q.gold)) u('guld', p + ' ' + q.gold); if (new Set(q.pieces).size !== q.pieces.length) u('dubbla kartbitar', p); if (q.heroes.length > E.MAXH) u('för många hjältar', p); for (const h of q.heroes) { if (h.fm.length > E.MAXF) u('för många föremål', h.name); if (h.back < 0) u('back', h.name); if (!h.back && !S.armies.some(a => a.hero === h.id)) u('hjälte utan armé', h.name); if (h.back && S.armies.some(a => a.hero === h.id)) u('fången har armé', h.name); } });
    const pa = {}; for (const a of S.armies) { if (a.units.some(x => !(x.n > 0) || !Number.isInteger(x.n))) u('trupp med konstigt antal', JSON.stringify(a.units)); if (!E.cost(S, a.i)) u('armé på hinder', a.id + ' på ' + a.i); if (a.hero && E.lead(a.units) > E.cap(S, a)) u('över ledarskapet', E.hero(S, a.hero).name + ` ${E.lead(a.units)}/${E.cap(S, a)}`); (pa[a.i] = pa[a.i] || new Set()).add(a.owner); }
    for (const i in pa) if (pa[i].size > 1) u('två ägare på samma ruta', i + ' ' + [...pa[i]]); const fm = S.players.flatMap(q => q.heroes.flatMap(h => h.fm)).concat(S.gomda, S.lagda); if (new Set(fm).size !== fm.length) u('föremål dubblerat', fm.join()); return ut;
  },
  // segerskärmens tabell mot motorns läge efter striden
  seger() {
    const ut = [], S = spel.S, v = document.querySelector('.sv'); if (!v || !B.strid) return ut; const rub = v.querySelector('p span').textContent; const b = B.strid.find(b => v.querySelector('header p').textContent.includes(typeof b.where === 'string' ? b.where : Sprak.t(b.where.k, b.where.d))) || B.strid[0], z = b.ao === 0 ? 0 : 1, T = [...v.querySelectorAll('.sv-t')];
    [0, 1].forEach(s => { const r = [...T[s].querySelectorAll('tbody tr:not(.ny)')], st = b.st.filter(q => q.side === s); st.forEach((q, k) => { if (!r[k]) return ut.push(['segerskärm', 'rad saknas']); const f = +r[k].querySelector('td:nth-of-type(2)').textContent; if (f !== q.n0 - q.n) ut.push(['segerskärm', `${q.t} föll ${f}, motorn ${q.n0 - q.n}`]); }); });
    const vann = b.done === 'T' || (b.done === 'A') === (z === 0); if (vann) { const ids = z ? b.defIds : b.attIds, sum = {}; for (const a of S.armies) if (ids.includes(a.id)) for (const u of a.units) sum[u.t] = (sum[u.t] || 0) + u.n; const vis = {}; T[z].querySelectorAll('tbody tr').forEach(r => { const t = r.querySelector('canvas').dataset.tr; vis[t] = (vis[t] || 0) + +r.lastElementChild.textContent.replace('+', ''); }); for (const t of new Set([...Object.keys(sum), ...Object.keys(vis)])) if ((sum[t] || 0) !== (vis[t] || 0)) ut.push(['segerskärm', `${t}: visar ${vis[t] || 0} kvar, motorn ${sum[t] || 0}`]); }
    return ut;
  },
  slut() { const ut = [], S = spel.S, r = [...document.querySelectorAll('.sl-furstar li')]; if (r.length !== 4) ut.push(['slutskärm', 'antal furstar ' + r.length]); const vis = r.map(l => [...l.querySelectorAll('.tal')].map(e => +(e.textContent.match(/\d+/) || [-1])[0]).join('/')).sort().join(' '), mot = S.players.map((q, p) => `${S.cities.filter(c => c.owner === p).length}/${q.pieces.length}`).sort().join(' '); if (vis !== mot) ut.push(['slutskärm', `visar ${vis}, motorn ${mot}`]); return ut; },
  async bildtid(ms) { const T = []; let f = performance.now(); const slut = f + ms; await new Promise(r => { const s = n => { T.push(n - f); f = n; n < slut ? requestAnimationFrame(s) : r(); }; requestAnimationFrame(s); }); T.shift(); T.sort((a, b) => a - b); return {n:T.length, median:+T[T.length >> 1].toFixed(1), p95:+T[Math.floor(T.length * .95)].toFixed(1), max:+T[T.length - 1].toFixed(1)}; },
};
})();
