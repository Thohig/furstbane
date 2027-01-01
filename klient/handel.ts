// Guldet i klienten: stärk stadsvakten, köpmannens butik och legoknektarna. Panelerna, märkena på kartan och köpmannens bild.
// Allt läses med motorns vaktFor, kopmanFor, legoStader och legoFor, som bara lämnar det spelaren får veta. Läs aldrig s.kop, q.lego, q.vakt eller andra furstars a.kop.
// Ändringarna går genom kopplingen, l.K, som order: vara, angra-vara, hyra och vakt.
// l är samma läge som stadsvyn får: {S, E, K, jag, sel, a, varv, flik, plan …}. a är den valda hjältens armé.
/** Ett sällskap legoknektar. max: så många som går att hyra med den valda hjälten */
type Legorad = import('../motor/typer.ts').Legovy & { max?: number };
/** En order ur panelen. Vilka fält som finns beror på sorten, se Order i delat/protokoll.ts */
type Ordern = { o: Order['o']; a?: number; i?: Ruta; n?: number; f?: string; slag?: string };
interface Utbud { kop: Kopmansvy | null; lego: Legorad[] }
interface Kopknapp { knapp: string; falt(l: Panellage, d: DOMStringMap): object; /** varför ordern o nekades, null: vyn ger inget skäl */ nej(l: Panellage, o: Ordern): string | null }
interface Handelskarta { kop: { i: Ruta; kopt: boolean } | null; lego: { i: Ruta; vilar: boolean }[] }
interface Handelstips { vakt: Ruta[]; kopman: Ruta | null; lego: Ruta[] }
interface HandelApi {
  egen(o?: { o: string } | false | null): boolean;
  sida(l: Panellage): string; lista(l: Panellage, typ: string): string; visaigen(l: Panellage): string; knappar(l: Panellage): string;
  efter(l: Panellage, o: { gjort(): void; oppna(typ: string): void }): void;
  kortrad(l: Panellage, t: Truppslag): string; blandrad(l: Panellage): string;
  karta(S: Klientparti, E: Motor, jag: number): Handelskarta; rad(l: Panellage, i: Ruta): string;
  figur(g: Rita): void; marke(g: Rita, typ: string, u?: number, svag?: boolean | null): void;
  tips(l: Pick<Panellage, 'S' | 'E' | 'jag'>): Handelstips;
  /** köpmannens höjd på kartan */
  HOJD: number;
  /** ny hjälte vald, nytt parti, och rutan stängd */
  glom(): void; nytt(): void; vik(): void;
}
declare var Handel: HandelApi;
(function (root: typeof globalThis) {
'use strict';
const $ = (s: string) => document.querySelector<HTMLElement>(s), txt = (k: string, d?: Textdata) => root.Sprak.t(k, d), tal = (n: number) => root.Sprak.tal(n), FV = root.Foremalvy;
let vikt = false;   // spelaren har stängt handelsrutan för den valda hjälten
const nara = (E: Motor, i: Ruta, j: Ruta) => i === j || E.NB[i].includes(j), hjalte = (l: Panellage, a: Arme) => l.E.hero(l.S, a.hero)!.name;

// ---- vad som finns att handla med härifrån. Med en vald hjälte: i staden eller på rutan intill. Utan: den valda staden, bara för att titta
function utbud(l: Panellage): Utbud | null {
  const {S, E, jag, a, sel} = l; if (!l.plan || !sel) return null;
  const k = E.kopmanFor(S, jag), kop = k && (a ? nara(E, k.i, a.i) : k.i === sel.i) ? k : null, kan = a ? new Map(E.legoFor(S, a).map(x => [x.i, x])) : null;
  const lego = E.legoStader(S, jag).filter(x => !x.egen && (a ? kan!.has(x.i) : x.i === sel.i)).map(x => kan ? kan.get(x.i)! : x) as Legorad[]; return kop || lego.length ? {kop, lego} : null;
}
const namnet = (u: Utbud) => txt(u.kop ? 'handel.kopman' : 'handel.lego');

// ---- moralen. Dödsriket ger annars aldrig upp, de andra när tre fjärdedelar är borta
const moral = (l: Pick<Panellage, 'S' | 'E' | 'jag'>, k: string) => txt(k + (l.S.players[l.jag].fac === 2 ? '.dod' : ''), {p:Math.round((1 - (l.S.players[l.jag].fac === 2 ? l.E.REGEL.legoMoralDod : l.E.REGEL.legoMoral)) * 100)});
const blir = (l: Panellage, t: Truppslag) => l.a && !l.E.blandad(l.a.units) && l.E.blandad([...l.a.units, {t, n:1}]);
// raden på ett köpkort i en egen stad som säljer vilda trupper
const kortrad = (l: Panellage, t: Truppslag) => l.E.WILD.includes(t) ? `<small class="hdm">${blir(l, t) ? moral(l, 'handel.blir') : txt('handel.vild')}</small>` : '';
const blandrad = (l: Panellage) => l.a && l.E.blandad(l.a.units) ? `<p class="hdb">${moral(l, 'handel.blandad')}</p>` : '';

// ---- köpmannen
function varfor(l: Panellage, k: Kopmansvy, x: Vara) {
  const {S, E, jag, a} = l; if (!a) return null; const h = E.kopHinder(S, a, x.f); if (!h) return null; const b = S.armies.find(b => b !== a && b.owner === jag && b.kop);
  return h === 'kopt' ? k.kopt ? txt('handel.nej.kopt', {n:k.byt}) : txt('handel.nej.annan', {namn:hjalte(l, b!)}) : h === 'fullpackat' ? txt('handel.nej.fullpackat', {namn:hjalte(l, a), n:E.MAXF}) : h === 'guld' ? txt('handel.nej.guld', {g:tal(x.pris - S.players[jag].gold - (a.kop ? a.kop.g : 0))}) : txt('handel.nej.annars');
}
function butik(l: Panellage, k: Kopmansvy) {
  const {E, a} = l, val = a && a.kop ? a.kop.f : null, nej = new Set<string>(); let rader = '';
  if (!k.varor) rader = `<p>${txt('handel.osedd')}</p>`;
  else for (const x of k.varor) { if (!x) { rader += `<div class="hdv sald"><span class="hdt">${txt('handel.sald')}</span></div>`; continue; } const t = E.foremalText(x.f), n = varfor(l, k, x), tagen = val === x.f; if (n && !tagen) nej.add(n);
    rader += `<div class="hdv${tagen ? ' tagen' : ''}"><canvas data-sy="${x.f}"></canvas><span class="hdt"><b>${FV.ord(t.namn)}</b><small>${FV.ord(t.verkan)}</small></span><em>${txt('guld.antal', {g:tal(x.pris)})}</em>${!a ? '' : tagen ? `<button data-hu="${x.f}" aria-label="${txt('handel.angra')}: ${FV.ord(t.namn)}">${txt('handel.angra')}</button>` : `<button data-hk="${x.f}" aria-label="${txt('handel.kop')}: ${FV.ord(t.namn)}, ${txt('guld.antal', {g:tal(x.pris)})}" ${n ? 'disabled' : ''}>${txt('handel.kop')}</button>`}</div>`; }
  const fot = val ? txt('handel.bestallt', {namn:hjalte(l, a!)}) : a ? k.kopt ? '' : txt('handel.lott') : k.varor ? txt('handel.skicka') : '';
  const slut = E.MAXT >= k.byt ? ' ' + txt('handel.byt', {n:k.byt}) : '';
  return `<div class="hdh"><img src="foremal/kopman-butik.webp" alt=""><div><h2>${txt('handel.kopman')}</h2><p class="mut">${k.stad}.${slut}</p></div></div>${rader}${[...nej].map(n => `<p class="hdn">${n}</p>`).join('')}${fot ? `<p class="${a ? 'mut' : 'hdn'}">${fot}</p>` : ''}`;
}

// ---- legoknektarna: ett sällskap i taget
function sallskap(l: Panellage, x: Legorad, h: string) {
  const {S, E, jag, a} = l, n = a ? x.max! : 0, led = E.U[x.t].lead, plats = a ? E.canAdd(S, a, x.t) : 0, rad = Math.floor(S.players[jag].gold / x.pris); let nej = '';
  if (x.klar) nej = txt('handel.nej.vila', {n:x.klar}); else if (!a) nej = h === 'h3' ? '' : txt('handel.skicka'); else if (plats < 1) nej = txt(E.hyrHinder(S, a, x.i) === 'slag' ? 'handel.nej.slag' : 'handel.nej.tak', {namn:hjalte(l, a)}); else if (rad < 1) nej = txt('handel.nej.guld', {g:tal(x.pris - S.players[jag].gold)}); else if (n < x.n) nej = txt(plats <= rad ? 'handel.del.plats' : 'handel.del.guld', {n});
  return `<${h}>${txt('handel.lego.i', {stad:x.stad})}</${h}><div class="hdv hdl${x.klar ? ' sald' : ''}"><canvas data-s="${x.t}"></canvas><span class="hdt"><b>${l.trupper(x.n, x.t)}</b><small data-fk="vara">${txt('handel.lego.rad', {g:x.pris, l:led})}${l.skills(x.t) ? '. ' + l.skills(x.t) : ''}</small></span><em>${txt('guld.antal', {g:tal((n || x.n) * x.pris)})}</em>${a ? `<button data-hl="${x.i}" data-n="${n}" aria-label="${txt('handel.hyr')}: ${l.trupper(n || x.n, x.t)}" ${n < 1 ? 'disabled' : ''}>${txt('handel.hyr')}${n && n < x.n ? ' ' + n : ''}</button>` : ''}</div>${nej ? `<p class="hdn">${nej}</p>` : ''}`;
}
function ruta(l: Panellage, u: Utbud) {
  const L = u.lego, h = u.kop ? 'h3' : 'h2', bl = L.length && (!l.a || !l.a.units.length || blir(l, L[0].t) || l.E.blandad(l.a.units));
  return `<div class="hdr">${u.kop ? butik(l, u.kop) : ''}${L.map((x, n) => sallskap(l, x, n ? 'h3' : h)).join('')}${L.length ? `<p class="${bl ? 'hdm' : 'mut'}">${bl ? moral(l, 'handel.moral') : txt('handel.moral.ren')}</p><p class="mut">${txt('handel.lego.vila', {n:l.E.REGEL.legoVila})}</p>` : ''}</div>`;
}
// på kartan visas rutan av sig själv när den valda hjälten är framme. Stängs den ligger en knapp kvar hos hjälten
const sida = (l: Panellage) => { const u = !l.flik && !vikt && utbud(l); return u ? ruta(l, u) : ''; };
const visaigen = (l: Panellage) => { const u = vikt && l.a && utbud(l); return u ? `<button id="kHm">${namnet(u)}</button>` : ''; };

// ---- stadsvakten
function vakt(l: Panellage) {
  const {S, E, jag, sel} = l, v = E.vaktFor(S, jag, sel!.i), stad = E.cityAt(S, sel!.i)!.name, guld = S.players[jag].gold, full = v && !v.rader.some(r => v.led + E.U[r.t].lead <= v.tak); if (!v) return '';
  const nej = v.upptagen ? txt('handel.vakt.upptagen', {stad:v.upptagen}) : full ? txt('handel.vakt.full', {n:v.tak}) : '';
  return `<div class="hdr"><h2>${txt('handel.vakt')}</h2><p>${txt('handel.vakt.nu', {stad, n:v.led, tak:v.tak})}</p><div class="hdvm" aria-hidden="true"><i style="width:${Math.min(100, v.led / v.vaxer * 100)}%"></i><s style="left:${v.tak / v.vaxer * 100}%"></s></div>${v.rader.map(r => { const led = E.U[r.t].lead, n = nej ? '' : r.lager < 1 ? txt('handel.nej.lager') : v.led + led > v.tak ? txt('handel.vakt.trangt') : r.pris > guld ? txt('handel.nej.guld', {g:tal(r.pris - guld)}) : '';
    return `<div class="hdv hdg"><canvas data-s="${r.t}"></canvas><span class="hdt"><b>${l.truppnamn(r.t)}</b><small data-fk="vara">${txt('stad.varakort', {g:r.pris, n:r.lager, l:led})}</small></span>${[1, Math.max(1, r.max)].map((k, z) => `<button data-vk="${r.t}" data-n="${k}" data-z="${z}" aria-label="${z ? txt('stad.max', {n:r.max}) + ': ' + l.truppnamn(r.t) : txt('aria.kop', {trupper:l.trupper(1, r.t)})}" ${r.max < 1 ? 'disabled' : ''}>${z ? txt('stad.max', {n:r.max}) : 1}</button>`).join('')}</div>${n ? `<p class="hdn">${n}</p>` : ''}`; }).join('')}${nej ? `<p class="hdn">${nej}</p>` : ''}<p class="mut">${txt('handel.vakt.text', {n:v.vaxer})}</p></div>`;
}
const lista = (l: Panellage, typ: string) => { if (typ === 'vakt') return vakt(l); const u = utbud(l); return u ? ruta(l, u) : ''; };
// knapparna i en egen stad
const knappar = (l: Panellage) => { const u = utbud(l); return `${l.E.vaktFor(l.S, l.jag, l.sel!.i) ? `<button id="kV">${txt('handel.vakt')}</button>` : ''}${u ? `<button id="kHm">${namnet(u)}</button>` : ''}`; };

// ---- flerspel: svaret dröjer. Knappen visar att ordern är på väg, och inget mer går att köpa så länge
let pagar: string | null = null; const KOP = '[data-hk],[data-hu],[data-hl],[data-vk]', marke_ = (b: HTMLElement) => ['hk', 'hu', 'hl', 'vk', 'z'].map(k => b.dataset[k] ?? '').join();
const vantar = (P: HTMLElement) => P.querySelectorAll<HTMLButtonElement>(KOP).forEach(b => { b.disabled = true; if (marke_(b) === pagar) b.setAttribute('aria-busy', 'true'); });
// Servern säger bara nej. Skälet räknas ut med samma funktion som servern använde, ur vyn som just har rättats. null: vyn ger inget skäl
const fattas = (l: Pick<Panellage, 'S' | 'jag'>, pris: number, n: number) => { const g = l.S.players[l.jag].gold; return txt('handel.nej.guld', {g:tal((g < pris ? pris : pris * n) - g)}); }; // räcker det inte till en enda sägs samma summa som i rutan
// orderna: knapparna de hör till, fälten, och varför en order nekades
const ORDER: { [o: string]: Kopknapp } = {
  vara:{knapp:'[data-hk]', falt:(l, d) => ({a:l.a!.id, f:d.hk}), nej(l, o) { const {S, E, jag, a} = l, k = E.kopmanFor(S, jag), x = k && (k.varor || []).find(x => x && x.f === o.f), h = E.kopHinder(S, a!, o.f as Foremalsnamn); return h === 'plats' ? txt('handel.skicka') : !h ? null : x ? varfor(l, k!, x) : txt('handel.nej.annars'); }},
  'angra-vara':{knapp:'[data-hu]', falt:l => ({a:l.a!.id}), nej:() => null},
  hyra:{knapp:'[data-hl]', falt:(l, d) => ({a:l.a!.id, i:+d.hl!, n:+d.n!}), nej(l, o) { const {S, E, a} = l, h = E.hyrHinder(S, a!, o.i!, o.n!), x = E.legoFor(S, a!).find(x => x.i === o.i); return h === 'plats' ? txt('handel.skicka') : !x ? null : h === 'vila' ? txt('handel.nej.vila', {n:x.klar}) : /^(slag|tak)$/.test(h!) ? txt('handel.nej.' + h, {namn:hjalte(l, a!)}) : h === 'lager' ? txt('handel.nej.fler', {n:x.n}) : h === 'guld' ? fattas(l, x.pris, o.n!) : null; }},
  vakt:{knapp:'[data-vk]', falt:(l, d) => ({i:l.sel!.i, slag:d.vk, n:+d.n!}), nej({S, E, jag}, o) { const h = E.forstarkHinder(S, jag, o.i!, o.slag as Truppslag, o.n!), v = E.vaktFor(S, jag, o.i!), r = v && v.rader.find(r => r.t === o.slag); return !r ? null : h === 'kopt' ? txt('handel.vakt.upptagen', {stad:v!.upptagen}) : h === 'tak' ? txt('handel.vakt.trangt') : h === 'lager' ? r.lager < 1 ? txt('handel.nej.lager') : txt('handel.nej.fler', {n:r.lager}) : h === 'guld' ? fattas({S, jag}, r.pris, o.n!) : null; }},
};
const egen = (o?: { o: string } | false | null) => !!o && Object.hasOwn(ORDER, o.o); // nekas de här säger rutan själv varför
const skal = (l: Panellage, o: Ordern, kod: string) => { if (/^(fas|tur)$/.test(kod)) return txt('handel.nej.fas'); const a = l.S.armies.find(x => x.id === o.a && x.owner === l.jag && x.hero); return (o.a == null || a) && ORDER[o.o].nej({...l, a}, o) || txt('nej.order'); };

// ---- när panel() har satt sina knappar. gjort sparar, ritar om panelen och kartan
function efter(l: Panellage, {gjort, oppna}: { gjort(): void; oppna(typ: string): void }) {
  const P = $('#kSida')!; for (const [id, typ] of [['kV', 'vakt'], ['kHm', 'handel']]) { const b = document.getElementById(id); if (b) b.onclick = () => { vikt = false; oppna(typ); }; }
  for (const i of P.querySelectorAll<HTMLImageElement>('.hdh img')) i.onerror = () => i.remove();
  for (const [typ, {knapp:s, falt}] of Object.entries(ORDER)) P.querySelectorAll<HTMLElement>(s).forEach(b => b.onclick = async () => { const K = l.K, o = {o:typ, ...falt(l, b.dataset)} as Order, har = P.contains(document.activeElement); if (K.fler) { if (pagar != null) return; pagar = marke_(b); vantar(P); }
    const r = await K.order(o); if (K.fler) { pagar = null; if (!l.galler(K)) return; } if (r.ok) root.Ljud?.hor('order'); else if (K.fler && r.kod !== 'nat') { root.Ljud?.hor('fel'); l.toast(skal(l, o, r.kod!)); }
    gjort(); if (K.fler && !(har && (!document.activeElement || document.activeElement === document.body))) return; /* spelaren kan ha hunnit vidare */ const f_ = $(`#kSida ${s}:not(:disabled)`) || $('#kX2') || $('#map')!; f_.focus({preventScroll:true}); }); if (pagar != null) vantar(P);
}

// ---- kartan. karta: det som ska märkas ut. rad: texten om en ruta
const karta = (S: Klientparti, E: Motor, jag: number): Handelskarta => { const k = E.kopmanFor(S, jag); return {kop:k && {i:k.i, kopt:k.kopt}, lego:E.legoStader(S, jag).filter(x => !x.egen).map(x => ({i:x.i, vilar:x.klar > 0}))}; };
function rad(l: Panellage, i: Ruta) {
  const {S, E, jag} = l, k = E.kopmanFor(S, jag), x = E.legoStader(S, jag).find(x => x.i === i && !x.egen); return [k && k.i === i ? txt('handel.har') : '', x ? txt(x.klar ? 'handel.lego.vilar' : 'handel.lego.har', {trupper:l.trupper(x.n, x.t), g:tal(x.n * x.pris), n:x.klar}) : ''].filter(Boolean).join(' ');
}
// bilderna tonas varmt som de andra figurerna. Går en bild inte att hämta ritas en enkel form
const MATT = {w:173, h:212, ax:71.4, ay:187.54, ppu:126, skala:.52}, B: { [n: string]: Bild | null | undefined } = {}, varm = (b: Bild) => { const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = b.width; c.height = b.height; g.drawImage(b, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f7e8d2'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(b, 0, 0); return c; };
for (const n of ['kopman-karta', 'handelsmarken']) { const b = new Image(), klar = (ok: boolean) => { B[n] = ok ? n === 'kopman-karta' ? varm(b) : b : null; root.dispatchEvent(new Event('foremalbild')); }; b.onload = () => klar(true); b.onerror = () => { console.warn('Saknar bilden foremal/' + n); klar(false); }; b.src = `foremal/${n}.webp`; }
const HOJD = MATT.ay * MATT.skala * 96 / MATT.ppu;
function figur(g: Rita) {
  const b = B['kopman-karta'], m = MATT, s = m.skala * 96 / m.ppu; if (b === undefined) return; g.save(); g.fillStyle = 'rgba(12,9,14,.34)'; g.beginPath(); g.ellipse(6, -2, 32, 10, -.05, 0, 7); g.fill();
  if (b) { g.imageSmoothingQuality = 'high'; g.drawImage(b, -m.ax * s, -m.ay * s, m.w * s, m.h * s); } else { g.fillStyle = '#48615a'; g.strokeStyle = '#1c110b'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-16, 0); g.lineTo(-7, -44); g.lineTo(7, -44); g.lineTo(16, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#41343a'; g.beginPath(); g.ellipse(0, -50, 14, 9, 0, 0, 7); g.fill(); g.stroke(); } g.restore();
}
// typ: kopman = våg, lego = yxa. svag: redan köpt, eller så vilar sällskapet
function marke(g: Rita, typ: string, u = 1, svag: boolean | null = false) {
  const b = B.handelsmarken, n = typ === 'lego' ? 1 : 0, s = 43 * u; if (b === undefined) return; g.save(); if (svag) g.globalAlpha *= .5; if (b) { const r = b.height; g.imageSmoothingQuality = 'high'; g.drawImage(b, n * r, 0, r, r, -s / 2, -s / 2, s, s); }
  else { g.fillStyle = n ? '#3e2f27' : '#2c3d39'; g.strokeStyle = '#c49a4c'; g.lineWidth = 3 * u; g.beginPath(); const h = n ? 6 : 4; for (let k = 0; k < h; k++) g.lineTo(Math.cos(k * 2 * Math.PI / h) * s * .42, Math.sin(k * 2 * Math.PI / h) * s * .42); g.closePath(); g.fill(); g.stroke(); } g.restore();
}
// nybörjarhjälpen: det tipsen behöver veta
function tips(l: Pick<Panellage, 'S' | 'E' | 'jag'>): Handelstips {
  const {S, E, jag} = l, q = S.players[jag], k = E.kopmanFor(S, jag), v: Ruta[] = [], egna = S.armies.filter(a => a.owner === jag && a.hero);
  for (const c of S.cities) if (c.owner === jag) { const x = E.vaktFor(S, jag, c.i); if (x && x.rader.some(r => r.max > 0)) v.push(c.i); }
  const L = E.legoStader(S, jag).filter(x => !x.egen && !x.klar && x.pris * Math.min(x.n, 3) <= q.gold).map(x => x.i);
  return {vakt:v, kopman:k && !k.kopt && q.gold >= E.REGEL.kopPris + 4 * E.REGEL.kopPrisV && egna.some(a => !a.kop && (E.foremalAv(S, jag, E.hero(S, a.hero)!) || []).length < E.MAXF) && !egna.some(a => a.kop) ? k.i : null, lego:L};
}
root.Handel = {egen, sida, lista, visaigen, knappar, efter, kortrad, blandrad, karta, rad, figur, marke, tips, HOJD, glom() { vikt = false; }, nytt() { pagar = null; }, vik() { vikt = true; }};
})(window);
