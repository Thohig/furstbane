// Tar bilderna av en version: startar en liten server för mappen, går till varje skärm och mäter den.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const LB = require('./lagebygge.js'), HAR = __dirname, TYP = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.mp3':'audio/mpeg', '.m4a':'audio/mp4', '.ogg':'audio/ogg', '.opus':'audio/ogg', '.wasm':'application/wasm'};
const STORLEKAR = [{id:'1440x900', w:1440, h:900, pek:false}, {id:'1024x768', w:1024, h:768, pek:true}, {id:'390x844', w:390, h:844, pek:true, mobil:true}, {id:'844x390', w:844, h:390, pek:true, mobil:true}];
class Saknas extends Error {}

// Playwright: projektets egen, annars den som är installerad för hela datorn
function playwright() {
  for (const n of ['playwright', 'playwright-core', '@playwright/test']) try { return require(n); } catch (e) {}
  try { return require(path.join(execFileSync('npm', ['root', '-g'], {encoding:'utf8'}).trim(), 'playwright')); } catch (e) {}
  throw new Error('Playwright hittas inte. Installera med: npm install -g playwright, och sedan: npx playwright install chromium');
}
function server(rot) {
  const s = http.createServer((q, r) => { let f; try { f = path.normalize(path.join(rot, decodeURIComponent(q.url.split('?')[0]))); } catch (e) { r.writeHead(400); return r.end(); } if (f !== rot && !f.startsWith(rot + path.sep)) { r.writeHead(403); return r.end(); } if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, {'content-type':TYP[path.extname(f)] || 'application/octet-stream', 'cache-control':'no-store'}); r.end(e ? '' : d); }); });
  return new Promise(ok => s.listen(0, 'localhost', () => ok({port:s.address().port, stang:() => { s.closeAllConnections(); s.close(); }})));
}

// läget som en skärm börjar i: det sparade om sparformatet stämmer, annars byggt med versionens egen motor
function lagen(mapp) { const L = new Map(), v = LB.version(mapp); return n => { if (!L.has(n)) { const f = path.join(HAR, 'lagen', n + '.json'), l = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; if (l && l.v === v) L.set(n, {l, hur:'sparat'}); else { let b = null; try { b = LB.bygg(mapp, n); } catch (e) { b = null; } L.set(n, {l:b, hur:'byggt'}); } } return L.get(n); }; }

// det som skärmarnas steg använder
class Spelare {
  constructor(page, w) { this.p = page; this.w = w; this.anm = []; }
  js(f, arg) { return this.p.evaluate(f, arg); }
  ga(ms) { return this.p.evaluate(ms => __klocka.ga(ms), ms); }
  saknas(t) { throw new Saknas(t); }
  finns(v) { return this.js(v => !!document.querySelector(v), v); }
  syns(v) { return this.js(v => [...document.querySelectorAll(v)].some(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible'), v); }
  // väntar i spelets tid. Tiden går bara när inget laddas, så en långsam dator ger samma bild
  async vanta(f, vad, max = 30000) { for (let t = 0; t <= max; t += 200) { if (await this.js(f)) return; await this.ga(200); } throw new Error('väntade förgäves på ' + vad); }
  async punkt(x, y, bara) { const p = this.p; if (this.w.pek) { await p.touchscreen.tap(x, y); } else { await p.mouse.move(x, y); if (bara !== 'peka') { await p.mouse.down(); await p.mouse.up(); } } await this.ga(120); if (!this.w.pek && !bara) await p.mouse.move(-20, -20); await this.ga(600); }
  // ett riktigt tryck mitt på knappen. Spelet bortser från tryck på något nytt på samma plats inom en halv sekund, därför pausen efteråt
  async klick(v, {n = 0, valfri = false} = {}) {
    const m = () => this.js(([v, n]) => { const e = [...document.querySelectorAll(v)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible')[n]; if (!e) return null; let r = e.getBoundingClientRect(); const inne = () => { const x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return x > 0 && y > 0 && x < innerWidth && y < innerHeight && t && (t === e || e.contains(t) || t.contains(e)); }; if (!inne()) { e.scrollIntoView({block:'center', inline:'center', behavior:'instant'}); r = e.getBoundingClientRect(); } return {x:r.left + r.width / 2, y:r.top + r.height / 2, ok:inne(), av:!!e.disabled}; }, [v, n]);
    let k = await m(); for (let i = 0; i < 5 && (!k || !k.ok); i++) { await this.ga(200); k = await m(); } if (!k) { if (valfri) return false; this.saknas(`${v} finns inte`); } if (k.av) { if (valfri) return false; this.saknas(`${v} går inte att trycka på`); }
    if (k.ok) await this.punkt(k.x, k.y); else { this.anm.push(`${v} gick inte att träffa med ett tryck`); await this.js(([v, n]) => [...document.querySelectorAll(v)].filter(e => e.getClientRects().length)[n].click(), [v, n]); await this.ga(700); } return true;
  }
  async tangent(t) { await this.p.keyboard.press(t); await this.ga(120); }
  // en ruta på kartan: rullas fram till en fri plats och trycks på
  async hex(i, {bara} = {}) {
    const hitta = () => this.js(i => { const c = document.querySelector('#map'), [x, y] = spel.plats(i), fri = (x, y) => x > 2 && y > 2 && x < innerWidth - 2 && y < innerHeight - 2 && c.contains(document.elementFromPoint(x, y)) && spel.karta.ruta(x, y) === i; for (let r = 0; r < 40; r += 5) for (let a = 0; a < 6.28; a += .52) { const X = x + r * Math.cos(a), Y = y + r * Math.sin(a); if (fri(X, Y)) return [X, Y]; } return null; }, i);
    let p = await hitta(); if (!p) { await this.js(i => spel.karta.visa(i), i); await this.ga(300); p = await hitta(); } if (!p) { await this.js(i => spel.karta.till(i, true), i); await this.ga(300); p = await hitta(); }
    if (!p) { this.anm.push(`rutan ${i} på kartan gick inte att träffa`); await this.js(i => spel.tap(i), i); return this.ga(700); } await this.punkt(p[0], p[1], bara);
  }
}

const passar = (k, w, sprak) => (!k.sprak || k.sprak.includes(sprak)) && (!k.bara || k.bara(w));
async function enBild(brw, webb, o, k, w, sprak, L) {
  const ut = {id:k.id, namn:k.namn, storlek:w.id, sprak, nyckel:`${k.id}_${w.id}_${sprak}`, larm:[], rutor:[], anm:[], fel:[]}, t0 = Date.now(); let ctx;
  try {
    let lage = null; if (k.lage) { const {l, hur} = L(k.lage); if (!l) throw new Saknas(`läget ${k.lage} går inte att göra i den här versionen`); lage = l; ut.lage = hur; }
    const val = {viewport:{width:w.w, height:w.h}, deviceScaleFactor:o.skala || 1, hasTouch:w.pek, reducedMotion:'reduce', locale:sprak === 'sv' ? 'sv-SE' : 'en-GB', timezoneId:'Europe/Stockholm'}; if (w.mobil && webb !== 'firefox') val.isMobile = true;
    ctx = await brw.newContext(val); const p = await ctx.newPage(); p.setDefaultTimeout(o.tid || 240000); const s = new Spelare(p, w);
    p.on('pageerror', e => ut.fel.push(String(e).slice(0, 200))); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) ut.fel.push(`${r.status()} ${new URL(r.url()).pathname}`); }); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|WebGL|favicon/.test(m.text())) ut.fel.push(m.text().slice(0, 200)); });
    const webgl = typeof k.webgl === 'function' ? k.webgl(w, sprak) : k.webgl !== false;
    await p.addInitScript(({lage, tips, webgl}) => { try { if (lage) for (let n = 3; n < 12; n++) localStorage.setItem('baner-relik-' + n, lage); localStorage.setItem('furstbane-tips', JSON.stringify({av:tips ? 0 : 1, sedda:[], mal:null, malAv:0})); } catch (e) {} if (!webgl) { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; } }, {lage:lage && JSON.stringify(lage), tips:!!k.tips, webgl});
    await p.addInitScript({path:path.join(HAR, 'klocka.js')}); if (k.forbered) await k.forbered(p, {sprak, storlek:w});
    await p.goto(`http://localhost:${o.port}/${k.sida || 'index.html'}?sprak=${sprak}${k.malad || o.malad ? '' : '&karta=enkel'}${k.adress ? '&' + k.adress : ''}`, {waitUntil:'load'}); await s.ga(600);
    if (lage && k.fortsatt !== false) { await s.klick('#s1'); const mal = k.malad || o.malad; await s.ga(400); if (mal) await s.vanta(() => !spel.MK || spel.phase !== 'plan' || /pa|reserv/.test(spel.MK.lage), 'den målade kartan', 60000); if (mal && await s.js(() => !spel.MK || spel.MK.lage !== 'pa')) ut.anm.push('den målade kartan gick inte att visa, bilden har den enkla'); }
    if (k.steg) await k.steg(s, {sprak, storlek:w}); await s.js(() => document.fonts.ready.then(() => 0)); await s.ga(500);
    ut.anm.push(...s.anm);
    const m = await p.evaluate(([kod, b]) => { (0, eval)(kod); return __matning(b); }, [fs.readFileSync(path.join(HAR, 'matning.js'), 'utf8'), w.w]); ut.larm = m.larm; ut.rutor = m.rutor;
    ut.maska = await s.js(L => L.flatMap(v => [...document.querySelectorAll(v)].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); })), (k.maska || []).map(m => m[0]));
    ut.fil = ut.nyckel + '.png'; await p.screenshot({path:path.join(o.ut, ut.fil), animations:'disabled', caret:'hide', timeout:120000});
  } catch (e) { if (e instanceof Saknas) ut.saknas = e.message; else ut.trasig = String(e && e.message || e).split('\n')[0].slice(0, 300); } finally { if (ctx) await ctx.close().catch(() => {}); }
  ut.sek = Math.round((Date.now() - t0) / 100) / 10; return ut;
}

// fanga(mapp, {ut, skarmar, storlekar, sprak, webb, samtidigt, skala, malad, logg}) ger en rad per bild
async function fanga(mapp, o) {
  const pw = playwright(), webb = o.webb || 'chromium'; if (!pw[webb]) throw new Error('Okänd webbläsare: ' + webb); fs.mkdirSync(o.ut, {recursive:true});
  const srv = await server(path.resolve(mapp)), L = lagen(path.resolve(mapp)), jobb = []; let brw;
  try {
    // dukarna ritas av processorn: grafikdelen ger annars enstaka bildpunkter olika mellan två körningar
    brw = await pw[webb].launch(webb === 'chromium' ? {args:['--mute-audio', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization', '--disable-partial-raster', '--num-raster-threads=1', '--force-color-profile=srgb']} : webb === 'firefox' ? {firefoxUserPrefs:{'media.volume_scale':'0.0', 'webgl.force-enabled':true}} : {}).catch(e => { throw new Error(`${webb} gick inte att starta. Är den installerad? (npx playwright install ${webb})\n${String(e.message).split('\n')[0]}`); });
    for (const k of o.skarmar) for (const w of o.storlekar) for (const s of o.sprak) if (passar(k, w, s)) jobb.push([k, w, s]);
    // de målade är tunga och går en i taget sist, resten flera samtidigt
    const ut = [], tung = ([k, , s]) => k.malad || o.malad || k.tung && (typeof k.webgl !== 'function' || k.webgl(null, s)), kor = async (lista, antal) => { const ko = [...lista]; await Promise.all(Array.from({length:antal}, async () => { for (let j; (j = ko.shift());) { let r = await enBild(brw, webb, {...o, port:srv.port}, j[0], j[1], j[2], L); if (r.trasig) { const f = r.trasig; r = await enBild(brw, webb, {...o, port:srv.port}, j[0], j[1], j[2], L); r.omtag = f; } ut.push(r); if (o.logg) o.logg(r, ut.length, jobb.length); } })); };
    await kor(jobb.filter(j => !tung(j)), o.samtidigt || 3); await kor(jobb.filter(tung), 1);
    const ord = new Map(jobb.map((j, i) => [`${j[0].id}_${j[1].id}_${j[2]}`, i])); return ut.sort((a, b) => ord.get(a.nyckel) - ord.get(b.nyckel));
  } finally { if (brw) await brw.close().catch(() => {}); srv.stang(); }
}
module.exports = {fanga, playwright, STORLEKAR, Saknas};
