// Tavernans ljud i Den tomma tronen, gjorda med egen kod: elden i rummet, tärningar mot trä och mynt. Styrkan följer effekternas volym i spelets ljudpanel.
/** brus som alltid är likadant */
function brus(c) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0, s = 11; i < d.length; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741824 - 1; } return b; }
function ton(c, ut, t, f, v, l, form = 'sine') { const o = c.createOscillator(), g = c.createGain(); o.type = form; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0005, t + l); o.connect(g); g.connect(ut); o.start(t); o.stop(t + l + .02); }
function slag(c, ut, b, t, f, v, l, q = 1.2) { const k = c.createBufferSource(), x = c.createBiquadFilter(), g = c.createGain(); k.buffer = b; x.type = 'bandpass'; x.frequency.value = f; x.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + l); k.connect(x); x.connect(g); g.connect(ut); k.start(t, (f * 7 + t * 3) % 1.5); k.stop(t + l + .02); }
const mynt = (c, ut, t, f, v) => { ton(c, ut, t, f, v, .22); ton(c, ut, t, f * 1.52, v * .6, .15); ton(c, ut, t, f * 2.31, v * .35, .09); };
export const LJUD = {
  tarning(c, ut, b, t) { [0, .07, .16, .22, .33, .41, .47, .5].forEach((d, i) => { const v = .8 * (1 - i * .09); slag(c, ut, b, t + d, 1500 + i * 37 % 500, v, .04, 2.2); ton(c, ut, t + d, 240 + i * 53 % 90, v * .4, .06, 'triangle'); }); return t + .6; },
  vann(c, ut, b, t) { [0, .07, .13, .22, .28, .38].forEach((d, i) => mynt(c, ut, t + d, 2100 + i * 311 % 700, .2)); return t + .65; },
  forlorade(c, ut, b, t) { slag(c, ut, b, t, 900, .28, .28, .7); mynt(c, ut, t + .05, 1750, .09); ton(c, ut, t + .2, 130, .5, .2); return t + .45; },
  lika(c, ut, b, t) { ton(c, ut, t, 210, .4, .09, 'triangle'); ton(c, ut, t + .13, 190, .36, .1, 'triangle'); return t + .28; },
  insats(c, ut, b, t) { mynt(c, ut, t, 2300, .17); slag(c, ut, b, t, 1100, .22, .05); return t + .25; },
};
/** elden: ett lågt sus och glesa knäppar, sju sekunder i slinga */
export function eld(c, ut, b) {
  const L = 7, n = c.sampleRate * L, e = c.createBuffer(1, n, c.sampleRate), d = e.getChannelData(0), r = b.getChannelData(0); let lag = 0, s = 77; const slump = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { lag += (r[i % r.length] - lag) * .035; d[i] = lag * .3 * (.8 + .2 * Math.sin(i / n * 6 * Math.PI)); } for (let j = 0; j < 26; j++) { const a = Math.floor(slump() * (n - 900)), v = .05 + .16 * slump() ** 3, q = 90 + slump() * 250; for (let i = 0; i < 900; i++) d[a + i] += r[(a + i) % r.length] * v * Math.exp(-i / q); }
  for (let i = 0, m = 2000; i < m; i++) { d[i] *= i / m; d[n - 1 - i] *= i / m; } const k = c.createBufferSource(); k.buffer = e; k.loop = true; k.connect(ut); k.start(); return k;
}
export function nyttTavljud(hamta) {
  const AC = window.AudioContext || window.webkitAudioContext, spelade = []; let c = null, b = null, ut = null, inne = false;
  const styrka = () => { try { const x = JSON.parse(hamta('baner-ljud')) || {}; return x.av === true ? 0 : (Number.isFinite(x.effekter) ? Math.max(0, Math.min(100, x.effekter)) / 100 : .9) ** 2; } catch { return .81; } };
  const tyst = () => { if (ut) { const g = ut; ut = null; try { g.gain.setTargetAtTime(0, c.currentTime, .12); setTimeout(() => g.disconnect(), 700); } catch { /* ljudet får aldrig stoppa spelet */ } } };
  const igang = () => { if (!inne || ut || document.hidden || !AC) return; const v = styrka(); if (!v) return; try { c ||= new AC(); b ||= brus(c); ut = c.createGain(); ut.gain.value = v; ut.connect(c.destination); c.resume().catch(() => {}); eld(c, ut, b); } catch (e) { console.warn('Ljud:', e); } };
  document.addEventListener('visibilitychange', () => document.hidden ? tyst() : igang());
  return { spelade, get later() { return !!ut; }, in() { inne = true; igang(); }, ut() { inne = false; tyst(); }, spela(n) { if (!ut) return; spelade.push(n); try { LJUD[n](c, ut, b, c.currentTime + .02); } catch (e) { console.warn('Ljud:', e); } } };
}
export const _brus = brus;
