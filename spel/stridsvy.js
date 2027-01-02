/* Byggd av bygg.mjs från klient/stridsvy.ts. Ändra inte här. 03e0fc4dcf5b33b1 */ // Stridsvyn i stil C: tuschade figurer på målad mark. Ritar en strid från engine.js och spelar upp rundans händelser.
// Allt räknas i 1600x900 och i meter på marken. Reglerna bor i motorn, här finns bara bild och rörelse.
/** Striden som den ritas. Proven skickar ibland en strid utan plats på kartan */

/** en panel som ligger fast över fältet, i CSS-px */

/** Hur vyn ska visas. lugn: nästan ingen rörelse. liten: det lilla brädet utan hjältar och ljud */








/** En målning av fältet, i samma mått som 1600x900. min: lägsta bredd/höjd på fönstret som den är till för */

/** Ett hinder på marken. Äldre data saknar mått och kan ha filens namn i ett annat fält. terr: markerna det passar på */


/** En hämtad miljö. hind och kullar är null när någon bild saknas */







/** Det en figur gör. upp är fallet baklänges */

/** En figur i en grupp. ox, oy är platsen i gruppen i meter, tx, ty dit den är på väg. ct är tiden i rörelsen, vit träffens blänk och ry lutningen */

/** En fallen figur. bort: tiden då den börjar tona bort, 0 = ligger kvar. kv, kh: farten när den kastas */


/** En trupp på brädet: alla dess figurer, platsen i meter och det som händer med den */














/** l är tiden som är kvar, L hela tiden */


/** En boll i ett moln. X, Y, S och Q räknas ut i moln(): platsen, skalan och radien på duken */




/** Det som skjuts, från punkt 0 till punkt 1. bg: hur högt bågen går */


/** q går från 0 till 1. x, y är platsen på duken och p bildpunkter per meter. En effekt på marken ritas i meter och får bara g och q */




/** Spelarens val, som sidan lägger in före varje bildruta. order och satta gäller truppernas id */

/** En vy över en strid. Vyn själv byggs upp steg för steg i ny() */





























;
(function () {
'use strict';
/** [första rutan, antal, rutor per sekund, slinga] */

/** En besvärjelse: målen, tiden till verkan, hur mörkt fältet blir och tiden till den andra truppens verkan */

/** Det som ritas bakifrån och fram: djupet, sorten och det som sorten behöver */



/** allt utom besvärjelserna har en trupp som gör något, och allt utom stegen ett mål */



/** Det som syns av en träff eller en läkning. fore: antalet innan */



/** tal efter truppens id eller rutans nummer */

/** En pil på brädet. mal: truppen som anfalls, och då är v vinkeln på dess ring. sk: ett skott */


const B = 1600, H = 900, TUSCH = '#17100f', TAU = 6.28319, E = ()        => window.Engine, ord = (k        , d           ) => window.Sprak.t(k, d);
const kl = (x        , a        , b        ) => x < a ? a : x > b ? b : x, mix = (a        , b        , t        ) => a + (b - a) * t, ss = (a        , b        , t        ) => { t = kl((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const duk = (w        , h        ) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const bild = (u        ) => new Promise                  ((r, x) => { const i = new Image(), t = setTimeout(() => x(new Error('Bilden dröjer: ' + u)), 60000); i.onload = () => { clearTimeout(t); r(i); }; i.onerror = () => { clearTimeout(t); x(new Error('Bilden saknas: ' + u)); }; i.src = u; });

// ---- trupper: [högst antal figurer, skala, höjd i meter]
const TY                               = {milis:[5, .70, 1.95], bage:[4, .70, 1.95], svard:[4, .70, 2.05], prast:[3, .72, 2.1], riddare:[2, .70, 2.55], gruv:[5, .80, 1.45], armb:[4, .80, 1.45], dvarg:[4, .82, 1.6], bjorn:[2, .68, 2.55], golem:[2, .84, 2.1],
  skelett:[5, .70, 1.95], gast:[4, .74, 2.1], lich:[3, .74, 2.2], vampyr:[3, .76, 2.0], bendrake:[1, .74, 1.3], alva:[3, .86, 2.05], alvb:[4, .70, 1.95], varg:[3, .74, 1.45], enhorn:[2, .62, 2.5], ent:[1, 1.02, 2.85],
  goblin:[5, .80, 1.1], orch:[4, .70, 2.05], grip:[2, .74, 2.0], cyklop:[2, .78, 3.15], troll:[2, .80, 2.8], drake:[1, .66, 3.2]};
// flygrutorna ligger så här högt över den stående rutan i arket: lyft och landning jämnas ut
const LYFT                              = {grip:.6, drake:.8};
const ty = (t        ) => TY[t] || (D && D.figurer[t]                                 )?.ty || [3, .7, 2];
// platser i gruppen: framåt (x) och djup (y). Figurerna står i sicksack så att ansiktena syns
const PLATS = [[], [[0, 0]], [[-.40, .26], [.36, -.24]], [[-.56, .02], [.04, .38], [.52, -.26]], [[-.70, -.10], [-.24, .36], [.24, -.34], [.68, .16]], [[-.74, .16], [-.40, -.34], [0, .40], [.36, -.24], [.72, .14]]];
// glest: i ett stort slag (fyra trupper eller fler på någon sida) visas högst tre små figurer per trupp, längre isär. Siffran visar antalet
const GLEST = [[], [[0, 0]], [[-.46, .26], [.42, -.24]], [[-.64, -.04], [.02, .42], [.62, -.30]]];
const STOR = (t        ) => ty(t)[0] <= 2, platser = (t        , n        , glest         ) => (glest && !STOR(t) && GLEST[n] || PLATS[n]).map(([x, y]) => STOR(t) ? [x * 1.15, y * .7] : [x, y]);
// trangt: fyra trupper eller fler på samma sida står rad vid rad. Då räcker en stor figur, annars skyms raden bakom
const antal = (t        , n0        , litet         , trangt         , glest         ) => glest && !STOR(t) ? Math.min(ty(t)[0], n0 < 2 ? 1 : n0 < 8 ? 2 : 3) : Math.min(litet ? Math.min(3, ty(t)[0]) : ty(t)[0], trangt && STOR(t) ? 1 : 9, n0 < 4 ? n0 : n0 < 6 ? 3 : n0 < 10 ? 4 : 5);
// klipp: [första rutan, antal, rutor per sekund, slinga]. Rutor från 100 ligger i truppens andra ark, namn-x
const KLIPP                               = {
  svard:{sta:[0, 6, 6, 1], ga:[6, 8, 12, 1], sla:[14, 8, 12.5], traff:[22, 3, 9], fall:[25, 8, 12]},
  bage:{sta:[0, 6, 5, 1], ga:[100, 6, 9, 1], sla:[106, 2, 3.4], skjut:[6, 8, 12], fall:[14, 8, 12]},
  riddare:{sta:[0, 4, 4, 1], ga:[4, 8, 15, 1], sla:[102, 2, 4], fall:[12, 6, 10]},
  lich:{sta:[0, 6, 5, 1], ga:[100, 6, 7, 1], sla:[106, 2, 3.4], skjut:[6, 8, 10]},
  bendrake:{sta:[0, 8, 7, 1], ga:[0, 8, 11, 1], sla:[8, 8, 9]}};
KLIPP.skelett = KLIPP.svard;
const NYTT           = {sta:[0, 1, 1, 1], ga:[1, 4, 8, 1], traff:[0, 1, 3]};
const klipp = (t        , k              ) => { const K = KLIPP[t] || NYTT; return K[k] || (k === 'upp' && K.fall) || K.sta; };
const LANG                                   = {sla:.66, skjut:.74, upp:.8, traff:.34, jubel:.9}, lang = (u                                ) => u.typ === 'drake' && u.k === 'sla' ? 1.02 : LANG[u.k];
function rutnr(u                                       ) {
  const t = Math.max(0, u.ct), K = KLIPP[u.typ];
  if (!K) { if (u.k === 'sla' || u.k === 'skjut') return u.typ === 'drake' ? (t < .3 ? 5 : t < .96 ? 6 : 0) : t < .3 ? 5 : t < .58 ? 6 : 0; if (u.k === 'jubel') return 5; if (u.k === 'ga') return 1 + (t * 8 | 0) % 4; return 0; }
  if (u.k === 'jubel') return K.sla && u.typ !== 'riddare' && u.typ !== 'bendrake' ? (K.skjut || K.sla)[0] + 3 : 0;
  const [s, n, f, loop] = klipp(u.typ, u.k), i = t * f | 0; if (u.k === 'upp') return K.fall ? s + n - 1 - Math.min(n - 1, i) : 0;
  return s + (loop ? i % n : Math.min(n - 1, i));
}

// arket och rutan i det: [ark, ruta, ark i ägarens färg]
const arkruta = (u             , f        )                           => { if (f < 100) return [u.typ, f, u.ark]; const n = u.typ + '-x'; return I[n] ? [n, f - 100, u.ark && u.ark !== u.typ ? n + u.ark.slice(u.typ.length) : n] : [u.typ, 0, u.ark]; };

// ---- bilder, laddas en gång för alla bräden
let D             = null , HM            , SC          , laddar                       = null; const I                                              = {}, M                               = {}, SIL                                       = {}, MASK                                                                    = {}, FALT                                      = {}, HIND               = [], STEN                      = [];
// figurerna tonas en gång i världens varma ljus
function tona(a      , mult = '#f0dcc2', gra = .14) { const c = duk(a.width, a.height), q = c.getContext('2d'); q .drawImage(a, 0, 0); q .globalCompositeOperation = 'multiply'; q .fillStyle = mult; q .fillRect(0, 0, c.width, c.height); q .globalCompositeOperation = 'saturation'; q .globalAlpha = gra; q .fillStyle = '#808080'; q .fillRect(0, 0, c.width, c.height); q .globalAlpha = 1; q .globalCompositeOperation = 'destination-in'; q .drawImage(a, 0, 0); return c; }
function ljusare(c                   ) { const q = c.getContext('2d') , a = duk(c.width, c.height); a.getContext('2d') .drawImage(c, 0, 0); q.globalCompositeOperation = 'color-dodge'; q.globalAlpha = .5; q.fillStyle = '#9a8a58'; q.fillRect(0, 0, c.width, c.height); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-over'; }
function sil(n        , f        ) { const k = n + f; if (SIL[k]) return SIL[k]; const a = I[n] , c = duk(a.width / 3, a.height / 3), q = c.getContext('2d'); q .drawImage(a, 0, 0, c.width, c.height); q .globalCompositeOperation = 'source-in'; q .fillStyle = f; q .fillRect(0, 0, c.width, c.height); return SIL[k] = c; }
// tyget i ägarens färg när båda sidor har samma rikes trupper, eller när de är neutrala: rött, blått, lila eller grönt tyg byter kulör, skinn och plåt rörs inte
const TYGF = [[342, 13, .42], [196, 236, .28], [250, 312, .22], [72, 160, .24]], NATUR = /varg|enhorn|ent|golem|gast/;
const hsl = (c        ) => { const n = parseInt(c.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, a = Math.max(r, g, b), i = Math.min(r, g, b), d = a - i, l = (a + i) / 2; return [d ? (a === r ? (g - b) / d + 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 % 360 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
function klad(n        , rike        , farg        ) {
  const k = n + '|' + farg; if (k in I) return I[k] ? k : n; I[k] = null;
  try { const a = I[n] , c = duk(a.width, a.height), q = c.getContext('2d', {willReadFrequently:true}); q .drawImage(a, 0, 0); const D_ = q .getImageData(0, 0, c.width, c.height), d = D_.data, [h0, h1, sm] = TYGF[rike], [H2, S2] = hsl(farg), grat = S2 < .3, h6 = grat ? .6 : H2 / 60, sk = grat ? .22 : 1, u = Math.abs(h6 % 2 - 1), V = h6 < 1 ? [1, 1 - u, 0] : h6 < 2 ? [1 - u, 1, 0] : h6 < 3 ? [0, 1, 1 - u] : h6 < 4 ? [0, 1 - u, 1] : h6 < 5 ? [1 - u, 0, 1] : [1, 0, 1 - u];
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; const r = d[i], g = d[i + 1], b = d[i + 2], x = Math.max(r, g, b), m = Math.min(r, g, b), z = x - m; if (z < 14 || z < sm * x) continue; const h = (x === r ? (g - b) / z + 6 : x === g ? (b - r) / z + 2 : (r - g) / z + 4) * 60 % 360; if (h0 > h1 ? h < h0 && h > h1 : h < h0 || h > h1) continue; const w = z * sk, o = grat ? m + z * .34 : m; d[i] = Math.min(255, o + w * V[0]); d[i + 1] = Math.min(255, o + w * V[1]); d[i + 2] = Math.min(255, o + w * V[2]); }
    q .putImageData(D_, 0, 0); I[k] = c; return k; } catch (e) { return n; }
}
// huvud och bröst ur arket, till truppknapparna: [framåt, höjd, sida] i meter
const BROST                               = {riddare:[.25, 1.95, 1.5], enhorn:[1.05, 1.75, 1.3], bjorn:[.35, 1.5, 1.9], varg:[.75, 1.05, .9], grip:[.65, 1.5, 1.2], drake:[1.25, 2.0, 1.5], bendrake:[1.5, .9, 1.7], ent:[.1, 1.95, 1.7], golem:[.1, 1.45, 1.15], troll:[.5, 1.8, 1.25], cyklop:[.25, 2.65, 1.25], orch:[.1, 1.75, 1.05], goblin:[.2, .85, .7], gruv:[.05, 1.1, .85], armb:[.1, 1.1, .85], dvarg:[.05, 1.15, .95], alva:[.1, 1.5, .95], lich:[.05, 1.75, 1.05], prast:[.05, 1.65, 1.0]};
function ikonbild(c                   , t        , farg        ) { if (!D || !Stridsvy.klar || !har([t])) return false; const m = finns(t), [bx, by, bs] = BROST[t] || [.05, 1.5, .9], s = bs * m.ppu, n = farg ? arkfor(t, farg) : t, q = c.getContext('2d') , w = c.width; q.clearRect(0, 0, w, w); q.save(); if (m.vand < 0) { q.translate(w, 0); q.scale(-1, 1); } q.imageSmoothingQuality = 'high'; const k = w / s, x = m.ax + bx * m.vand * m.ppu - s / 2, y = m.ay - by * m.ppu - s / 2; q.beginPath(); q.rect(-x * k, -y * k, m.w * k, m.h * k); q.clip(); q.drawImage(I[n] , -x * k, -y * k, I[n] .width * k, I[n] .height * k); q.restore(); return true; }
// bara den som inte redan bär sitt eget rikes färg klär om: neutrala, och den vars rikesfärg fienden har
function arkfor(t        , farg        , fiende         ) { const i = E().FAC.findIndex((f) => f.units.includes(t             )); if (i < 0 || NATUR.test(t)) return t; const [h, s] = hsl(farg), [a, b] = TYGF[i], inne = (H        ) => a > b ? H >= a || H <= b : H >= a && H <= b, gr = s < .3; if (!gr && inne(h)) return t; return gr || (fiende && hsl(fiende)[1] >= .3 && inne(hsl(fiende)[0])) ? (I[t + '-x'] && klad(t + '-x', i, farg), klad(t, i, farg)) : t; }
// mask för klick på kroppen, en sjättedels storlek. null om webbläsaren inte släpper ut bildpunkterna
function mask(n        ) { if (n in MASK) return MASK[n]; try { const a = I[n] , w = Math.ceil(a.width / 6), h = Math.ceil(a.height / 6), c = duk(w, h), q = c.getContext('2d', {willReadFrequently:true}); q .drawImage(a, 0, 0, w, h); const d = q .getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 70 ? 1 : 0; return MASK[n] = {w, h, m}; } catch (e) { return MASK[n] = null; } }
// trupper utan ark ritas en gång från vektorfigurerna, med samma sju rutor som de nya arken
const VIF                               = {goblin:['#7a4a2c', '#553020'], orch:['#8a3328', '#5c211c'], grip:['#8c6a34', '#614522'], cyklop:['#6a5236', '#4a3826'], troll:['#6b4c34', '#483223'], drake:['#a8382a', '#6c2220']};
function vektorark(n        ) {
  const h = {goblin:1.35, orch:1.95, grip:2.1, cyklop:2.6, troll:2.4, drake:3.0}[n          ] || 2, s = 210, w = 360, hh = 330, ax = 170, ay = 290, a = duk(w * 7, hh), q = a.getContext('2d'), c = VIF[n] || ['#8a7a66', '#5f5244'];
  q .ellipse = () => {}; (q       ).stroke = function (            p        ) { this.lineWidth = 4.4; CanvasRenderingContext2D.prototype.stroke.call(this, p); };
  [[0, 0, 0], [.05, 0, -5], [0, 4, 0], [-.05, 0, -5], [0, -4, 0], [-.17, -12, 0], [.21, 20, 2]].forEach(([r, x, y], i        ) => { q .save(); q .beginPath(); q .rect(i * w, 0, w, hh); q .clip(); q .translate(i * w + ax + x, ay + y); q .rotate(r); q .scale(.88, 1.1); if (window.sprite) window.sprite(q , n, 0, 0, s, c, false); q .restore(); });
  // skuggsida: figurens egen form förskjuten, så att det blir ett mörkt steg nedtill och bort från ljuset
  const m = duk(a.width, hh), g = m.getContext('2d'); g .drawImage(a, 0, 0); g .globalCompositeOperation = 'destination-out'; g .drawImage(a, -12, -9); g .globalCompositeOperation = 'source-in'; g .fillStyle = '#1c1230'; g .fillRect(0, 0, m.width, hh);
  const t = tona(a, '#cdb08c', .32), p = t.getContext('2d'); p .globalCompositeOperation = 'source-atop'; p .globalAlpha = .2; p .drawImage(m, -10, -12); p .globalAlpha = .5; p .drawImage(m, 0, 0); I[n] = t; M[n] = {w, h:hh, C:7, ax, ay, ppu:s / h, vand:1};
}
const finns = (t        ) => { if (!I[t]) { vektorark(t); if (D && D.figurer[t]) behov([t]); } return M[t]; };
// ---- arken hämtas när ett truppslag behövs, eftersom alla tillsammans tar över 100 MB minne. Tills ett ark är framme ritas vektorfiguren
const HAR                             = {}, PAGAR                                                     = {}, TON                            = {alva:'#fffaf0', vampyr:'#fff2ea', varg:'#fdeede'};
/** slag som lånar ett annat slags ark: flerspelets orm ser ut som Den tomma tronens */ const SAMMA                             = {orm:'stororm'};
const har = (L          ) => !!D && L.every(t => HAR[t] || !D.figurer[t]);
async function hamtaark(t        ) {
  const L = await Promise.all([t, t + '-x'].filter(n => D.figurer[n]).map(async n => { try { return {n, a:tona(await bild(`${BAS}${SAMMA[n] || n}.webp`), TON[n])}; } catch (e) { console.warn((e         ).message); return null; } }));
  if (!L[0]) return; for (const q of L) if (q) { I[q.n] = q.a; M[q.n] = D.figurer[q.n]; } if (t === 'alva') ljusare(I[t] );
  // vektorfiguren kan redan ha gett skuggor, masker och ombytta kläder. De görs om ur arket
  delete MASK[t]; for (const k in SIL) if (k.startsWith(t + '#') || k.startsWith(t + '|')) delete SIL[k];
  const i = E().FAC.findIndex((f) => f.units.includes(t             )); for (const k of Object.keys(I)) if (k.startsWith(t + '|')) { const farg = k.slice(t.length + 1); delete MASK[k]; delete I[k]; if (I[t + '-x']) klad(t + '-x', i, farg); klad(t, i, farg); }
  HAR[t] = 1;
}
const behov = async (L          ) => { await ladda(); await Promise.all([...new Set(L)].filter(t => D.figurer[t] && !HAR[t]).map(t => PAGAR[t] = PAGAR[t] || hamtaark(t).finally(() => { delete PAGAR[t]; }))); };
// målad sten utan tusch: den går inte att klicka på
function malasten(fro        ) {
  let s = fro * 7919 + 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647, c = duk(320, 260), q = c.getContext('2d'), blk = (x        , y        , r        , h        ) => { const P             = []; for (let i = 0; i <= 9; i++) { const a = Math.PI * (1 + i / 9); P.push([x + Math.cos(a) * r * (.86 + R() * .24), y + Math.sin(a) * h * (.8 + R() * .34)]); } P.push([x + r * .8, y + 16], [x - r * .75, y + 18]); q .save(); q .beginPath(); P.forEach(p => q .lineTo(p[0], p[1])); q .closePath(); q .clip(); q .fillStyle = '#5b5250'; q .fillRect(0, 0, 320, 260);
    const f = (X            , k        ) => { q .fillStyle = k; q .beginPath(); X.forEach(p => q .lineTo(p[0], p[1])); q .fill(); }; f([[x + r * .1, y - h * 1.3], [x + r * 1.3, y - h], [x + r * 1.3, y + 30], [x + r * .25, y + 30], [x - r * .05, y - h * .45]], '#3a3439'); f([[x - r * 1.3, y - h * 1.3], [x + r * .15, y - h * 1.3], [x - r * .02, y - h * .5], [x - r * .7, y - h * .34]], '#9a8a76');
    q .lineCap = 'round'; for (let i = 0; i < 150; i++) { const X = x + (R() - .5) * r * 2.2, Y = y - R() * h * 1.2 + 14, l = X < x ? 1 : 0; q .globalAlpha = .12 + R() * .2; q .strokeStyle = l ? (Y < y - h * .45 ? ['#b9a589', '#8f8071', '#c8b392'][i % 3] : ['#6d625c', '#4b4345', '#7c6b58'][i % 3]) : ['#2b272e', '#4a4247', '#3b3530'][i % 3]; q .lineWidth = 3 + R() * 7; q .beginPath(); q .moveTo(X, Y); q .lineTo(X + 8 + R() * 18, Y + (R() - .3) * 12); q .stroke(); } q .restore(); };
  blk(195 + R() * 20, 208, 74, 84 + R() * 30); blk(120 + R() * 12, 214, 84, 122 + R() * 26); blk(230, 224, 46, 44); q .globalAlpha = 1; return c;
}
function matljus(a      ) { const L = new Float32Array(3600); try { const c = duk(80, 45), q = c.getContext('2d', {willReadFrequently:true}); q .imageSmoothingQuality = 'high'; q .drawImage(a, 0, 0, 80, 45); const d = q .getImageData(0, 0, 80, 45).data; for (let y = 0; y < 45; y++) for (let x = 0; x < 80; x++) { let s = 0, w = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X > 79 || Y > 44) continue; const k = (Y * 80 + X) * 4; s += .3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2]; w++; } L[y * 80 + x] = s / w / 255; } } catch (e) { L.fill(.4); } return L; }
function morkt(L              , x        , y        ) { const u = kl(x / 20 - .5, 0, 78.99), v = kl(y / 20 - .5, 0, 43.99), i = u | 0, j = v | 0, f = u - i, h = v - j, k = j * 80 + i; return kl((.40 - mix(mix(L[k], L[k + 1], f), mix(L[k + 80], L[k + 81], f), h)) * 1.15, 0, .32); }
const GLOD                                        = {}; function glod(c        ) { if (GLOD[c]) return GLOD[c]; const d = duk(256, 256), q = d.getContext('2d'), g = q .createRadialGradient(128, 128, 0, 128, 128, 128); ([[0, '88'], [.26, '88'], [.275, '4a'], [.56, '4a'], [.575, '22'], [.93, '22'], [.945, '00'], [1, '00']]                      ).forEach(([p, a]) => g.addColorStop(p, c + a)); q .fillStyle = g; q .fillRect(0, 0, 256, 256); return GLOD[c] = d; }
const faltnamn = (t        ) => { const f = D.falt; return typeof f === 'string' ? f : (f && (f[t] || f.g || Object.values(f)[0])) || 'falt.webp'; };
// D.faltbild = [{fil, liten, x, y, w, h, min}]: målningar större än de gamla 0, 0, 1600, 900, i samma mått. min = lägsta bredd/höjd på fönstret som bilden är till för
let BAS = 'strid/', RUN                          = null, runPa                       = null; const hamtaRun = () => runPa ||= bild(BAS + 'runsten.webp').then((a) => { RUN = a; }, (e       ) => { console.warn(e.message); }); // Grims runsten finns bara i Den tomma tronen och hämtas först när den ställs upp
 const hamtas                                               = {}, falten = (m                       ) => m ? m.falt : D.faltbild || [{fil:faltnamn('g'), x:0, y:0, w:B, h:H}], faltval = (w        , h        , m                       ) => falten(m).find((q) => w / h >= (q.min || 0)) || falten(m)[falten(m).length - 1];
// den mindre filen räcker när målningen ändå visas högst så stor
const faltfil = (q          , w        , h        ) => q.liten && Math.min(w, Math.max(h * 1.45, 1)) * Math.min(2, window.devicePixelRatio || 1) / 1484 < q.w / 2400 * .9 ? q.liten : q.fil;
const hamtafalt = (n        ) => FALT[n] ? Promise.resolve(FALT[n]) : hamtas[n] = hamtas[n] || bild(BAS + n).then(a => FALT[n] = a, e => { setTimeout(() => delete hamtas[n], 5000); throw e; });
// ---- miljöer (strid/miljoer.js): eget fält, egna hinder och egna kullar. Stridsvy.miljo(namn) hämtar en miljö och svarar sant när den går att visa. Bara den storlek av fältet som fönstret behöver hämtas.
// En vy tar den miljö som är hämtad när vyn skapas (opt.miljo) och behåller den hela striden. Annars, och om fältets bild saknas, visas dagens fält med dagens hinder och kullar. Vilka rutor som är spärrade avgör motorn (b.obs)
const MI                                  = {}, MIL                                       = {};
async function hamtamiljo(n        ) {
  await ladda(); const q = (D.miljoer || {})[n]; if (!q || !D.faltbild) return false;
  const falt = D.faltbild.map((f) => { const t = `falt-${n}-${/hog/.test(f.fil) ? 'hog' : 'bred'}`; return {...f, fil:t + '.webp', liten:t + '-liten.webp'}; }), hel = async       (L     , f                      ) => { try { return await Promise.all(L.map(f)); } catch (e) { console.warn((e         ).message); return null; } };
  const [, hind, kull] = await Promise.all([hamtafalt(faltfil(faltval(innerWidth, innerHeight, {falt}), innerWidth, innerHeight)), hel(q.hinder, async (h            ) => ({...h, a:await bild(BAS + h.fil)})), hel(q.kullar, (k       ) => bild(BAS + k.fil))]);
  MI[n] = {namn:n, falt, hind, kullar:kull && q.kullar}; return true;
}
const miljo = (n        ) => !n ? Promise.resolve(false) : MIL[n] = MIL[n] || hamtamiljo(n).catch(e => { console.warn(e.message); return false; }).then(ok => { if (!ok || !MI[n].hind || !MI[n].kullar) delete MIL[n]; return ok; }); // det som saknades hämtas igen vid nästa strid
function ladda(bas = 'strid/') {
  if (laddar) return laddar;
  return laddar = (async () => {
    D = window.STRID_DATA; if (!D || !window.Engine) throw new Error('engine.js och strid/data.js måste laddas före stridsvyn'); HM = D.HM; SC = D.SC;
    BAS = bas; if (D.faltbild) await hamtafalt(faltfil(faltval(innerWidth, innerHeight), innerWidth, innerHeight)).catch((e) => { console.warn(e.message); D.faltbild = null; }); if (!D.faltbild) { const F = [...new Set(['g', 'f', 'h'].map(faltnamn))]; await Promise.all(F.map(async (n, i) => { try { FALT[n] = await bild(bas + n); } catch (e) { if (!i) throw e; } })); }
    await Promise.all([...(D.hinder || []).map(async (h, i) => { const o = typeof h === 'string' ? {fil:h}               : h, n = (o.fil || o.namn || o.n || o.src) ; try { const a = await bild(bas + (/\.\w+$/.test(n) ? n : n + '.webp')); HIND[i] = {...o, a}; } catch (e) { console.warn((e         ).message); } })]);
    for (let i = 0; i < 4; i++) STEN[i] = malasten(i + 1); for (const n in TY) if (!D.figurer[n]) finns(n); Stridsvy.klar = true;
  })().catch(e => { laddar = null; throw e; });
}

// ---- marken
const S = 1.12, HW = S * Math.sqrt(3), hx = (i        ) => HW * (i % 7 - 3 + .5 * ((i / 7 | 0) & 1)) - .45, hy = (i        ) => 1.5 * S * (2 - (i / 7 | 0));
const proj = (x        , y        ) => { const w = HM[2][0] * x + HM[2][1] * y + HM[2][2]; return [(HM[0][0] * x + HM[0][1] * y + HM[0][2]) / w, (HM[1][0] * x + HM[1][1] * y + HM[1][2]) / w]; };
const pos = (x        , y        ) => { const q = proj(x, y); q.push(SC[0] * q[1] + SC[1]); return q; };
function mark(X        , Y        ) { const [a, b, c] = HM[0], [d, e, f] = HM[1], [g, h, i] = HM[2], A = e * i - f * h, B_ = c * h - b * i, C = b * f - c * e, F = f * g - d * i, G = a * i - c * g, K = c * d - a * f, L = d * h - e * g, N = b * g - a * h, O = a * e - b * d, w = L * X + N * Y + O; return [(A * X + B_ * Y + C) / w, (F * X + G * Y + K) / w]; }
// ritar i meter på marken kring en punkt
function pamark(g      , x        , y        , f                   ) { const a = proj(x, y), b = proj(x + .5, y), c = proj(x, y + .5); g.save(); g.transform((b[0] - a[0]) * 2, (b[1] - a[1]) * 2, (c[0] - a[0]) * 2, (c[1] - a[1]) * 2, a[0], a[1]); f(g); g.restore(); }
const hexbana = (i        , r        ) => { const p = new Path2D(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, q = proj(hx(i) + Math.cos(a) * S * r, hy(i) + Math.sin(a) * S * r); p.lineTo(q[0], q[1]); } p.closePath(); return p; };

// ---- moln: alla bollar av en sort ritas i lager och flyter ihop till en form. [kontur, mörk, ljus, täckning, ljusdel, svans]
const MF                                                                                                                           = {damm:[0, '#bd9b6b', '#d3b483', .5, .62], rok:[0, '#2c2535', '#40374b', .55, .62], stoft:[0, '#6f665f', '#978a7a', .7, .6], eld:['#07331c', '#1fae52', '#a8ff9c', .96, .44, 1.7], eldr:['#3d0f0a', '#dd5a1c', '#ffd777', .96, .46, 1.7], magi:['#07331c', '#28c768', '#c6ffc4', .95, .5, 2.4], guld:['#5a3208', '#f0ac2c', '#fff1b4', .95, .52, 2.2], lila:['#1f0d33', '#7a3fb4', '#d3a4f2', .94, .48, 2.2], blod:['#2c060c', '#a81a2c', '#f0707a', .94, .4, 1.8], lov:['#16290f', '#5a9a34', '#d8d266', .95, .45, 2]};
function moln(g      , v           , Q            , n          ) {
  const c = g.canvas, m = g.getTransform(), F = MF[n], w = c.width >> 1, h = c.height >> 1; if (!v.dk) v.dk = duk(1, 1); if (v.dk.width !== w || v.dk.height !== h) { v.dk.width = w; v.dk.height = h; }
  const q = v.dk.getContext('2d') ; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.setTransform(m.a / 2, 0, 0, m.d / 2, m.e / 2, m.f / 2);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of Q) { const a = pos(p.x, p.y), s = a[2], e = p.l / p.L; p.X = a[0]; p.Y = a[1] - p.h * s; p.S = s; p.Q = p.r * s * .62 * Math.min(1, e * 1.7) * Math.min(1, (1 - e) * 6 + .3); const R = p.Q * 3 + 8; x0 = Math.min(x0, p.X - R); x1 = Math.max(x1, p.X + R); y0 = Math.min(y0, p.Y - R); y1 = Math.max(y1, p.Y + R); }
  for (let L = F[0] ? 0 : 1; L < 3; L++) { q.fillStyle = F[L]          ; q.beginPath(); for (const p of Q) { const r = p.Q, R = r * (L > 1 ? F[4] : 1) + (L ? 0 : .032) * p.S * Math.min(1, r / p.S * 12), Y0 = p.Y - (L > 1 ? .18 * r : 0), x = p.X;
    if (F[0]) { const b = Math.sin(x * .13 + p.Y * .07) * .5; q.moveTo(x + R, Y0); q.arc(x, Y0, R, 0, Math.PI); q.quadraticCurveTo(x - R * .95, Y0 - R * .9, x + R * b, Y0 - R * F[5] ); q.quadraticCurveTo(x + R * .95, Y0 - R * .9, x + R, Y0); }
    else for (const [a, b, k] of [[-.75, .22, .62], [.05, -.12, .85], [.8, .2, .58]]) { const X = x + a * r, Y = Y0 + b * r; q.moveTo(X + R * k, Y); q.arc(X, Y, R * k, 0, 7); } } q.fill(); }
  const X = Math.max(0, (x0 * m.a + m.e) / 2 | 0), Y = Math.max(0, (y0 * m.d + m.f) / 2 | 0), W = Math.min(w, Math.ceil((x1 * m.a + m.e) / 2)) - X, Z = Math.min(h, Math.ceil((y1 * m.d + m.f) / 2)) - Y; if (W < 1 || Z < 1) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = F[3]; g.drawImage(v.dk, X, Y, W, Z, X * 2, Y * 2, W * 2, Z * 2); g.restore();
}
function stjarna(g      , x        , y        , r        , b        , f = ['#1a1012', '#ffd45e', '#fffbe8']) { for (let L = 0; L < 3; L++) { const k = [1.18, 1, .58][L]; g.fillStyle = f[L]; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + b, R = r * k * (i & 1 ? .42 : i % 4 ? 1 : .78); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.closePath(); g.fill(); } }
const ljus = (g      , c        , x        , y        , r        , a        , ky = 1) => { if (a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.translate(x, y); g.scale(1, ky); g.drawImage(glod(c), -r, -r, r * 2, r * 2); g.restore(); };
const tusch = (g      , f        , w        , bana            ) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); bana(); g.strokeStyle = TUSCH; g.lineWidth = w * 1.9; g.stroke(); g.strokeStyle = f; g.lineWidth = w; g.stroke(); };
function klump(g      , x        , y        , r        , a        , f = ['#17100f', '#6a605c', '#a49686']) { g.save(); g.translate(x, y); g.rotate(a); for (let L = 0; L < 3; L++) { g.fillStyle = f[L]; g.beginPath(); for (let i = 0; i < 7; i++) { const b = i / 7 * TAU, R = r * [1.12, 1, .6][L] * (i % 3 ? 1 : .8); g.lineTo(Math.cos(b) * R - (L > 1 ? r * .22 : 0), Math.sin(b) * R * .86 - (L > 1 ? r * .24 : 0)); } g.closePath(); g.fill(); if (L === 1) { g.fillStyle = '#17100f55'; g.beginPath(); g.moveTo(r * .1, r * .1); g.lineTo(r, -r * .2); g.lineTo(r * .8, r * .7); g.lineTo(-r * .3, r * .85); g.closePath(); g.fill(); } } g.restore(); }
function blad(g      , x        , y        , r        , a        , f        ) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = f; g.strokeStyle = TUSCH; g.lineWidth = r * .22; g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * .8, r, 0); g.quadraticCurveTo(0, r * .8, -r, 0); g.stroke(); g.fill(); g.restore(); }

// ---- märken och magi
const MFARG = ['#ffd45e', '#8fc4ea', '#b57be8', '#8fd65a'];
const tecken                                                      = {
  guard(g      , r        ) { g.fillStyle = '#d9b45c'; g.beginPath(); g.moveTo(-r * .72, -r * .7); g.lineTo(r * .72, -r * .7); g.quadraticCurveTo(r * .75, r * .35, 0, r * .9); g.quadraticCurveTo(-r * .75, r * .35, -r * .72, -r * .7); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#8d6424'; g.beginPath(); g.moveTo(0, -r * .7); g.lineTo(r * .72, -r * .7); g.quadraticCurveTo(r * .75, r * .35, 0, r * .9); g.fill(); },
  bless(g      , r        ) { g.fillStyle = '#ffd45e'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, R = i & 1 ? r * .55 : r; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#fff8dc'; g.fillRect(-r * .1, -r * .42, r * .2, r * .84); g.fillRect(-r * .32, -r * .22, r * .64, r * .2); },
  stone(g      , r        ) { g.fillStyle = '#9fa3ab'; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i / 6 * TAU) * r * .9, Math.sin(i / 6 * TAU) * r * .86); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#5d6470'; g.beginPath(); g.moveTo(r * .9, 0); g.lineTo(r * .45, r * .75); g.lineTo(-r * .45, r * .75); g.lineTo(0, r * .1); g.fill(); g.fillStyle = '#d07a3c'; g.fillRect(-r * .12, -r * .45, r * .24, r * .5); },
  curse(g      , r        ) { g.fillStyle = '#d9c6ee'; g.beginPath(); g.arc(0, -r * .12, r * .78, 2.5, 7); g.lineTo(r * .4, r * .85); g.lineTo(-r * .4, r * .85); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#4c1f73'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * .1, r * .06); g.lineTo(s * r * .58, -r * .3); g.lineTo(s * r * .55, r * .14); g.lineTo(s * r * .3, r * .24); g.fill(); } g.beginPath(); g.moveTo(0, r * .16); g.lineTo(r * .1, r * .36); g.lineTo(-r * .1, r * .36); g.fill(); g.fillRect(-r * .22, r * .42, r * .1, r * .4); g.fillRect(r * .08, r * .42, r * .1, r * .4); },
  hold(g      , r        ) { const w = g.lineWidth; for (const [f, b] of [[TUSCH, r * .34 + w], ['#7fae3e', r * .3]]                      ) { g.strokeStyle = f; g.lineWidth = b; g.beginPath(); g.moveTo(-r * .8, r * .7); g.quadraticCurveTo(-r * .7, -r * .9, 0, -r * .2); g.quadraticCurveTo(r * .7, r * .5, r * .75, -r * .75); g.moveTo(0, -r * .2); g.lineTo(r * .1, r * .8); g.stroke(); } }};
function ikon(g      , k            , x        , y        , r        ) { g.save(); g.translate(x, y); g.strokeStyle = TUSCH; g.lineWidth = r * .34; g.lineJoin = g.lineCap = 'round'; tecken[k](g, r); g.restore(); }
function pelare(g      , x        , y        , w        , h        , f                         , a        ) { g.save(); g.globalCompositeOperation = 'lighter'; for (const [k, b] of [[1, .28], [.66, .34], [.3, .5]]) { g.globalAlpha = a * b; g.fillStyle = f; g.beginPath(); g.moveTo(x - w * k * .72, y - h); g.lineTo(x + w * k * .72, y - h); g.lineTo(x + w * k, y); g.ellipse(x, y, w * k, w * k * .3, 0, 0, Math.PI); g.closePath(); g.fill(); } g.restore(); }
// rötter som växer upp ur marken och griper runt fötterna. q = hur långt de har växt
function rotter(g      , x        , y        , p        , q        , n = 7) { for (let i = 0; i < n; i++) { const a = i / n * TAU + .4, X = x + Math.cos(a) * p * .84, Y = y + Math.sin(a) * p * .27, h = p * (.42 + (i * 37 % 10) * .04) * q, d = -Math.cos(a) * p * .42 * q; if (Math.sin(a) < -.75) continue; tusch(g, i & 1 ? '#6d4a2a' : '#57702c', p * .055 * (.5 + q * .5), () => { g.moveTo(X, Y); g.quadraticCurveTo(X - d * .5, Y - h * .8, X + d * .6, Y - h); g.quadraticCurveTo(X + d * 1.3, Y - h * 1.05, X + d * 1.15, Y - h * .6); }); } }
function spricka(g      , fro        , r        , q        ) { let s = fro * 131 + 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; g.lineCap = 'round'; g.lineJoin = 'round'; for (let L = 0; L < 2; L++) { s = fro * 131 + 7; g.strokeStyle = L ? '#e08a3c' : '#160d0b'; for (let i = 0; i < 7; i++) { let a = i / 7 * TAU + R() * .5, x = 0, y = 0; g.beginPath(); g.moveTo(0, 0); for (let k = 0; k < 4; k++) { a += (R() - .5) * 1.1; x += Math.cos(a) * r * .3 * q; y += Math.sin(a) * r * .3 * q; if (L && k > 1) continue; g.lineTo(x, y); g.lineWidth = L ? .035 : .19 - k * .045; g.stroke(); g.beginPath(); g.moveTo(x, y); } } } }

// besvärjelserna. T = målen, imp = tid till verkan
const MAGI                            = {
  ljus:{imp:.5, f(v           , [T]               ) { v.fx(T.x, T.y + .7, 1.25, (g      , q        , x        , y        , p        ) => pelare(g, x, y + p * .3, p * 1.05, y + 60, '#e8a83c', ss(0, .25, q) * (1 - ss(.7, 1, q)))); v.regn(T, 'guld', 16, .1, .8); }},
  signa:{imp:.55, f(v           , [T]               ) { v.fx(T.x, T.y - .6, 1.3, (g      , q        , x        , y        , p        ) => { const a = ss(0, .2, q) * (1 - ss(.75, 1, q)), h = mix(2.6, 1.9, ss(0, .5, q)) * p; ljus(g, '#ffd45e', x, y - h, p * 1.5, a * .8); g.globalAlpha = a; for (const [f, w] of [[TUSCH, .15], ['#ffd45e', .085], ['#fff6cf', .03]]                      ) { g.strokeStyle = f; g.lineWidth = w * p; g.beginPath(); g.ellipse(x, y - h, p * .62, p * .2, 0, 0, 7); g.stroke(); } for (let i = 0; i < 8; i++) { const b = i / 8 * TAU + q * 2; g.strokeStyle = '#ffe9a0'; g.lineWidth = p * .035; g.beginPath(); g.moveTo(x + Math.cos(b) * p * .78, y - h + Math.sin(b) * p * .26); g.lineTo(x + Math.cos(b) * p * 1.02, y - h + Math.sin(b) * p * .34); g.stroke(); } g.globalAlpha = 1; }); v.regn(T, 'guld', 9, .35, .6); }},
  dom:{imp:.62, mork:.42, f(v           , [T]               ) { v.fx(T.x, T.y - .7, 1.2, (g      , q        , x        , y        , p        ) => { const f = ss(.12, .5, q), a = 1 - ss(.68, 1, q); if (q < .5) pelare(g, x, y, p * .4, y + 20, '#ffcf5e', f * .7); else pelare(g, x, y, p * 1.15, y + 20, '#ffd977', a);
      // svärdet av ljus
      const h = mix(-7, 0, ss(.1, .5, q) ** 2) * p, Y = y + h; g.globalAlpha = a; for (const [c, k] of [[TUSCH, 1.35], ['#ffc83e', 1], ['#fffbe6', .5]]                      ) { const w = p * .15 * k; g.fillStyle = c; g.beginPath(); g.moveTo(x, Y + p * .1 * k); g.lineTo(x + w, Y - p * .35); g.lineTo(x + w, Y - p * 2.7); g.lineTo(x - w, Y - p * 2.7); g.lineTo(x - w, Y - p * .35); g.closePath(); g.fill(); g.fillRect(x - p * .52 * (k > 1 ? 1.08 : k), Y - p * 2.86 - w * .4, p * 1.04 * (k > 1 ? 1.08 : k), w * 1.2); g.fillRect(x - w * .55, Y - p * 3.35, w * 1.1, p * .6); } g.globalAlpha = 1; }); v.om(.6, () => { v.skaka(9); v.small(T, 1.25); v.gnist(T.x, T.y - .2, .3, 26, '#ffe08a', 1.6); v.damm(T.x, T.y, 8, 1.5); v.regn(T, 'guld', 10, 0, .25); }); }},
  hud:{imp:.5, f(v           , [T]               ) { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, x = T.x + Math.cos(a) * .85, y = T.y + Math.sin(a) * .7, r = .11 + v.R() * .1, s = v.R() * 6; v.fx(x, y, 1.15, (g      , q        , X        , Y        , p        ) => { const h = Math.sin(Math.min(1, q * 1.5) * 1.57) * (.7 + (i % 3) * .5) * (1 - ss(.6, 1, q) * .9), k = ss(.35, .65, q) * .75; klump(g, mix(X, pos(T.x, T.y)[0], k), Y - h * p, r * p * (1 - ss(.75, 1, q)), s + q * 3, i % 3 ? undefined : ['#17100f', '#3d6d94', '#9fd2f2']); }); } v.damm(T.x, T.y, 7, 1.2, 'stoft'); v.om(.5, () => { v.skaka(2.5); v.fx(T.x, T.y - .6, .5, (g      , q        , x        , y        , p        ) => ljus(g, '#8fc4ea', x, y - p * .7, p * 1.7 * (.5 + q), (1 - q) * .9)); }); }},
  klippa:{imp:.6, f(v           , [T]               ) { v.fx(T.x, T.y - .1, .6, (g      , q        ) => { g.globalAlpha = .55 * q; g.fillStyle = '#0c0808'; g.beginPath(); g.arc(0, 0, .25 + .65 * q, 0, 7); g.fill(); }, 1); v.fx(T.x, T.y - .7, .6, (g      , q        , x        , y        , p        ) => { const e = q * q; klump(g, x - (1 - e) * p * 2.6, y - p * (.4 + (1 - e) * 7), p * .66, q * 5); });
    v.om(.6, () => { v.skaka(10); v.small(T, 1.3); v.damm(T.x, T.y, 16, 2.1, 'stoft'); v.sten(T.x, T.y - .3, 12, 3.2); v.spr(T, 1.1, 3); }); }},
  skalv:{imp:.62, f(v           , L               ) { v.skaka(9, .95); L.forEach((T             , i        ) => { v.spr(T, 1.5, 3.5, i * .05); for (let k = 0; k < 3; k++) v.om(.12 + k * .22 + i * .03, () => { v.damm(T.x, T.y, 5, 1.4, 'stoft'); v.sten(T.x + (v.R() - .5), T.y - .2, 4, 2.2); }); }); }},
  stold:{imp:.45, f(v           , [T, U]               ) { v.fx(T.x, T.y - .6, 1.1, (g      , q        , x        , y        , p        ) => ljus(g, '#b050e0', x, y - p * .8, p * 1.5, Math.sin(q * 3.14) * .8)); v.om(.3, () => { v.regn(T, 'lila', 10, 0, .3); if (U && U !== T) for (let i = 0; i < 18; i++) v.om(i * .02, () => v.flod(T, U, i & 1 ? 'lila' : 'magi', .5)); else v.regn(T, 'magi', 8, .1, .5); }); }, andra:.42},
  svag:{imp:.55, mork:.2, f(v           , [T]               ) { v.fx(T.x, T.y - .6, 1.3, (g      , q        , x        , y        , p        ) => { const a = ss(0, .25, q) * (1 - ss(.75, 1, q)), r = p * mix(.95, .5, ss(.1, .6, q)); ljus(g, '#9a48d8', x, y - p * 2.0, r * 2, a * .8); g.globalAlpha = a; ikon(g, 'curse', x, y - p * mix(2.6, 1.95, ss(.1, .6, q)), r); g.globalAlpha = 1; }); for (let i = 0; i < 14; i++) v.om(.2 + i * .035, () => { const a = v.R() * TAU; v.puff('lila', T.x + Math.cos(a) * .7, T.y + Math.sin(a) * .5, 1.7, {vh:-1.9, l:.7, r:.12}); }); }},
  vack:{imp:.55, mork:.3, f(v           , [T]               ) { v.fx(T.x, T.y, 1.5, (g      , q        ) => { g.globalAlpha = Math.sin(q * 3.14); for (const [f, w] of [['#07331c', .2], ['#28c768', .11], ['#d6ffd0', .035]]                      ) { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.arc(0, 0, .95, 0, 7); for (let i = 0; i <= 5; i++) { const a = i * 2.5133 + q; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * .95, Math.sin(a) * .95); } g.stroke(); } }, 1); v.fx(T.x, T.y - .6, 1.4, (g      , q        , x        , y        , p        ) => ljus(g, '#2fe070', x, y - p * .3, p * 2, Math.sin(q * 3.14) * .75, .6)); for (let i = 0; i < 26; i++) v.om(i * .035, () => { const a = v.R() * TAU; v.puff('magi', T.x + Math.cos(a) * .9, T.y + Math.sin(a) * .75, .05, {vh:.9 + v.R() * 1.2, l:.75, r:.15}); }); }},
  rot:{imp:.6, f(v           , [T]               ) { v.fx(T.x, T.y - .9, 1.2, (g      , q        , x        , y        , p        ) => { const a = pos(T.x, T.y); g.globalAlpha = 1 - ss(.82, 1, q); rotter(g, a[0], a[1], p, ss(0, .5, q) * 1.5, 11); g.globalAlpha = 1; }); v.fx(T.x, T.y, 1.2, (g      , q        ) => { g.globalAlpha = 1 - ss(.7, 1, q); spricka(g, 5, 1.1, ss(0, .3, q)); }, 1); v.damm(T.x, T.y, 8, 1.2); v.lovregn(T, 8, 1); }},
  tagg:{imp:.6, f(v           , L               ) { L.forEach((T             , k        ) => { const N = k ? 8 : 18; v.fx(T.x, T.y - .7, 1.15, (g      , q        , x        , y        , p        ) => { const a = ss(0, .2, q) * (1 - ss(.8, 1, q)); g.globalAlpha = a; for (let i = 0; i < N; i++) { const b = i * 2.399 + q * 11, h = (i * 53 % 17) / 17, r = p * (.55 + .55 * h) * (1.1 - q * .3), X = x + Math.cos(b) * r, Y = y - p * (.1 + h * 1.9) + Math.sin(b) * r * .3, c = b + 1.57; if (i % 3) blad(g, X, Y, p * .12, c, i % 2 ? '#6aa03a' : '#d99a32'); else { g.fillStyle = TUSCH; g.beginPath(); g.moveTo(X + Math.cos(c) * p * .3, Y + Math.sin(c) * p * .12); g.lineTo(X - Math.sin(c) * p * .07, Y + Math.cos(c) * p * .07); g.lineTo(X + Math.sin(c) * p * .07, Y - Math.cos(c) * p * .07); g.fill(); g.strokeStyle = '#9c7a3a'; g.lineWidth = p * .03; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(c) * p * .2, Y + Math.sin(c) * p * .08); g.stroke(); } } g.globalAlpha = 1; });
      v.om(.5 + k * .05, () => v.fx(T.x, T.y - .85, .6, (g      , q        , x        , y        , p        ) => { const a = pos(T.x, T.y), h = ss(0, .2, q) * (1 - ss(.65, 1, q)); for (let i = 0; i < (k ? 4 : 7); i++) { const X = a[0] + (i - (k ? 1.5 : 3)) * p * .27, Y = a[1] + (i % 2 ? .12 : .3) * p, z = h * p * (.6 + (i * 29 % 7) * .08), l = (i % 3 - 1) * p * .13; for (const [f, w] of [[TUSCH, .12], ['#5f7a30', .085]]                      ) { g.fillStyle = f; g.beginPath(); g.moveTo(X - p * w, Y); g.quadraticCurveTo(X - p * w * .4, Y - z * .6, X + l, Y - z * (f === TUSCH ? 1.08 : 1)); g.quadraticCurveTo(X + p * w * .9, Y - z * .5, X + p * w, Y); g.fill(); } } })); }); v.om(.55, () => { v.skaka(3.5); v.small(L[0], .9); }); }},
  kraft:{imp:.55, f(v           , L               ) { L.forEach((T             , i        ) => { v.fx(T.x, T.y, 1.4, (g      , q        ) => { g.globalAlpha = 1 - ss(.5, 1, q); for (const [f, w] of [['#16290f', .16], ['#8fc440', .1], ['#f0d060', .035]]                      ) { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.arc(0, 0, .25 + .8 * ss(0, .6, q), 0, 7); g.stroke(); } }, 1); v.fx(T.x, T.y + .7, 1.3, (g      , q        , x        , y        , p        ) => { const G = g.createLinearGradient(0, y - p * 3.4, 0, y); G.addColorStop(0, '#8a9a2400'); G.addColorStop(1, '#a8b838'); pelare(g, x, y + p * .3, p * .95, p * 3.6, G, Math.sin(q * 3.14) * .9); }); v.om(i * .05, () => { v.lovregn(T, 12, -1); v.regn(T, 'lov', 7, 0, .6); }); }); }}};

// ---- en vy
function ny(canvas                   , b            , opt              = {})            {
  const g = canvas.getContext('2d') , lugn = !!opt.lugn, litet = !!opt.liten; let s0 = 7 + (b.i || 0) * 13; const R = () => (s0 = s0 * 16807 % 2147483647) / 2147483647;
  const v = {b, tid:0, R, ui:{sida:null, vald:null, order:{}, satta:{}, hover:-1, planerar:false, magi:null}, T:{}, lik:[], P:[], X:[], TX:[], J:[]}                                   ;
  let W = 0, Hh = 0, k = 1, k0 = 1, ox = 0, oy = 0, px = 1, cz = 1, cx = 0, cy = 0, zm = 1, zx = 0, zy = 0, ax = 0, ay = 0, VR = [0, 0, B, H], ramn = '', ram                   = null, F0                  = null, tak = 2, seg = 0, bg                           = null, LJ               = null , bgnyckel = '', skak = 0, skakd = 6, mork = 0, morkm = 0, igang = 0, spel                      = null, slut                                   = null, slutt = 0, fart = 1, takt = 1, senast = 0, sen0 = 0, sig = '', smutsig = true;
  const HEX = Array.from({length:35}, (_, i) => ({h:hexbana(i, .93), i:hexbana(i, .84)})), farg = (z        ) => (opt.farg && opt.farg[z]) || [['#e0423a', '#8f1d22'], ['#a066e6', '#5a2f93']][z];
  const MJ = MI[opt.miljo ] || null; v.miljo = MJ ? MJ.namn : '';
  const HJ = v.hj = window.Stridshjalte && opt.hjaltar && !litet ? Stridshjalte.vy({b, kullar:(MJ && MJ.kullar)                       , lista:opt.hjaltar, pos, farg, lugn, ritaom:() => { smutsig = true; }}) : null;
  const om = v.om = (d        , f            ) => { v.J.push({t:v.tid + d, f}); }, mang = (n        ) => lugn ? 0 : litet ? Math.ceil(n * .4) : n;

  // ---- storlek och bakgrund
  // helbild: duken är hela fönstret. Hela brädet med figurer ryms så stort som möjligt utan att hamna under de fasta zonerna i opt.zoner() (CSS-px), och målningen täcker alltid hela fönstret.
  const RADER = [0, 1, 2, 3, 4].map(r => { const a = proj(hx(7 * r) - HW / 2, hy(7 * r)), c = proj(hx(7 * r + 6) + HW / 2, hy(7 * r)), q = pos(0, hy(7 * r)), n = proj(0, hy(7 * r) - S); return [a[0] - 6, q[1] - 2.5 * q[2], c[0] + 6, n[1] + 12]; });
  const RX0 = Math.min(...RADER.map(r => r[0])), RX1 = Math.max(...RADER.map(r => r[2])), RY0 = Math.min(...RADER.map(r => r[1])), RY1 = Math.max(...RADER.map(r => r[3]));
  function inramning(w        , h        , Z             , ok                                               ) { // ok: extra krav på utsnittet, till exempel att hjältarna syns. Brädet får krympa något för det, mest i mycket breda fönster
    const m = w < 700 ? 5 : 14, km = Math.min((w - 2 * m) / (RX1 - RX0), (h - 2 * m) / (RY1 - RY0)), val = faltval(w, h, MJ), L = [val, ...falten(MJ).filter((q) => q !== val)];
    for (const P of L) { const tack = Math.max(w / P.w, h / P.h);
      for (let kk = km; kk > km * (ok ? .70 : .45) && kk >= tack; kk *= .985) { let b = null;
        const x0 = Math.max(m - RX0 * kk, w - (P.x + P.w) * kk), x1 = Math.min(w - m - RX1 * kk, -P.x * kk), y0 = Math.max(m - RY0 * kk, h - (P.y + P.h) * kk), y1 = Math.min(h - m - RY1 * kk, -P.y * kk); if (x0 > x1 || y0 > y1) continue;
        for (let i = 0; i <= 28; i++) for (let j = 0; j <= 16; j++) { const Y = mix(y0, y1, i / 28), X = mix(x0, x1, j / 16); if (Z.some((z) => RADER.some(r => r[0] * kk + X < z.x + z.w && r[2] * kk + X > z.x && r[1] * kk + Y < z.y + z.h && r[3] * kk + Y > z.y))) continue;
          if (ok && !ok(kk, X, Y)) continue; const v = Math.abs((RY0 + RY1) / 2 * kk + Y - h * (w > h ? .56 : .47)) + Math.abs((RX0 + RX1) / 2 * kk + X - w / 2) * .8; if (!b || v < b.v) b = {v, k:kk, x:X, y:Y, P}; }
        if (b) return b; } }
    if (ok) return null; // ovanliga fönster: hellre lite av brädet under en panel än en svart kant
    const P = val, kk = Math.max(km, w / P.w, h / P.h); return {k:kk, x:kl((w - (RX0 + RX1) * kk) / 2, w - (P.x + P.w) * kk, -P.x * kk), y:kl((h - (RY0 + RY1) * kk) / 2, h - (P.y + P.h) * kk, -P.y * kk), P};
  }
  v.storlek = () => {
    if (litet && !canvas.style.aspectRatio && getComputedStyle(canvas).aspectRatio === 'auto') canvas.style.aspectRatio = '16 / 9'; const w = canvas.clientWidth, h = canvas.clientHeight || w * 9 / 16; if (w < 2 || h < 2) { W = 0; return; }
    const d = Math.min(tak, window.devicePixelRatio || 1), nw = Math.round(w * d), nh = Math.round(h * d); if (nw !== canvas.width || nh !== canvas.height) { canvas.width = nw; canvas.height = nh; } W = nw; Hh = nh; v.smal = w < 560;
    if (litet) { k0 = Math.min(W / B, Hh / 560); ax = W / 2; ay = Hh - H * k0 + 600 * k0; VR = [0, 0, B, H]; F0 = null; }
    else { const Z = opt.zoner ? opt.zoner(w, h) : [], n = JSON.stringify([w, h, Z]); if (n !== ramn) { ramn = n; const ZH = opt.hjaltezoner ? Z.concat(opt.hjaltezoner(w, h)) : Z; ram = HJ && HJ.S.some(Boolean) && Math.min(w, h) >= 600 && inramning(w, h, Z, (kk        , X        , Y        ) => HJ.placera([-X / kk, -Y / kk, (w - X) / kk, (h - Y) / kk], kk, w, h, ZH)) || inramning(w, h, Z); } k0 = ram .k * d; ax = ram .x * d + 800 * k0; ay = ram .y * d + 600 * k0; F0 = ram .P; VR = [800 - ax / k0, 600 - ay / k0, 800 + (W - ax) / k0, 600 + (Hh - ay) / k0]; if (HJ) { HJ.placera(VR, ram .k, w, h, opt.hjaltezoner ? Z.concat(opt.hjaltezoner(w, h)) : Z); if (opt.hjalteplats) opt.hjalteplats(v); } }
    px = d / k0; cx = zx = 800; cy = zy = 600; cz = zm = 1; kam(); smutsig = true; };
  // (ax, ay) är platsen på duken där kamerans mittpunkt (cx, cy) hamnar
  function kam() { k = k0 * cz; ox = ax - cx * k; oy = ay - cy * k; if (cz > 1) { ox = kl(ox, W - VR[2] * k, -VR[0] * k); oy = kl(oy, Hh - VR[3] * k, -VR[1] * k); } }
  v.ram = () => ({k:k / (W / canvas.clientWidth), ox, oy, bredd:(RX1 - RX0) * k / W, rader:RADER, vy:VR, falt:F0, fil:falt()[1]});
  v.skarm = (i        ) => { const [x, y] = proj(hx(i), hy(i)), r = canvas.getBoundingClientRect(); return [r.left + (x * k + ox) * r.width / W, r.top + (y * k + oy) * r.height / Hh]; };
  // hjältens ruta i fönstrets CSS-px, för knappen som öppnar panelen
  v.hjalteruta = (z        ) => { const q = HJ && HJ.box(z); if (!q) return null; const s = canvas.clientWidth / W; return [q[0] * k0 * s + (ax - 800 * k0) * s, q[1] * k0 * s + (ay - 600 * k0) * s, q[2] * k0 * s + (ax - 800 * k0) * s, q[3] * k0 * s + (ay - 600 * k0) * s]; };
  // plats för en liten skylt på w × h CSS-px intill en trupp, utan att täcka någon trupp, något antal eller någon panel. null om det är för trångt
  v.tagg = (id        , w        , h        , mer = []) => { const s = canvas.clientWidth / W, kr = (T             ) => { let a = 1e9, c = 1e9, d = -1e9, e = -1e9; for (const u of T.figs) { const [X, Y, p] = pos(T.x + u.ox * T.dir, T.y + u.oy), q = p * (STOR(T.typ) ? .75 : .38); a = Math.min(a, X - q); d = Math.max(d, X + q); c = Math.min(c, Y - (ty(T.typ)[1] * ty(T.typ)[2] + svav(T.typ)) * p); e = Math.max(e, Y + p * .1); } if (T.sb) { a = Math.min(a, T.sb[0]); c = Math.min(c, T.sb[1]); d = Math.max(d, T.sb[2]); e = Math.max(e, T.sb[3]); } return [(a * k + ox) * s, (c * k + oy) * s, (d * k + ox) * s, (e * k + oy) * s]; };
    const M = v.T[id]; if (!M || M.n <= 0 || !M.figs.length) return null; const m = kr(M), cw = canvas.clientWidth, ch = canvas.clientHeight, upp = [...Object.values(v.T).filter(T => T.n > 0 && T.figs.length).map(kr), ...(opt.zoner ? opt.zoner(cw, ch).map((z) => [z.x, z.y, z.x + z.w, z.y + z.h]) : []), ...mer], mx = (m[0] + m[2]) / 2, my = (m[1] + m[3]) / 2;
    for (const g2 of [6, 22, 44]) for (const [x, y] of [[mx - w / 2, m[1] - h - g2], ...(mx > cw / 2 ? [[m[0] - w - g2, my - h / 2], [m[2] + g2, my - h / 2]] : [[m[2] + g2, my - h / 2], [m[0] - w - g2, my - h / 2]]), [mx - w / 2, m[3] + g2], [m[2] - w * .3, m[1] - h - g2], [m[0] - w * .7, m[1] - h - g2], [m[2] - w * .3, m[3] + g2], [m[0] - w * .7, m[3] + g2]]) if (x > 6 && y > 6 && x + w < cw - 6 && y + h < ch - 6 && !upp.some(q => x < q[2] && x + w > q[0] && y < q[3] && y + h > q[1])) return [Math.round(x), Math.round(y)]; return null; };
  // på små skärmar går kameran närmare den som handlar medan rundan spelas
  const nara = (T             , U              ) => { if (!v.smal || litet || lugn) return; zm = 1.5; const a = pos((T.x + (U || T).x) / 2, (T.y + (U || T).y) / 2); zx = a[0]; zy = a[1] - 70; };
  function bakgrund() {
    const [FB, fil, fr] = falt(), VB = VR[2] - VR[0], VH = VR[3] - VR[1], w = Math.round(VB * k0), h = Math.round(VH * k0), n = [w, h, VR.map(x => x | 0), fil, b.terr, b.city, farg(1)[0], HJ ? HJ.nyckel() : ''].join(); if (bg && n === bgnyckel) return; bgnyckel = n; bg = bg || duk(w, h); bg.width = w; bg.height = h; const q = bg.getContext('2d') ; q.imageSmoothingQuality = 'high'; q.scale(w / VB, h / VH); q.translate(-VR[0], -VR[1]);
    q.fillStyle = '#5d5034'; q.fillRect(VR[0], VR[1], VB, VH); if (FB) { if (fr.x > VR[0] + 1 || fr.y > VR[1] + 1 || fr.x + fr.w < VR[2] - 1 || fr.y + fr.h < VR[3] - 1) q.drawImage(FB, VR[0], VR[1], VB, VH); q.drawImage(FB, fr.x, fr.y, fr.w, fr.h); }
    if (!MJ && typeof D.falt === 'string' && (b.terr === 'f' || b.terr === 'h')) { q.globalCompositeOperation = 'soft-light'; q.globalAlpha = .6; q.fillStyle = b.terr === 'f' ? '#1a4426' : '#66606c'; q.fillRect(VR[0], VR[1], VB, VH); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; }
    if (HJ) HJ.kullar(q); if (b.city) palissad(q); q.save(); q.translate(B / 2, 520); q.scale(1, Math.max(.5, VH / VB)); const V = q.createRadialGradient(0, 0, VB * .34, 0, 0, VB * .72); V.addColorStop(0, '#0000'); V.addColorStop(1, '#0008'); q.fillStyle = V; q.fillRect(-VB * 2, -VB * 2, VB * 4, VB * 4); q.restore();
    const L = duk(320, 180), l = L.getContext('2d'); l .scale(.2, .2); l .drawImage(bg, VR[0], VR[1], VB, VH); LJ = matljus(L); // ljuset under figurerna räknas som förr på rutan 0, 0, 1600, 900
  }
  // den målning som ska visas nu: [bild, fil, ruta]. Saknas den hämtas den, och tills dess visas en som redan finns
  function falt()                                                         {
    const q = F0 || falten(MJ)[0], onskad = F0 ? faltfil(q, canvas.clientWidth, canvas.clientHeight) : q.liten || q.fil, finns2 = ([[q.fil, q], [q.liten, q], ...(MJ ? [...MJ.falt, ...falten()] : falten()).flatMap((z)                       => [[z.fil, z], [z.liten , z]])]                        ).find(z => FALT[z[0]]); if (FALT[onskad]) return [FALT[onskad], onskad, q];
    if (!litet && D.faltbild) hamtafalt(onskad).then(() => { smutsig = true; }, () => {}); const t                      = finns2 || [faltnamn(b.terr ), {x:0, y:0, w:B, h:H}]; return [FALT[t[0]] || Object.values(FALT)[0], t[0], t[1]];
  }
  // stadens försvar: en låg målad palissad bakom och till höger om försvararna, utan tusch
  function palissad(q      ) {
    let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647, xh = hx(13) + 1.35, yb = hy(0) + 1.5, L = []; for (let x = hx(4); x < xh; x += .21) L.push([x, yb + Math.sin(x * 2) * .05]); for (let y = yb; y > -5; y -= .2) L.push([xh + (yb - y) * .02, y]);
    L.sort((a, c) => c[1] - a[1]).forEach(([x, y], i        ) => { const [X, Y, p] = pos(x + (r() - .5) * .04, y), h = p * (.66 + r() * .2), w = p * .115, l = (r() - .5) * p * .1; if (X > B + 60) return; q.globalAlpha = .35; q.fillStyle = '#120b08'; q.beginPath(); q.ellipse(X + p * .25, Y + 2, p * .4, p * .07, 0, 0, 7); q.fill(); q.globalAlpha = 1; q.fillStyle = '#3b2a1e'; q.beginPath(); q.moveTo(X - w, Y + 3); q.lineTo(X - w + l, Y - h); q.lineTo(X + l, Y - h - p * .24); q.lineTo(X + w + l, Y - h); q.lineTo(X + w, Y + 3); q.fill();
      q.lineCap = 'round'; for (let j = 0; j < 12; j++) { const e = r(), z = r(); q.globalAlpha = .3 + r() * .3; q.strokeStyle = e < .45 ? ['#96734c', '#7c5c3c', '#b08a58'][j % 3] : ['#4d3727', '#2a1d16'][j % 2]; q.lineWidth = w * (.25 + r() * .3); q.beginPath(); q.moveTo(X - w * .8 + e * w * 1.6 + l * z, Y - h * z); q.lineTo(X - w * .8 + e * w * 1.6 + l * z, Y - h * Math.max(0, z - .3)); q.stroke(); } q.globalAlpha = 1; });
    q.strokeStyle = '#2a1c13'; for (const [dh, c, lw] of [[.42, '#2a1c13', .1], [.45, '#8b6a45', .045]]                              ) { q.strokeStyle = c; q.beginPath(); for (let x = hx(4); x <= xh; x += .3) { const [X, Y, p] = pos(x, yb); q.lineTo(X, Y - p * dh); q.lineWidth = p * lw; } q.stroke(); }
    // baner i försvararens färg
    for (const x of [hx(5), xh - .1]) { const [X, Y, p] = pos(x, yb + .05), [f, m] = farg(1); q.fillStyle = '#2f2118'; q.fillRect(X - p * .04, Y - p * 2.5, p * .08, p * 2.5); q.fillStyle = m; q.beginPath(); q.moveTo(X, Y - p * 2.42); q.lineTo(X + p * .62, Y - p * 2.36); q.lineTo(X + p * .5, Y - p * 1.95); q.lineTo(X + p * .64, Y - p * 1.5); q.lineTo(X, Y - p * 1.56); q.fill(); q.globalAlpha = .55; q.fillStyle = f; q.beginPath(); q.moveTo(X, Y - p * 2.42); q.lineTo(X + p * .36, Y - p * 2.4); q.lineTo(X + p * .24, Y - p * 1.53); q.lineTo(X, Y - p * 1.56); q.fill(); q.globalAlpha = 1; }
  }

  // ---- figurer
  const fig = (T             , i        , o          )              => ({typ:T.typ, ark:T.ark, i, ox:o[0], oy:o[1], tx:o[0], ty:o[1], k:'sta', ct:R() * 2, v:.93 + R() * .14, sk:.96 + R() * .08, fas:R() * 6, vit:0, ry:0});
  const synliga = (T             , n        ) => n <= 0 ? 0 : Math.max(1, Math.ceil(T.max * n / T.n0 - 1e-6));
  const sp = (u             , kk              , t = 0) => { u.k = kk; u.ct = t; };
  // de som är kvar sluter upp så att gruppen alltid står mitt i rutan
  function placera(T             , nu         ) { const n = T.figs.length; if (!n) return; const P = platser(T.typ, Math.min(n, 5), T.glest).sort((a, c) => a[0] - c[0]); [...T.figs].sort((a, c) => a.ox - c.ox || a.i - c.i).forEach((u, i) => { u.tx = P[i][0]; u.ty = P[i][1]; if (nu) { u.ox = u.tx; u.oy = u.ty; } }); }
  const rorsig = () => { for (const id in v.T) for (const u of v.T[id].figs) if (Math.abs(u.tx - u.ox) + Math.abs(u.ty - u.oy) > .004) return true; return false; };
  function stall(T             , m        ) { while (T.figs.length > m) T.figs.pop(); while (T.figs.length < m) { const i = [...Array(T.max).keys()].find(j => !T.figs.some((u) => u.i === j)); T.figs.push(fig(T, i , T.pl[i          ])); } placera(T); }
  v.synk = () => {
    const kvar                      = {}; for (const x of b.st) { let T = v.T[x.id], ny = 0; kvar[x.id] = 1; if (!T || T.typ !== x.t || T.side !== x.side) { finns(x.t); const pa = (s        ) => b.st.filter((q) => q.side === s).length, glest = pa(0) > 3 || pa(1) > 3, max = Math.max(1, antal(x.t, x.n0, litet, pa(x.side) > 3, glest)); ny = 1; T = v.T[x.id] = {id:x.id, typ:x.t, side:x.side, n0:Math.max(1, x.n0), max, ark:arkfor(x.t, farg(x.side)[0], farg(1 - x.side)[0]), glest, pl:platser(x.t, max, glest), figs:[], mk:{}, h:0, a:1}                                       ; }
      T.pos = x.pos; T.x = hx(x.pos); T.y = hy(x.pos); T.h = 0; T.a = 1; T.dir = x.side ? -1 : 1; T.n = b.broke === x.side && b.done ? 0 : x.n; T.vag = T.stot = null; T.ry = 0; T.mk = {}; for (const m of ['bless', 'stone', 'curse', 'hold']         ) T.mk[m] = x[m]  > b.round && !b.done; T.mk.root = !!x.root && !T.mk.hold && !b.done; stall(T, synliga(T, T.n)); if (ny) placera(T, 1); for (const u of T.figs) if (u.k !== 'sta') sp(u, 'sta', R()); }
    for (const id in v.T) if (!kvar[id]) delete v.T[id]; smutsig = true;
  };
  const fly = (T                    ) => !!(E().U[T.typ] || {}).fly, svav = (t        ) => t === 'bendrake' ? 1.0 : 0;

  // ---- partiklar och effekter
  v.puff = (n          , x        , y        , h        , o                    = {}) => { if (v.P.length < 520) v.P.push({n, x, y, h, vx:0, vy:0, vh:0, l:o.l || 1, L:o.l || 1, r:.3, vax:.6, ...o}            ); };
  v.damm = (x        , y        , n        , m = 1, f = 'damm') => { for (let i = mang(n); i > 0; i--) v.puff(f, x + (R() - .5) * .8 * m, y + (R() - .5) * .3, .06, {vx:(R() - .5) * .9 * m, vh:.2 + R() * .45, l:.5 + R() * .6, r:(.13 + R() * .16) * m}); };
  v.gnist = (x        , y        , h        , n        , c        , m = 1) => { for (let i = mang(n); i > 0; i--) v.P.push({g:1, x, y, h:h + R() * .35, vx:(R() - .5) * 2.6 * m, vy:0, vh:R() * 2.6 * m, l:.2 + R() * .35, L:.5, c}); };
  v.sten = (x        , y        , n        , m        ) => { for (let i = mang(n); i > 0; i--) v.P.push({s:.05 + R() * .08, x, y, h:.1, vx:(R() - .5) * m, vy:0, vh:m * (.4 + R() * .7), l:.9, L:.9, a:R() * 6}); };
  v.regn = (T             , f          , n        , t0        , d        ) => { n = mang(n); for (let i = 0; i < n; i++) om(t0 + i / n * d, () => { const a = R() * TAU; v.puff(f, T.x + Math.cos(a) * .7 * R(), T.y + Math.sin(a) * .5 - .1, .1 + R() * .5, {vh:1 + R(), l:.65, r:.10 + R() * .05}); }); };
  v.lovregn = (T             , n        , r        ) => { for (let i = mang(n); i > 0; i--) v.P.push({b:i & 1 ? '#7aa83c' : '#dd9c34', x:T.x + (R() - .5) * 1.5, y:T.y + (R() - .5) * .6 - .3, h:r < 0 ? R() * .4 : 1.6 + R(), vx:(R() - .5) * .8, vy:0, vh:-r * (.9 + R() * .9), l:.9 + R() * .4, L:1.3, a:R() * 6}); };
  v.flod = (T             , U             , f          , d        ) => { const x = T.x + (R() - .5) * .6, h = .5 + R() * .8, dx = U.x + (R() - .5) * .4 - x; v.puff(f, x, T.y - .2, h, {vx:dx / d, vy:(U.y - T.y) / d, vh:(.8 - h) / d, bage:.8, l:d + .1, r:.13, vax:.1}); };
  v.fx = (x        , y        , d        , f               , under        ) => v.X.push({x, y, t:0, d, f, under}); v.skaka = (m        , d = .35) => { if (!lugn && !litet) { skak = Math.max(skak, m); skakd = m / d; } };
  v.small = (T             , r        , f          ) => { const s = R() * 6, x = T.x, y = T.y - .5, h = ty(T.typ)[1] * .95 + T.h; v.fx(x, y, .19, (q      , e        , X        , Y        , p        ) => stjarna(q, X, Y - h * p, p * r * (.28 + .42 * e), s, f)); };
  v.spr = (T             , r        , d        , vt = 0) => { const s = 1 + R() * 90 | 0; om(vt, () => v.fx(T.x, T.y, d, (q      , e        ) => { q.globalAlpha = 1 - ss(.6, 1, e); spricka(q, s, r, ss(0, .12, e)); }, 1)); };
  v.text = (T                                          , txt        , f = '#fff', st = 1, extra = 0) => { const h = ty(T.typ)[1] * ty(T.typ)[2] + svav(T.typ) + .1, [X, Y, p] = pos(T.x, T.y); let y = Y - h * p + extra; const st2 = Math.max(30, 13.5 * px) * st, w = txt.length * st2 * .46; for (let n = 0; n < 9; n++) if (v.TX.some((o) => o.t < .95 && Math.abs(o.X - X) < (o.w + w) / 2 && Math.abs(o.Y - y) < (o.s + st2) * .52)) y -= st2 * .55; else break; y = Math.max(-oy / k + st2 * 1.3, y); v.TX.push({X:kl(X, -ox / k + w / 2 + 6, (W - ox) / k - w / 2 - 6), Y:y, t:0, d:1.25, txt, f, s:st2, w}); };

  // ---- träffar, fall och uppståndelse
  function fall(T             , u             , kast                    ) { T.figs.splice(T.figs.indexOf(u), 1); const l            = {...u, id:T.id, x:T.x + (u.ox * T.dir), y:T.y + u.oy, h:T.h + svav(T.typ), dir:T.dir, k:'fall', ct:0, vit:0, side:T.side, bort:/gast|alva|drake/.test(T.typ) ? (T.typ === 'gast' ? .5 : 1.5) : 0, kv:0, kh:0}; if (kast && !lugn) { l.kv = kast * (.7 + R() * .6); l.kh = 1.3 + R() * .8; } v.lik.push(l); const f = v.lik.filter((z) => !z.bort); if (f.length > (litet ? 5 : 11)) f[0].bort = f[0].ct + .8; const sam = f.filter((z) => z.id === T.id); if (sam.length > 3) sam[0].bort = sam[0].ct + .6;
    if (T.typ === 'gast') for (let i = mang(7); i > 0; i--) v.puff('rok', l.x + (R() - .5) * .5, l.y, .5 + R(), {vh:.9, l:.7, r:.2}); else om(kast ? .5 : .4, () => { v.damm(l.x, l.y, STOR(T.typ) ? 12 : 4, STOR(T.typ) ? 1.6 : .9, T.typ === 'golem' ? 'stoft' : 'damm'); if (STOR(T.typ)) v.skaka(4); if (T.typ === 'golem') v.sten(l.x, l.y, 9, 2.4); }); }
  function antalNu(T             , n        , kast         ) { T.n = n; const m = synliga(T, n); let i = 0; while (T.figs.length > m) { const u = T.figs.reduce((a, c) => c.ox * c.i % 3 > a.ox * a.i % 3 ? c : a); const uu = T.figs[(T.figs.length * .6 + i++) | 0] || u; fall(T, uu, kast); }
    while (T.figs.length < m) { const j = [...Array(T.max).keys()].find(q => !T.figs.some((u) => u.i === q)), u = fig(T, j , T.pl[j          ]); sp(u, 'upp', -T.figs.length * .06); const l = v.lik.findIndex((z) => z.id === T.id && !z.bort); if (l >= 0) v.lik.splice(l, 1); T.figs.push(u); } placera(T); }
  function traff(T                         , e         , fran                    , o           = {}) { if (!T) return; const s = fran ? Math.sign(T.x - fran.x) || 1 : 0, tot = e.left <= 0; for (const u of T.figs) { u.vit = 1; if (u.k === 'sta' || u.k === 'traff') { sp(u, 'traff', -R() * .05); u.ry = -.16; } } if (!o.tyst) { v.small(T, o.r || 1, o.f); v.gnist(T.x - s * .3, T.y - .3, .8, 9, T.side ? '#fff0c8' : '#ffce70'); }
    antalNu(T, Math.min(T.n, e.left), o.kast ? s * o.kast : 0); if (e.kill) v.text(T, ord('slag.doda', {n:e.kill}), '#ffdf7a', 1.18); v.text(T, ord('slag.skada', {n:e.dmg}), '#f4ead8', e.kill ? .8 : .92); if (e.fl) v.text(T, ord('slag.flank'), '#ffb14a', .85); if (tot) T.mk = {}; }
  function lak(T             , e      , f           = 'guld', namn         ) { if (!T) return; const upp = e.left > T.n; antalNu(T, Math.max(T.n, e.left)); v.regn(T, f, 8, 0, .35); const ater = e.left - (e.fore ?? e.left); if (upp && ater > 0) v.text(T, ord('slag.ater', {n:ater}), '#c4f59a', 1.12); if (namn || e.dmg) v.text(T, namn || ord('slag.lakt', {n:e.dmg}), '#c4f59a', upp ? .8 : .95); }

  // ---- anfall
  const TID = (t        , sk         ) => sk ? t === 'bage' ? [.42, .74] : t === 'lich' ? [.44, .8] : [.32, .7] : t === 'bendrake' || t === 'drake' ? [.42, 1.05] : t === 'riddare' || t === 'enhorn' ? [.26, .66] : [.33, .68];
  function vand(T             , U             ) { if (U && Math.abs(U.x - T.x) > .25) T.dir = U.x > T.x ? 1 : -1; }
  function hugg(T             , U             , lead        , dur        ) { nara(T, U); vand(T, U); const dx = U.x - T.x, dy = U.y - T.y, d = Math.hypot(dx, dy) || 1, st = T.typ === 'bendrake' || T.typ === 'drake' ? .12 : STOR(T.typ) ? .62 : .72; T.stot = {t:0, lead, dur, dx:dx / d * st, dy:dy / d * st * .8, eld:/drake/.test(T.typ)}; T.figs.forEach((u, i) => sp(u, 'sla', -i * .025));
    if (T.typ === 'vampyr') om(lead * .9, () => v.fx(U.x, U.y - .7, .28, (q      , e        , x        , y        , p        ) => { q.globalAlpha = 1 - e * e; for (const [f, w] of [[TUSCH, .1], ['#d8283c', .055]]                      ) for (let i = -1; i < 2; i += 2) { q.strokeStyle = f; q.lineWidth = w * p; q.beginPath(); q.arc(x - i * p * .4, y - p * .75, p * .75, i > 0 ? -.7 : 2.44, i > 0 ? -.7 + 1.5 * ss(0, .5, e) : 2.44 + 1.5 * ss(0, .5, e)); q.stroke(); } q.globalAlpha = 1; }));
    if (T.typ === 'bendrake' || T.typ === 'drake') eldstot(T, U, T.typ === 'drake' ? 'eldr' : 'eld'); else if (!lugn && !/varg|gast|enhorn|riddare/.test(T.typ)) { const s = T.dir; om(lead - .06, () => v.fx(T.x + s * .5, T.y - .55, .2, (q      , e        , x        , y        , p        ) => { q.globalAlpha = .85 * (1 - e * e); q.fillStyle = '#fff3d6'; const h = ty(T.typ)[1], r = p * h * 1.05, a1 = mix(-1.9, .6, Math.min(1, e * 1.8)), a0 = mix(-1.9, .4, e); q.save(); q.translate(x, y - p * h * .95); q.scale(s, .9); q.beginPath(); q.arc(0, 0, r, a0, a1); q.arc(-r * .1, 0, r * .92, a1, a0, true); q.fill(); q.restore(); q.globalAlpha = 1; })); } }
  function mun(T             ) { const m = ty(T.typ)[1], s = T.stot, q = s ? ss(0, .2, s.t) * (1 - ss(s.dur - .2, s.dur, s.t)) : 0, x = T.x - T.dir * .8 * q, h = T.h + .5 * q; return T.typ === 'drake' ? [x + T.dir * 2.0 * m, T.y - .15, h + .9 * m] : T.typ === 'bendrake' ? [x + T.dir * 1.9 * m, T.y - .1, h + svav(T.typ) + .42 * m] : [x + T.dir * 1.0 * m, T.y - .1, h + 2.15 * m]; }
  function eldstot(T             , U             , f                ) { v.eld = {f, x:U.x, y:U.y, t:.8}; if (lugn) return; const c = f === 'eld' ? '#2fe070' : '#ff9a4a'; v.fx(U.x, U.y, .95, (q      , e        ) => { q.globalCompositeOperation = 'lighter'; q.globalAlpha = Math.sin(e * 3.14) * .6; q.drawImage(glod(c), -2.4, -2.4, 4.8, 4.8); }, 1); v.fx(T.x, T.y - .3, .75, (q      , e        ) => { const [mx, my, mh] = mun(T), a = pos(mx, my); ljus(q, c, a[0], a[1] - mh * a[2], a[2] * 1.1, Math.sin(e * 3.14) * .8); });
    for (let i = 0; i < 26; i++) om(.14 + i * .022, () => { if (!T.figs.length) return; const [x, y, h] = mun(T); for (let j = litet ? 1 : 3; j > 0; j--) { const L = .26 + R() * .08, tx = U.x + (R() - .5) * 1.1, tyy = U.y + (R() - .5) * .7; v.puff(f, x, y, h, {vx:(tx - x) / L, vy:(tyy - y) / L, vh:(.15 - h) / L, l:L + .16 + R() * .2, r:.12 + R() * .05, vax:3.2, golv:1, br:2.2}); } if (R() < .4) v.puff('rok', U.x + (R() - .5) * 1.4, U.y, .5, {vh:1, l:.9 + R() * .5, r:.28}); }); v.skaka(3, .8); }
  const flygtid = (T           , x0        , x1        ) => { const d = Math.hypot(hx(x1) - hx(x0), hy(x1) - hy(x0)); return T === 'lich' ? .3 : T === 'prast' ? .24 + d * .035 : T === 'cyklop' ? .34 + d * .06 : T === 'armb' ? .14 + d * .035 : .2 + d * .048; };
  function skjut(T             , U             , lead        , flyg        , andra         ) { nara(U); vand(T, U); T.figs.forEach((u, i) => sp(u, 'skjut', andra ? .12 - i * .03 : -i * .03)); om(lead, () => { const L = T.figs.length ? T.figs : []; if (lugn) return; L.slice(0, litet ? 2 : 5).forEach((u, i) => om(i * .03, () => { const x0 = T.x + u.ox * T.dir + T.dir * .4, y0 = T.y + u.oy - .15, m = U.figs[i % Math.max(1, U.figs.length)], x1 = U.x + (m ? m.ox * U.dir : (R() - .5)), y1 = U.y + (m ? m.oy : 0) - .1, d = Math.max(.1, flyg - i * .012), h1 = .85 * ty(U.typ)[1] + U.h + (svav(U.typ) ? .8 : 0), h0 = ty(T.typ)[1] * (T.typ === 'armb' ? 1.05 : T.typ === 'cyklop' ? 2.4 : 1.45), a = Math.abs(x1 - x0) + Math.abs(y1 - y0) * .5;
      if (T.typ === 'lich') { for (let j = 0; j < 13; j++) om(j / 13 * d, () => { const q = j / 13; for (let z = litet ? 1 : 2; z > 0; z--) v.puff('magi', mix(x0, x1, q), mix(y0, y1, q) - .1, mix(1.5, h1, q) + Math.sin(q * 3.1) * .22 + (R() - .5) * .14, {vx:(R() - .5) * .4, vh:.1, l:.36, r:.16}); }); return; }
      v.P.push({p:T.typ === 'prast' ? 'klot' : T.typ === 'cyklop' ? 'sten' : T.typ === 'armb' ? 'bult' : 'pil', f:T.typ === 'alvb' ? '#7ec24a' : '#b8302a', x0, y0, h0, x1, y1, h1, x:x0, y:y0, h:h0, bg:T.typ === 'armb' ? .12 : T.typ === 'prast' ? .25 : T.typ === 'cyklop' ? 1.1 + a * .1 : .3 + a * .07, l:d, L:d}); })); }); }
  function smyg(T             , q        ) { const n = T.vag .L.length - 1, z = kl(q, 0, .99999) * n, i = z | 0, f = z - i, A = T.vag .L[i], C = T.vag .L[i + 1]; T.x = mix(hx(A), hx(C), f); T.y = mix(hy(A), hy(C), f); }
  function ga(T             , e       , d        ) { const L = [e.from, ...e.path], m = e.path[e.path.length - 1]; T.pos = m; if (lugn) { T.x = hx(m); T.y = hy(m); return; } T.vag = {L, t:0, d, dx:hx(m) - hx(e.from)}; if (Math.abs(T.vag.dx) > .5) T.dir = T.vag.dx > 0 ? 1 : -1; T.figs.forEach((u) => sp(u, 'ga', R()));
    if (T.typ === 'vampyr') { for (let i = mang(12); i > 0; i--) v.puff('rok', T.x + (R() - .5), T.y - .1, R() * 1.4, {vh:.5, l:.6, r:.24}); om(d, () => { for (let i = mang(9); i > 0; i--) v.puff('rok', T.x + (R() - .5), T.y - .1, R() * 1.4, {vh:.5, l:.5, r:.22}); }); } }
  const RUSAR = (t           ) => (E().U[t] || {}).charge, steg = (t           ) => t === 'bendrake' || t === 'drake' ? .19 : fly({typ:t}) ? .22 : RUSAR(t) ? .2 : t === 'varg' ? .19 : (E().U[t] || {}).spd > 2 ? .25 : .34;

  // ---- rundan läggs ut i tid: varje trupp väntar bara på dem den har med att göra
  const hor = (t        , ...a                                                                              ) => { if (!litet && window.Ljud) om(t, () => Ljud .slag(fart, ...a)); }; // ljudet till en händelse, bara i den stora vyn
  function planera(ev                  ) {
    const fri          = {}, sen          = {}, still          = {}, led          = {}, ruta          = {}, n          = {}, q = (o         , i        ) => o[i] || 0, akt = new Set                (); for (const x in v.T) { ruta[x] = v.T[x].pos; n[x] = v.T[x].n; } if (HJ && ev.length) for (const y of [0, 1]) HJ.visa(y, 'hoj'); let last = 0, akto                = null, imp = 0, dod = 0, z                    ; { let a                = null; for (const e of ev) { if (e.k === 'move' || (e.k === 'hit' && !e.ret && !e.sub && a !== e.id)) akt.add(e); a = (e        ).id; } } const D_ = lugn ? .22 : kl(4.6 / Math.max(1, akt.size), .2, .46);
    const vid = (t        , f            ) => { dod = Math.max(dod, t); om(t, f); };
    for (let i = 0; i < ev.length; i++) { const e = ev[i], T = v.T[(e        ).id], U = v.T[(e          ).tid]; if (e.k !== 'spell' && !T) continue; if (e.k !== 'move' && !U) continue;
      if (e.k === 'spell') { const Q = E().SPELL[e.s], MG = MAGI[e.s], kast = (x        ) => { const s = v.T[x.tid].side; return !Q || x.up || !/fiende/.test(Q.on) ? s : 1 - s; }, G = [e], c = kast(e); while (ev[i + 1] && ev[i + 1].k === 'spell' && (ev[i + 1]          ).s === e.s && v.T[(ev[i + 1]          ).tid] && kast(ev[i + 1]          ) === c && !((ev[i + 1]          ).tag || (Q && /^(dmg|heal)$/.test(Q.fx)))) G.push(ev[++i]          );
        const t = last, L = G.map(x => v.T[x.tid]), im = lugn || !MG ? .2 : MG.imp, F = MFARG[Q ? Q.fac : 0]; vid(t, () => { if (HJ) HJ.visa(c, 'peka'); if (MG && !lugn) { if (MG.mork) { morkm = MG.mork; om(.95, () => { morkm = 0; }); } MG.f(v, L); } const m = L.length > 1 && /alla/.test(Q.on) ? {typ:'svard'         , x:L.reduce((a, x) => a + x.x, 0) / L.length, y:Math.max(...L.map(x => x.y)) + .8} : L[0]; if (Q) v.text(m, ord('magi.' + e.s), F, 1.22, -Math.max(30, 13.5 * px) * .9); });
        hor(t, 'magi', L[0], e.s, im); G.forEach((x, j) => { const V = v.T[x.tid], d = t + im + (x.up && Q.fx === 'steal' ? MG.andra  : 0) + (Q && Q.fx === 'storm' && j ? .08 : 0); sen[x.tid] = Math.max(q(sen, x.tid), d); fri[x.tid] = Math.max(q(fri, x.tid), d + .3); const fore = n[x.tid]; n[x.tid] = x.left; if (!x.left) led[ruta[x.tid]] = d + .3; vid(d, () => x.tag ? (V.mk[Q.fx          ] = 1, V.figs.forEach((u) => { u.vit = 1; })) : x.up ? lak(V, {...x, fore}, (['guld', 'guld', 'magi', 'lov']         )[Q.fac]) : traff(V, x, null, {tyst:1, r:1.2})); });
        last = t + (lugn ? .5 : 1.0); akto = null; continue; }
      const nytt = akto !== e.id;
      if (e.k === 'move') { const m = e.path[e.path.length - 1], d = lugn ? .05 : Math.max(.3, steg(T.typ) * e.path.length), t = Math.max(q(fri, e.id), q(sen, e.id) + .1, nytt ? last + D_ : 0, q(led, m) - d * .5); fri[e.id] = still[e.id] = t + d; led[e.from] = t + .25; ruta[e.id] = m; if (nytt) last = t; akto = e.id; hor(t, 'gar', T, d); vid(t, () => ga(T, e, d)); dod = Math.max(dod, t + d); }
      else if (e.k === 'heal') { const jag = e.id === e.tid, t = jag ? imp + .06 : Math.max(q(fri, e.id), last + D_ * .6), d = Math.max(t + (jag ? .42 : .62), q(sen, e.tid) + .05), fore = n[e.tid]; n[e.tid] = e.left; sen[e.tid] = d; if (jag) { const O = v.T[z ] || U; vid(t, () => { for (let j = mang(14); j > 0; j--) om(j * .012, () => v.flod(O, T, 'blod', .36)); }); } else { fri[e.id] = t + .7; last = t; vid(t, () => { vand(T, U); T.figs.forEach((u) => sp(u, 'skjut')); }); vid(d - .3, () => { for (let j = mang(12); j > 0; j--) om(j * .012, () => v.flod(T, U, 'guld', .28)); }); } hor(t, 'lakt', T, jag, d - t); vid(d, () => lak(U, {...e, fore}, jag ? 'blod' : 'guld')); }
      else if (e.k === 'hit') { const [lead, dur] = lugn ? [.05, .2] : TID(T.typ, e.shot); let t;
        if (e.sub && z !== e.tid) { const d = Math.max(imp + .1, q(sen, e.tid) + .06); sen[e.tid] = d; n[e.tid] = e.left; if (!e.left) led[ruta[e.tid]] = d + .3; hor(d, 'traff', T, e, U); vid(d, () => traff(U, e, T, {r:.8, f:T.typ === 'lich' ? ['#07331c', '#5fe08a', '#e4ffe0'] : undefined})); continue; }
        const f = e.shot && !lugn ? flygtid(T.typ, ruta[e.id], ruta[e.tid]) : 0, L2 = e.sub ? .24 : lead; t = e.sub ? q(fri, e.id) - dur + .4 : e.ret ? imp + (lugn ? .15 : .16) : Math.max(q(fri, e.id), q(still, e.tid) - lead, q(sen, e.id) + .05, nytt ? last + D_ : 0); imp = Math.max(t + L2 + f, q(sen, e.tid) + .08); t = imp - L2 - f; if (nytt && !e.ret && !e.sub) last = t;
        fri[e.id] = t + dur; sen[e.id] = Math.max(q(sen, e.id), t + L2); sen[e.tid] = imp; if (!e.ret) fri[e.tid] = Math.max(q(fri, e.tid), imp + .1); n[e.tid] = e.left; if (!e.left) led[ruta[e.tid]] = imp + .3; z = e.tid; akto = e.ret ? null : e.id; const rus = !e.shot && !e.ret && RUSAR(T.typ) && ev[i - 1] && ev[i - 1].k === 'move' && (ev[i - 1]         ).id === e.id, stor = STOR(T.typ);
        hor(t, 'slar', T, e, L2); hor(imp, 'traff', T, e, U); vid(t, () => e.shot ? skjut(T, U, L2, f, e.sub) : lugn ? vand(T, U) : hugg(T, U, lead, dur)); vid(imp, () => { traff(U, e, T, {kast:rus ? 2.3 : stor && !e.shot ? 1.5 : 0, r:rus || stor ? 1.3 : 1, f:T.typ === 'lich' && e.shot ? ['#07331c', '#5fe08a', '#e4ffe0'] : undefined}); if (rus) { v.skaka(6); v.damm(U.x, U.y, 10, 1.5); } else if (stor) v.skaka(3.5); else if (!e.shot) v.skaka(1.3); if (T.typ === 'cyklop' && e.shot) { v.skaka(5); v.sten(U.x, U.y - .2, 8, 2.6); v.damm(U.x, U.y, 7, 1.4, 'stoft'); } if (T.typ === 'ent' && !lugn) v.fx(U.x, U.y - .9, .8, (g2      , e2        , x        , y        , p        ) => { const a = pos(U.x, U.y); g2.globalAlpha = 1 - ss(.7, 1, e2); rotter(g2, a[0], a[1], p, ss(0, .3, e2), 7); g2.globalAlpha = 1; }); }); dod = Math.max(dod, t + dur); }
    }
    let T0 = dod + (lugn ? .7 : .55); const HV = b.done === 'A' ? 0 : b.done === 'D' ? 1 : -1;
    if (HJ && HV >= 0) { vid(T0 - .3, () => HJ.visa(1 - HV, 'nederlag')); vid(T0 + (b.broke != null ? .5 : -.2), () => HJ.visa(HV, 'seger')); }
    if (b.broke != null && b.done) { const L = Object.values(v.T).filter(T => T.side === b.broke), s = b.broke ? 1 : -1; hor(T0 - .3, 'moral'); vid(T0 - .3, () => { const l = L.filter(T => T.n > 0); if (l.length) v.text(l[l.length >> 1], ord('slag.moral'), '#ffb14a', 1.35); l.forEach((T, i) => { if (lugn) { T.n = 0; T.figs = []; return; } T.dir = s; T.mk = {}; T.flyr = s * (3.6 + R() * 1.4); T.figs.forEach((u) => sp(u, 'ga', R())); v.damm(T.x, T.y, 4, 1.2); }); }); T0 += lugn ? .6 : 1.7; }
    if (b.done === 'A' || b.done === 'D') { vid(T0 - .4, () => { for (const T of Object.values(v.T)) if (T.n > 0 && T.side === (b.done === 'A' ? 0 : 1)) T.figs.forEach((u) => sp(u, 'jubel', -R() * .25)); }); T0 += lugn ? 0 : .8; }
    return T0;
  }
  function klart() { const f = spel; spel = null; v.J.length = 0; for (const T of Object.values(v.T)) T.flyr = 0; morkm = 0; zm = 1; v.synk(); if (HJ) HJ.synk(); if (f) f(); }
  v.spela = (ev                                     , o                     = {}) => { if (spel) v.hoppa(); return new Promise      (r => { smutsig = true; v.J.length = 0; for (const x of b.st) { const T = v.T[x.id]; if (T) T.mk.guard = x.guard && T.n > 0; } let T = 0; try { T = planera(ev || []); } catch (e) { console.error(e); } takt = kl(T / 4.8, 1, 2.1); fart = Math.max(.1, o.tempo || 1) * takt; v.langd = T / fart; spel = r; om(ev && ev.length || b.done ? T : 0, klart); }); };
  v.tempo = (t        ) => { fart = Math.max(.1, t) * takt; };
  v.hoppa = () => { if (!spel) return; if (!litet) window.Ljud?.tysta(); v.P.length = v.X.length = v.TX.length = 0; for (const l of v.lik) { l.ct = 9; l.h = 0; l.kv = 0; } v.lik = v.lik.filter((l) => !l.bort); skak = mork = 0; for (const T of Object.values(v.T)) { const x = b.st.find((q) => q.id === T.id); if (x) { stall(T, synliga(T, b.broke === x.side && b.done ? 0 : x.n)); placera(T, 1); } } klart(); cz = 1; v.storlek(); };
  v.slut = (t               , u        ) => { slut = t ? {t, u} : null; slutt = 0; smutsig = true; };

  // ---- tiden går
  function gar(d        ) { if (HJ) HJ.gar(d);
    v.tid += d; for (let i = 0; i < v.J.length; i++) if (v.J[i].t <= v.tid) { const f = v.J[i].f; v.J.splice(i--, 1); try { f(); } catch (e) { console.error(e); } }
    for (const id in v.T) { const T = v.T[id]; if (T.vag) { const w = T.vag; w.t += d; const q = Math.min(1, w.t / w.d); smyg(T, q); T.h = fly(T) ? Math.sin(q * 3.14159) * (/drake/.test(T.typ) ? .9 : T.typ === 'grip' ? 1.1 : .45) : 0; if (!fly(T) && R() < d * (RUSAR(T.typ) ? 22 : 5)) v.damm(T.x - T.dir * .4, T.y, 1, RUSAR(T.typ) ? 1.6 : .8); if (q >= 1) { T.vag = null; T.h = 0; for (const u of T.figs) if (u.k === 'ga') sp(u, 'sta', R()); } }
      if (T.flyr) { T.x += T.flyr * d; if (R() < d * 8) v.damm(T.x, T.y, 1, 1); } if (T.stot && (T.stot.t += d) >= T.stot.dur) T.stot = null;
      const sl = 1 - Math.exp(-d * 9); for (const u of T.figs) { u.ox += (u.tx - u.ox) * sl; u.oy += (u.ty - u.oy) * sl; u.ct += d * (u.k === 'sta' ? u.v : 1); u.vit = Math.max(0, u.vit - d * 9); u.ry *= Math.exp(-d * 9); if (lang(u) && u.ct > lang(u) ) sp(u, T.vag ? 'ga' : 'sta', R()); } }
    for (const l of v.lik) { l.ct += d; if (l.kv || l.h > 0) { l.x += l.kv * d; l.h += l.kh * d; l.kh -= 7 * d; if (l.h <= 0) { l.h = 0; l.kv = 0; } } } v.lik = v.lik.filter((l) => !l.bort || l.ct < l.bort + .5);
    for (const p of v.P) { p.l -= d; if (p.p) { const q = 1 - p.l / p.L; p.x = mix(p.x0, p.x1, q); p.y = mix(p.y0, p.y1, q); p.h = mix(p.h0, p.h1, q) + 4 * p.bg * q * (1 - q); if (p.p === 'klot' && R() < d * 40) v.puff('guld', p.x, p.y, p.h - .1, {l:.3, r:.09}); continue; } if (p.br) { p.vx *= 1 - p.br * d * (p.h < .2 ? 3 : .2); p.vy *= 1 - p.br * d * (p.h < .2 ? 3 : .2); } p.x += p.vx * d; p.y += p.vy * d; p.h += p.vh * d; if (p.g || p.s) { p.vh -= (p.s ? 8 : 6) * d; if (p.s && p.h < 0) { p.h = 0; p.vh *= -.25; p.vx *= .4; } } else if (p.r) p.r += p.vax * p.r * d; if (p.golv && p.h < .12) { p.h = .12; p.vh = Math.abs(p.vh) * .2; } }
    v.P = v.P.filter((p) => p.l > 0 && (!p.g || p.h > 0)); for (const x of v.X) x.t += d; v.X = v.X.filter((x) => x.t < x.d); for (const t of v.TX) t.t += d; v.TX = v.TX.filter((t) => t.t < t.d); skak = Math.max(0, skak - skakd * d); if (!spel) { zm = 1; zx = 800; } if (cz !== zm || cz > 1) { const q = Math.min(1, d * 4.5); cz += (zm - cz) * q; if (Math.abs(cz - zm) < .002) cz = zm; const mx = 800, my = 600; cx += ((zm > 1 ? zx : mx) - cx) * q; cy += ((zm > 1 ? zy : my) - cy) * q; if (cz === 1 && zm === 1) { cx = mx; cy = my; } kam(); } mork += (morkm - mork) * Math.min(1, d * 9); if (slut) slutt += d;
  }
  const lever = () => spel || (HJ && HJ.rorsig()) || rorsig() || Math.abs(cz - 1) > .002 || v.J.length || v.P.length || v.X.length || v.TX.length || mork > .01 || (slut && slutt < .8) || v.lik.some((l) => l.ct < 1 || l.bort);

  // ---- ritning
  // ställning för en figur: [ruta, förskjutning x, y, höjd, vridning, skala i höjd, täckning]
  function stallning(T             , u             ) {
    const t = Math.max(0, u.ct); let x = u.ox * T.dir, y = u.oy, h = T.h + svav(T.typ), r = u.ry, sy = 1, a = T.a; const gm = KLIPP[u.typ];
    if (T.stot && T.stot.eld) { const s = T.stot, q = ss(0, .2, s.t) * (1 - ss(s.dur - .2, s.dur, s.t)); x -= T.dir * .8 * q; h += .5 * q; r += .1 * q; } else if (T.stot) { const s = T.stot, q = s.t < s.lead * .45 ? -.12 * ss(0, s.lead * .45, s.t) : s.t < s.lead ? mix(-.12, 1, ss(s.lead * .45, s.lead, s.t)) : 1 - ss(s.lead + .1, s.dur, s.t), k2 = q * (.85 + .15 * u.sk); x += s.dx * k2; y += s.dy * k2; }
    if (svav(u.typ)) h += Math.sin(v.tid * 3.4 + u.fas) * .06; else if (/alva|gast/.test(u.typ)) h += Math.sin(v.tid * 2.6 + u.fas) * .05; else if (u.k === 'sta' && !gm) sy = 1 + .009 * Math.sin(v.tid * 2.1 + u.fas);
    if (u.k === 'ga') { if (!gm && !fly(T)) h += Math.abs(Math.sin(t * 12.5)) * .035; if (T.typ === 'vampyr' && T.vag) a *= .55; if (LYFT[u.typ] && T.vag) { const w = T.vag, L = Math.min(.2, w.d * .4); h -= LYFT[u.typ] * ty(u.typ)[1] * (1 - ss(0, L, w.t) + ss(w.d - L, w.d, w.t)); } if (fly(T)) r += .1; if (T.typ === 'enhorn') { h += Math.abs(Math.sin(t * 11)) * .1; r += Math.sin(t * 11) * .05; } }
    if (u.k === 'sla' && gm && u.typ === 'riddare') r += .06 * Math.sin(kl(t / .5, 0, 1) * 3.14); if (u.k === 'jubel') h += Math.abs(Math.sin(t * 7)) * .12 * (STOR(u.typ) ? .4 : 1);
    if (u.k === 'upp' && !(gm && gm.fall)) { const q = 1 - ss(0, .7, t); r -= 1.4 * q; sy *= 1 - .15 * q; }
    return [rutnr(u), x, y, h, r, sy, a];
  }
  function matt(typ        , p        , sk        ) { const m = finns(typ); return ty(typ)[1] * p / m.ppu * (sk || 1); }
  function skugga(u             , f0        , X        , Y        , p        , h        , dir        ) { const [n, f] = arkruta(u, f0), m = M[n], kk = matt(u.typ, p, u.sk), sx = f % m.C * m.w / 3, sy = (f / m.C | 0) * m.h / 3, s = sil(n, '#140d0a'); g.save(); g.translate(X, Y); if (svav(u.typ)) { g.globalAlpha = .3; g.scale(dir * m.vand * 1.05, .24); g.drawImage(s, sx, sy, m.w / 3, m.h / 3, -m.ax * kk, -m.h * .5 * kk, m.w * kk, m.h * kk); } else { g.globalAlpha = .48 / (1 + h * .8); g.transform(1, 0, -.95, .3, h * p * .4, 0); g.scale(dir * m.vand, 1); g.drawImage(s, sx, sy, m.w / 3, m.h / 3, -m.ax * kk, -m.ay * kk, m.w * kk, m.h * kk); } g.restore(); }
  function figur(u             , f0        , X        , Y        , p        , h        , dir        , r        , sy        , a        , mk                    ) { const [n, f, ark] = arkruta(u, f0), m = M[n], kk = matt(u.typ, p, u.sk), sx = f % m.C * m.w, sv = (f / m.C | 0) * m.h, w = m.w * kk, z = m.h * kk; g.save(); g.translate(X, Y - h * p); g.scale(dir * m.vand, sy); if (r) g.rotate(r * m.vand); g.globalAlpha = a; g.drawImage((I[ark] || I[n]) , sx, sv, m.w, m.h, -m.ax * kk, -m.ay * kk, w, z);
    const lager = (c        , al        ) => { g.globalAlpha = a * al; g.drawImage(sil(n, c), sx / 3, sv / 3, m.w / 3, m.h / 3, -m.ax * kk, -m.ay * kk, w, z); }; if (mk) { if (mk.stone) lager('#8d95a3', .5); if (mk.curse) lager('#4a1c78', .34); if (mk.bless) lager('#ffcf5a', .13); } const d = morkt(LJ, X, Y); if (d > .02 || u.k === 'fall') lager('#140d0a', d + (u.k === 'fall' ? .22 : 0)); if (u.vit > .05) lager('#fff6e0', u.vit * .55); g.restore(); }
  function kropp(l           ) { const [X, Y, p] = pos(l.x, l.y), K = KLIPP[l.typ], q = Math.min(1, l.ct / .48), e = q * q, a = l.bort ? 1 - ss(l.bort - .1, l.bort + .5, l.ct) : 1; if (K && K.fall) figur(l, rutnr(l), X, Y, p, l.h, l.dir, 0, 1, a); else if (l.typ === 'gast') figur(l, 0, X, Y, p, l.h + l.ct * .8, l.dir, -.2 * e, 1 + l.ct * .3, a); else { const s = svav(l.typ) ? .5 : l.typ === 'golem' || l.typ === 'ent' ? 1.25 : 1.42; figur(l, 0, X, Y + e * p * .12, p, l.h, l.dir, -s * e, 1 - .22 * e, a); } }
  function hinder(i        , n        ) { if ((b                        ).runor?.includes(i)) { const [X, Y, p] = pos(hx(i), hy(i) - .15), k = p * 1.75 / 340; if (RUN) g.drawImage(RUN, X - 104 * k, Y - 312 * k, RUN.width * k, RUN.height * k); else void hamtaRun(); return; } const HL = (MJ && MJ.hind || HIND).filter((z) => z && (!z.terr || z.terr.includes(b.terr || 'g'))), h = HL.length ? HL[(i * 7 + n) % HL.length] : null, [X, Y, p] = pos(hx(i), hy(i) - .15); if (h) { const pp = h.ppu || h.a.width / (h.bredd || 1.7), kk = p / pp * (h.skala || 1), w = (h.w || h.a.width) * kk, z = (h.h || h.a.height) * kk; g.drawImage(h.a, X - (h.ax ?? h.a.width / 2) * kk, Y - (h.ay ?? h.a.height * .9) * kk, w, z); return; }
    const s = STEN[(i * 5 + n) % 4], w = p * 1.75; g.globalAlpha = .4; g.fillStyle = '#120b08'; g.beginPath(); g.ellipse(X + w * .2, Y, w * .6, w * .13, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.drawImage(s, X - w / 2, Y - w * .68, w, w * .8125); }
  function flygare(p           , X        , Y        , s        ) { const F = (t        ) => { const a = pos(mix(p.x0, p.x1, t), mix(p.y0, p.y1, t)); return [a[0], a[1] - (mix(p.h0, p.h1, t) + 4 * p.bg * t * (1 - t)) * a[2]]; }, q = 1 - p.l / p.L, a = F(q - .02), c = F(q + .02), n = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, ux = (c[0] - a[0]) / n, uy = (c[1] - a[1]) / n, bult = p.p === 'bult', l = s * (bult ? .36 : .58), L = (f        , w        , t0        , t1        ) => { g.strokeStyle = f; g.lineWidth = Math.max(w * s, px * .9); g.beginPath(); g.moveTo(X - ux * l * t0, Y - uy * l * t0); g.lineTo(X - ux * l * t1, Y - uy * l * t1); g.stroke(); };
    if (p.p === 'klot') { ljus(g, '#ffd45e', X, Y, s * .7, .8); stjarna(g, X, Y, s * .2, q * 9, ['#5a3208', '#ffc83e', '#fffbe0']); return; } if (p.p === 'sten') { klump(g, X, Y, s * .27, q * 9); return; }
    g.lineCap = 'round'; g.globalAlpha = .3; L('#fff4d8', .02, 1, 3.2); g.globalAlpha = 1; L(TUSCH, bult ? .075 : .05, 0, 1); L(bult ? '#9a7444' : '#8a6238', bult ? .04 : .024, 0, 1); L('#e6e9ee', bult ? .07 : .042, 0, .16); L(p.f, .055, .8, 1); }
  const typsnitt = (s        , w = 800) => `${w} ${s}px "Alegreya Sans",Candara,"Trebuchet MS",sans-serif`;
  // antalet står vid ringens ytterkant. Platsen väljs så att den inte täcker ansikten eller andra skyltar, och byts bara när en annan är klart bättre
  const SKYLT = [[-.93, -.12], [-.80, -.46], [-.86, .26], [0, -.66], [.80, -.46], [.93, -.12]], skyltS = () => Math.max(24, (v.smal ? 10.5 : 11.5) * px * (cz > 1 ? 1 / cz : 1));
  function skyltplats(TT               ) {
    const s = skyltS(), Hv             = [], tagna             = []; for (const T of TT) for (const u of T.figs) { const [X, Y, p] = pos(T.x + u.ox * T.dir, T.y + u.oy), h = ty(T.typ)[1] * ty(T.typ)[2] * p, w = p * (STOR(T.typ) ? .5 : .2); Hv.push([X - w, Y - h - (T.h + svav(T.typ)) * p, X + w, Y - h * (STOR(T.typ) ? .4 : .58) - (T.h + svav(T.typ)) * p, 3], [X - w * .8, Y - h * .6, X + w * .8, Y - h * .12, 1]); }
    for (const T of [...TT].sort((a, c) => a.y - c.y || a.x - c.x)) { const ut = T.side ? -1 : 1, w = s * (String(T.n).length * .5 + .75), h = s * 1.25; let bast = 0, bk = 1e9; const K = SKYLT.map(([dx, dy], i        ) => { const [X, Y] = pos(T.x + dx * ut, T.y + dy), a = [X - w / 2, Y - h / 2, X + w / 2, Y + h / 2], over = (b2          ) => Math.max(0, Math.min(a[2], b2[2]) - Math.max(a[0], b2[0])) * Math.max(0, Math.min(a[3], b2[3]) - Math.max(a[1], b2[1])) / (w * h); let c = i * .06; for (const z of Hv) c += over(z) * z[4]; for (const z of tagna) c += over(z) * 9; if (a[0] < -ox / k || a[2] > (W - ox) / k) c += 20; if (i === T.sk) c -= .35; if (c < bk) { bk = c; bast = i; } return a; });
      T.sk = bast; const m = SKYLT[bast]; T.sx = T.sx == null || lugn ? m[0] * ut : mix(T.sx, m[0] * ut, .25); T.sy = T.sy == null || lugn ? m[1] : mix(T.sy, m[1], .25); tagna.push(K[bast]); } }
  function skylt(T             ) { // antal i ägarens färg, ovanpå allt
    const [X, Y] = pos(T.x + (T.sx || 0), T.y + (T.sy ?? -.62)), s = skyltS(), [f, m] = farg(T.side), t = String(T.n); g.font = typsnitt(s); const w = Math.max(s * 1.15, g.measureText(t).width + s * .62), h = s * 1.08, x = X - w / 2, y = Y - h * .55; T.sb = [x, y, x + w, y + h * 1.1]; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h * .86); g.lineTo(x + w / 2, y + h * 1.16); g.lineTo(x, y + h * .86); g.closePath(); g.strokeStyle = TUSCH; g.lineWidth = s * .3; g.stroke(); const vald = planerar() && v.ui.vald === T.id && T.side === v.ui.sida; g.fillStyle = m; g.fill(); g.strokeStyle = vald ? '#ffc93c' : f; g.lineWidth = s * (vald ? .17 : .1); g.stroke(); if (vald && !v.smal) { const q = pos(T.x, T.y), r = s * .42, z = q[1] - (ty(T.typ)[1] * ty(T.typ)[2] + svav(T.typ) + .12) * q[2] - (lugn ? 0 : Math.abs(Math.sin(v.tid * 3)) * s * .22); g.beginPath(); g.moveTo(q[0], z); g.lineTo(q[0] - r, z - r * 1.1); g.lineTo(q[0] + r, z - r * 1.1); g.closePath(); g.strokeStyle = TUSCH; g.lineWidth = s * .22; g.stroke(); g.fillStyle = '#ffc93c'; g.fill(); } g.fillStyle = '#fff8ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, X, y + h * .53);
    let i = 0; const r = s * .42; for (const n of ['guard', 'bless', 'stone', 'curse', 'hold']         ) if (T.mk[n] || (n === 'guard' && T.vakt)) { const z = r * 1.15 + i++ * r * 2.1; ikon(g, n, T.sx  * 1 < -.5 ? x - z : x + w + z, y + h * .45, r); } }
  // ---- planering
  let plan = {}              ; const planerar = () => v.ui && v.ui.planerar && !spel && !b.done && v.ui.sida != null;
  function plansig() { const u = v.ui, x = u.planerar && b.st.map((q) => q.id + '.' + q.pos + '.' + q.n).join(); const n = JSON.stringify([u.sida, u.vald, u.order, u.satta, u.hover, u.planerar, u.magi, x, b.round, !!spel, !!b.done]); return n; }
  function planrakna() { plan = {R:{}, vag:{}}; for (const T of Object.values(v.T)) T.vakt = false; if (!planerar()) return; const u = v.ui, V = b.st.find((x) => x.id === u.vald && x.n > 0); if (V && !u.magi) plan.R = E().reach(b, V); for (const x of b.st) { if (x.n <= 0 || x.side !== u.sida) continue; const o = (u.order || {})[x.id]; if (!o) continue; const y = o.target != null && b.st.find((q) => q.id === o.target && q.n > 0); if (y) plan.vag[x.id] = {L:[x.pos, y.pos], mal:y.id, side:x.side, sk:(E().U[x.t] || {}).shot && !E().BNB[x.pos].some((i) => b.st.some((q) => q.n > 0 && q.side !== x.side && q.pos === i))}           ; else if (o.to === x.pos) v.T[x.id] && !(E().U[x.t] || {}).shot && (v.T[x.id].vakt = true); else if (o.to != null) { const r = E().reach(b, x)[o.to]; plan.vag[x.id] = {L:r && r.length ? [x.pos, ...r] : [x.pos, o.to], side:x.side}           ; } }
    // flera pilar mot samma trupp sprids runt dess ring
    const M2                              = {}; for (const id in plan.vag) { const w = plan.vag[id]; if (w.mal) { const [a, z] = w.L; w.v = Math.atan2(hy(a) - hy(z), hx(a) - hx(z)); if (w.v < -1.6 || (w.v < 0 && hx(a) < hx(z))) w.v += TAU; (M2[w.mal] = M2[w.mal] || []).push(w); } } for (const id in M2) { const G = M2[id].sort((a, c) => a.v - c.v), n = G.length; if (n < 2) continue; const m = G.reduce((a, w) => a + w.v, 0) / n; for (let j = 0; j < 9; j++) for (let i = 1; i < n; i++) { const d = .5 - (G[i].v - G[i - 1].v); if (d > 0) { G[i].v += d / 2; G[i - 1].v -= d / 2; } } const f = m - G.reduce((a, w) => a + w.v, 0) / n; G.forEach((w) => { w.v += f; }); } }
  // pilen börjar med en prick på den egna ringen. Bara mitten av ett skott lyfts, så att det syns vems det är
  function pil(w         , satt         , vald         , al        ) {
    const L = w.L, A = [hx(L[0]), hy(L[0])], z = L[L.length - 1], Z = [hx(z), hy(z)], V = L.map((i) => [hx(i), hy(i)]); if (w.mal) V[V.length - 1] = [Z[0] + Math.cos(w.v) * .84, Z[1] + Math.sin(w.v) * .84]; const E2 = V[1], a0 = Math.atan2(E2[1] - A[1], E2[0] - A[0]), nara_ = Math.hypot(E2[0] - A[0], E2[1] - A[1]) < 1.35; V[0] = nara_ ? [A[0] + Math.cos(a0) * .3, A[1] + Math.sin(a0) * .3] : [A[0] + Math.cos(a0) * .93, A[1] + Math.sin(a0) * .93];
    const Q = []; for (let i = 0; i < V.length - 1; i++) for (let j = 0; j < 24; j++) Q.push([mix(V[i][0], V[i + 1][0], j / 24), mix(V[i][1], V[i + 1][1], j / 24)]); Q.push(V[V.length - 1]);
    const n = Q.length - 1, D2 = Math.hypot(Q[n][0] - Q[0][0], Q[n][1] - Q[0][1]), C = Q.map((q, i) => { const a = pos(q[0], q[1]); return [a[0], a[1] - (w.sk ? Math.sin(i / n * 3.14159) * (.25 + D2 * .13) : 0) * a[2], a[2]]; }), e = C[n], d = C[Math.max(0, n - 2)], v2 = Math.atan2(e[1] - d[1], e[0] - d[0]), stark = satt || vald, p = Math.max(e[2], px * 22) * (stark ? 1 : .78), f = satt ? '#ffc93c' : '#f3e6c8', bw = Math.max(p * (satt ? .085 : .06), px * (stark ? 1.6 : 1.1)), hv = [[-p * .42, -p * .16], [0, 0], [-p * .42, p * .16]].map(([x, y]) => [e[0] + x * Math.cos(v2) - y * Math.sin(v2), e[1] + (x * Math.sin(v2) + y * Math.cos(v2))]);
    g.save(); g.globalAlpha = al; g.lineCap = g.lineJoin = 'round'; for (const [c, w2, dash] of [[TUSCH, bw + p * .07, 0], [f, bw, 1]]                              ) { g.strokeStyle = g.fillStyle = c; g.lineWidth = w2; if (!satt || w.sk) g.setLineDash(dash || !satt ? [p * .16, p * .15] : []); g.beginPath(); C.slice(0, Math.max(1, n - 2)).forEach(q => g.lineTo(q[0], q[1])); g.lineTo(mix(d[0], e[0], .4), mix(d[1], e[1], .4)); g.stroke(); g.setLineDash([]); g.beginPath(); hv.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.lineWidth = dash ? 1 : p * .09; g.stroke(); g.fill(); }
    const r = Math.max(p * .085, px * 2.6); g.beginPath(); g.ellipse(C[0][0], C[0][1], r, r * .7, 0, 0, 7); g.lineWidth = r * .8; g.strokeStyle = TUSCH; g.stroke(); g.fillStyle = satt ? '#ffc93c' : farg(w.side)[0]; g.fill(); g.restore(); }
  function planmark() { const u = v.ui, puls = lugn ? .5 : .5 + .5 * Math.sin(v.tid * 4); for (const i in plan.R) { if (b.st.some((x) => x.n > 0 && x.pos === +i)) continue; const h = +i === u.hover; g.fillStyle = h ? '#ffe9a066' : '#ffe9a030'; g.fill(HEX[i       ].h); g.strokeStyle = h ? '#fff3c4' : '#ffe6a088'; g.lineWidth = Math.max(h ? 3.5 : 2, px * (h ? 1.4 : .8)); g.stroke(HEX[i       ].h); }
    if (u.hover >= 0 && !(u.hover in plan.R)) { const q = b.st.some((x) => x.n > 0 && x.pos === u.hover); if (q) { g.strokeStyle = TUSCH; g.lineWidth = Math.max(7, px * 2.6); g.stroke(HEX[u.hover].h); } g.strokeStyle = q ? '#fff3c4' : '#fff3c466'; g.lineWidth = Math.max(q ? 3.5 : 2, px * (q ? 1.4 : 1)); g.stroke(HEX[u.hover].h); }
    const V = v.T[u.vald ]; if (V && V.n > 0) { g.fillStyle = '#ffc93c38'; g.fill(HEX[V.pos].h); g.strokeStyle = TUSCH; g.lineWidth = Math.max(8, px * 3); g.stroke(HEX[V.pos].h); g.strokeStyle = '#ffc93c'; g.lineWidth = Math.max(4.5, px * 1.8); g.stroke(HEX[V.pos].h); }
    const SP = E().SPELL, val = (u.order || {}).spell; for (const T of Object.values(v.T)) { if (T.n <= 0) continue; if (u.magi && SP[u.magi]) { const q = SP[u.magi]; if ((/fiende/.test(q.on)) === (T.side !== u.sida)) { g.fillStyle = MFARG[q.fac] + (T.pos === u.hover ? '66' : '33'); g.fill(HEX[T.pos].h); g.strokeStyle = MFARG[q.fac]; g.lineWidth = Math.max(3, px * 1.3) + puls * 3; g.stroke(HEX[T.pos].h); } } if (val && SP[val.s] && traffas(val, T)) { const f = MFARG[SP[val.s].fac]; pamark(g, T.x, T.y, (q      ) => { for (const [c, w] of [[TUSCH, .2], [f, .11]]                      ) { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.arc(0, 0, 1.0, 0, 7); for (let i = 0; i <= 5; i++) { const a = i * 2.5133 + (lugn ? 0 : v.tid * .5); q[i ? 'lineTo' : 'moveTo'](Math.cos(a), Math.sin(a)); } q.lineWidth = w * .7; q.stroke(); } }); } } }
  const traffas = (o           , T             ) => { const q = E().SPELL[o.s]; return o.t != null ? o.t === T.id : /alla/.test(q.on) && (/fiende/.test(q.on)) === (T.side !== v.ui.sida); };

  function rita() {
    if (!W || !Stridsvy.klar) return; bakgrund(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (litet && (ox > .5 || oy > .5 || ox + B * k < W - .5 || oy + H * k < Hh - .5)) { g.fillStyle = '#0d0908'; g.fillRect(0, 0, W, Hh); g.beginPath(); }
    const sx = Math.sin(v.tid * 91) * skak * k, sy = Math.cos(v.tid * 77) * skak * k * .7; g.save(); g.beginPath(); g.rect(0, 0, W, Hh); g.clip(); g.setTransform(k, 0, 0, k, ox + sx, oy + sy); { const e = skak > .01 ? .012 : 0, VB = VR[2] - VR[0], VH = VR[3] - VR[1]; g.drawImage(bg , VR[0] - VB * e, VR[1] - VH * e, VB * (1 + 2 * e), VH * (1 + 2 * e)); } /* lite större när bilden skakar, så att kanten aldrig syns */ g.imageSmoothingEnabled = true; g.imageSmoothingQuality = litet ? 'medium' : 'high';
    const n = plansig(); if (n !== sig) { sig = n; planrakna(); } const pl = planerar(), TT = Object.values(v.T).filter(T => T.n > 0 || T.figs.length);
    for (const T of TT) if (T.n > 0) pamark(g, T.x, T.y, (q      ) => { const [f] = farg(T.side), a = T.vag && fly(T) ? .4 : 1; q.globalAlpha = .2 * a; q.fillStyle = f; q.beginPath(); q.arc(0, 0, .93, 0, 7); q.fill(); q.globalAlpha = .75 * a; q.strokeStyle = TUSCH; q.lineWidth = Math.max(.13, px * .032); q.stroke(); q.globalAlpha = a; q.strokeStyle = f; q.lineWidth = Math.max(.065, px * .018); q.stroke(); if (T.mk.bless) { q.globalAlpha = .55 + (lugn ? 0 : .25 * Math.sin(v.tid * 4)); q.strokeStyle = '#ffe27a'; q.lineWidth = .06; q.beginPath(); for (let i = 0; i < 12; i++) { const c = i / 12 * TAU + (lugn ? 0 : v.tid * .4); q.moveTo(Math.cos(c) * .68, Math.sin(c) * .68); q.lineTo(Math.cos(c) * .84, Math.sin(c) * .84); } q.stroke(); } });
    if (pl) planmark(); for (const x of v.X) if (x.under) { pamark(g, x.x, x.y, (q      ) => (x.f               )(q, x.t / x.d)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } if (pl) for (const id in plan.vag) pil(plan.vag[id], v.ui.satta && v.ui.satta[id], +id === v.ui.vald, +id === v.ui.vald || (v.ui.satta && v.ui.satta[id]) ? .97 : .5);
    if (mork > .01) { g.globalAlpha = mork; g.fillStyle = '#0a0a16'; g.fillRect(VR[0] - 20, VR[1] - 20, VR[2] - VR[0] + 40, VR[3] - VR[1] + 40); g.globalAlpha = 1; } for (const l of v.lik) if (l.ct >= .5 || !l.h) kropp(l);
    const fram = pl ? TT.filter(T => T.id === v.ui.vald || T.pos === v.ui.hover) : []; for (const T of TT) T.a = fram.length && !fram.includes(T) && STOR(T.typ) && fram.some(q => T.y < q.y - .3 && T.y > q.y - 2 && Math.abs(T.x - q.x) < 1.5) ? .5 : 1;
    const L          = []; for (const T of TT) for (const u of T.figs) { const s = stallning(T, u), [X, Y, p] = pos(T.x + s[1], T.y + s[2]); skugga(u, s[0], X, Y, p, s[3], T.dir); L.push([T.y + s[2] - (STOR(T.typ) ? .1 : 0), 0, T, u, s, X, Y, p]); }
    for (const l of v.lik) if (l.ct < .5 && l.h) L.push([l.y, 1, l]); (b.obs || []).forEach((i, n2        ) => L.push([hy(i) - .15, 2, i, n2])); for (const x of v.X) if (!x.under) L.push([x.y, 3, x]); for (const T of TT) if ((T.mk.hold || T.mk.root) && T.n > 0) L.push([T.y - .5, 6, T]); const G                              = {}; for (const p of v.P) if (p.n) (G[p.n] = G[p.n] || []).push(p); else L.push([p.y - .05, 5, p]); for (const n2 in G) { const m = G[n2].map((p) => p.y).sort((a, c) => a - c)[G[n2].length >> 1]; L.push([m - .35, 4, n2            ]); }
    if (HJ) for (const z of [0, 1]) if (HJ.djup(z) != null) L.push([HJ.djup(z) , 7, z]);
    L.sort((a, c) => c[0] - a[0]);
    for (const o of L) { const x = o[2]; if (o[1] === 7) HJ .rita(g, x          , v.tid); else if (o[1] === 0) figur(o[3], o[4][0], o[5], o[6], o[7], o[4][3], (x               ).dir, o[4][4], o[4][5], o[4][6], (x               ).mk); else if (o[1] === 1) kropp(x             ); else if (o[1] === 2) hinder(x          , o[3]); else if (o[1] === 4) moln(g, v, G[x            ], x            ); else { const [X, Y, p] = pos((x               ).x, (x               ).y); if (o[1] === 3) { g.save(); (x                ).f(g, (x                ).t / (x                ).d, X, Y, p); g.restore(); } else if (o[1] === 6) (x               ).mk.hold ? rotter(g, X, Y, p, .8, 6) : rotter(g, X, Y, p * .9, .3, 5); else { const Z = Y - (x            ).h * p; if ((x            ).p) flygare(x             , X, Z, p); else if ((x            ).s) { g.globalAlpha = Math.min(1, (x             ).l * 4); klump(g, X, Z, (x             ).s * p, (x             ).a + (x             ).l * 6); g.globalAlpha = 1; } else if ((x            ).b) { g.globalAlpha = Math.min(1, (x           ).l * 3); blad(g, X + Math.sin((x           ).l * 6) * 8, Z, p * .085, (x           ).a + (x           ).l * 4, (x           ).b); g.globalAlpha = 1; } else { g.globalAlpha = Math.min(1, (x          ).l * 5); g.fillStyle = (x          ).c; const z = Math.max(3, px); g.fillRect(X, Z, z, z); g.globalAlpha = 1; } } } }
    if (pl) for (const id in plan.vag) pil(plan.vag[id], v.ui.satta && v.ui.satta[id], +id === v.ui.vald, +id === v.ui.vald ? .8 : .16);
    { const L2 = TT.filter(T => T.n > 0 && !T.flyr); skyltplats(L2); L2.sort((a, c) => c.y - a.y).forEach(skylt); }
    if (pl && v.ui.order && v.ui.order.spell && E().SPELL[v.ui.order.spell.s]) { const o = v.ui.order.spell, q = E().SPELL[o.s], L2 = TT.filter(T => T.n > 0 && traffas(o, T)), T = L2[0]; if (T) { const [X, Y, p] = pos(T.x, T.y); skrift(ord('magi.' + o.s), kl(X, 170, B - 170), Y - (ty(T.typ)[1] * ty(T.typ)[2] + svav(T.typ) + .3) * p, Math.max(27, 12 * px), MFARG[q.fac]); } }
    for (const t of v.TX) { const e = t.t / t.d, z = lugn ? 1 : e < .12 ? mix(1.5, 1, ss(0, .12, e)) : 1; g.globalAlpha = Math.min(1, (1 - e) * 4) * Math.min(1, e * 14); skrift(t.txt, t.X, t.Y - (lugn ? 0 : ss(0, 1, e) * 26), t.s * z, t.f); g.globalAlpha = 1; }
    g.restore(); if (slut) banderoll();
  }
  function skrift(t        , x        , y        , s        , f        ) { g.font = typsnitt(s); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.strokeStyle = TUSCH; g.lineWidth = s * .26; g.strokeText(t, x, y); g.fillStyle = f; g.fillText(t, x, y); }
  function banderoll() { const e = lugn ? 1 : ss(0, .4, slutt), K = litet ? W / B : Math.min(W / B, k0 * 1.1, Hh / 1000), px2 = px * k0 / K, y = litet ? kl(Hh / K * .3, 120, 260) : Math.max((oy + 330 * k) / K, Math.max(112, 34 * px2) * .95 + 24), s = Math.max(112, 34 * px2), h = s * (slut .u ? 1.9 : 1.45); g.save(); g.setTransform(K, 0, 0, K, (W - B * K) / 2, 0); g.globalAlpha = .35 * e; g.fillStyle = '#0a0608'; g.fillRect(-W / K, 0, B + 2 * W / K, Hh / K); g.globalAlpha = e; let r = 9; const R2 = () => (r = r * 16807 % 2147483647) / 2147483647; const w = (HJ && HJ.plats ? 1000 : 1240) * mix(.6, 1, e); for (const [f, u] of [['#120b0b', 1], ['#3a1218', .93]]                      ) { g.fillStyle = f; g.beginPath(); for (let i = 0; i <= 14; i++) g.lineTo(B / 2 - w / 2 * u + w * u * i / 14, y - h / 2 * u + (R2() - .5) * 13); for (let i = 0; i <= 5; i++) g.lineTo(B / 2 + w / 2 * u + (i & 1 ? -36 : 14) * R2(), y - h / 2 * u + h * u * i / 5); for (let i = 14; i >= 0; i--) g.lineTo(B / 2 - w / 2 * u + w * u * i / 14, y + h / 2 * u + (R2() - .5) * 13); for (let i = 5; i >= 0; i--) g.lineTo(B / 2 - w / 2 * u - (i & 1 ? -36 : 14) * R2(), y - h / 2 * u + h * u * i / 5); g.closePath(); g.fill(); }
    g.strokeStyle = '#c8973e'; g.lineWidth = Math.max(3, px2); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(B / 2 - w * .42, y + d * h * .385); g.lineTo(B / 2 + w * .42, y + d * h * .385); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; let z = s; const f = (q        ) => `700 ${q}px "Grenze Gotisch","Old English Text MT",serif`; g.font = f(z); const b2 = g.measureText(slut .t).width; if (b2 > w * .86) g.font = f(z *= w * .86 / b2); const Y = y - (slut .u ? s * .19 : -s * .02); g.lineJoin = 'round'; g.strokeStyle = '#120b0b'; g.lineWidth = z * .12; g.strokeText(slut .t, B / 2, Y); g.fillStyle = '#f4c95c'; g.fillText(slut .t, B / 2, Y); if (slut .u) { let q = Math.max(38, 14 * px2); g.font = typsnitt(q, 700); const b3 = g.measureText(slut .u).width; if (b3 > w * .88) g.font = typsnitt(q * w * .88 / b3, 700); g.fillStyle = '#f3e6c8'; g.fillText(slut .u, B / 2, y + s * .52); } g.restore(); }

  // figurens viloläge. Träffytan följer det och inte rörelsen, så att en punkt på fältet inte byter trupp av sig själv
  const vilolage = (T             , u             ) => [rutnr({typ:u.typ, k:'sta', ct:0}), u.tx * T.dir, u.ty, svav(T.typ)];
  // ---- klick: först kroppar och skyltar, närmast först, sedan marken
  v.ruta = (mx0        , my0        ) => { const r = canvas.getBoundingClientRect(); if (!r.width || !W || !Stridsvy.klar || mx0 < r.left || mx0 > r.right || my0 < r.top || my0 > r.bottom) return -1; const X = ((mx0 - r.left) * W / r.width - ox) / k, Y = ((my0 - r.top) * Hh / r.height - oy) / k; if (X < -60 || Y < 0 || X > B + 60 || Y > H) return -1;
    const L = Object.values(v.T).filter(T => T.n > 0).sort((a, c) => a.y - c.y); for (const T of L) if (T.sb && X > T.sb[0] - 3 && X < T.sb[2] + 3 && Y > T.sb[1] - 3 && Y < T.sb[3] + 3) return T.pos;
    const F                                                             = []; for (const T of L) for (const u of T.figs) { const s = vilolage(T, u); F.push([T.y + s[2], T, u, s]); } F.sort((a, c) => a[0] - c[0]); for (const [, T, u, s] of F) { const [x, y, p] = pos(T.x + s[1], T.y + s[2]), [n, f] = arkruta(u, s[0]), m = M[n], kk = matt(u.typ, p, u.sk), mx = (X - x) * T.dir * m.vand / kk + m.ax, my = (Y - y + s[3] * p) / kk + m.ay; if (mx < 0 || my < 0 || mx >= m.w || my >= m.h) continue; const K = mask(n); if (!K) { if (Math.abs(mx - m.ax) < m.w * .25) return T.pos; continue; } const ix = (f % m.C * m.w + mx) / 6 | 0, iy = ((f / m.C | 0) * m.h + my) / 6 | 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const e = ix + i, f = iy + j; if (e >= 0 && f >= 0 && e < K.w && f < K.h && K.m[f * K.w + e]) return T.pos; } }
    const [mx, my] = mark(X, Y); let i = -1, d = S * S * .92; for (let j = 0; j < 35; j++) { const q = (hx(j) - mx) ** 2 + (hy(j) - my) ** 2; if (q < d) { d = q; i = j; } } return i; };

  // ---- slingan
  v.steg = (d        ) => { d *= spel ? fart : 1; while (d > 1e-6) { const q = Math.min(.034, d); gar(q); d -= q; } rita(); };
  function varv(nu        ) { if (!igang) return; igang = requestAnimationFrame(varv); const d = Math.min(.12, (nu - (senast || nu)) / 1000); senast = nu; sen0 = performance.now(); if (!Stridsvy.klar) return; if (W ? canvas.clientWidth < 2 : canvas.clientWidth > 1) v.storlek();
    const lv = lever(); if (lv || smutsig) { v.vila = 0; smutsig = false; const t0 = performance.now(); v.steg(d); seg += (performance.now() - t0 - seg) * .06; if (seg > 21 && tak > 1 && matchMedia('(pointer:coarse)').matches && canvas.width > canvas.clientWidth * 1.05) { tak = tak > 1.5 ? 1.5 : 1; seg = 0; v.storlek(); } return; } v.vila = (v.vila || 0) + d; if (v.vila < (litet ? .16 : .1) || !W) return; if (lugn) { if (plansig() !== sig) rita(); } else v.steg(v.vila); v.vila = 0; }
  // flikar i bakgrunden får inga bildrutor: låt rundan bli klar ändå
  let vakt = 0; v.start = () => { if (igang) return; senast = 0; sen0 = performance.now(); smutsig = true; igang = requestAnimationFrame(varv); vakt = setInterval(() => { if (spel && document.hidden && performance.now() - sen0 > 900) v.hoppa(); }, 700); };
  v.stopp = () => { if (igang) cancelAnimationFrame(igang); igang = 0; clearInterval(vakt); v.hoppa(); };
  v.synk(); v.storlek(); return v;
}
const Stridsvy = window.Stridsvy = {ladda, klar:false, ny, ikon:ikonbild, pos, behov, har,
  figur:(t        , farg        , fiende        ) => { const m = finns(t), K = KLIPP[t]; return {a:I[arkfor(t, farg, fiende)] || I[t], m, skala:ty(t)[1], hojd:ty(t)[2], stor:STOR(t), svav:t === 'bendrake' ? 1 : 0, tung:t === 'golem' || t === 'ent', fall:K && K.fall ? K.fall[0] + K.fall[1] - 1 : -1, jubel:rutnr({typ:t             , k:'jubel', ct:0})}; }}               ; // för segervyn
Stridsvy.miljo = miljo;
})();
