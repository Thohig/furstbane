// Gör snabbare kopior av de två motorerna: motorer/<namn>-snabb.js. Bara rena räkningar byts ut (avstånd, sikt och rangordning vid kartbygget).
// Att resultatet är detsamma visas av likasnabb.js.
'use strict';
const fs = require('fs'), p = __dirname + '/motorer/';
const byt = (k, a, b, n = 1) => { const d = k.split(a); if (d.length !== n + 1) throw new Error(`${d.length - 1} träffar: ${a}`); return d.join(b); };
const rang = `{ const m = new Map(); o.forEach((v, i) => { if (!m.has(v)) m.set(v, i); }); return f.map(v => m.get(v) / N); }`;
const avst = `const DT = new Uint8Array(N * N); for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) DT[a * N + b] = distW(a, b, W);\n`;
const boll = `const BOLL = {}; const bollen = (i, r) => (BOLL[r] ||= Array.from({length:N}, (_, i) => { const o = []; for (let j = 0; j < N; j++) if (DT[i * N + j] <= r) o.push(j); return o; }))[i];\n`;
// Dijkstra med fack i stället för en lista som letas igenom. Samma ordning som förut: lägst kostnad först, vid lika den ruta som först hittades.
const kost = `{ const D = Array(N).fill(1e9), P = Array(N).fill(-1), F = [[from]], pos = new Int32Array(N), klar = new Uint8Array(N), C = new Int8Array(N).fill(-1); let nr = 1; D[from] = 0;
  for (let d = 0; d < F.length; d++) { const f = F[d]; if (!f) continue; if (f.length > 1) f.sort((a, b) => pos[a] - pos[b]);
    for (const i of f) { if (klar[i]) continue; klar[i] = 1; if (i !== from && block && block[i]) continue;
      for (const n of NB[i]) { let c = C[n]; if (c < 0) c = C[n] = cost(s, n, p); if (c && d + c < D[n]) { if (D[n] === 1e9) pos[n] = nr++; D[n] = d + c; P[n] = i; (F[d + c] ||= []).push(n); } } } }
  return {D, P}; }
`;
const nyKost = (k, huvud) => { const a = k.search(huvud), r = k.indexOf('\n', a), e = k.indexOf('return {D, P};', a), s = k.indexOf('}', e + 14); if (a < 0 || e < 0) throw new Error('costs'); const h = k.slice(a, r); return k.slice(0, a) + h.slice(0, h.lastIndexOf('{')) + kost + k.slice(s + 1); };
let k = fs.readFileSync(p + 'spel.js', 'utf8');
k = byt(k, 'return f.map(v => o.indexOf(v) / N);', rang);
k = byt(k, 'const dist = (a, b) => distW(a, b, W);', avst + boll + 'const dist = (a, b) => DT[a * N + b];');
k = byt(k, 'for (let j = 0; j < N; j++) if (dist(i, j) <= r) v[j] = 1;', 'for (const j of bollen(i, r)) v[j] = 1;');
k = nyKost(k, /function costs\(/); fs.writeFileSync(p + 'spel-snabb.js', k);
k = fs.readFileSync(p + 'ts.js', 'utf8').replace(/[ ]{2,}(?=[,)=:;{])/g, ' ');
k = byt(k, 'return f.map(v => o.indexOf(v) / N);', rang);
k = k.replace(/const dist = \(a\s*, b\s*\)\s*=> distW\(a, b, W\);/, () => avst + boll + 'const dist = (a, b) => DT[a * N + b];'); if (!k.includes('BOLL')) throw new Error('dist');
k = byt(k, 'for (let j = 0; j < N; j++) if (dist(i, j) <= r) v[j] = 1;', 'for (const j of bollen(i, r)) v[j] = 1;');
k = nyKost(k, /function costs\(/); fs.writeFileSync(p + 'ts-snabb.js', k); console.log('klart');
