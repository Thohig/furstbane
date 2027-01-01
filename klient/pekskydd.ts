// Pekskyddet: ett dubbelklick eller ett enda tryck får inte välja något som dök upp under pekaren medan man tryckte.
// Vid varje tryck antecknas vilka knappar som går att nå och var. Ett klick strax efteråt på en knapp som inte fanns där då räknas inte.
// Samma knapp flera gånger i rad går bra, och ett nytt försök efter ett tryck bredvid också. Tangentbordet berörs inte.
/** vänster, överkant, höger, nederkant */
type Yta = [number, number, number, number];
interface Tryck { t: number; fran: number; visat: number; x: number; y: number; k: HTMLElement | null; L: { [namn: string]: Yta[] } }
declare var Pekskydd: { readonly spok: boolean | null; readonly tryckt: number };
(function (root: typeof globalThis) {
'use strict';
const TID = 500, SYNS = 400, NARA = 24, TAK = 1200; // så länge efter att förra trycket började, så länge efter att det gav något på skärmen (ms), och så nära (bildpunkter). TAK: den som fortsätter att trycka på samma ställe kommer igenom efter så lång tid
const VAD = 'button,label,[data-kop],canvas';   // figurerna på stadens gård har data-kop
let nu: Tryck | null = null, spok: boolean | null = false, ruta = 0;
const vad = (e: EventTarget | null): HTMLElement | null => e && (e as HTMLElement).closest ? (e as HTMLElement).closest(VAD) : null, nara = (r: Yta, x: number, y: number) => x > r[0] - NARA && x < r[2] + NARA && y > r[1] - NARA && y < r[3] + NARA;
// panelerna ritas om vid varje köp, så en knapp känns igen på vad den gör. Antalet (data-n) ändras och räknas inte. Varje ny ruta i #dlg är en egen
const namn = (e: HTMLElement) => (e.closest('#dlg') ? ruta + '|' : '') + (e.id || Object.entries(e.dataset).filter(([k]) => k !== 'n').join(';') || e.className + '|' + e.textContent);
function las(e: PointerEvent): Tryck {
  const k = vad(e.target), L: Tryck['L'] = {}, lagg = (b: HTMLElement, r: Yta) => (L[namn(b)] = L[namn(b)] || []).push(r);
  for (const b of document.querySelectorAll<HTMLElement>('button,label,[data-kop]')) { const r = b.getBoundingClientRect(); if (r.width < 2) continue; const t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (t && (t === b || b.contains(t))) lagg(b, [r.left, r.top, r.right, r.bottom]); }
  if (k) lagg(k, [e.clientX, e.clientY, e.clientX, e.clientY]);
  return {t:e.timeStamp, fran:e.timeStamp, visat:-1e9, x:e.clientX, y:e.clientY, k:k && k.tagName === 'CANVAS' ? k : null, L};
}
const nytt = (k: HTMLElement, p: Tryck, e: MouseEvent) => k.tagName === 'CANVAS' ? p.k !== k : !(p.L[namn(k)] || []).some(r => nara(r, e.clientX, e.clientY));
// t är när trycket började och visat när det nya syntes, som kan vara långt senare om sidan har fullt upp
const strax = (p: Tryck | null, e: MouseEvent) => p && (e.timeStamp - p.t < TID || e.timeStamp - p.visat < SYNS) && e.timeStamp - p.fran < TAK && Math.hypot(e.clientX - p.x, e.clientY - p.y) < NARA;
addEventListener('pointerdown', e => {
  if (!e.isPrimary) return; const k = vad(e.target); spok = !!k && strax(nu, e) && nytt(k!, nu!, e);
  if (spok) nu!.t = e.timeStamp; else nu = las(e); // efter ett bortkastat tryck gäller det som syntes före
}, true);
addEventListener('click', e => {
  if (!e.detail || !nu || Math.hypot(e.clientX - nu.x, e.clientY - nu.y) >= NARA) return; const k = vad(e.target); if (!k) return;
  if (spok || nytt(k, nu, e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  const p = nu; p.visat = Infinity; requestAnimationFrame(() => setTimeout(() => { p.visat = p.fran = performance.now(); }));
}, true);
addEventListener('wheel', () => { nu = null; }, {capture:true, passive:true}); // den som rullar en lista med hjulet vet att något nytt kommer under pekaren
new MutationObserver(() => { ruta++; }).observe(document.querySelector('#dlg')!.firstElementChild!, {childList:true});
root.Pekskydd = {get spok() { return spok; }, get tryckt() { return nu ? nu.t : performance.now(); }}; // kartan lyssnar på pointerup i stället för click och frågar själv. tryckt: när det senaste trycket började
})(window);
