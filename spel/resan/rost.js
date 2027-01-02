// Följeslagarnas röster i dialogen: mummel utan riktiga ord, gjort med egen kod. Takten och pauserna följer repliken, och den är aldrig längre än LANGST sekunder. Texten visas alltid i sin helhet.
/** f: röstens höjd. form: strupens storlek. takt: sekunder per stavelse. luft: hur beslöjad rösten är */
export const ROST = {
  tyra:{f:205, form:1.13, takt:.125, luft:.05}, ragna:{f:158, form:1.02, takt:.15, luft:.1}, faelan:{f:118, form:.97, takt:.165, luft:.2}, selma:{f:188, form:1.09, takt:.115, luft:.13}, hilma:{f:174, form:1.06, takt:.14, luft:.03},
  /* skurkarna */ gorm:{f:98, form:.9, takt:.15, luft:.07}, ysolda:{f:228, form:1.14, takt:.18, luft:.28}, morkna:{f:80, form:.86, takt:.16, luft:.04}, benkung:{f:68, form:.84, takt:.21, luft:.3},
  osric:{f:132, form:.95, takt:.11, luft:.06}, isolde:{f:166, form:1.11, takt:.17, luft:.22}, grim:{f:88, form:.88, takt:.2, luft:.08}, saga:{f:265, form:1.2, takt:.13, luft:.14},
};
export const LANGST = 2;
const VOKAL = {a:[700, 1150, 2500], o:[430, 800, 2400], u:[330, 750, 2300], '\u00e5':[480, 820, 2450], e:[450, 1900, 2600], i:[300, 2200, 2950], y:[300, 1950, 2500], '\u00e4':[620, 1700, 2500], '\u00f6':[430, 1500, 2350]};
/** det som sägs högt är det som står inom citattecken */
export const sagtI = t => [...String(t).matchAll(/"([^"]+)"/g)].map(m => m[1]).join(' ');
export const stavelser = t => [...t.toLowerCase().matchAll(/([^aoueiy\u00e5\u00e4\u00f6.,?!]*)([aoueiy\u00e5\u00e4\u00f6])|([.,?!])/g)].map(m => m[3] ? {paus:m[3] === ',' ? .14 : .28} : {k:m[1].trim().slice(-1), v:m[2]});
/** Spelar en replik i ljudgrafen c, till noden ut, från tiden t. Svarar när den är slut */
export function mummel(c, ut, r, text, t) {
  const t0 = t, L = stavelser(text), kalla = c.createOscillator(), g = c.createGain(), vib = c.createOscillator(), vg = c.createGain(), B = c.createBufferSource(), kons = c.createBiquadFilter(), kg = c.createGain(), luft = c.createGain(), buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0, s = 7; i < d.length; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741824 - 1; }
  const F = [[7, 1], [10, .55], [12, .22]].map(([q, v]) => { const f = c.createBiquadFilter(), x = c.createGain(); f.type = 'bandpass'; f.Q.value = q; x.gain.value = v; g.connect(f); f.connect(x); x.connect(ut); return f; });
  kalla.type = 'sawtooth'; kalla.frequency.value = r.f; vib.frequency.value = 5.2; vg.gain.value = r.f * .012; vib.connect(vg); vg.connect(kalla.frequency); kalla.connect(g); B.buffer = buf; B.loop = true; kons.type = 'bandpass'; kons.frequency.value = 3400; kons.Q.value = .8; B.connect(kons); kons.connect(kg); kg.connect(ut); luft.gain.value = r.luft; B.connect(luft); luft.connect(g); g.gain.value = 0; kg.gain.value = 0;
  const n = Math.min(L.length, Math.ceil(LANGST / r.takt));
  for (const [i, x] of L.entries()) {
    if (x.paus) { if (t - t0 + x.paus > LANGST - r.takt) break; t += x.paus; continue; } const l = r.takt * (1 + .25 * Math.sin(i * 2.4)); if (t - t0 + l + .04 > LANGST) break;
    if (x.k && 'sftkpgc'.includes(x.k)) { kg.gain.setValueAtTime(0, t); kg.gain.linearRampToValueAtTime('sf'.includes(x.k) ? .06 : .04, t + .012); kg.gain.linearRampToValueAtTime(0, t + .05); t += .04; }
    kalla.frequency.setTargetAtTime(r.f * (1.1 - .22 * i / n + .07 * Math.sin(i * 1.9)), t, .025); F.forEach((f, j) => f.frequency.setTargetAtTime(VOKAL[x.v][j] * r.form, t, .022)); g.gain.setTargetAtTime(.62, t, .014); g.gain.setTargetAtTime(x.k && 'mnlr'.includes(x.k) ? .16 : .03, t + l * .72, .02); t += l;
  }
  g.gain.setTargetAtTime(0, t, .03); for (const q of [kalla, vib, B]) { q.start(t0); q.stop(t + .2); } return t + .2;
}
const NYCKEL = 'tomma-tronen-roster';
/** hamta och lagra: webbläsarens minne. Är allt ljud avstängt i spelet hörs inte rösterna heller */
export function nyaRoster(hamta, lagra) {
  const AC = window.AudioContext || window.webkitAudioContext, sparat = Number.parseInt(hamta(NYCKEL) ?? '70', 10); let styrka = Number.isFinite(sparat) ? Math.max(0, Math.min(100, sparat)) : 70, c = null, nu = null; const sagda = [];
  const allt = () => { try { return JSON.parse(hamta('baner-ljud'))?.av === true; } catch { return false; } };
  const stopp = () => { if (!nu) return; const g = nu; nu = null; try { g.gain.setTargetAtTime(0, c.currentTime, .03); setTimeout(() => g.disconnect(), 200); } catch { /* ljudet får aldrig stoppa spelet */ } };
  return {
    stopp, sagda, get styrka() { return styrka; }, set styrka(v) { styrka = Math.max(0, Math.min(100, +v || 0)); lagra(NYCKEL, String(styrka)); if (!styrka) stopp(); },
    sag(vem, text) { stopp(); const r = Object.hasOwn(ROST, vem) ? ROST[vem] : null, ord = sagtI(text); if (!r || !ord || !styrka || !AC || allt() || document.hidden) return; sagda.push(vem);
      try { c ||= new AC(); const g = c.createGain(); g.gain.value = (styrka / 100) ** 2 * 1.2; g.connect(c.destination); nu = g; const borja = () => { if (nu === g) mummel(c, g, r, ord, c.currentTime + .05); }; if (c.state === 'running') borja(); else c.resume().then(borja, () => {}); } catch (e) { console.warn('Ljud:', e); } },
  };
}
