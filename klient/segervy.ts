// Segervyn: utgången av spelarens egen strid. Motorn avgör allt, här läses bara vad som hände.
//   egen(b, jag)                              är striden en som jag själv ledde med en hjälte?
//   avsluta({S, E, strider, egna, jag})       kör E.finishBattle för alla strider, i samma ordning som förut, och ger en rapport för var och en av de egna
//   visa(rapport, {pic})                      visar skärmen, löftet är klart när spelaren går vidare
//   Segervy.miljo = ({i}) => 'sno'            sätts av klienten: miljön på en ruta, eller '' för ängen. Samma svar som slagfältet får
// Rapporten är ren data (JSON) om det jag själv får veta: truppernas antal på fältet, mina egna hjältar och mina egna rader ur loggen.
// En server kan göra rapporten och skicka den som den är. Fiendens mana, dolda föremål och erfarenhet finns aldrig med.
/** n0 före striden. over: gick över till den andre. bort: flydde. ater: fallna som återvände */
interface Segertrupp { t: string; n0: number; foll: number; kvar: number; over: number; bort: number; ater?: number }
/** Utgången av en strid, samma form från servern (delat/segerrapport.ts) som från avsluta. Fälten med frågetecken är mellanled som bara avsluta använder */
interface Segerrapport extends Omit<Seger, 'hjaltar' | 'trupper' | 'rader' | 'fangar' | 'foremal' | 'nya' | 'stad' | 'beloning' | 'bit' | 'part' | 'plats' | 'sista' | 'z' | 'moral'> {
  z: number; moral: number; plats: string | Ordpost;
  part: { jag: boolean; rike: number; hjalte: string | null; skurk: string | null; odjur: string | null }[];
  trupper: Segertrupp[][];
  hjaltar: { namn: string; rike: number; xp: number; niva: number; ode: 'fange' | 'besegrad' | null; turer: number; losen: number; id?: number; lvl?: number }[];
  fangar: { namn: string; rike: number; losen: number; turer: number }[];
  foremal: { id: string; namn: string; verkan?: Ordpost; fran?: string | null; odjur?: Ordpost | null; till?: Ordpost }[];
  nya: { t: string; n: number; hur: 'over' | 'reser' }[]; rader: Rapportrad[];
  stad: { tog: boolean; namn: string; rike: number } | null; beloning: { vem: Ordpost; g: number; odjur?: 1 } | null; bit: { n: number; av: number } | null;
  sista?: boolean; arm?: number[]; agare?: number;
}
interface Avslutade { S: Klientparti; E: Motor; strider: Strid[]; egna: Strid[]; jag: number }
/** pic ritar en trupp i en duk. yttre får en funktion som stänger skärmen utifrån */
interface Segerval { pic?(c: HTMLCanvasElement, t: string, farg: string): void; yttre?(stang: () => void): void; lugn?: boolean }
declare var Segervy: {
  egen(b: Visadstrid, jag: number): boolean;
  avsluta(o: Avslutade): Segerrapport[];
  visa(r: Segerrapport, val?: Segerval): Promise<void>;
  /** sätts av index.html: miljön på en ruta, eller '' */
  miljo?(o: { i: Ruta }): string;
};
/** Det som segervyn använder av stridsvyn, tills stridsvy.js är flyttad */
interface StridsvyFigurer {
  klar?: unknown; pos(x: number, y: number): number[];
  figur(t: string, farg: string, mot?: string): { a: Bild; m: Arkmatt; skala: number; hojd: number; svav: number; fall: number; jubel: number; stor?: unknown; tung?: unknown };
}
((root: typeof globalThis) => {
'use strict';
const txt = root.Sprak.t, FARG = ['#e0423a', '#3a8bf0', '#a066e6', '#19b39c'], LJUS = ['#ff9187', '#8fc0ff', '#cfa8ff', '#6fe0cd'], NEU = '#b8ad9c', NEUL = '#e0d6c8';
const farg = (r: number) => r < 0 ? NEU : FARG[r], ljus = (r: number) => r < 0 ? NEUL : LJUS[r];
const egen = (b: Visadstrid, jag: number) => { const z = b.ao === jag ? 0 : b.dp === jag ? 1 : -1; return z >= 0 && b.hero[z as 0] > 0 && [0, 1].every(s => b.st.some(q => q.side === s)); };

// ---- rapporten
function fore(S: Klientparti, E: Motor, b: Strid, jag: number): Segerrapport {
  const z = b.ao === jag ? 0 : 1, mina = (z ? b.defIds : b.attIds).map(id => S.armies.find(a => a.id === id)).filter(Boolean) as Arme[], rike = (p: number) => p < 0 ? -1 : S.players[p].fac;
  const part = (s: number) => { const p = s ? b.dp : b.ao; return {jag:p === jag, rike:rike(p), hjalte:b.hn[s] || null, skurk:s && b.vill ? b.vill : null, odjur:s && b.odjur ? b.odjur : null}; };
  return {z, utfall:b.done === 'T' ? (z ? 'holl' : 'retratt') : (b.done === 'D') === !!z ? 'seger' : 'nederlag', done:b.done!, moral:b.broke == null ? -1 : b.broke, rundor:E.ROUNDS, plats:b.where, ruta:b.i, part:[part(0), part(1)],
    trupper:[0, 1].map(s => b.st.filter(q => q.side === s).map(q => ({t:q.t, n0:q.n0, foll:q.n0 - q.n, kvar:q.n, over:0, bort:0}))),
    hjaltar:mina.filter(a => a.hero).map(a => { const h = E.hero(S, a.hero)!; return {id:h.id, namn:h.name, lvl:h.lvl, xp:h.xp}; }) as Segerrapport['hjaltar'], arm:mina.map(a => a.id), agare:((c: Stad | undefined) => c ? rike(c.owner) : -1)(E.cityAt(S, b.i))} as unknown as Segerrapport;
}
function efter(r: Segerrapport, S: Klientparti, E: Motor, jag: number, logg: Rapportrad[]) {
  const mina = r.trupper[r.z], dess = r.trupper[1 - r.z], vann = r.utfall === 'seger';
  r.fangar = []; r.foremal = []; r.nya = []; r.rader = []; r.stad = null; r.beloning = null; r.bit = null;
  const fid = (x: Ordpost) => x.k.slice(8); // foremal.<id>
  for (const l of logg) { const d = l.d || {};
    if (/^h\.(seger|nederlag|avvarjt|forlorad|holl|fangad|besegrad)$/.test(l.k)) continue;
    if (l.k.startsWith('h.moral.')) { for (const u of d.over || []) { const t = u.k.split('.')[1], rad = (r.moral === r.z ? mina : dess).find(q => q.t === t); if (rad) rad.over += u.d.n; if (r.moral !== r.z) { const ny = r.nya.find(q => q.t === t && q.hur === 'over'); if (ny) ny.n += u.d.n; else r.nya.push({t, n:u.d.n, hur:'over'}); } } continue; }
    if (l.k === 'h.skelett') r.nya.push({t:'skelett', n:d.n, hur:'reser'});
    else if (l.k === 'h.fange') { const p = S.players.findIndex((q, k) => k !== jag && q.heroes.some(h => h.name === d.namn && h.by === jag)), h = p >= 0 && S.players[p].heroes.find(h => h.name === d.namn); if (h) r.fangar.push({namn:h.name, rike:S.players[p].fac, losen:E.ransom(h), turer:h.back - 1}); else r.rader.push(l); }
    else if (l.k === 'h.stad.tog' || l.k === 'h.stad.fallit') r.stad = {tog:l.k === 'h.stad.tog', namn:d.stad, rike:l.k === 'h.stad.tog' ? r.agare! : r.part[1 - r.z].rike};
    else if (l.k === 'h.foremal' || l.k === 'h.foremal.byte' || l.k === 'h.odjur') { r.foremal.push({id:fid(d.foremal), verkan:d.verkan, namn:d.namn, fran:d.fran || null, odjur:d.odjur || null}); if (l.k === 'h.odjur') r.beloning = {vem:d.odjur, g:d.g, odjur:1}; }
    else if (l.k === 'h.foremal.forlorat') r.foremal.push({id:fid(d.foremal), namn:d.namn, till:d.vem});
    else if (l.k === 'h.beloning') r.beloning = {vem:d.skurk, g:d.g};
    else if (l.k === 'h.bit') r.bit = {n:d.n, av:d.av};
    else if (l.k !== 'h.niva') r.rader.push(l);
  }
  // när moralen brast flydde de som inte gick över
  if (r.moral >= 0) for (const q of r.trupper[r.moral]) { q.bort = q.kvar - q.over; q.kvar = 0; }
  // fallna som återvände (föremål): skillnaden mot vad härarna har nu. Bara den egna sidan
  if (vann) for (const q of mina) { const nu = r.arm!.reduce((s, id) => { const a = S.armies.find(a => a.id === id), u = a && a.units.find(u => u.t === q.t); return s + (u ? u.n : 0); }, 0), ny = r.nya.reduce((s, u) => s + (u.t === q.t ? u.n : 0), 0), ater = nu - ny - q.kvar; if (ater > 0 && ater <= q.foll) q.ater = ater; }
  r.hjaltar = r.hjaltar.map(f => { const h = E.hero(S, f.id!)!; return {namn:f.namn, rike:S.players[jag].fac, xp:h.xp - f.xp, niva:h.lvl > f.lvl! ? h.lvl : 0, ode:!h.back ? null : h.by != null ? 'fange' : 'besegrad', turer:h.back - 1, losen:h.by != null ? E.ransom(h) : 0}; });
  delete r.arm; delete r.agare; return r;
}
function avsluta({S, E, strider, egna, jag}: Avslutade): Segerrapport[] {
  const ut: Segerrapport[] = [];
  for (const b of strider) { let r: Segerrapport | null = null; try { r = egna.includes(b) && egen(b, jag) ? fore(S, E, b, jag) : null; } catch (e) { console.warn('Segervyn hoppas över.', (e as Error).message); }
    const n = S.log.length; E.finishBattle(S, b); if (r) try { ut.push(efter(r, S, E, jag, S.log.slice(n).filter(l => l.p === jag))); } catch (e) { console.warn('Segervyn hoppas över.', (e as Error).message); } }
  // tar partiet slut den här turen finns ingen mer planering: då nämns varken lösen eller återkomst
  const sista = S.turn >= E.MAXT || S.players.some((_, p) => S.cities.filter(c => c.owner === p).length >= E.goal(S)); for (const r of ut) r.sista = sista;
  return ut;
}

// ---- scenen: samma mark, mått och figurer som i striden, men utan rutnät. Anfallaren till vänster, precis som på slagfältet
const BILD = {x:-400, y:-140, w:2400, h:1200}, hamtad: { [u: string]: Promise<HTMLImageElement> } = {}; // målningens plats i stridens mått 1600 x 900
const hamta = (u: string) => hamtad[u] = hamtad[u] || new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { delete hamtad[u]; x(new Error('Bilden saknas: ' + u)); }; i.src = u; });
// platser: andel av halva bredden ut från mitten, och djup i meter
/** låga djur ligger på rygg när de är döda. Vridna som de andra ser de ut att stå på svansen */ const LAGA = /^(fjallhund|ormyngel|blekkryp)$/;
const HJALTE = [.47, 3.5], STAR = [[.17, 2.5], [.76, 2.7], [.30, 5.3], [.93, 4.2], [.03, 3.7], [.62, 5.6], [.60, 1.55], [.88, 1.5]], LIK = [[.20, 1.9], [.50, 1.5], [.86, 1.8], [.10, 3.4], [.30, 4.9], [.92, 3.9], [.66, 5.2]];
function urval(V: StridsvyFigurer, L: Segertrupp[], max: number, falt: 'foll' | 'kvar') { // vilka figurer som visas: alla truppslag först, sedan fler av de talrika
  const Q = L.filter(q => q[falt] > 0).map(q => ({t:q.t, n:q[falt], f:V.figur(q.t, NEU), k:0})), ut: string[] = [];
  for (let v = 0; v < 3; v++) for (const q of Q) if (ut.length < max && q.n > v * 2 && (!q.f.stor || v < 1)) ut.push(q.t);
  return ut;
}
// miljöernas mark (arbete/segermiljo). Tonen läggs över marken: vid seger, vid nederlag och annars. Talet är hur mycket ljus himmel och dimma dämpas bakom rubriken. Ängens toner är de som gällde förut
const TON: { [miljo: string]: [seger: string, nederlag: string, annars: string, dampa?: number] } = {bergspass:['#d6cab2', '#7e88a4', '#a2a4a8', .26], flodvad:['#d8ccb0', '#7e8aa2', '#a2a6a6', .24], hed:['#dccab4', '#8086a2', '#a49ea4', .30], brandby:['#d4c0b0', '#8286a0', '#a09a9c', .16], grotta:['#dcd0bc', '#8890a8', '#a8a8ae', .16], aska:['#d2c0b4', '#8288a2', '#a09a9e', .10], slagfalt:['#d8c4a8', '#8086a0', '#a29c9e', .20], ruinstad:['#d6cab0', '#7e88a2', '#a2a2a6', .30], kust:['#d8cab0', '#7e8aa4', '#a2a4a8', .20], '':['#d8bfa2', '#7c84a4', '#9c98a4'], oken:['#d8bfa2', '#8a88a2', '#a29a9e', .16], trask:['#e4d0ae', '#7c84a4', '#b6b4bc', .42], tat:['#dcc8a8', '#8a92aa', '#a8a4aa'], sno:['#dccfc8', '#868aa2', '#a6a2a6']};
function miljon(r: Segerrapport) { try { const n = root.Segervy.miljo && r.ruta >= 0 ? root.Segervy.miljo({i:r.ruta}) : ''; return n && TON[n] ? n : ''; } catch (e) { console.warn('Segervyns miljö hoppas över.', (e as Error).message); return ''; } }
function scen(c: HTMLCanvasElement, r: Segerrapport, lugn: boolean) {
  let mil = miljon(r);
  const V = root.Stridsvy, HJ = root.Stridshjalte, g = c.getContext('2d')!; let H: Hjaltevy = null!, falt: HTMLImageElement | null = null, bak: HTMLCanvasElement[] = null!, k = 1, x0 = 0, y0 = 0, u = 6, igang = true, ram = 0, sist = 0;
  const vinnare = r.done === 'A' ? 0 : r.done === 'D' ? 1 : -1, F = r.part.map(p => farg(p.rike)), pr = (z: number) => (z ? -1 : 1);
  if (HJ) H = HJ.vy({b:{done:r.done}, lista:r.part.map(p => { const id = p.rike >= 0 && p.hjalte && HJ.finns(p.hjalte, p.rike); return id ? {id, rike:p.rike} : null; }), pos:V.pos, farg:z => [F[z], MORK[r.part[z].rike] || '#5a5248'], lugn:false, ritaom:() => rita()});
  const fangen = vinnare >= 0 && (r.part[1 - vinnare].jag ? r.hjaltar.some(h => h.ode === 'fange') : r.fangar.length > 0);
  function matt() {
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(2, root.devicePixelRatio || 1); if (!w || !h) return false; c.width = Math.round(w * d); c.height = Math.round(h * d);
    const st = getComputedStyle(c), topp = parseFloat(st.getPropertyValue('--topp')) || 0, fot = parseFloat(st.getPropertyValue('--fot')) || h, vx = parseFloat(st.getPropertyValue('--vx')) || 0, vw = parseFloat(st.getPropertyValue('--vw')) || w;
    // rutan där figurerna ska stå: från topp till fot, i CSS-px. Marken fyller hela duken
    k = Math.max(Math.min(1.2, (fot - topp) / 335, vw / 570), w / BILD.w, .3); x0 = 831 - (vx + vw / 2) / k; y0 = Math.max(BILD.y, 548 - fot / k); x0 = Math.max(BILD.x, x0); if (vw === w) x0 = Math.min(BILD.x + BILD.w - w / k, x0);
    u = Math.max(3, Math.min(8.2, vw / k / 142)); return true;
  }
  const skarp = (q: Rita) => { const d = c.width / c.clientWidth * k; q.setTransform(d, 0, 0, d, -x0 * d, -y0 * d); q.imageSmoothingQuality = 'high'; };
  const plats = (z: number, s: number[]): [number, number] => [s[0] * u * -pr(z), s[1]];
  // Safari saknar filter på duken: där mörkas figuren för sig, med samma ljusstyrka
  function morkad(a: Bild, sx: number, sv: number, w: number, h: number) { const e = document.createElement('canvas'), g = e.getContext('2d')!; e.width = w; e.height = h; g.drawImage(a, sx, sv, w, h, 0, 0, w, h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(0, 0, w, h); return e; }
  function fig(q: Rita, t: string, z: number, x: number, y: number, dir: number, lage: string) {
    const f = V.figur(t, F[z], F[1 - z]), m = f.m, lik = lage === 'fall', [X, Y, p] = V.pos(lik && f.fall < 0 ? x + dir * f.hojd * f.skala * .45 : x, y), kk = f.skala * p / m.ppu, nr = lik ? Math.max(0, f.fall) : lage === 'jubel' ? f.jubel : 0; let ro = 0, sy = 1, h = lik ? 0 : f.svav, ned = 0;
    if (lik && f.fall < 0) { if (LAGA.test(t)) { ro = .12; sy = -.7; ned = -.62 * f.skala * m.ay / m.ppu; } else { ro = -(f.svav ? .5 : f.tung ? 1.25 : 1.42); sy = .78; ned = .12; } }
    q.save(); const R = p * f.skala * (f.stor ? 1.15 : .62), sg = q.createRadialGradient(0, 0, 0, 0, 0, R); sg.addColorStop(0, 'rgba(18,12,10,.62)'); sg.addColorStop(1, 'rgba(18,12,10,0)'); if (!lik || t !== 'gast') { q.save(); q.translate(X, Y); q.scale(lik ? 1.5 : 1, .3); q.fillStyle = sg; q.fillRect(-R, -R, R * 2, R * 2); q.restore(); }
    q.translate(X, Y + ned * p - h * p); q.scale(dir * m.vand, sy); if (ro) q.rotate(ro * m.vand); const sx = nr % m.C * m.w, sv = (nr / m.C | 0) * m.h; if (lik && 'filter' in q) q.filter = 'brightness(.66) saturate(.75)'; const mork = lik && !('filter' in q) && morkad(f.a, sx, sv, m.w, m.h); q.drawImage(mork || f.a, mork ? 0 : sx, mork ? 0 : sv, m.w, m.h, -m.ax * kk, -m.ay * kk, m.w * kk, m.h * kk); q.restore();
  }
  // allt som står still målas en gång. Hjältarna läggs i djupordning bland trupperna, så duken delas vid deras djup
  function grund() {
    bak = [document.createElement('canvas'), document.createElement('canvas')]; for (const b of bak) { b.width = c.width; b.height = c.height; } const q = bak[0].getContext('2d')!; skarp(q); q.drawImage(falt!, BILD.x, BILD.y, BILD.w, BILD.h); q.save(); q.translate(2 * (BILD.x + BILD.w) - 1, 0); q.scale(-1, 1); q.drawImage(falt!, BILD.x, BILD.y, BILD.w, BILD.h); q.restore(); // speglad fortsättning till höger, bakom panelerna på liggande telefon
    { const n = BILD.y + BILD.h, t = q.createLinearGradient(0, n - 320, 0, n); t.addColorStop(0, 'rgba(24,14,12,0)'); t.addColorStop(1, '#180e0c'); q.fillStyle = t; q.fillRect(BILD.x, n - 320, BILD.w * 2, 9000); } // under panelerna räcker inte målningen alltid till
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = TON[mil][r.utfall === 'seger' ? 0 : r.utfall === 'nederlag' ? 1 : 2]; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = 'source-over';
    if (TON[mil][3]) { const n = (parseFloat(getComputedStyle(c).getPropertyValue('--topp')) || 0) * c.height / c.clientHeight, t = q.createLinearGradient(0, 0, 0, n * 1.7), f = (a: number) => `rgba(20,14,16,${a})`; t.addColorStop(0, f(TON[mil][3]!)); t.addColorStop(.6, f(TON[mil][3]!)); t.addColorStop(1, f(0)); q.fillStyle = t; q.fillRect(0, 0, c.width, n * 1.7); }
    const smal = u < 5.4, M = smal ? 4 : 7, A: { y: number; f(n: Rita): void }[] = [];
    for (const z of [0, 1]) { const T = r.trupper[z], vann = z === vinnare, hj = !!H.S[z], dir = pr(z);
      const lik = urval(V, T, vann ? 2 : vinnare < 0 ? 3 : smal ? 4 : 6, 'foll'), st = vinnare < 0 || vann ? urval(V, T, vinnare < 0 ? M - 2 : M, 'kvar') : [];
      lik.forEach((t, i) => { const [x, y] = plats(z, LIK[vann ? i * 2 : i]); A.push({y:y + .01 * i, f:n => fig(n, t, z, x, y, i % 3 === 1 ? -dir : dir, 'fall')}); });
      const S = hj ? STAR : [[HJALTE[0], 2.9], ...STAR]; let vakt = vann && fangen && st.length > 2 ? 1 : 0;
      st.forEach((t, i) => { const v = vakt && i === st.length - 1; const [x, y] = v ? plats(1 - z, [.76, 2.9]) : plats(z, S[i]); A.push({y, f:n => fig(n, t, z, x, y, v ? pr(1 - z) : dir, vann && !v && i % 2 === 0 ? 'jubel' : 'sta')}); }); }
    A.sort((a, b) => b.y - a.y); const gr = HJALTE[1]; for (const a of A) { const n = bak[a.y >= gr ? 0 : 1].getContext('2d')!; skarp(n); a.f(n); }
  }
  function hjalte(t: number) {
    H.plats = [0, 1].map(z => { if (!H.S[z]) return null; const flyr = z !== vinnare && (vinnare >= 0 ? !fangen : z === 0), [x, y] = plats(z, flyr ? [.66, 4.4] : HJALTE), [X, Y, p] = V.pos(x, y), q = p * .80, s = H.S[z]!;
      if (vinnare < 0) s.lage = z ? 'vila' : 'nederlag'; else s.lage = z === vinnare ? 'seger' : 'nederlag'; s.t = s.lage === 'nederlag' && !flyr ? 0 : 9; return {z, X, Y, p, q, fy:Y, y}; }) as Hjalteplats[];
    skarp(g); for (const z of [0, 1]) if (H.plats![z]) H.rita(g, z, t);
  }
  function rita(nu = performance.now()) {
    if (!falt || !igang || !c.isConnected) return; if (!bak) { if (!matt()) return; grund(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bak[0], 0, 0); hjalte(lugn ? .6 : nu / 1000); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bak[1], 0, 0);
    if (r.utfall === 'nederlag') { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#c3c6da'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
  }
  const slinga = (n: number) => { if (!igang) return; if (n - sist > 32) { sist = n; rita(n); } ram = requestAnimationFrame(slinga); };
  (mil ? Promise.race([hamta(`segervy/falt-${mil}.webp`), new Promise<never>((_, x) => setTimeout(() => x(new Error('Bilden dröjer: segervy/falt-' + mil + '.webp')), 5000))]).catch(e => { console.warn(e.message); mil = ''; return hamta('segervy/falt.webp'); }) : hamta('segervy/falt.webp')).then(a => { falt = a; rita(); if (!lugn && H.S.some(Boolean)) ram = requestAnimationFrame(slinga); c.classList.add('klar'); }).catch(e => console.warn(e.message));
  const obs = new ResizeObserver(() => { bak = null!; rita(); }); obs.observe(c);
  return () => { igang = false; obs.disconnect(); cancelAnimationFrame(ram); };
}
const MORK = ['#a3222a', '#1f58ad', '#6b39a8', '#0c7768'];

// tecknen för guld och kartbit, i en ruta från -32 till 32: platta färger, mörk kontur
const TECKEN: { [tecken: string]: (g: Rita, yta: (bana: (q: Rita) => void, f: string) => void) => void } = {
  guld(g, yta) { for (const [x, y] of [[-12, 17], [11, 18], [-1, 8], [-11, -2], [10, -3], [0, -13]]) { yta(q => q.ellipse(x, y + 3, 14, 7.5, 0, 0, 7), '#8a5a1c'); yta(q => q.ellipse(x, y, 14, 7.5, 0, 0, 7), '#d9a63f'); g.beginPath(); g.ellipse(x - 1.5, y - 1, 8.5, 3.8, 0, 0, 7); g.fillStyle = '#f0cd74'; g.fill(); } },
  karta(g, yta) { const form = (P: Punkt[]) => (q: Rita) => { P.forEach(p => q.lineTo(...p)); q.closePath(); }; yta(form([[-25, -20], [-8, -25], [3, -20], [24, -23], [21, -7], [26, 4], [20, 12], [23, 22], [2, 20], [-9, 25], [-24, 20], [-20, 6], [-26, -5]]), '#cbb58a'); g.fillStyle = '#a98f62'; g.beginPath(); form([[3, -20], [24, -23], [21, -7], [26, 4], [20, 12], [23, 22], [2, 20], [6, 2]])(g); g.fill();
    g.strokeStyle = '#4a3320'; g.lineWidth = 2.6; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(-18, 13); g.quadraticCurveTo(-13, -6, -2, 0); g.quadraticCurveTo(4, 3, 7, -3); g.stroke(); g.setLineDash([]); g.strokeStyle = '#a3222a'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(7, -14); g.lineTo(17, -4); g.moveTo(17, -14); g.lineTo(7, -4); g.stroke(); }};
function tecken(c: HTMLCanvasElement) { const d = Math.min(3, root.devicePixelRatio || 1), n = c.width = c.height = Math.round((c.clientWidth || 52) * d), g = c.getContext('2d')!; g.scale(n / 72, n / 72); g.translate(36, 36); g.lineJoin = g.lineCap = 'round'; TECKEN[c.dataset.tk!](g, (bana, f) => { g.beginPath(); bana(g); g.fillStyle = f; g.fill(); g.lineWidth = 2.8; g.strokeStyle = '#17100f'; g.stroke(); }); }

// ---- texterna
const vem = (r: Segerrapport, z: number) => { const p = r.part[z]; return p.jag ? p.hjalte || txt('vem.stadsvakt') : p.odjur ? txt(`odjur.${p.odjur}`) : p.skurk ? txt(`skurk.${p.skurk}`) : p.rike < 0 ? txt('vem.neutralt') : txt(`furste.${p.rike}`) + (p.hjalte ? ', ' + p.hjalte : ''); };
const orsak = (r: Segerrapport) => r.moral >= 0 ? txt('orsak.moral', {vem:vem(r, r.moral)}) : r.done === 'T' ? r.trupper.some(t => t.some(q => q.kvar > 0)) ? txt('orsak.tid', {n:r.rundor}) : txt('orsak.bada') : txt('orsak.slut', {vem:vem(r, r.done === 'A' ? 1 : 0)});
const kort = (bild: string, rub: string, text: string, kl = '') => `<li class="${kl}">${bild}<div><b>${rub}</b>${text ? `<small>${text}</small>` : ''}</div></li>`;
const port = (namn: string, rike: number, ruta: number, kl = '') => `<span class="sv-p ${kl}" style="--k:${farg(rike)}"><canvas data-por="${namn}" data-rike="${rike}" data-ruta="${ruta}"></canvas></span>`;
function tabell(r: Segerrapport, z: number) {
  const mitt = z === r.z, nya = mitt ? r.nya : [];
  const not = (q: Segertrupp) => { const o: string[] = []; if (q.over) o.push(txt(mitt ? 'segervy.over.bort' : 'segervy.over.hit', {n:q.over})); if (q.bort) o.push(txt('segervy.deserterade', {n:q.bort})); if (q.ater) o.push(txt('segervy.ater', {n:q.ater})); return o.length ? `<small>${o.join('<br>')}</small>` : ''; };
  return `<section class="g sv-t${Math.max(r.trupper[r.z].length + r.nya.length, r.trupper[1 - r.z].length) > 6 ? ' tat' : ''}" style="--k:${farg(r.part[z].rike)}"><table><thead><tr><th colspan="2" scope="col">${txt(mitt ? 'segervy.dina' : 'segervy.fiendens')}</th><th scope="col">${txt('segervy.foll')}</th><th scope="col">${txt('segervy.kvar')}</th></tr></thead><tbody>${r.trupper[z].map(q => { const kvar = q.kvar + (q.ater || 0); return `<tr class="${kvar ? '' : 'slut'}"><td><canvas data-tr="${q.t}" data-z="${z}"></canvas></td><th scope="row">${txt(`trupp.${q.t}`)}${not(q)}</th><td class="${q.foll ? 'f' : 'n'}">${q.foll}</td><td><b>${kvar}</b></td></tr>`; }).join('')}${nya.map(u => `<tr class="ny"><td><canvas data-tr="${u.t}" data-z="${z}"></canvas></td><th scope="row">${txt(`trupp.${u.t}`)}<small>${txt(u.hur === 'over' ? 'segervy.ny.over' : 'segervy.ny.reser')}</small></th><td></td><td><b>+${u.n}</b></td></tr>`).join('')}</tbody></table></section>`;
}
function handelser(r: Segerrapport) {
  const L: string[] = [], ord = (x: Ordpost) => txt(x.k, x.d), sen = (...a: [string, Textdata?]) => r.sista ? '' : txt(...a);
  for (const h of r.hjaltar) if (h.ode === 'fange') L.push(kort(port(h.namn, h.rike, 3, 'galler'), txt('segervy.fange.egen', {namn:h.namn}), sen('segervy.fange.egen.hur', {namn:h.namn, g:h.losen, n:h.turer}), 'illa')); else if (h.ode) L.push(kort(port(h.namn, h.rike, 3), txt('segervy.flydde', {namn:h.namn}), sen('segervy.flydde.hur', {n:h.turer}), 'illa'));
  for (const f of r.fangar) L.push(kort(port(f.namn, f.rike, 3, 'galler'), txt('segervy.fange.din', {namn:f.namn}), sen('segervy.fange.din.hur', {vem:txt(`furste.${f.rike}`), namn:f.namn, g:f.losen, n:f.turer}), 'bra'));
  if (r.stad) { const rike = r.part[r.stad.tog ? r.z : 1 - r.z].rike; L.push(kort(rike < 0 ? '<span class="sv-p"></span>' : `<span class="sv-p fana" style="--k:${farg(rike)}"><img src="img/slut/liten/h${rike}.webp" alt=""></span>`, txt(r.stad.tog ? 'segervy.stad.tog' : 'segervy.stad.fallit', {stad:r.stad.namn}), r.stad.rike < 0 ? '' : txt(r.stad.tog ? 'segervy.stad.tog.hur' : 'segervy.stad.fallit.hur', {vem:txt(`furste.${r.stad.rike}`)}), r.stad.tog ? 'bra' : 'illa')); }
  for (const f of r.foremal) { const x = root.Engine.foremalText(f.id as Foremalsnamn), till = f.till; L.push(kort(`<span class="sv-p"><canvas data-sy="${f.id}"></canvas></span>`, ord(x.namn), `${till ? txt('segervy.foremal.till', {vem:ord(till), namn:f.namn}) : f.fran ? txt('segervy.foremal.fran', {namn:f.namn, fran:f.fran}) : txt('segervy.foremal.fann', {namn:f.namn})} ${ord(x.verkan)}.`, till ? 'illa' : 'bra')); }
  if (r.beloning) L.push(kort('<span class="sv-p"><canvas data-tk="guld"></canvas></span>', txt('guld.antal', {g:r.beloning.g}), txt('segervy.beloning', {vem:ord(r.beloning.vem)}), 'bra'));
  if (r.bit) L.push(kort('<span class="sv-p"><canvas data-tk="karta"></canvas></span>', txt('segervy.bit'), txt('segervy.bit.hur', {n:r.bit.n, av:r.bit.av}), 'bra'));
  for (const h of r.hjaltar) if (!h.ode && (h.xp || h.niva)) L.push(kort(port(h.namn, h.rike, h.niva ? 4 : 0), `<span data-fk="xp" data-namn="${h.namn}">${h.namn}: ${txt('segervy.xp', {n:h.xp})}</span>`, h.niva ? txt('h.niva', {namn:h.namn, n:h.niva}) : '', h.niva ? 'bra' : ''));
  for (const l of r.rader) L.push(kort('', root.Sprak.rad(l), ''));
  return L;
}

// ---- skärmen
function visa(r: Segerrapport, {pic, yttre, lugn = matchMedia('(prefers-reduced-motion:reduce)').matches}: Segerval = {}) {
  return new Promise<void>(klar => {
    const d = document.createElement('div'), app = document.getElementById('app'), oppnad = performance.now(), K = handelser(r); let stopp: (() => void) | null = null, slut = false;
    d.className = `sv ${r.utfall}${lugn ? ' lugn' : ''}`; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'svH'); d.setAttribute('aria-describedby', 'svO');
    const plats = typeof r.plats === 'string' ? r.plats : txt(r.plats.k, r.plats.d), namn = (z: number) => `<span style="color:${ljus(r.part[z].rike)}">${vem(r, z)}</span>`;
    d.innerHTML = `<canvas class="sv-s" aria-hidden="true"></canvas><header><h2 id="svH">${r.done === 'T' && !r.trupper.some(t => t.some(q => q.kvar > 0)) ? txt('utfall.bada') : txt(`utfall.${r.utfall}`)}</h2><p>${namn(0)} <i>${txt('strid.mot')}</i> ${namn(1)} <i>· ${plats}</i></p><p id="svO"${r.moral >= 0 ? ` data-fk="brast" data-moral="${r.part[r.moral].rike === 2 ? 2 : 0}${+root.Engine.blandad(r.trupper[r.moral] as unknown as Trupp[])}"` : ''}>${orsak(r)}</p>${r.utfall === 'nederlag' && root.Nyborjare ? root.Nyborjare.forlust(r.ruta, r, 'p') : ''}</header><div class="sv-b">${tabell(r, 0)}${K.length ? `<ul class="g sv-h">${K.join('')}</ul>` : ''}${tabell(r, 1)}</div><footer><button class="go">${txt('knapp.fortsatt')}</button></footer>`;
    if (!K.length) d.classList.add('utan'); if (r.z) d.classList.add('hoger'); document.body.append(d); if (app) app.inert = true;
    d.querySelectorAll<HTMLCanvasElement>('[data-tr]').forEach(c => { if (pic) pic(c, c.dataset.tr!, farg(r.part[+c.dataset.z!].rike)); });
    d.querySelectorAll<HTMLCanvasElement>('[data-por]').forEach(c => { const id = root.Stridshjalte && Stridshjalte.finns(c.dataset.por, +c.dataset.rike!); if (id) portratt(c, id, +c.dataset.ruta!); });
    if (root.Foremalvy) Foremalvy.mala(d);
    d.querySelectorAll<HTMLCanvasElement>('[data-tk]').forEach(tecken);
    // as any: talen blir text i webbläsaren
    const mat = () => { const c = d.firstChild as HTMLCanvasElement, H = d.querySelector('header')!.getBoundingClientRect(), B = d.querySelector('.sv-b')!.getBoundingClientRect(), hog = Math.min(...[...d.querySelectorAll('.sv-b>*')].map(e => e.getBoundingClientRect().top)), bred = B.left > d.clientWidth * .3, s = c.style; s.setProperty('--topp', bred ? H.bottom : H.bottom - 6 as any); s.setProperty('--fot', bred ? d.clientHeight - 12 : hog + 2 as any); s.setProperty('--vw', (bred ? B.left : d.clientWidth) as any); };
    const B = d.querySelector('.sv-b')!, mer = () => d.classList.toggle('rull', [B, d].some(e => e.scrollHeight - e.clientHeight - e.scrollTop > 6)); for (const e of [B, d]) e.addEventListener('scroll', mer, {passive:true});
    const obs = new ResizeObserver(() => { mat(); mer(); }); mat(); mer(); obs.observe(d); const rita = () => { try { stopp = scen(d.firstChild as HTMLCanvasElement, r, lugn); } catch (e) { console.warn('Scenen gick inte att rita.', (e as Error).message); } }, slag = r.trupper.flat().map(q => q.t);
    if (root.Stridsvy && Stridsvy.klar && (Stridsvy.figur as unknown)) { if (Stridsvy.har(slag)) rita(); else Stridsvy.behov(slag).catch(() => {}).then(() => { if (!slut) rita(); }); } // striden kan ha avgjorts av datorn, och då är trupperna inte hämtade
    // spärren hindrar att trycket som avslutade striden också stänger den här skärmen
    const stang = (genast?: unknown) => { if (slut || genast !== true && performance.now() - oppnad < 500) return; slut = true; removeEventListener('keydown', tangent, true); obs.disconnect(); if (stopp) stopp(); if (app) app.inert = false; d.remove(); klar(); };
    const tangent = (e: KeyboardEvent) => { const lp = document.getElementById('ljudpanel'); if (lp && !lp.hidden || e.key !== 'Escape' && document.activeElement && document.activeElement.closest('.ljk')) return; if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) stang(); } };
    if (yttre) yttre(() => stang(true)); addEventListener('keydown', tangent, true); d.addEventListener('click', stang); d.querySelector('button')!.focus({preventScroll:true});
  });
}
// ramen i Stridshjaltes porträtt väljs med lägets namn
const portratt = (c: HTMLCanvasElement, id: string, ruta: number) => Stridshjalte.portratt(c, id, 1, ['vila', 'hoj', 'laddar', 'nederlag', 'seger'][ruta] as Hjaltelage, Math.min(3, root.devicePixelRatio || 1));
root.Segervy = {egen, avsluta, visa};
})(typeof window !== 'undefined' ? window : globalThis);
