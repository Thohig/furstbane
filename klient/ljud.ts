// Musik och ljud. Egen Web Audio-uppspelning: spelet ropar på några få ställen med window.Ljud?.…, och resten läser modulen av sidan själv.
//   Ljud.hor(namn)            ett ljud ur Ljudval.KARTA: 'valj', 'order', 'fel' …
//   Ljud.tur(S, jag)          turen är klar. Sparar läget så att plan() kan höra vad som hände
//   Ljud.marsch({S, jag, armeer, steg, strider, syns, lugn})   arméerna går, och striderna är kända: hämtar det de behöver
//   Ljud.plan(S, jag, E)       ny tur att planera
//   Ljud.runda(nr)            en runda spelas upp. 0 = klar
//   Ljud.slag(fart, vad, …)   en händelse i stridsvyn. magi, lakt och slar får med hur långt efter anropet verkan syns, i stridsvyns tid
//   Ljud.tysta()              rundan hoppas över
//   Ljud.slut(vann)           partiet är slut
// Tyst tills spelaren klickar eller trycker på en tangent. Saknas en fil är det tyst. Inget här får kasta fel eller få spelet att vänta.
// Rör inte motorn och använder aldrig dess slump.
/** En fil i ljud/. anv är när den senast användes, fel när den inte gick att hämta */
interface Ljudfil { anv: number; buf: AudioBuffer | null; fel: number; p?: Promise<AudioBuffer | null> }
interface Musikbit { g: GainNode; t: number; fran: number; lager: GainNode[]; kalla: AudioBufferSourceNode[]; slut: boolean; vad?: string; langd?: number }
type Rost = Ljud & { tysta?(): void; stopp: Rost | null };
/** En figur i striden som hörs: truppslaget och var den står på brädet */
interface Ljudfigur { typ: string; x: number }
/** Det som hördes. U är den som träffas, eller för de andra ljuden tiden då det syns i bilden. x är besvärjelsen (magi), tiden (gar), om det var den egna sidan (lakt) eller själva slaget (slar och traff) */
type Ljudsak = string | number | boolean | Ljudslag;
interface Ljudslag { shot?: unknown; ret?: unknown; sub?: unknown; kill?: unknown; fl?: unknown; left?: number }
/** Ljud från sidor med äldre webbläsare, och texterna när språktabellen saknas */
declare var webkitAudioContext: typeof AudioContext | undefined;
declare var LJUDTEXT: { [k: string]: string } | undefined;
interface LjudApi {
  hor(namn: string, dt?: number): void;
  tur(S: Klientparti, jag: number): void;
  marsch(o: { S: Klientparti; E?: Motor; jag: number; armeer: Arme[]; steg: Steg[]; strider: Visadstrid[]; syns: number[]; lugn?: boolean }): void;
  plan(S: Klientparti, jag: number, E?: Motor): void;
  runda(nr: number): void;
  /** T är truppen som gör något, U den som träffas, eller tiden tills verkan syns */
  slag(fart: number, vad: string, T?: Ljudfigur | null, x?: Ljudsak, U?: Ljudfigur | number | null): void;
  tysta(): void; slut(vann: unknown): void; stang(): void;
  /** bara för prov */
  readonly lage: object; readonly ctx: AudioContext | null; readonly ut: GainNode | undefined;
}
/** Saknas när skriptet inte gick att ladda */
declare var Ljud: LjudApi | undefined;
interface Navigator { connection?: { saveData?: boolean } }
(function (root: typeof globalThis) {
'use strict';
const V = root.Ljudval, AC = root.AudioContext || root.webkitAudioContext!, $ = (id: string) => document.getElementById(id), NYCKEL = 'baner-ljud';
const SLUTBIT = ['vinst', 'forlust'], KARTBIT = ['karta-1-varv', 'karta-2-varv', 'karta-3-varv'], MARGINAL = .25, STRIDSKARV = .214, STRIDSLANGD = 76.8, MILJOLANGD = 15; // slingorna har 0,25 s extra i var ände. Striden går runt på det ställe i marginalen där kodarens fel är minst
const spar = !!(navigator.connection && navigator.connection.saveData), telefon = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600, snal = spar || telefon;
const val: { musik: number; effekter: number; av: boolean } = {musik:80, effekter:90, av:false};
try { const x = JSON.parse(localStorage.getItem(NYCKEL)!) || {}; for (const k of ['musik', 'effekter'] as const) if (Number.isFinite(x[k])) val[k] = Math.max(0, Math.min(100, x[k])); val.av = x.av === true; } catch (e) {}
const styrka = (p: number) => (p / 100) ** 2, db = (x: number) => 10 ** (x / 20), klaga = (e: unknown) => console.warn('Ljud:', e), trygg = <A extends unknown[], R>(f: (...a: A) => R) => (...a: A): object | void => { try { const r = f(...a) as { catch?(f: (e: unknown) => void): object } | undefined; return r && r.catch ? r.catch(klaga) : r; } catch (e) { klaga(e); } };

// ---- uppkopplingen: musik, effekter och bakgrund till en gemensam volym och en begränsare
let ctx: AudioContext = null!, ut: GainNode, mBuss: GainNode, mSank: GainNode, eBuss: GainNode, bSank: GainNode;
const mot = (param: AudioParam, v: number, sek: number) => { const t = ctx.currentTime; param.cancelScheduledValues(t); param.setTargetAtTime(v, t, Math.max(.005, sek / 3)); };
const volym = (v: number, till: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(till); return g; };
function koppla() {
  ctx = new AC(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 3; c.attack.value = .005; c.release.value = .18; c.connect(ctx.destination);
  ut = volym(1, c); mBuss = volym(styrka(val.musik), ut); mSank = volym(1, mBuss); eBuss = volym(styrka(val.effekter), ut); bSank = volym(1, eBuss);
}
const gar = () => !!ctx && ctx.state === 'running' && !val.av && !document.hidden;
// webbläsaren släpper fram ljud först vid ett klick eller en tangent
function las_upp() { if (val.av || !AC || !V || document.hidden) return; if (!ctx) { koppla(); borja(); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); }
for (const h of ['pointerup', 'click', 'touchend', 'keydown']) addEventListener(h, trygg(las_upp), {capture:true, passive:true});
document.addEventListener('visibilitychange', trygg(() => { if (!ctx) return; if (document.hidden) { tysta(); ctx.suspend().catch(() => {}); } else if (!val.av) ctx.resume().catch(() => {}); }));

// ---- filerna. Hämtas när de behövs, packas upp en gång och släpps när de inte har använts på ett tag
const lager = new Map<string, Ljudfil>(), nu = () => performance.now() / 1000;
function hamta(fil: string): Promise<AudioBuffer | null> {
  let x = lager.get(fil); if (x && !(x.fel && nu() - x.fel > 30)) { x.anv = nu(); return x.p!; } x = {anv:nu(), buf:null, fel:0}; lager.set(fil, x);
  x.p = fetch(`ljud/${fil}.m4a`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then(a => ctx.decodeAudioData(a)).then(b => x!.buf = b).catch(() => { x!.fel = nu(); return null; });
  return x.p;
}
const mfil = (n: string) => `musik/${snal ? '64/' : ''}${n}`, efil = (n: string) => `effekter/${n}`, klar = (n: string) => { const x = lager.get(efil(n)); return x && x.buf; };
// sidan och bilderna går först
const efterSidan = (f: () => void) => document.readyState === 'complete' ? f() : addEventListener('load', f, {once:true});
function borja() { efterSidan(trygg(async () => { folj(); if (snal) return; for (const k in V.KARTA) for (const n of V.KARTA[k][0]) await hamta(efil(n)); })); setInterval(trygg(tick), 1000); }

// ---- musiken. En bit i taget, utom i strid där två lager startar på samma tidpunkt
let scen: string | null = null, bit: Musikbit | null = null, omgang = 0, kart = {nr:Math.random() * KARTBIT.length | 0, fran:0, vila:0}, stridFran = 0, runda = 0, over: { vann: unknown } | null = null, harPlan = false;
function starta(L: [AudioBuffer, number][], {fran = 0, slinga = 0, in_ = .02}: { fran?: number; slinga?: number; in_?: number }): Musikbit { // L: [[buffert, volym], …]
  const g = volym(0, mSank), t = ctx.currentTime + .06, b: Musikbit = {g, t, fran, lager:[], kalla:[], slut:false};
  for (const [buf, v] of L) { const k = ctx.createBufferSource(), q = volym(v, g); k.buffer = buf; if (slinga) { k.loop = true; k.loopStart = STRIDSKARV; k.loopEnd = STRIDSKARV + slinga; } k.connect(q); k.start(t, (slinga ? STRIDSKARV : 0) + fran); b.lager.push(q); b.kalla.push(k); }
  mot(g.gain, 1, in_); return b;
}
function tona(sek: number) { const b = bit; bit = null; if (!b || b.slut) return; b.slut = true; mot(b.g.gain, 0, sek); for (const k of b.kalla) k.stop(ctx.currentTime + sek * 2); b.kalla[0].onended = () => b.g.disconnect(); }
const spelat = (b: Musikbit) => Math.max(0, ctx.currentTime - b.t) + b.fran;
function lamna() { // kom ihåg var musiken var, så att den inte börjar om efter varje strid
  if (!bit) return; if (bit.vad === 'karta') { const s = spelat(bit); if (bit.langd! - s < 12) nasta(0); else kart.fran = s; } if (bit.vad === 'strid') stridFran = spelat(bit) % STRIDSLANGD;
}
function nasta(vila: number) { kart.nr = (kart.nr + 1 + (Math.random() * (KARTBIT.length - 1) | 0)) % KARTBIT.length; kart.fran = 0; kart.vila = vila ? ctx.currentTime + 30 + Math.random() * 30 : 0; }
const spelaKarta = trygg(async () => {
  const o = ++omgang, buf = await hamta(mfil(KARTBIT[kart.nr])); if (o !== omgang) return; tona(1.5); if (!buf) return nasta(1);
  const b = bit = starta([[buf, 1]], {fran:kart.fran, in_:kart.fran ? 1.5 : .02}); b.vad = 'karta'; b.langd = buf.duration; b.kalla[0].onended = () => { b.g.disconnect(); if (bit === b) { bit = null; nasta(1); } };
});
const spelaStrid = trygg(async () => {
  const o = ++omgang, [lugn, full] = await Promise.all([hamta(mfil('strid-lugn')), hamta(mfil('strid-full'))]); if (o !== omgang) return; tona(1.5); if (!lugn) return;
  bit = starta(full ? [[lugn, 1], [full, runda ? 1 : 0]] : [[lugn, 1]], {fran:stridFran, slinga:STRIDSLANGD, in_:1.5}); bit.vad = 'strid';
});
const spelaEnGang = trygg(async (n: string, vad: string) => { const o = ++omgang; if (vad === 'slut') tona(.6); const buf = await hamta(mfil(n)); if (o !== omgang || !buf) return; tona(.6); const b = bit = starta([[buf, 1]], {}); b.vad = vad; b.kalla[0].onended = () => { b.g.disconnect(); if (bit === b) bit = null; }; });

// ---- vilken musik som gäller. Läses av det som syns på sidan
const syns = (id: string) => { const e = $(id); return !!e && !e.hidden; };
function scenNu() { if (over) return 'slut'; if (syns('btw')) return 'strid'; if (syns('start')) return 'start'; if (syns('dlg') && $('dlg')!.querySelector('.facs')) return scen || 'start'; return harPlan ? 'karta' : scen; }
let bytt: string | null = null; // scenen vars musik är begärd
function folj() {
  const s = scenNu(); if (s !== scen) { scen = s; stang(); } if (!ctx) return; miljo(); if (!val.musik || val.av) return; if (bytt === scen) return; lamna(); bytt = scen;
  if (scen === 'start') spelaEnGang('start', 'start'); else if (scen === 'karta') { if (kart.vila > ctx.currentTime) { omgang++; tona(1.5); } else spelaKarta(); } else if (scen === 'strid') spelaStrid(); else if (scen === 'slut') spelaEnGang(over!.vann ? 'vinst' : 'forlust', 'slut');
}
let vantar = 0; const snart = () => { if (!vantar) vantar = setTimeout(trygg(() => { vantar = 0; folj(); }), 0); };
const kistan = trygg(() => { if (fore && fore.S.ask && fore.S.ask.length && syns('dlg')) { fore.kista = true; hor('kista'); } });
if ($('dlg')) new MutationObserver(kistan).observe($('dlg')!, {attributes:true, attributeFilter:['hidden']});
for (const id of ['start', 'btw', 'dlg']) if ($(id)) new MutationObserver(snart).observe($(id)!, {attributes:true, attributeFilter:['hidden']});
function tick() {
  if (!gar()) return; if (scen === 'karta' && !bit && kart.vila && val.musik) { if (ctx.currentTime > kart.vila - 6) hamta(mfil(KARTBIT[kart.nr])); if (ctx.currentTime >= kart.vila) { kart.vila = 0; spelaKarta(); } }
  // en minut musik är ungefär 20 MB uppackad: släpp det som inte har använts på ett tag
  for (const [f, x] of lager) { const m = f.startsWith('musik/'), upptagen = x.buf && (bit && bit.kalla.some(k => k.buffer === x.buf) || bak && bak.kalla.buffer === x.buf); if (upptagen) x.anv = nu(); else if ((x.buf || x.fel) && nu() - x.anv > (SLUTBIT.some(n => f.endsWith(n)) ? 1e9 : m ? snal ? 20 : 120 : f.includes('miljo') ? 60 : snal ? 180 : 1e9)) lager.delete(f); }
}

// ---- bakgrunden: en svag slinga efter marken. Följer effekternas volym
let bak: { g: GainNode; kalla: AudioBufferSourceNode } | null = null, bakVill: string | null = null, platsKarta: string | null = null, platsStrid: string | null = null;
let motor: Motor | null = null; // motorn för partiets kartstorlek
function mark(S: Klientparti, i: Ruta): string { const E = motor || root.Engine, c = E.cityAt(S, i); if (c) return c.owner >= 0 && S.players[c.owner].fac === 2 ? 'miljo-dodsriket' : 'miljo-stad'; const n: { [ljud: string]: number } = {'miljo-skog':0, 'miljo-berg':0, 'miljo-slatt':0}; for (const k of [i, i, ...E.NB[i]]) n[S.map[k] === 'f' ? 'miljo-skog' : /[hm]/.test(S.map[k]) ? 'miljo-berg' : 'miljo-slatt']++; return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; }
const miljo = trygg(async () => {
  const vill = spar || !val.effekter || val.av ? null : scen === 'karta' ? platsKarta : scen === 'strid' ? platsStrid || platsKarta : null; if (vill === bakVill) return; bakVill = vill;
  const buf = vill && await hamta(efil(vill)); if (bakVill !== vill) return; if (bak) { const b = bak; bak = null; mot(b.g.gain, 0, 3); b.kalla.stop(ctx.currentTime + 6); b.kalla.onended = () => b.g.disconnect(); }
  if (!buf) return; const g = volym(0, bSank), k = ctx.createBufferSource(); k.buffer = buf; k.loop = true; k.loopStart = MARGINAL; k.loopEnd = MARGINAL + MILJOLANGD; k.connect(g); k.start(0, MARGINAL + Math.random() * MILJOLANGD); mot(g.gain, 1, 3); bak = {g, kalla:k};
});

// ---- effekterna. Vakten i ljudval.js väljer fil och håller nere antalet samtidiga ljud
const begar = V && V.vakt({liten:telefon, langd:n => klar(n)!.duration}), roster = new Set<Rost>(), ko = new Set<number>();
function spela(x: Omit<Ljudonskan, 'dt'>, pan = 0, hoppa = 0) {
  if (!gar() || !val.effekter) return; const n = x.n.filter(klar);
  if (!n.length) { const t = nu(); Promise.all(x.n.map(f => hamta(efil(f)))).then(L => { if (L.some(Boolean) && nu() - t < .15) spela(x, pan, hoppa); }); return; } // hinner filen fram direkt hörs den, annars nästa gång
  const r: Rost | null = begar({...x, n}, ctx.currentTime); if (!r) return; lager.get(efil(r.fil))!.anv = nu(); if (r.stopp && r.stopp.tysta) r.stopp.tysta();
  const g = volym(db(r.db), eBuss), k = ctx.createBufferSource(); k.buffer = klar(r.fil)!; k.playbackRate.value = r.rate; let in_: AudioNode = g; if (ctx.createStereoPanner) { in_ = ctx.createStereoPanner(); (in_ as StereoPannerNode).pan.value = Math.max(-1, Math.min(1, pan)) * .4; in_.connect(g); } k.connect(in_);
  r.tysta = () => { r.slut = ctx.currentTime; mot(g.gain, 0, .05); try { k.stop(ctx.currentTime + .12); } catch (e) {} }; roster.add(r); k.onended = () => { roster.delete(r); g.disconnect(); }; k.start(0, Math.min(hoppa, k.buffer!.duration * .8));
}
function om(sek: number, f: () => void) { if (sek <= 0) return f(); const id = setTimeout(trygg(() => { ko.delete(id); f(); }), sek * 1000); ko.add(id); }
const lista = (L: Ljudonskan[], pan?: number, hoppa?: number) => { for (const x of L) om(x.dt || 0, () => spela(x, pan, hoppa)); };
function tysta() { for (const id of ko) clearTimeout(id); ko.clear(); for (const r of roster) r.tysta!(); }
const hor = (namn: string, dt = 0) => { const k = V && V.KARTA[namn]; if (k && ctx) om(dt, () => spela({n:k[0], g:k[1], db:k[2]})); };
// alla knappar låter, utan att spelet behöver ropa. kS, bEnd och bRound har egna ljud
document.addEventListener('click', trygg((e: MouseEvent) => {
  const b = (e.target as Element).closest && (e.target as Element).closest<HTMLButtonElement>('button'); if (!b || b.disabled || /^(kS|bEnd|bRound|bHop)$/.test(b.id)) return; hor(b.dataset.b || b.dataset.r || b.id === 'kH' ? 'varva' : b.dataset.h ? 'valj' : b.dataset.f === 'rapport' ? 'rapport' : 'klick');
}), true);

// ---- det spelet ropar på
let fore: { S: Klientparti; tur: number; stader: Ruta[]; fynd: Ruta[]; kista?: boolean } | null = null; const mina = (S: Klientparti, jag: number) => S.cities.filter(c => c.owner === jag).map(c => c.i);
function tur(S: Klientparti, jag: number) {
  fore = {S, tur:S.turn, stader:mina(S, jag), fynd:S.sites.filter(x => !x.done && x.kind !== 'villain').map(x => x.i)}; hor('tur');
  if (ctx && val.musik && !val.av && S.turn > 7) for (const n of SLUTBIT) hamta(mfil(n)); // små filer som måste vara framme när partiet tar slut
}
function plan(S: Klientparti, jag: number, E?: Motor) {
  if (E) motor = E; harPlan = true; over = null; const a = S.armies.find(a => a.owner === jag && a.hero) || S.cities.find(c => c.owner === jag); if (a) platsKarta = mark(S, a.i); snart();
  const f = fore; fore = null; if (!f || f.S !== S || !ctx) return; const nya = mina(S, jag); let t = .2;
  for (const [namn, ja] of [['forlorad', f.stader.some(i => !nya.includes(i))], ['tagen', nya.some(i => !f.stader.includes(i))], ...['ruin', 'chest'].map(k => [k === 'ruin' ? 'ruin' : 'kista', !(k === 'chest' && f.kista) && S.sites.some(x => x.done && x.kind === k && f.fynd.includes(x.i) && S.armies.some(a => a.owner === jag && a.i === x.i))])] as [string, boolean][]) if (ja) { hor(namn, t); t += 1.3; }
  if (t < 1) hor('rapport', t);
}
function marsch({S, E:M, jag, armeer, steg, strider, syns, lugn}: { S: Klientparti; E?: Motor; jag: number; armeer: Arme[]; steg: Steg[]; strider: Visadstrid[]; syns: number[]; lugn?: boolean }) {
  if (M) motor = M;
  if (strider.length) { const b = strider.find(b => b.ao === jag || b.dp === jag) || strider[0]; platsStrid = mark(S, b.i); } if (!ctx || val.av) return;
  if (steg.some(q => syns[q.to] || armeer.some(a => a.id === q.a && a.owner === jag))) { hor('marsch', .3); if (!lugn) { hor('marsch', 1.5); mot(mSank.gain, db(-3), .4); setTimeout(trygg(() => { if (!runda) mot(mSank.gain, 1, 1); }), 2600); } }
  if (!strider.length) return; if (val.musik) { hamta(mfil('strid-lugn')); hamta(mfil('strid-full')); }
  if (val.effekter) { const E = motor || root.Engine, magi = strider.flatMap(b => [b.ao, b.dp].flatMap((p, z) => p >= 0 && b.hero[z] > 0 ? E.spellsOf(S.players[p].fac) : [])); V.behov(new Set(strider.flatMap(b => b.st.map(q => q.t))), new Set(magi)).forEach(n => hamta(efil(n))); }
}
function rundan(nr: number) { runda = nr; if (!ctx) return; const s = nr ? db(-4) : 1; mot(mSank.gain, s, .6); mot(bSank.gain, s, .6); if (bit && bit.vad === 'strid' && bit.lager[1]) mot(bit.lager[1].gain, nr ? 1 : 0, nr ? 1 : 2); if (nr) lista(V.val.runda(nr)); }
function slag(fart: number, vad: string, T?: Ljudfigur | null, x?: Ljudsak, U?: Ljudfigur | number | null) {
  if (!gar()) return; const v = V.val, pan = T ? T.x / 6 : 0;
  // ljuden spelas aldrig snabbare. topp: när det viktiga hörs i filen. syn: när det syns i bilden vid fart 1. Börjar längre in, eller väntar, så att de möts
  const mot_ = (L: Ljudonskan[], topp: number, syn: number) => { const d = syn / fart - topp; lista(d > 0 ? L.map(q => ({...q, dt:(q.dt || 0) + d})) : L, pan, Math.max(0, -d)); };
  if (vad === 'magi') mot_(v.magi(x as string), V.TRAFF[x as Magi] || 0, U as number); else if (vad === 'gar') lista(v.gar(T!.typ, x as number / fart), pan); else if (vad === 'lakt') mot_(v.lakt(x as boolean), x ? V.TRAFF.stold : V.TRAFF.ljus, U as number); else if (vad === 'moral') lista(v.moral());
  else if (vad === 'slar') { if ((x as Ljudslag).shot) mot_(v.skjuter(T!.typ), {cyklop:.19, prast:V.TRAFF.ljus, lich:V.TRAFF.stold}[T!.typ as string] || 0, U as number); else if (/drake/.test(T!.typ)) mot_(v.eld(T!.typ), .42, U as number); }
  else if (vad === 'traff') { const p = U ? (U as Ljudfigur).x / 6 : pan; lista(v.traff(T!.typ, x as Ljudslag), p); if ((x as Ljudslag).kill && U) lista(v.fall((U as Ljudfigur).typ, (x as Ljudslag).left! <= 0).map(q => ({...q, dt:q.dt / fart})), p); }
}
function slut(vann: unknown) { over = {vann}; fore = null; runda = 0; if (ctx) mot(mSank.gain, 1, .3); snart(); }

// ---- reglagen: en knapp på startskärmen, bland kartans verktyg och i striden, och en liten panel
const txt = (k: string): string => { const S = root.Sprak; if (S && S.finns(k)) return S.t(k); const L = root.LJUDTEXT; return L && L[k] || k; };
const knappar: HTMLElement[] = [], panel = document.createElement('section'); let oppnare: HTMLElement | null = null;
const BILD = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M3 9.500v5h4l5 4.500V5L7 9.500z" fill="currentColor"/><g class="pa"><path d="M15 9a4.500 4.500 0 0 1 0 6M17.700 6.300a8.300 8.300 0 0 1 0 11.400"/></g><g class="ur"><path d="M15.500 9.500l5 5M20.500 9.500l-5 5"/></g></svg>';
function visaVal() {
  for (const b of knappar) { b.classList.toggle('tyst', val.av); b.setAttribute('aria-label', txt(val.av ? 'ljud.tyst' : 'ljud.rubrik')); b.lastChild!.textContent = txt('ljud.rubrik'); }
  panel.setAttribute('aria-label', txt('ljud.rubrik')); panel.querySelectorAll<HTMLElement>('[data-lj]').forEach(e => { e.textContent = txt(e.dataset.lj!); }); panel.querySelector('.ljx')!.setAttribute('aria-label', txt('ljud.stang'));
  // as any: talet blir text i webbläsaren
  panel.querySelector('.ljav')!.setAttribute('aria-pressed', val.av); for (const i of panel.querySelectorAll('input')) { const p = val[i.name as 'musik']; i.value = p as any; i.setAttribute('aria-valuetext', p + ' %'); i.parentNode!.querySelector('output')!.textContent = p + ' %'; }
}
function spara() { try { localStorage.setItem(NYCKEL, JSON.stringify(val)); } catch (e) {} visaVal(); }
function andra() { // ett val är ändrat
  spara(); if (!val.av) las_upp(); if (!ctx) return; mot(ut.gain, val.av ? 0 : 1, .1); mot(mBuss.gain, styrka(val.musik), .1); mot(eBuss.gain, styrka(val.effekter), .1);
  if (val.av) { tysta(); setTimeout(() => { if (val.av) ctx.suspend().catch(() => {}); }, 300); } else { if (!val.musik) { lamna(); omgang++; tona(.3); bytt = null; } folj(); }
}
// när ingen av de andra knapparna syns (marsch, segerskärm, slutskärm) finns en egen i hörnet. På slutskärmen måste den ligga i skärmen, som håller kvar tangentbordet
let flyt: HTMLButtonElement | null = null;
function visaFlyt() { if (!flyt) return; const s = document.querySelector('.slutvy:not([hidden])'), dold = !s && !document.querySelector('.sv:not(.fler)') && ['start', 'btw', 'kVerk'].some(syns), v = s || document.body; if (flyt.parentNode !== v) { if (!panel.hidden) stang(); v.append(flyt); v.append(panel); flyt.inert = panel.inert = false; } if (flyt.hidden !== dold) { if (dold && oppnare === flyt) stang(); flyt.hidden = dold; } }
function placera() {
  const W = innerWidth, H = innerHeight, r = oppnare && oppnare.getBoundingClientRect(), w = panel.offsetWidth, h = panel.offsetHeight, k = r && r.width ? r : {left:W - 60, right:W - 12, top:12, bottom:56};
  panel.style.left = Math.max(8, Math.min(W - w - 8, k.right - w)) + 'px'; panel.style.top = Math.max(8, Math.min(H - h - 8, k.top > H / 2 ? k.top - h - 8 : k.bottom + 8)) + 'px';
}
function stang(ater?: boolean) { if (panel.hidden) return; panel.hidden = true; for (const b of knappar) b.setAttribute('aria-expanded', false); const b = oppnare; oppnare = null; if (ater && b) (b.offsetWidth ? b : $('bMer') || b).focus({preventScroll:true}); }
function vaxla(b: HTMLElement) { if (!panel.hidden) return stang(true); oppnare = b; panel.hidden = false; b.setAttribute('aria-expanded', true); visaVal(); placera(); requestAnimationFrame(trygg(placera)); panel.querySelector<HTMLElement>('.ljav')!.focus({preventScroll:true}); }
function bygg() {
  panel.id = 'ljudpanel'; panel.hidden = true; panel.setAttribute('role', 'dialog');
  panel.innerHTML = `<header><h2 data-lj="ljud.rubrik"></h2><button class="ljx">×</button></header><button class="ljav" data-lj="${'ljud.av'}"></button>${[['musik', 'ljud.musik'], ['effekter', 'ljud.effekter']].map(([k, t]) => `<label><span data-lj="${t}"></span><output></output><input type="range" name="${k}" min="0" max="100" step="5"></label>`).join('')}`; document.body.append(panel);
  panel.querySelector<HTMLElement>('.ljx')!.onclick = trygg(() => stang(true)); panel.querySelector<HTMLElement>('.ljav')!.onclick = trygg(() => { val.av = !val.av; andra(); });
  panel.querySelectorAll('input').forEach(i => { i.oninput = trygg(() => { val[i.name as 'musik'] = +i.value; andra(); }); i.onchange = () => { if (i.name === 'effekter') hor('valj'); }; });
  for (const h of ['keydown', 'keyup'] as const) panel.addEventListener(h, e => { if (e.key !== 'Escape') e.stopPropagation(); }); // pilar och Enter ska inte styra striden bakom
  addEventListener('keydown', trygg((e: KeyboardEvent) => { if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); e.stopImmediatePropagation(); stang(true); } }), true);
  addEventListener('pointerdown', trygg((e: PointerEvent) => { if (!panel.hidden && !panel.contains(e.target as Node) && !knappar.some(b => b.contains(e.target as Node))) stang(); }), true); addEventListener('resize', trygg(() => { if (!panel.hidden) placera(); }));
  for (const [plats, forst] of [[document.querySelector('#start nav')], [$('kVerk')], [$('bknapp'), true]] as [Element | null, boolean?][]) { if (!plats) continue; const b = document.createElement('button'); b.type = 'button'; b.className = 'ljk'; b.innerHTML = BILD + '<span></span>'; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', false); b.onclick = trygg(() => vaxla(b)); forst ? plats.prepend(b) : plats.append(b); knappar.push(b); }
  flyt = document.createElement('button'); flyt.type = 'button'; flyt.classList.add('ljk', 'ljf'); flyt.innerHTML = BILD + '<span class="dold"></span>'; flyt.setAttribute('aria-haspopup', 'dialog'); flyt.setAttribute('aria-expanded', false); flyt.onclick = trygg(() => vaxla(flyt!)); knappar.push(flyt); visaFlyt();
  const spana = new MutationObserver(trygg(visaFlyt)); for (const id of ['start', 'btw', 'kVerk']) if ($(id)) spana.observe($(id)!, {attributes:true, attributeFilter:['hidden']}); spana.observe(document.body, {childList:true});
  visaVal(); new MutationObserver(trygg(visaVal)).observe(document.documentElement, {attributes:true, attributeFilter:['lang']}); // språket byts på sidan
}
if (AC && V) trygg(bygg)();
root.Ljud = {hor:trygg(hor), tur:trygg(tur), plan:trygg(plan), marsch:trygg(marsch), runda:trygg(rundan), slag:trygg(slag), tysta:trygg(() => { if (ctx) tysta(); }), slut:trygg(slut), stang:trygg(() => stang()),
  // för prov
  get lage() { return {scen, tillstand:ctx && ctx.state, tid:ctx && ctx.currentTime, bit:bit && {vad:bit.vad, t:bit.t, fran:bit.fran, lager:bit.lager.map(g => g.gain.value), g:bit.g.gain.value}, sank:ctx && mSank.gain.value, vila:kart.vila, kartnr:kart.nr, bak:bak && bakVill, roster:roster.size, ko:ko.size, filer:[...lager].map(([f, x]) => f + (x.buf ? '' : x.fel ? '!' : '?')), val:{...val}, snal, telefon}; }, get ctx() { return ctx; }, get ut() { return ut; }};
})(window);
