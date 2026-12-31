// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Går till en skärm ur bildverktygets skarmar.js i din egen webbläsare. Stegen är desamma som när bilden tas, men tiden går på riktigt,
// trycken görs av sidan själv genom bron (webb.mjs) i stället för av Playwright, och efteråt är det bara att spela vidare.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ROT } from './version.mjs';

const hamta = createRequire(import.meta.url), BILDER = join(ROT, 'verktyg/bilder');
export const SKARMAR = hamta('../bilder/skarmar.js'), { STORLEKAR } = hamta('../bilder/fanga.js');
export const Fler = hamta('../bilder/fler.js');
const LB = hamta('../bilder/lagebygge.js'), vila = ms => new Promise(r => setTimeout(r, ms));

export function skarmFor(namn) {
  const k = SKARMAR.find(x => x.id === namn); if (k) return k;
  const nara = SKARMAR.filter(x => x.id.includes(namn) || x.namn.toLowerCase().includes(namn.toLowerCase())).map(x => x.id); throw new Error(`skärmen ${namn} finns inte${nara.length ? `. Menar du ${nara.join(', ')}?` : '. Se alla med: node verktyg/felsok.mjs skarmar'}`);
}
/** det sparade läget, eller byggt med versionens egen motor när det sparade inte passar. Samma val som bildverktyget gör */
export function sparatLage(spel, namn) {
  const f = join(BILDER, 'lagen', `${namn}.json`), l = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
  if (l && l.v === LB.version(spel) && LB.duger(spel, namn, l)) return l;
  const b = LB.bygg(spel, namn); if (!b) throw new Error(`läget ${namn} går inte att göra i den här versionen`); return b;
}

/** Det som stegen i skarmar.js använder, se Spelare i fanga.js. sida är spelsidan i webb.mjs och srv uppställningens server eller null */
export class Fjarr {
  constructor(sida, srv) { this.sida = sida; this.srv = srv; this.anm = []; }
  js(f, arg) { return this.sida.js(f, arg); }
  ga(ms) { return vila(ms); }
  async gor(namn, arg) { await this.srv.sag('gor', [namn, arg]); await vila(300); }
  saknas(t) { throw new Error(t); }
  finns(v) { return this.js(v => !!document.querySelector(v), v); }
  syns(v) { return this.js(v => [...document.querySelectorAll(v)].some(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible'), v); }
  async vanta(f, vad, max = 30000) { for (const slut = Date.now() + max; Date.now() < slut; await vila(150)) if (await this.js(f)) return; throw new Error(`väntade förgäves på ${vad}`); }
  async klick(v, { n = 0, valfri = false } = {}) {
    // e.click() i stället för ett tryck på skärmen: pekskyddet bortser från tryck på något som nyss dök upp
    const tryck = () => this.js(([v, n]) => { const e = [...document.querySelectorAll(v)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible')[n]; if (!e) return 'finns inte'; if (e.disabled) return 'går inte att trycka på'; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); e.click(); return ''; }, [v, n]);
    let fel = await tryck(); for (let k = 0; k < 10 && fel === 'finns inte'; k++) { await vila(150); fel = await tryck(); }
    if (fel) { if (valfri) return false; this.saknas(`${v} ${fel}`); } await vila(500); return true;
  }
  async tangent(t) { await this.js(t => { for (const typ of ['keydown', 'keyup']) (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(typ, { key: t, code: t, bubbles: true, cancelable: true })); }, t); await vila(120); }
  async hex(i, { bara } = {}) {
    await this.js(i => { spel.karta.visa(i); }, i); await vila(300);
    if (bara === 'peka') await this.js(i => { const [x, y] = spel.plats(i); for (const typ of ['pointermove', 'mousemove']) document.querySelector('#map').dispatchEvent(new (typ[0] === 'p' ? PointerEvent : MouseEvent)(typ, { clientX: x, clientY: y, bubbles: true, pointerType: 'mouse', isPrimary: true })); }, i); else await this.js(i => { spel.tap(i); }, i);
    await vila(700);
  }
}

/** Uppställningens tid står still tills någon flyttar fram den. Här följer den datorns klocka, så att partiet går på riktigt */
export function driv(srv) {
  let kor = true, senast = performance.now(); (async () => { while (kor) { const nu = performance.now(), d = Math.round(nu - senast); senast += d; try { await srv.sag('ga', d); } catch { return; } await vila(50); } })();
  return () => { kor = false; };
}

/** Vägen till skärmen, som i enBild i fanga.js */
export async function gaTill(k, s, { sprak, storlek }) {
  await s.vanta(() => !!window.spel && !!window.spel.karta, 'spelet', 60000); await s.ga(600);
  if (k.lage && k.fortsatt !== false) { await s.klick('#s1'); await s.ga(400); if (k.malad) await s.vanta(() => !spel.MK || /pa|reserv/.test(spel.MK.lage), 'den målade kartan', 90000); }
  if (k.steg) await k.steg(s, { sprak, storlek });
}
