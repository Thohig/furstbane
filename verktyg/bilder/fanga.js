// Tar bilderna av en version: startar en liten server för mappen, går till varje skärm och mäter den.
'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), {execFileSync} = require('child_process');
const LB = require('./lagebygge.js'), Fler = require('./fler.js'), HAR = __dirname, TYP = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.mp3':'audio/mpeg', '.m4a':'audio/mp4', '.ogg':'audio/ogg', '.opus':'audio/ogg', '.wasm':'application/wasm'};
const STORLEKAR = [{id:'1440x900', w:1440, h:900, pek:false}, {id:'1024x768', w:1024, h:768, pek:true}, {id:'390x844', w:390, h:844, pek:true, mobil:true}, {id:'844x390', w:844, h:390, pek:true, mobil:true}];
const TOM = '<meta name="furstbane-server" content="">';
class Saknas extends Error {}

// Playwright: den som valet --playwright eller BILD_PLAYWRIGHT pekar på, projektets egen, annars den som är installerad för hela datorn
function playwright() {
  const vald = process.env.BILD_PLAYWRIGHT; if (vald) { for (const m of [vald, path.join(vald, 'driver/package')]) if (fs.existsSync(path.join(m, 'package.json'))) return require(path.resolve(m)); throw new Error('Ingen Playwright i mappen som valet --playwright (eller BILD_PLAYWRIGHT) pekar på'); }
  for (const n of ['playwright', 'playwright-core', '@playwright/test']) try { return require(n); } catch (e) {}
  try { return require(path.join(execFileSync('npm', ['root', '-g'], {encoding:'utf8'}).trim(), 'playwright')); } catch (e) {}
  throw new Error('Playwright hittas inte. Installera med: npm install -g playwright, och sedan: npx playwright install chromium');
}
// Webbläsarens program: Playwrights eget, om inte --webbl eller BILD_WEBBL pekar på en webbl.py, som har sökvägarna i EXE. Den behövs när Playwright är nyare än webbläsarna på datorn
let program = null;
function programmet(webb) {
  const f = process.env.BILD_WEBBL; if (!f) return undefined;
  if (!program) try { program = JSON.parse(execFileSync(process.env.PYTHON || 'python3', ['-B', '-c', 'import json, runpy, sys; print(json.dumps(runpy.run_path(sys.argv[1])["EXE"]))', path.resolve(f)], {encoding:'utf8', stdio:['ignore', 'pipe', 'pipe']})); } catch (e) { throw new Error(`Kunde inte läsa sökvägarna i ${path.basename(f)}: ${String(e.stderr || e.message).trim().split('\n').pop()}`); }
  if (!program[webb]) throw new Error(`${path.basename(f)} har ingen sökväg till ${webb}`); return program[webb];
}
// Playwright stänger annars webbläsaren vid ctrl-c och SIGTERM medan verktyget fortsätter, och felet blir då "Target page, context or browser has been closed" i stället för att körningen avbröts
const SIGNALER = {handleSIGINT:false, handleSIGTERM:false, handleSIGHUP:false};
const VAL = {
  // dukarna ritas av processorn: grafikdelen ger annars enstaka bildpunkter olika mellan två körningar
  chromium:() => ({args:['--mute-audio', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization', '--disable-partial-raster', '--num-raster-threads=1', '--force-color-profile=srgb']}),
  // Firefox behöver en egen hemmapp på Mac, annars hittar den inte sin profilmapp när den startas av ett annat program
  firefox:() => { const hem = path.join(os.tmpdir(), 'bildgranskning-firefox'); fs.mkdirSync(path.join(hem, 'Library/Application Support'), {recursive:true}); return {firefoxUserPrefs:{'media.volume_scale':'0.0', 'webgl.force-enabled':true}, ...(process.platform === 'darwin' ? {env:{...process.env, CFFIXED_USER_HOME:hem}} : {})}; },
  webkit:() => ({}),
};
async function webblasare(webb) {
  const pw = playwright(); if (!VAL[webb]) throw new Error('Okänd webbläsare: ' + webb); const p = programmet(webb);
  return pw[webb].launch({...VAL[webb](), ...SIGNALER, ...(p ? {executablePath:p} : {})}).catch(e => { throw new Error(`${webb} gick inte att starta. Är den installerad? (npx playwright install ${webb}, eller valet --webbl)\n${String(e.message).split('\n')[0]}`); });
}
// Sidan får adressen till den lokala servern genom ?fler=<port>, på samma ställe som utläggningen skriver in den riktiga
function server(rot) {
  const s = http.createServer((q, r) => { let f; try { f = path.normalize(path.join(rot, decodeURIComponent(q.url.split('?')[0]))); } catch (e) { r.writeHead(400); return r.end(); } if (f !== rot && !f.startsWith(rot + path.sep)) { r.writeHead(403); return r.end(); } if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, d) => { const port = !e && path.extname(f) === '.html' && /[?&]fler=(\d+)/.exec(q.url); if (port) d = String(d).replace(TOM, TOM.replace('content=""', `content="ws://localhost:${port[1]}/furstbane"`)); r.writeHead(e ? 404 : 200, {'content-type':TYP[path.extname(f)] || 'application/octet-stream', 'cache-control':'no-store'}); r.end(e ? '' : d); }); });
  return new Promise(ok => s.listen(0, 'localhost', () => ok({port:s.address().port, stang:() => { s.closeAllConnections(); s.close(); }})));
}

// läget som en skärm börjar i: det sparade om sparformatet stämmer, annars byggt med versionens egen motor
function lagen(mapp) { const L = new Map(), v = LB.version(mapp); return n => { if (!L.has(n)) { const f = path.join(HAR, 'lagen', n + '.json'), l = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; if (l && l.v === v && LB.duger(mapp, n, l)) L.set(n, {l, hur:'sparat'}); else { let b = null; try { b = LB.bygg(mapp, n); } catch (e) { b = null; } L.set(n, {l:b, hur:'byggt'}); } } return L.get(n); }; }

// det som skärmarnas steg använder
class Spelare {
  constructor(page, w, srv) { this.p = page; this.w = w; this.srv = srv; this.anm = []; }
  js(f, arg) { return this.p.evaluate(f, arg); }
  ga(ms) { return this.srv ? Fler.ga(this.p, this.srv, ms) : this.p.evaluate(ms => __klocka.ga(ms), ms); }
  // flerspel: något händer hos servern eller de andra spelarna, se GOR i flerserver.mjs
  async gor(namn, arg) { await this.ga(0); await this.srv.sag('gor', [namn, arg]); await this.ga(200); }
  saknas(t) { throw new Saknas(t); }
  finns(v) { return this.js(v => !!document.querySelector(v), v); }
  syns(v) { return this.js(v => [...document.querySelectorAll(v)].some(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible'), v); }
  // väntar i spelets tid. Tiden går bara när inget laddas, så en långsam dator ger samma bild
  async vanta(f, vad, max = 30000) { for (let t = 0; t <= max; t += 200) { if (await this.js(f)) return; await this.ga(200); } throw new Error('väntade förgäves på ' + vad); }
  async punkt(x, y, bara) { const p = this.p, fore = await this.js(() => __klocka.tryck); if (this.w.pek) { await p.touchscreen.tap(x, y); } else { await p.mouse.move(x, y); if (bara !== 'peka') { await p.mouse.down(); await p.mouse.up(); } } if (bara !== 'peka') await this.js(n => __klocka.mottaget(n), fore); await this.ga(120); if (!this.w.pek && !bara) await p.mouse.move(-20, -20); await this.ga(600); }
  // ett riktigt tryck mitt på knappen. Spelet bortser från tryck på något nytt på samma plats inom en halv sekund, därför pausen efteråt
  async klick(v, {n = 0, valfri = false} = {}) {
    const m = () => this.js(([v, n]) => { const e = [...document.querySelectorAll(v)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible')[n]; if (!e) return null; let r = e.getBoundingClientRect(); const inne = () => { const x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return x > 0 && y > 0 && x < innerWidth && y < innerHeight && t && (t === e || e.contains(t) || t.contains(e)); }; if (!inne()) { e.scrollIntoView({block:'center', inline:'center', behavior:'instant'}); r = e.getBoundingClientRect(); } return {x:r.left + r.width / 2, y:r.top + r.height / 2, ok:inne(), av:!!e.disabled}; }, [v, n]);
    let k = await m(); for (let i = 0; i < 5 && (!k || !k.ok); i++) { await this.ga(200); k = await m(); } if (!k) { if (valfri) return false; this.saknas(`${v} finns inte`); } if (k.av) { if (valfri) return false; this.saknas(`${v} går inte att trycka på`); }
    if (k.ok) await this.punkt(k.x, k.y); else { this.anm.push(`${v} gick inte att träffa med ett tryck`); await this.js(([v, n]) => [...document.querySelectorAll(v)].filter(e => e.getClientRects().length)[n].click(), [v, n]); await this.ga(700); } return true;
  }
  async tangent(t) { const fore = await this.js(() => __klocka.tryck); await this.p.keyboard.press(t); await this.js(n => __klocka.mottaget(n), fore); await this.ga(120); }
  // en ruta på kartan: rullas fram till en fri plats och trycks på
  async hex(i, {bara} = {}) {
    const hitta = () => this.js(i => { const c = document.querySelector('#map'), [x, y] = spel.plats(i), fri = (x, y) => x > 2 && y > 2 && x < innerWidth - 2 && y < innerHeight - 2 && c.contains(document.elementFromPoint(x, y)) && spel.karta.ruta(x, y) === i; for (let r = 0; r < 40; r += 5) for (let a = 0; a < 6.28; a += .52) { const X = x + r * Math.cos(a), Y = y + r * Math.sin(a); if (fri(X, Y)) return [X, Y]; } return null; }, i);
    let p = await hitta(); if (!p) { await this.js(i => spel.karta.visa(i), i); await this.ga(300); p = await hitta(); } if (!p) { await this.js(i => spel.karta.till(i, true), i); await this.ga(300); p = await hitta(); }
    if (!p) { this.anm.push(`rutan ${i} på kartan gick inte att träffa`); await this.js(i => spel.tap(i), i); return this.ga(700); } await this.punkt(p[0], p[1], bara);
  }
}

const passar = (k, w, sprak) => (!k.sprak || k.sprak.includes(sprak)) && (!k.bara || k.bara(w));
async function enBild(brw, webb, o, k, w, sprak, L) {
  const ut = {id:k.id, namn:k.namn, storlek:w.id, sprak, nyckel:`${k.id}_${w.id}_${sprak}`, larm:[], rutor:[], anm:[], fel:[]}, t0 = Date.now(); let ctx, srv = null;
  try {
    let lage = null; if (k.lage) { const {l, hur} = L(k.lage); if (!l) throw new Saknas(`läget ${k.lage} går inte att göra i den här versionen`); lage = l; ut.lage = hur; }
    const val = {viewport:{width:w.w, height:w.h}, deviceScaleFactor:o.skala || 1, hasTouch:w.pek, reducedMotion:'reduce', locale:sprak === 'sv' ? 'sv-SE' : 'en-GB', timezoneId:'Europe/Stockholm'}; if (w.mobil && webb !== 'firefox') val.isMobile = true;
    ctx = await brw.newContext(val); const p = await ctx.newPage(); p.setDefaultTimeout(o.tid || 240000);
    if (k.fler) { if (!o.serverkod || !o.harfler) throw new Saknas(o.harfler ? 'versionen har ingen server bredvid spelets mapp (välj med --server)' : 'versionen har inget flerspel'); if (k.kraver && !fs.readFileSync(path.join(o.serverkod, 'delat/protokoll.ts'), 'utf8').includes(`'${k.kraver}'`)) throw new Saknas(`versionens server kan inte ${k.kraver}`); srv = await Fler.starta(o.serverkod, k.fler); } const s = new Spelare(p, w, srv);
    p.on('pageerror', e => ut.fel.push(String(e).slice(0, 200))); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) ut.fel.push(`${r.status()} ${new URL(r.url()).pathname}`); }); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|WebGL|favicon|WebSocket|establish a connection/.test(m.text())) ut.fel.push(m.text().slice(0, 200)); });
    const webgl = typeof k.webgl === 'function' ? k.webgl(w, sprak) : k.webgl !== false;
    await p.addInitScript(({lage, tips, webgl}) => { try { if (lage) for (let n = 3; n < 12; n++) localStorage.setItem('baner-relik-' + n, lage); localStorage.setItem('furstbane-tips', JSON.stringify({av:tips ? 0 : 1, sedda:[], mal:null, malAv:0})); } catch (e) {} if (!webgl) { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; } }, {lage:lage && JSON.stringify(lage), tips:!!k.tips, webgl});
    await p.addInitScript({path:path.join(HAR, 'klocka.js')}); if (srv) await p.addInitScript(plats => { try { if (plats) localStorage.setItem('furstbane-plats', JSON.stringify(plats)); sessionStorage.setItem('furstbane-laddat', '1'); } catch (e) {} }, srv.plats); if (k.forbered) await k.forbered(p, {sprak, storlek:w});
    await p.goto(`http://localhost:${o.port}/${k.sida || 'index.html'}?sprak=${sprak}${k.malad || o.malad ? '' : '&karta=enkel'}${k.adress ? '&' + k.adress : ''}${srv ? '&fler=' + srv.port : ''}`, {waitUntil:'load'}); await s.ga(600);
    if (lage && k.fortsatt !== false) { await s.klick('#s1'); const mal = k.malad || o.malad; await s.ga(400); if (mal) await s.vanta(() => !spel.MK || spel.phase !== 'plan' || /pa|reserv/.test(spel.MK.lage), 'den målade kartan', 60000); if (mal && await s.js(() => !spel.MK || spel.MK.lage !== 'pa')) ut.anm.push('den målade kartan gick inte att visa, bilden har den enkla'); }
    if (k.steg) await k.steg(s, {sprak, storlek:w}); await s.js(() => document.fonts.ready.then(() => 0)); await s.ga(500);
    ut.anm.push(...s.anm);
    const m = await p.evaluate(([kod, b, synas]) => { (0, eval)(kod); return __matning(b, synas); }, [fs.readFileSync(path.join(HAR, 'matning.js'), 'utf8'), w.w, k.synas || []]); ut.larm = m.larm; ut.rutor = m.rutor;
    ut.maska = await s.js(L => L.flatMap(v => [...document.querySelectorAll(v)].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); })), (k.maska || []).map(m => m[0]));
    ut.fil = ut.nyckel + '.png'; await p.screenshot({path:path.join(o.ut, ut.fil), animations:'disabled', caret:'hide', timeout:120000});
  } catch (e) { if (e instanceof Saknas) ut.saknas = e.message; else ut.trasig = String(e && e.message || e).split('\n')[0].slice(0, 300); } finally { if (srv) srv.stang(); if (ctx) await ctx.close().catch(() => {}); }
  ut.sek = Math.round((Date.now() - t0) / 100) / 10; return ut;
}

// En webbläsare som startas om när den har stannat eller blivit avstängd av något annat på datorn. Efter fem omstarter ges felet vidare
const STANGD = /has been closed|crashed|Target closed|Connection closed|browser has disconnected/i;
function hallbar(webb, logg = () => {}) {
  let vantar = null, starter = 0, haft = false, startfel = null;
  const hamta = async () => { const b = vantar && await vantar.catch(() => null); if (b && b.isConnected()) return b; if (vantar && starter > 5) throw new Error(`${webb} har stannat ${starter} gånger och startas inte om igen`); return null; };
  let ko = Promise.resolve(); const sida = () => ko = ko.catch(() => {}).then(async () => { if (startfel) throw startfel; const b = await hamta(); if (b) return b; if (starter++) logg(`${webb} stannade och startas om`); vantar = webblasare(webb); try { await vantar; haft = true; } catch (e) { if (!haft) startfel = e; throw e; } return vantar; }); // har den aldrig startat är det inget stopp, utan samma fel till alla
  return {sida, stang:async () => { const b = vantar && await vantar.catch(() => null); if (b) await b.close().catch(() => {}); }};
}

// fanga(mapp, {ut, skarmar, storlekar, sprak, webb, samtidigt, skala, malad, server, har, klar, logg}) ger en rad per bild
// har: rader som redan är klara, nyckel → rad. klar(rad) körs direkt efter varje bild, så att ett avbrott bara kostar den bild som pågick
async function fanga(mapp, o) {
  const webb = o.webb || 'chromium', rot = path.resolve(mapp), har = o.har || new Map(); fs.mkdirSync(o.ut, {recursive:true});
  const srv = await server(rot), L = lagen(rot), jobb = [], brw = hallbar(webb, o.sag); let harfler = false; try { harfler = fs.readFileSync(path.join(rot, 'index.html'), 'utf8').includes(TOM); } catch (e) {}
  const val = {...o, port:srv.port, harfler, serverkod:Fler.serverkod(rot, o.server)};
  try {
    for (const k of o.skarmar) for (const w of o.storlekar) for (const s of o.sprak) if (passar(k, w, s)) jobb.push([k, w, s]);
    // de målade är tunga och går en i taget sist, resten flera samtidigt
    const nyckel = j => `${j[0].id}_${j[1].id}_${j[2]}`, ut = jobb.filter(j => har.has(nyckel(j))).map(j => har.get(nyckel(j))), kvar = jobb.filter(j => !har.has(nyckel(j))), tung = ([k, , s]) => k.malad || o.malad || k.tung && (typeof k.webgl !== 'function' || k.webgl(null, s));
    const enGang = async j => { for (let i = 0; ; i++) { const b = await brw.sida(), r = await enBild(b, webb, val, j[0], j[1], j[2], L); if (r.trasig && i < 3 && (!b.isConnected() || STANGD.test(r.trasig))) continue; return r; } }; // stannade webbläsaren räknas det inte som ett fel på bilden
    const kor = async (lista, antal) => { const ko = [...lista]; await Promise.all(Array.from({length:antal}, async () => { for (let j; (j = ko.shift());) { let r = await enGang(j); if (r.trasig) { const f = r.trasig; r = await enGang(j); r.omtag = f; } ut.push(r); if (o.klar) o.klar(r); if (o.logg) o.logg(r, ut.length, jobb.length); } })); };
    await kor(kvar.filter(j => !tung(j)), o.samtidigt || 3); await kor(kvar.filter(tung), 1);
    const ord = new Map(jobb.map((j, i) => [nyckel(j), i])); return ut.sort((a, b) => ord.get(a.nyckel) - ord.get(b.nyckel));
  } finally { await brw.stang(); srv.stang(); }
}
module.exports = {fanga, webblasare, hallbar, STANGD, STORLEKAR, Saknas};
