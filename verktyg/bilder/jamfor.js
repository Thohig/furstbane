// Jämför två versioners bilder och mått, och gör de lätta bilderna till rapporten.
'use strict';
const fs = require('fs'), path = require('path'), {STANGD} = require('./fanga.js');

// körs i en tom sida: räknar olika bildpunkter exakt och målar skillnaden
const ISIDAN = async ({a, b, maska, tal}) => {
  const las = async u => { if (!u) return null; const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(i, 0, 0); return {c, g, w:c.width, h:c.height}; };
  const A = await las(a), B = await las(b), webp = c => c.toDataURL('image/webp', .86), ut = {a:A && webp(A.c), b:B && webp(B.c)}; if (!A || !B) return ut;
  const w = Math.max(A.w, B.w), h = Math.max(A.h, B.h), d = document.createElement('canvas'); d.width = w; d.height = h; const g = d.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalAlpha = .28; g.filter = 'grayscale(1)'; g.drawImage(B.c, 0, 0); g.filter = 'none'; g.globalAlpha = 1;
  const D = g.getImageData(0, 0, w, h), p = A.g.getImageData(0, 0, w, h).data, q = B.g.getImageData(0, 0, w, h).data, dold = new Uint8Array(w * h); for (const [x, y, b, h_] of maska) for (let j = Math.max(0, y); j < Math.min(h, y + h_); j++) dold.fill(1, j * w + Math.max(0, x), j * w + Math.min(w, x + b));
  const R = 16, cw = Math.ceil(w / R), ch = Math.ceil(h / R), rut = new Uint8Array(cw * ch); let n = 0;
  for (let i = 0; i < w * h; i++) { const o = i * 4; if (dold[i]) continue; if (Math.max(Math.abs(p[o] - q[o]), Math.abs(p[o + 1] - q[o + 1]), Math.abs(p[o + 2] - q[o + 2]), Math.abs(p[o + 3] - q[o + 3])) <= tal) continue; n++; D.data[o] = 214; D.data[o + 1] = 30; D.data[o + 2] = 90; D.data[o + 3] = 255; rut[(i / w / R | 0) * cw + (i % w / R | 0)] = 1; }
  g.putImageData(D, 0, 0); const omr = [];
  for (let s = 0; s < rut.length; s++) if (rut[s] === 1) { const ko = [s]; rut[s] = 2; let x0 = cw, y0 = ch, x1 = 0, y1 = 0; while (ko.length) { const i = ko.pop(), x = i % cw, y = i / cw | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = x + a, Y = y + b, k = Y * cw + X; if (X >= 0 && Y >= 0 && X < cw && Y < ch && rut[k] === 1) { rut[k] = 2; ko.push(k); } } } omr.push([x0 * R, y0 * R, (x1 - x0 + 1) * R, (y1 - y0 + 1) * R]); }
  omr.sort((a, b) => b[2] * b[3] - a[2] * a[3]); g.strokeStyle = '#0050d0'; g.lineWidth = 2; for (const o of omr.slice(0, 12)) g.strokeRect(...o);
  return {...ut, d:n ? webp(d) : null, antal:n, andel:n / (w * h), omraden:omr.slice(0, 12), olikstorlek:A.w !== B.w || A.h !== B.h};
};

// vad som har ändrats, i ord: rutor som kommit, gått, flyttats eller fått ny text
function iord(a, b) {
  const A = new Map(a.map(r => [r.n, r])), B = new Map(b.map(r => [r.n, r])), ut = [], skild = (p, q) => Math.max(...p.map((v, i) => Math.abs(v - q[i])));
  for (const [n, r] of B) { const f = A.get(n); if (!f) { ut.push({n, vad:'ny', t:r.t, v:r.r[2] * r.r[3]}); continue; } if (f.t !== r.t) ut.push({n, vad:'text', fran:f.t, till:r.t, v:1e6}); if (skild(f.r, r.r) > 1) { const [x, y, w, h] = r.r.map((v, i) => v - f.r[i]), D = []; if (Math.abs(w) > 1 || Math.abs(h) > 1) D.push(`storlek ${f.r[2]} × ${f.r[3]} → ${r.r[2]} × ${r.r[3]}`); if (Math.abs(x) > 1 || Math.abs(y) > 1) D.push(`flyttad ${x} åt höger, ${y} nedåt`); ut.push({n, vad:D.join(', '), v:r.r[2] * r.r[3]}); } }
  for (const [n, r] of A) if (!B.has(n)) ut.push({n, vad:'borta', t:r.t, v:r.r[2] * r.r[3]}); return ut.sort((a, b) => b.v - a.v).map(({v, ...x}) => x);
}

// brw är en hållbar webbläsare (fanga.js). Bilderna är stora, så varje sida byts efter 20 jämförelser. Då lämnar webbläsaren tillbaka minnet
const PER_SIDA = 20;
async function jamfor(brw, fore, efter, o) {
  const F = new Map((fore || []).map(r => [r.nyckel, r])), E = new Map(efter.map(r => [r.nyckel, r])), nycklar = [...new Set([...E.keys(), ...F.keys()])], ut = [], ko = [...nycklar], mapp = path.join(o.ut, 'bilder'); fs.mkdirSync(mapp, {recursive:true});
  const url = (m, r) => r && r.fil && fs.existsSync(path.join(m, r.fil)) ? 'data:image/png;base64,' + fs.readFileSync(path.join(m, r.fil)).toString('base64') : null, spara = (namn, u) => { const f = path.join(mapp, namn); if (!u) { fs.rmSync(f, {force:true}); return null; } fs.writeFileSync(f, Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')); return 'bilder/' + namn; };
  await Promise.all([0, 1, 2].map(async () => { let c = null, p = null, antal = 0; const bytSida = async () => { if (c) await c.close().catch(() => {}); c = null; c = await (await brw.sida()).newContext(); p = await c.newPage(); antal = 0; };
    try { for (let n; (n = ko.shift());) {
      const f = F.get(n), e = E.get(n), arg = {a:url(o.foremapp, f), b:url(o.eftermapp, e), maska:[...(f && f.maska || []), ...(e && e.maska || [])], tal:o.tolerans || 0}; let q;
      for (let forsok = 0; ; forsok++) try { if (!p || antal >= PER_SIDA) await bytSida(); q = await p.evaluate(ISIDAN, arg); antal++; break; } catch (x) { if (forsok >= 3 || !STANGD.test(x.message)) throw new Error(`Jämförelsen av ${n} gick inte: ${String(x.message).split('\n')[0]}`); p = null; }
      ut.push({nyckel:n, id:(e || f).id, namn:(e || f).namn, storlek:(e || f).storlek, sprak:(e || f).sprak, fore:f && {larm:f.larm, saknas:f.saknas, trasig:f.trasig, fel:f.fel, anm:f.anm, lage:f.lage}, efter:e && {larm:e.larm, saknas:e.saknas, trasig:e.trasig, fel:e.fel, anm:e.anm, lage:e.lage}, bildF:spara(n + '-fore.webp', q.a), bildE:spara(n + '-efter.webp', q.b), bildD:spara(n + '-skillnad.webp', q.d), antal:q.antal ?? null, andel:q.andel ?? null, omraden:q.omraden || [], ord:f && e && q.a && q.b ? iord(f.rutor, e.rutor) : []}); if (o.klar) o.klar(ut.length, nycklar.length);
    } } finally { if (c) await c.close().catch(() => {}); }
  }));
  const ord = new Map(nycklar.map((n, i) => [n, i])); return ut.sort((a, b) => ord.get(a.nyckel) - ord.get(b.nyckel));
}

// ---- bedömda larm. * betyder vad som helst. el och mot får stå i vilken ordning som helst
const monster = m => new RegExp('^' + String(m).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'), DOM = ['avsikt', 'fel', 'falskt'];
function bedomare(lista) {
  const L = lista.map((b, i) => { if (!DOM.includes(b.dom) || !b.varfor || !b.sort) throw new Error(`bedomda.json, rad ${i + 1}: sort, dom (${DOM.join(', ')}) och varfor måste finnas`); return {...b, sorter:[].concat(b.sort).map(monster), e:monster(b.el || '*'), m:monster(b.mot || '*'), sk:[].concat(b.skarm || '*').map(monster), st:[].concat(b.storlek || '*').map(monster), traffar:0}; });
  const f = (r, l) => { const b = L.find(b => b.sorter.some(m => m.test(l.sort)) && b.sk.some(m => m.test(r.id)) && b.st.some(m => m.test(r.storlek)) && (b.e.test(l.el) && b.m.test(l.mot) || b.e.test(l.mot) && b.m.test(l.el))); if (b) b.traffar++; return b ? {dom:b.dom, varfor:b.varfor} : {dom:'obedömt', varfor:''}; };
  f.oanvanda = () => L.filter(b => !b.traffar).map(b => `${[].concat(b.sort).join(', ')}: ${b.el || '*'} / ${b.mot || '*'}`); return f;
}
module.exports = {jamfor, bedomare, iord};
