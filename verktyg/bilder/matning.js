// Körs i sidan när skärmen står still. Mäter i stället för att titta: kapad text, täckta knappar, rutor över varandra och för breda sidor.
// Ger {larm:[{sort, el, mot, text, matt, r:[x, y, b, h]}], rutor:[{n, r, t}]}. rutor används för att säga i ord vad som har ändrats mellan två versioner.
// Text som ritas på en duk (kartans skyltar, siffrorna i striden) syns inte för mätningen, bara i bilden.
// synas: väljare för sådant som måste synas utan att rulla, till exempel klockan i en fråga (fältet synas i skarmar.js)
window.__matning = (bredd, synas) => {
'use strict';
const B = innerWidth, H = innerHeight, larm = new Map(), stil = new Map(), st = e => { let s = stil.get(e); if (!s) stil.set(e, s = getComputedStyle(e)); return s; };
const HEL = '[aria-modal=true],[role=dialog],.ov', KLICK = 'button,a[href],input,select,textarea,summary,[role=button],[role=tab],[data-kop],label:has(input)';
const box = e => { const r = e.getBoundingClientRect(); return {l:r.left, t:r.top, r:r.right, b:r.bottom}; }, yta = a => Math.max(0, a.r - a.l) * Math.max(0, a.b - a.t), snitt = (a, b) => ({l:Math.max(a.l, b.l), t:Math.max(a.t, b.t), r:Math.min(a.r, b.r), b:Math.min(a.b, b.b)});
const ut = a => [a.l, a.t, a.r - a.l, a.b - a.t].map(v => Math.round(v));

// ---- namn på ett element: samma i alla språk och så lika som möjligt mellan versioner
function kort(e) { if (e.id) return '#' + e.id; const k = [...e.classList].filter(c => !/^(go|klar|ikon|val|vald|oppen|slut|ledig|svledig|tyst|lugn|rull|hoger|utan|seger|nederlag|oavgjort|harval|byt|bort|vila|ensam|las|sl-(seger|forlust|utan)|s[01])$/.test(c)).map(c => '.' + c).join(''), d = Object.entries(e.dataset || {}).filter(([k]) => /^(v|h|b|n|k|u|um|j|r|l|f|hj|kop|tr|x)$/.test(k)).slice(0, 2).map(([k, v]) => /^\d*$/.test(v) && !/^(v|n)$/.test(k) ? `[data-${k}]` : `[data-${k}=${v}]`).join(''); return e.tagName.toLowerCase() + k + d; }
const namn = e => { const d = [kort(e)]; for (let p = e; !p.id && p.parentElement && p.parentElement !== document.body && d.length < 4;) { p = p.parentElement; if (p.id || p.classList.length || d.length === 1) d.unshift(kort(p)); } return d.join(' '); };
const saga = (sort, e, mot, r, matt, text) => { const el = namn(e), m = mot ? typeof mot === 'string' ? mot : namn(mot) : '', k = [sort, el, m].join('|'), f = larm.get(k); if (f) { f.antal++; return; } larm.set(k, {sort, el, mot:m, matt, text:(text ?? e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 90), r:ut(r), antal:1}); };

// ---- synlighet, och vad som skär av ett element
const syns = e => { if (!e.getClientRects().length) return false; for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = st(p); if (+s.opacity < .05 || s.display === 'none') return false; } return st(e).visibility === 'visible'; };
const dold = e => { for (let p = e; p && p !== document.body; p = p.parentElement) { const r = p.getBoundingClientRect(); if (r.width <= 1.5 && r.height <= 1.5 && st(p).overflow !== 'visible') return true; } return false; };
// föräldrar som klipper: hårt (går inte att rulla fram) eller mjukt (går att rulla). Tar varken rutan eller innehållet emot tryck går den inte att rulla
// sjalv: texten i e skärs också av e
function klipp(e, sjalv) {
  const L = []; let pos = st(e).position; if (pos === 'fixed' && !sjalv) return L;
  for (let p = sjalv ? e : e.parentElement; p && p !== document.documentElement; p = p.parentElement) { const s = st(p); if (p === e) { if (s.display === 'inline') continue; } else if (pos === 'absolute' && s.position === 'static' && s.transform === 'none') continue; if (p !== document.body && (s.overflowX !== 'visible' || s.overflowY !== 'visible')) { const b = box(p), dod = s.pointerEvents === 'none' && st(e).pointerEvents === 'none', rull = v => (v === 'auto' || v === 'scroll') && !dod; L.push({p, x:s.overflowX === 'visible' ? '' : rull(s.overflowX) ? 'mjuk' : 'hård', y:s.overflowY === 'visible' ? '' : rull(s.overflowY) ? 'mjuk' : 'hård', r:{l:b.l + p.clientLeft, t:b.t + p.clientTop, r:b.l + p.clientLeft + p.clientWidth, b:b.t + p.clientTop + p.clientHeight}}); } pos = s.position; if (pos === 'fixed') break; }
  return L;
}
const synlig = (e, r = box(e)) => { let a = {...r}; for (const k of klipp(e)) { if (k.x) { a.l = Math.max(a.l, k.r.l); a.r = Math.min(a.r, k.r.r); } if (k.y) { a.t = Math.max(a.t, k.r.t); a.b = Math.min(a.b, k.r.b); } } return snitt(a, {l:0, t:0, r:B, b:H}); };

// ---- vilken skärm som ligger överst. Det som ligger under en helskärm är täckt med flit
const traff = (x, y) => document.elementFromPoint(Math.min(B - 1, Math.max(0, x)), Math.min(H - 1, Math.max(0, y)));
const hel = e => { for (let p = e && e.closest(HEL); p; p = p.parentElement && p.parentElement.closest(HEL)) if (yta(snitt(box(p), {l:0, t:0, r:B, b:H})) > .95 * B * H) return p; return null; };
const over = [[B / 2, H / 2], [3, 3], [B - 3, H - 3]].map(p => hel(traff(...p))).find(Boolean) || null;
const aktiv = e => { if (e.closest('[inert]')) return false; if (!over || over.contains(e)) return true; const r = synlig(e); if (yta(r) < 1) return false; const t = traff((r.l + r.r) / 2, (r.t + r.b) / 2); return !!t && (e === t || e.contains(t)); };
const alfa = f => { const m = /rgba?\(([^)]+)\)/.exec(f); if (!m) return 0; const v = m[1].split(/[ ,/]+/); return v.length > 3 ? +v[3] : 1; };
const arRuta = e => { const s = st(e); return alfa(s.backgroundColor) > .25 || s.backgroundImage !== 'none' || ['Top', 'Left', 'Right', 'Bottom'].filter(k => parseFloat(s[`border${k}Width`]) >= 1 && s[`border${k}Style`] !== 'none' && alfa(s[`border${k}Color`]) > .15).length > 2; };

const alla = [...document.body.querySelectorAll('*')].filter(e => !e.closest('svg,script,style,template') && syns(e) && !dold(e) && aktiv(e));

// ---- 1. text som kapas eller sticker ut ur sin ruta
const rader = [];
for (const e of alla) for (const n of e.childNodes) {
  if (n.nodeType !== 3 || !n.textContent.trim()) continue; const g = document.createRange(); g.selectNodeContents(n); const fs = parseFloat(st(e).fontSize), tol = Math.max(3, fs * .22), K = klipp(e, true);
  // rutan som texten ska hålla sig i: den närmaste med bakgrund eller kant, så länge inget däremellan är fritt placerat
  let hem = null; for (let p = e; p && p !== document.body; p = p.parentElement) { if (arRuta(p)) { hem = p; break; } if (/absolute|fixed/.test(st(p).position)) break; }
  for (const q of g.getClientRects()) { const r = {l:q.left, t:q.top, r:q.right, b:q.bottom}; if (r.r - r.l < 2) continue; rader.push({e, r, hem}); let klar = false, mjukx = false, mjuky = false;
    for (const k of K) { const x = Math.max(k.r.l - r.l, r.r - k.r.r), y = Math.max(k.r.t - r.t, r.b - k.r.b) - tol + 1.5; if (k.x === 'mjuk') mjukx = true; if (k.y === 'mjuk') mjuky = true; if (k.x === 'hård' && !mjukx && x > 1.5) { saga('kapad text', e, k.p, r, `${Math.round(x)} px i sidled`, n.textContent); klar = true; break; } if (k.y === 'hård' && !mjuky && y > 1.5) { saga('kapad text', e, k.p, r, `${Math.round(y + tol - 1.5)} px i höjdled`, n.textContent); klar = true; break; } }
    if (klar) continue; const fx = Math.max(-r.l, r.r - B), fy = Math.max(-r.t, r.b - H) - tol + 1.5; if (!mjukx && fx > 1.5 || !mjuky && fy > 1.5) { saga('utanför fönstret', e, '', r, `${Math.round(Math.max(fx, fy))} px`, n.textContent); continue; }
    if (hem) { const rull = v => K.some(k => k[v] === 'mjuk' && hem.contains(k.p)), b = box(hem), x = rull('x') ? 0 : Math.max(b.l - r.l, r.r - b.r), y = rull('y') ? 0 : Math.max(b.t - r.t, r.b - b.b) - tol + 1.5; if (x > 1.5 || y > 1.5) saga('text utanför ruta', e, hem === e ? 'egen ruta' : hem, r, `${Math.round(Math.max(x, y))} px`, n.textContent); }
  }
}

// ---- 2. klickbart som täcks, kapas eller ligger utanför
for (const e of alla) {
  if (!e.matches(KLICK) || st(e).pointerEvents === 'none') continue; if (e.matches('input') && e.closest('label')) continue; const r = box(e), v = synlig(e), hela = yta(r); if (hela < 16) continue; const K = klipp(e), mjuk = K.some(k => k.x === 'mjuk' || k.y === 'mjuk');
  if (yta(v) < .7 * hela && !mjuk) { const k = K.find(k => k.x === 'hård' && (r.l < k.r.l - 2 || r.r > k.r.r + 2) || k.y === 'hård' && (r.t < k.r.t - 2 || r.b > k.r.b + 2)); saga(k ? 'kapad knapp' : 'utanför fönstret', e, k ? k.p : '', r, `${Math.round(100 * yta(v) / hela)} % syns`); }
  if (yta(v) < 100) continue; let n = 0, t = 0, mitt = null; const av = new Map();
  for (const a of [.12, .31, .5, .69, .88]) for (const b of [.16, .33, .5, .67, .84]) { const z = traff(v.l + (v.r - v.l) * a, v.t + (v.b - v.t) * b); n++; if (!z || z === e || e.contains(z) || z.contains(e)) continue; const l = z.closest('label'); if (l && (l.contains(e) || l === e)) continue; const h = hel(z); if (h && !h.contains(e)) continue; t++; let m = z; for (let p = z; p && p !== document.body && !p.contains(e); p = p.parentElement) if (arRuta(p) || p.id) m = p; av.set(m, (av.get(m) || 0) + 1); if (a === .5 && b === .5) mitt = m; }
  if (mitt || t / n >= .15) { const m = mitt || [...av].sort((a, b) => b[1] - a[1])[0][0]; saga('täckt knapp', e, m, v, `${Math.round(100 * t / n)} % täckt${mitt ? ', även mitten' : ''}`); }
}

// ---- 3. rutor över varandra. Bara den yttersta rutan i varje par nämns
const rutlos = new Set(rader.filter(q => !q.hem).map(q => q.e)), R = alla.filter(e => (arRuta(e) && e.tagName !== 'I' || rutlos.has(e)) && e !== over).map(e => ({e, r:synlig(e), text:!arRuta(e)})).filter(q => yta(q.r) >= 200 && yta(q.r) < .85 * B * H && Math.min(q.r.r - q.r.l, q.r.b - q.r.t) > 6), par = [];
for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; if (a.e.contains(b.e) || b.e.contains(a.e) || a.text && b.text) continue; const s = snitt(a.r, b.r); if (s.r - s.l > 3 && s.b - s.t > 3 && yta(s) > Math.max(30, .03 * Math.min(yta(a.r), yta(b.r)))) par.push([a, b, s]); }
for (const [a, b, s] of par) if (!par.some(([c, d]) => (c !== a || d !== b) && (c.e.contains(a.e) && d.e.contains(b.e) || d.e.contains(a.e) && c.e.contains(b.e)))) { const [x, y] = namn(a.e) < namn(b.e) ? [a, b] : [b, a]; saga('rutor över varandra', x.e, y.e, s, `${Math.round(s.r - s.l)} × ${Math.round(s.b - s.t)} px`); }
// två texter i samma ruta som går in i varandra
for (let i = 0; i < rader.length; i++) for (let j = i + 1; j < rader.length; j++) { const a = rader[i], b = rader[j]; if (a.e === b.e || a.hem !== b.hem || a.e.contains(b.e) || b.e.contains(a.e)) continue; const s = snitt(a.r, b.r), h = Math.min(a.r.b - a.r.t, b.r.b - b.r.t); if (s.r - s.l > 4 && s.b - s.t > .45 * h && yta(snitt(s, synlig(a.e))) > 20 && yta(snitt(s, synlig(b.e))) > 20) saga('text på text', a.e, b.e, s, `${Math.round(s.r - s.l)} × ${Math.round(s.b - s.t)} px`); }

// text som täcks av något, även av en knapp i samma ruta. Rutor som redan står som par ovan nämns inte igen.
// Medan punkterna provas tar allt emot tryck, annars hoppar träffen över det som bara visas
const allt = document.createElement('style'); allt.textContent = '*{pointer-events:auto!important}';
const malad = z => { const s = st(z); return z.ownerSVGElement ? s.fill !== 'none' && +s.fillOpacity > .25 : alfa(s.backgroundColor) > .25 || /url\(/.test(s.backgroundImage) || /^(IMG|CANVAS|VIDEO)$/.test(z.tagName) || z.matches(KLICK) && arRuta(z); };
const fast = (m, e) => { for (let p = m; p && !p.contains(e); p = p.parentElement) if (st(p).position === 'sticky') return true; return false; };
const tackt = [], skar = rader.map(q => klipp(q.e, true)); document.head.append(allt);
for (const [i, {e, r}] of rader.entries()) {
  const K = skar[i]; let v = snitt(r, {l:0, t:0, r:B, b:H}); for (const k of K) v = snitt(v, {l:k.x ? k.r.l : v.l, t:k.y ? k.r.t : v.t, r:k.x ? k.r.r : v.r, b:k.y ? k.r.b : v.b}); if (v.r - v.l < 4 || v.b - v.t < 4) continue;
  const n = Math.max(2, Math.ceil((v.r - v.l) / 5)), steg = (v.r - v.l) / n, av = new Map();
  for (let i = 0; i < n; i++) { const T = [];
    for (const y of [.3, .5, .7]) { const L = document.elementsFromPoint(v.l + steg * (i + .5), v.t + (v.b - v.t) * y), j = L.findIndex(z => z === e || e.contains(z)); if (j < 1) continue; const z = L.slice(0, j).find(z => !z.contains(e) && syns(z) && malad(z)); if (z) T.push(z); }
    if (T.length > 1) av.set(T[0], (av.get(T[0]) || 0) + 1); }
  for (const [z, antal] of av) { const px = antal * steg; if (px < 6) continue; const h = hel(z); if (h && !h.contains(e)) continue;
    let m = z; for (let p = z; p && p !== document.body && !p.contains(e); p = p.parentElement) if (arRuta(p) || p.id) m = p;
    if (fast(m, e) || K.some(k => (k.x === 'mjuk' || k.y === 'mjuk') && !k.p.contains(m)) || par.some(([a, b]) => a.e.contains(e) && b.e.contains(z) || b.e.contains(e) && a.e.contains(z))) continue;
    tackt.push([e, m, v, `${Math.round(px)} av ${Math.round(v.r - v.l)} px`]); }
}
allt.remove(); for (const q of tackt) saga('täckt text', ...q);

// ---- 4. för brett
const d = document.documentElement; if (B > bredd + 1) saga('bredare än fönstret', d, '', {l:0, t:0, r:B, b:20}, `${B} i stället för ${bredd} px`, ''); if (d.scrollWidth > B + 1) saga('bredare än fönstret', d, '', {l:0, t:0, r:B, b:20}, `${d.scrollWidth} av ${B} px`, '');
for (const e of alla) if (/auto|scroll/.test(st(e).overflowX) && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 20) saga('rullar i sidled', e, '', synlig(e), `${e.scrollWidth} px innehåll i ${e.clientWidth} px`);
// en ruta där varken den eller innehållet tar emot tryck går inte att rulla, och räknas i stället som kapad text
const last = e => st(e).pointerEvents === 'none' && [...e.children].every(c => st(c).pointerEvents === 'none');
// låga rutor där något ligger gömt: de går att rulla, men det märks inte
for (const e of alla) if (/auto|scroll/.test(st(e).overflowY) && !last(e) && e.clientHeight < 120 && e.clientHeight > 20 && e.scrollHeight > e.clientHeight + 8 && !e.matches('textarea,select')) saga('gömt i låg ruta', e, '', synlig(e), `${e.scrollHeight - e.clientHeight} px göms, ${e.clientHeight} px syns`);
// det som måste synas utan att rulla
for (const v of synas || []) { const L = [...document.querySelectorAll(v)].filter(e => syns(e) && !dold(e)); if (!L.length) { larm.set('måste synas|' + v, {sort:'måste synas', el:v, mot:'', matt:'finns inte på skärmen', text:'', r:[0, 0, B, 20], antal:1}); continue; }
  for (const e of L) { const r = box(e), s = synlig(e), del = yta(r) ? yta(s) / yta(r) : 0, t = del > .1 && traff((s.l + s.r) / 2, (s.t + s.b) / 2); if (del < .9) saga('måste synas', e, '', r, `${Math.round(100 * del)} % syns utan att rulla`); else if (t && t !== e && !e.contains(t) && !t.contains(e)) saga('måste synas', e, t, r, 'täckt'); } }
// ---- 5. bilder som inte kom fram
for (const e of alla) if (e.tagName === 'IMG' && e.complete && !e.naturalWidth) saga('bild saknas', e, '', box(e), '', e.getAttribute('src'));

const nr = {}, rutor = []; for (const e of alla) { const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).filter(Boolean).join(' '); if (!t && !arRuta(e) && !e.id) continue; const n = namn(e), k = nr[n] = (nr[n] || 0) + 1; rutor.push({n:k > 1 ? `${n} (${k})` : n, r:ut(box(e)), t:t.slice(0, 120)}); }
return {larm:[...larm.values()], rutor};
};
