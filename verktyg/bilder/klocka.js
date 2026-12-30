// Körs i sidan före spelets egen kod. Gör varje körning likadan:
// tiden står still tills verktyget flyttar fram den, slumpen är fast och ljudet är avstängt.
// Verktyget styr genom window.__klocka. Inget här ändrar spelets regler eller utseende.
(() => {
'use strict';
if (window.__klocka) return;
const START = Date.UTC(2026, 0, 15, 12), STEG = 40;
const akta = {st:window.setTimeout.bind(window), raf:window.requestAnimationFrame.bind(window), Date:window.Date};
let nu = 1000, nr = 1; const timers = new Map(); let ramar = new Map();

// ---- tiden
performance.now = () => nu;
class Datum extends akta.Date { constructor(...a) { a.length ? super(...a) : super(START + nu); } static now() { return START + Math.floor(nu); } }
window.Date = Datum;
// händelser stämplas med samma tid som performance.now, annars kan spelet inte jämföra dem
Object.defineProperty(Event.prototype, 'timeStamp', {configurable:true, get() { if (this.__t == null) Object.defineProperty(this, '__t', {value:nu}); return this.__t; }});
for (const typ of ['pointerdown', 'pointerup', 'click', 'keydown']) window.addEventListener(typ, e => e.timeStamp, true);
const ny = (f, ms, arg, om) => { const id = nr++; ms = Math.max(om ? 1 : 0, +ms || 0); timers.set(id, {f, t:nu + ms, om:om ? ms : 0, arg, id}); return id; };
window.setTimeout = (f, ms, ...arg) => ny(f, ms, arg, false); window.setInterval = (f, ms, ...arg) => ny(f, ms, arg, true);
window.clearTimeout = window.clearInterval = id => { timers.delete(id); };
window.requestAnimationFrame = f => { const id = nr++; ramar.set(id, f); return id; }; window.cancelAnimationFrame = id => { ramar.delete(id); };
const kor = (f, arg) => { try { typeof f === 'function' ? f(...arg) : (0, eval)(String(f)); } catch (e) { akta.st(() => { throw e; }, 0); } };

// ---- slumpen: samma följd varje gång
let fro = 20260115; Math.random = () => { fro = (fro + 0x6D2B79F5) | 0; let t = Math.imul(fro ^ fro >>> 15, 1 | fro); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- det som är på väg in: bilder, hämtningar och skript. Tiden får inte gå medan något laddas.
// Allt kommer fram i den ordning spelet bad om det, en sak i taget. Annars bygger spelet sina hjälpdukar i olika ordning, och kanterna på figurerna skiljer mellan två körningar
const vantar = new Set(); let ko = Promise.resolve(), avk = Promise.resolve();
const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), hel = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'complete'), paVag = new WeakMap();
Object.defineProperty(HTMLImageElement.prototype, 'src', {...src, get() { const p = paVag.get(this); return p ? new URL(p.v, document.baseURI).href : src.get.call(this); }, set(v) {
  const k = {v:String(v)}, i = this; vantar.add(k); paVag.set(i, k);
  k.satt = ko.then(() => { if (paVag.get(i) !== k) { vantar.delete(k); return; } paVag.delete(i); k.klar = new Promise(r => { const klar = () => { vantar.delete(k); r(); }; src.set.call(i, k.v); if (hel.get.call(i)) return akta.st(klar, 0); i.addEventListener('load', klar, {once:true}); i.addEventListener('error', klar, {once:true}); }); });
  ko = k.satt.then(() => k.klar);
}});
Object.defineProperty(HTMLImageElement.prototype, 'complete', {...hel, get() { return !paVag.has(this) && hel.get.call(this); }});
const avkoda = HTMLImageElement.prototype.decode; HTMLImageElement.prototype.decode = function () { const k = {}, p = paVag.get(this), forra = avk; vantar.add(k); const d = (p ? p.satt : Promise.resolve()).then(() => avkoda.call(this)), ut = forra.then(() => d), klar = () => { vantar.delete(k); }; avk = ut.then(klar, klar); return ut; };
const hamta = window.fetch; if (hamta) window.fetch = function (...a) { const k = {}; vantar.add(k); const p = ko.then(() => hamta.apply(this, a)), klar = () => new Promise(r => akta.st(() => { vantar.delete(k); r(); }, 0)); ko = p.then(klar, klar); return p; };
if (window.createImageBitmap) { const g = window.createImageBitmap; window.createImageBitmap = function (...a) { const k = {}; vantar.add(k); const p = g.apply(this, a), klar = () => vantar.delete(k); p.then(klar, klar); return p; }; }

// ---- flerspel: det servern skickar läggs i en kö och lämnas till spelet först när verktyget säger till (fler.js), så att det alltid kommer vid samma tid
const Ws = window.WebSocket, uttag = [], linor = new Set(); let stangda = 0, nekade = 0;
if (Ws) { window.WebSocket = class WebSocket extends EventTarget {
  constructor(u, prot) {
    super(); this.url = String(u); this.readyState = 0; this.ut = this.in = 0; this.slut = false; const w = this.w = prot === undefined ? new Ws(u) : new Ws(u, prot); linor.add(this); let var_oppen = false;
    w.onopen = () => { var_oppen = true; uttag.push([this, 'open', 1]); }; w.onmessage = e => { if (e.data !== '{"t":"puls"}') this.in++; uttag.push([this, 'message', 1, e.data]); };
    w.onclose = e => { if (this.slut) return; this.slut = true; linor.delete(this); stangda++; if (!var_oppen) nekade++; uttag.push([this, 'close', 3, null, e.code, e.reason]); };
  }
  send(m) { if (this.readyState !== 1) throw new DOMException('inte ansluten', 'InvalidStateError'); this.ut++; this.w.send(m); }
  close(...a) { if (this.readyState > 1) return; this.readyState = 3; if (!this.slut) { this.slut = true; linor.delete(this); stangda++; if (this.w.readyState === 0) nekade++; } this.w.onopen = this.w.onmessage = this.w.onclose = null; this.w.close(...a); }
}; Object.assign(window.WebSocket, {CONNECTING:0, OPEN:1, CLOSING:2, CLOSED:3}); }
async function lamna() { while (uttag.length) { const [s, typ, lage, data, code, reason] = uttag.shift(); if (s.readyState === 3) continue; s.readyState = lage; const e = typ === 'message' ? new MessageEvent('message', {data}) : typ === 'close' ? new CloseEvent('close', {code, reason}) : new Event(typ); kor(e => { s.dispatchEvent(e); if (s['on' + typ]) s['on' + typ](e); }, [e]); await andas(); } }
// först när sidans egna hämtningar är klara: annars kan spelet ansluta ett tidssteg senare i vissa körningar
const nat = async () => { await tyst(60000); const r = {vag:uttag.length, oppnar:0, in:0, ut:0, stangda, nekade}; for (const l of linor) { if (l.w.readyState !== 1) r.oppnar++; r.in += l.in; r.ut += l.ut; } return r; };

// ---- ljudet är alltid av, både i spelets eget val och i webbläsarens ljuddel
try { const v = JSON.parse(localStorage.getItem('baner-ljud')) || {}; localStorage.setItem('baner-ljud', JSON.stringify({...v, av:true})); } catch (e) {}
for (const K of [window.AudioContext, window.webkitAudioContext]) if (K) K.prototype.resume = function () { return Promise.resolve(); };
if (window.HTMLMediaElement) HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };

// ---- styrningen
const andas = () => new Promise(r => { const k = new MessageChannel(); k.port1.onmessage = () => { k.port1.close(); r(); }; k.port2.postMessage(0); });
const tyst = async max => { const slut = akta.Date.now() + max; for (let lugnt = 0; lugnt < 3;) { const u = !vantar.size && document.readyState === 'complete'; lugnt = u ? lugnt + 1 : 0; if (akta.Date.now() > slut) return false; await (u ? andas() : new Promise(r => akta.st(r, 10))); } return true; };
async function steg() {
  await tyst(60000); nu += STEG;
  for (let varv = 0; varv < 50; varv++) { const L = [...timers.values()].filter(t => t.t <= nu).sort((a, b) => a.t - b.t || a.id - b.id); if (!L.length) break; for (const t of L) { if (!timers.has(t.id)) continue; if (t.om) { t.t += t.om; if (t.t <= nu) t.t = nu + t.om; } else timers.delete(t.id); kor(t.f, t.arg); } await andas(); }
  const R = ramar; ramar = new Map(); for (const [, f] of R) kor(f, [nu]); await andas();
}
// en riktig bildruta, så att storlekar och dukar hinner fram till skärmen
const bildruta = () => new Promise(r => { let k = false; const f = () => { if (!k) { k = true; r(); } }; akta.raf(() => akta.raf(f)); akta.st(f, 1500); });
// trycket kommer till sidan efter att verktyget har skickat det. Tiden får inte gå innan spelet har fått det
let tryck = 0; for (const typ of ['pointerup', 'pointercancel', 'keyup']) window.addEventListener(typ, () => { tryck++; }, true);
async function mottaget(fore) { const slut = akta.Date.now() + 2000; while (tryck <= fore && akta.Date.now() < slut) await new Promise(r => akta.st(r, 5)); await bildruta(); await andas(); }
window.__klocka = {
  mottaget, get tryck() { return tryck; },
  nat, lamna, get nu() { return nu; }, get vantar() { return vantar.size; },
  async ga(ms) { const slut = nu + ms; let n = 0; while (nu < slut) { await steg(); if (++n % 10 === 0) await bildruta(); } await bildruta(); await tyst(60000); return nu; },
};
})();
