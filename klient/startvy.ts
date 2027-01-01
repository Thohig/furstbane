// Startskärmen "Fyra riken": bilden i lager, som flyttas om i stående format, och lugn rörelse ritad med kod.
//   const vy = Startvy.bygg(document.getElementById('start'), {mapp:'img/start/'});
// Elementet ska innehålla rubriken, #s1 (fortsätt), #s2 (nytt) och #s3 (regler). Vyn följer elementets hidden: dold = ingen rörelse, inga bilder hämtas.
// Varje val skickas som händelsen 'startval' på elementet, detail.val = 'fortsatt', 'nytt' eller 'regler'. Texterna sköts utanför.
interface Startvyn { bild: HTMLDivElement; folj(): void; readonly igang: boolean; stopp(): void }
declare var Startvy: { bygg(rot: HTMLElement, val?: { mapp?: string; lugn?: boolean }): Startvyn };
(function (root: typeof globalThis) {
'use strict';
const mix = (a: number, b: number, t: number) => a + (b - a) * t, kl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), hs = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return x - Math.floor(x); };
// lager i ritordning: namn, mitt i sidled, mitt i höjd, bredd, höjd i meter. Bordets fot ligger i (0, 0)
const LAGER: [k: string, fil: string, u: number, v: number, w: number, h: number][] = [['b', 'bord', 0, .40, 2.4, 1.8], ['1', 'f1', -.62, 1.62, 1.7, 1.9], ['2', 'f2', .86, 1.72, 1.9, 1.9], ['0', 'f0', -1.45, 1.05, 2.3, 2.9], ['3', 'f3', 1.50, 1.15, 2.3, 3.2]];
const STOR = 1000, LITEN = 620;                    // bildpunkter per meter i bild/stor och bild/liten
const OGON = [[.439, 1.846], [.517, 1.836]];       // dödsfurstens ögon
const LIE = [[1.10, 2.36], [1.32, 2.42], [1.52, 2.36], [1.68, 2.20]]; // liens egg
const SKOLD = [
  ['#a3222a', '#6e151d', '<path d="M9 28V15l6 6 5-9 5 9 6-6v13z" fill="#f0b843" stroke="#120910" stroke-width="2" stroke-linejoin="round"/>'],
  ['#2c5f96', '#1c4069', '<path d="M17.500 21h5v18h-5zM9 11h22v11H9z" fill="#dc8a4a" stroke="#120910" stroke-width="2" stroke-linejoin="round"/>'],
  ['#5f3796', '#40226b', '<path d="M10 20a10 10 0 0 1 20 0c0 5-3 6-4 8v6H14v-6c-1-2-4-3-4-8z" fill="#e2d6b2" stroke="#120910" stroke-width="2"/><path d="M12.500 18.500l6 2.500-1.500 3.500-4-1.500zM27.500 18.500l-6 2.500 1.500 3.500 4-1.500z" fill="#1fae5c" stroke="#120910"/>'],
  ['#3f7030', '#284d20', ['#120910" stroke-width="6.500', '#eeb63a" stroke-width="3.200'].map(s => `<path d="M20 38V27c-7-1-10-7-10-15M20 27c7-1 10-7 10-15M12.500 20 7 18M27.500 20l5.500-2" fill="none" stroke="${s}" stroke-linecap="round"/>`).join('')]];

function bygg(rot: HTMLElement, val: { mapp?: string; lugn?: boolean } = {}): Startvyn {
  const mapp = val.mapp || 'bild/', lugnt = matchMedia('(prefers-reduced-motion:reduce)'), q = (s: string) => rot.querySelector(s);
  rot.classList.add('fv');
  // bilden läggs först i elementet, vapensköldarna under rubriken
  const bild = document.createElement('div'); bild.className = 'fv-bild'; bild.setAttribute('role', 'img');
  bild.innerHTML = '<picture><source media="(max-aspect-ratio:1/1)"><img class="fv-bg" alt=""></picture><div class="fv-topp"></div>' + LAGER.map(l => `<img class="fv-lager" alt="" decoding="sync" data-l="${l[0]}">`).join('') + '<canvas></canvas><div class="fv-botten"></div>';
  rot.prepend(bild);
  const m = document.createElement('div'); m.className = 'fv-marken'; m.setAttribute('aria-hidden', 'true');
  m.innerHTML = SKOLD.map(([a, b, f]) => `<svg viewBox="0 0 40 54"><path d="M3 3h34v34L20 51 3 37z" fill="${a}" stroke="#120910" stroke-width="3"/><path d="M20 3h17v34L20 51z" fill="${b}"/><path d="M3 3h34v34L20 51 3 37z" fill="none" stroke="#120910" stroke-width="3"/>${f}</svg>`).join('');
  q('h1')!.after(m);
  const duk = bild.querySelector('canvas')!, g = duk.getContext('2d')!, IM: { [k: string]: HTMLImageElement } = Object.fromEntries(LAGER.map(l => [l[0], bild.querySelector(`[data-l="${l[0]}"]`)!]));
  // figurer, bord och sken tonas in tillsammans när alla lager är hämtade och uppackade, så att inget sken syns utan sin figur
  const kvar = new Set(Object.values(IM)), alla = new Set(bild.querySelectorAll('img')), packad = (i: HTMLImageElement) => { kvar.delete(i); if (!kvar.size) bild.classList.add('fv-klar'); alla.delete(i); if (!alla.size) window.efterStart?.klar(); };
  // saknas en bildfil göms bilden, och skenet som hör till den ritas inte
  bild.querySelectorAll('img').forEach(i => { i.onerror = () => { i.style.visibility = 'hidden'; packad(i); if (!ram && !rot.hidden) rita(20); }; i.onload = () => { i.style.visibility = ''; Promise.race([i.decode().catch(() => 0), new Promise(r => setTimeout(r, 1500))]).then(() => packad(i)); if (!ram && !rot.hidden) rita(20); }; });
  const syns = (k: string) => IM[k].complete && IM[k].naturalWidth > 0;
  let W: number, H: number, S: number, bas: number, t: number, bred: number, ram = 0, forra = 0, hamtat = false, stopp = false;
  const px = (u: number, v: number): [number, number] => [W / 2 + u * S, H - (v - bas) * S], uDod = () => .07 * bred - .02 * t;

  function lagg() {
    W = rot.clientWidth || innerWidth; H = rot.clientHeight || innerHeight; const a = W / H; t = kl((1.28 - a) / .62, 0, 1); bred = kl((a - 1.8) / .6, 0, 1); rot.classList.toggle('hog', a < .8);
    // liggande: alla fyra runt bordet. Stående (t = 1): de två yttre flyttas fram och in framför bordet
    const br = mix(4.1, 2.12 + .26 * kl((.62 - a) / .12, 0, 1), t), hj = mix(2.86, 4.05, t); S = Math.min(H / hj, W / br); bas = mix(0, -1.02, t); if (t) bas = Math.max(bas, mix(0, -(H / S - 3.05), t));
    for (let [k, fil, u, v, w, h] of LAGER) {
      if (k === '0' || k === '3') { const s = k === '0' ? -1 : 1; u += s * .16 * bred - s * .50 * t; if (k === '3') u += .12 * (1 - t); v -= .66 * t; }
      else if (k === '1') u += -.07 * bred - .02 * t; else if (k === '2') u += uDod();
      else { w *= 1 + .35 * t; const y1 = v + .72, hh = h * (1 + 1.02 * t); v = y1 + (v + h / 2 - y1) * (1 + 1.02 * t) - hh / 2; h = hh; } // stående: bordet dras ut mot betraktaren så att de främres händer vilar på kartan
      const im = IM[k], e = im.style; im.sizes = Math.ceil(w * S) + 'px'; e.width = w * S + 'px'; e.height = h * S + 'px'; e.left = W / 2 + (u - w / 2) * S + 'px'; e.top = H - (v + h / 2 - bas) * S + 'px';
      if (!hamtat) { const b = LAGER.find(l => l[0] === k)![4]; im.srcset = `${mapp}liten/${fil}.webp ${Math.round(b * LITEN)}w, ${mapp}stor/${fil}.webp ${b * STOR}w`; }
    }
    if (!hamtat) { hamtat = true; const st = (f: string, a: number, b: number) => `${mapp}liten/${f}.webp ${a}w, ${mapp}stor/${f}.webp ${b}w`, so = bild.querySelector('source')!; so.srcset = st('bakgrund-hog', 1000, 1640); so.sizes = 'max(100vw, 59vh)'; const bg = bild.querySelector<HTMLImageElement>('.fv-bg')!; bg.sizes = 'max(100vw, 240vh)'; bg.srcset = st('bakgrund', 1920, 3840); }
    const d = Math.min(devicePixelRatio || 1, 2) * (W * H > 2.5e6 ? .75 : 1); duk.width = W * d; duk.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  }
  function sken(x: number, y: number, r: number, f: string, a: number, ry = r) { g.save(); g.translate(x, y); g.scale(1, ry / r); const c = g.createRadialGradient(0, 0, 0, 0, 0, r); c.addColorStop(0, f + Math.round(kl(a, 0, 1) * 255).toString(16).padStart(2, '0')); c.addColorStop(1, f + '00'); g.fillStyle = c; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
  // guldgnistor ur skarven, sken som andas, dimma längs marken, dödsfurstens ögon och ett sken längs liens egg
  function rita(T: number) {
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; const p = .5 + .5 * Math.sin(T * 1.1), [mx, my] = px(0, .90);
    if (syns('b')) { sken(mx, my, S, '#ffb84a', .15 + .07 * p, S * .42); sken(mx, my - S * .16, S * .32, '#ffd98a', .10 + .06 * p, S * .5); }
    if (syns('2')) { const o = .5 + .5 * Math.sin(T * 1.7) * Math.sin(T * .53 + 1); for (const s of OGON) { const [x, y] = px(s[0] + uDod(), s[1]); sken(x, y, S * .060, '#38f08a', .26 + .26 * o); sken(x, y, S * .018, '#b8ffd0', .30 + .30 * o); }
    const lf = (T * .11) % 1.6; for (let i = 0; i < 9; i++) { const q = lf - i * .02; if (q <= 0 || q >= 1) continue; const z = q * (LIE.length - 1), j = Math.floor(z), A = LIE[j], B = LIE[j + 1], [x, y] = px(mix(A[0], B[0], z - j) + uDod(), mix(A[1], B[1], z - j)); sken(x, y, S * .05, '#7dffb4', .10 * Math.sin(Math.PI * q)); } }
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) { const x = ((hs(i, 1) + T * .006 * (i % 2 ? 1 : -1)) % 1 + 1) % 1; sken((x * 1.4 - .2) * W, H * (.90 + .08 * hs(i, 2)), W * .24, ['#6a3038', '#3a5270', '#4a3a72', '#4a5630'][Math.min(3, x * 4 | 0)], .13, H * .06); }
    if (syns('b')) for (let i = 0; i < 40; i++) {
      const l = 3.5 + 4 * hs(i, 3), f = (T / l + hs(i, 4)) % 1; if (f > .87) continue; const a = Math.sin(Math.PI * Math.min(1, f * 1.15)) ** .7;
      const u = (hs(i, 5) - .5) * .34 * (1 + f * 1.6) + .05 * Math.sin(T * .9 + i * 2 + f * 5), [x, y] = px(u, .90 + .06 * (hs(i, 6) - .5) + f * (.42 + .55 * hs(i, 7))), r = S * (.004 + .006 * hs(i, 8)) * (1 - .5 * f);
      g.globalAlpha = a; g.fillStyle = f < .4 ? '#ffe6a6' : '#ffb04a'; g.beginPath(); g.moveTo(x, y - r * 1.7); g.lineTo(x + r, y); g.lineTo(x, y + r * 1.7); g.lineTo(x - r, y); g.fill();
    }
    g.globalAlpha = 1;
  }
  // rörelsen: högst 30 bilder i sekunden, helt av när fliken är dold, startskärmen är stängd eller systemet ber om mindre rörelse
  const ska = () => !stopp && !rot.hidden && !document.hidden && !lugnt.matches && !val.lugn;
  function steg(n: number) { ram = 0; if (!ska()) return; if (n - forra > 30) { forra = n; rita(n / 1000 + 20); } ram = requestAnimationFrame(steg); }
  function folj() { if (rot.hidden || stopp) { cancelAnimationFrame(ram); ram = 0; return; } lagg(); if (ska()) { rita(performance.now() / 1000 + 20); if (!ram) ram = requestAnimationFrame(steg); } else { cancelAnimationFrame(ram); ram = 0; rita(20); } }
  const klick = (e: Event) => { const b = (e.target as Element).closest('#s1,#s2,#s3'); if (b) rot.dispatchEvent(new CustomEvent('startval', {bubbles:true, detail:{val:{s1:'fortsatt', s2:'nytt', s3:'regler'}[b.id as string]}})); };
  rot.addEventListener('click', klick); addEventListener('resize', folj); document.addEventListener('visibilitychange', folj); lugnt.addEventListener('change', folj);
  const oga = new MutationObserver(folj); oga.observe(rot, {attributes:true, attributeFilter:['hidden']}); folj();
  return {bild, folj, get igang() { return !!ram; }, stopp() { stopp = true; folj(); oga.disconnect(); rot.removeEventListener('click', klick); removeEventListener('resize', folj); document.removeEventListener('visibilitychange', folj); lugnt.removeEventListener('change', folj); }};
}
root.Startvy = {bygg};
})(globalThis);
