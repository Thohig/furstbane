// Provar tinget och Köpfursten i Den tomma tronen: node --experimental-strip-types motor/prov/tingprov.mjs [världar] [dagar] [första fröet]. Först reglerna, sedan tre datorspelare: en som löser uppdrag, en som bara vandrar och en som vilar. Slutar med kod 1 om något är fel.
const m = await import('../bygge/engine.mjs'), Mo = m.default || m.Engine || m, R = await import('../../delat/resa.ts'), U = await import('../../delat/uppdrag.ts'), T = await import('../../delat/ting.ts');
const sl = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const n = +process.argv[2] || 6, dagar = +process.argv[3] || 200, fran = +process.argv[4] || 1, E = Mo.skapaMotor(R.nyResa(Mo, sl(1)).karta); let fel = 0; const kolla = (ok, vad) => { if (!ok) { fel++; if (fel < 25) console.log('FEL', vad); } };
const lat = s => { const l = []; while (!s.resa.slut && s.turn < 400) { const r = R.nyDag(E, s); if (!Array.isArray(r)) break; l.push(...r.map(x => ({...x, d:s.turn}))); } return l; };
{ // den som bara vilar förlorar, men får veta det i tid
  const s = R.nyResa(Mo, sl(3)), l = lat(s), f = t => l.filter(x => x.typ === t); kolla(s.resa.slut?.vem === 'kopfursten', 'den som vilar förlorar inte'); const ting = f('rivalting')[0]; kolla(ting && s.turn === ting.dag && ting.dag - ting.d === T.TING.varsel, 'för kort varsel'); kolla(f('rykte').length >= 2 && f('baner').length >= 2 && f('baner')[0].d < f('rivalrost')[0].d, 'varningarna kom inte i ordning'); console.log('den som vilar: första rösten dag', f('rivalrost')[0].d, 'ting utlyst dag', ting.d, 'förlust dag', s.turn); }
{ // en trakt som röstar på dig står fast, och går att vinna tillbaka
  const s = R.nyResa(Mo, sl(4)); s.bok.stod = {kungariket:6, skogsriket:6, bergariket:6}; lat(s); kolla(s.turn >= 399 && !s.resa.slut, 'rivalen vann fast tre trakter röstar på dig'); kolla([...s.bok.rival.roster].sort().join() === 'dodsriket,kusten', 'rivalens röster ' + s.bok.rival.roster);
  // en resa från före de två nya rösterna behåller sina tre, och två räcker
  const g = R.nyResa(Mo, sl(4)); delete g.bok.rostar; g.bok.stod = {kungariket:6, kusten:6, bergariket:6}; kolla(T.trakterna(g).length === 3 && T.racker(g) === 2 && T.dina(g).length === 2 && T.kallaTing(g)[0].vann, 'den gamla resan');
  const q = R.nyResa(Mo, sl(4)); while (q.bok.rival.ting === null) R.nyDag(E, q); const t = q.bok.rival.roster[0]; q.bok.stod[t] = 6; const r = R.nyDag(E, q); kolla(r.some(x => x.typ === 'rostbyte' && x.trakt === t) && r.some(x => x.typ === 'tinginstallt') && q.bok.rival.ting === null, 'rösten gick inte att vinna tillbaka'); }
{ // budbäraren: varje stad berättar en gång, om ett uppdrag som är okänt, och tipset försvinner när uppdraget är hört
  const s = R.nyResa(Mo, sl(7)), h = s.armies.find(x => x.owner === 0 && x.hero); s.bok.tips = []; s.bok.hort = []; const c = s.cities[3].i, r = U.vidRutan(s, c), t = r.filter(x => x.typ === 'tips'), v = U.bokvy(s, h).tips;
  kolla(t.length === 1 && v.length === 1 && v[0].trakt === t[0].trakt && s.bok.uppdrag.some(p => p.start === v[0].i && p.steg === 0), 'budbäraren'); kolla(!U.vidRutan(s, c).some(x => x.typ === 'tips'), 'samma stad berättade två gånger'); U.vidRutan(s, v[0].i); kolla(!U.bokvy(s, h).tips.some(x => x.i === v[0].i), 'tipset finns kvar');
  // smeden som fick smida vapen säljer alltid en klinga i Bergariket, och ingen annanstans
  const stad = n => s.cities.find(x => s.varld.trakter[s.varld.ruta[x.i]].namn === n).i; h.i = stad('bergariket'); s.bok.flaggor.push('smed-vapen'); kolla(R.boden(E, s).varor.at(-1).f === 'klinga', 'smedens klinga'); h.i = stad('dodsriket'); kolla(R.boden(E, s).varor.length <= 5, 'boden i Dödsriket'); }
{ // avslöjandet kräver alla tre bevisen och går bara en gång
  const s = R.nyResa(Mo, sl(5)); while (!s.bok.rival.roster.length) R.nyDag(E, s); s.bok.flaggor.push('fyren', 'ragna'); kolla(T.avsloja(s).fel === 'okand', 'gick utan bevis'); s.bok.flaggor.push('mynten'); const r = T.avsloja(s); kolla(Array.isArray(r) && !s.bok.rival.roster.length && T.avsloja(s).fel, 'avslöjandet'); }
{ // tinget: svaren stämmer, för få röster är ingen förlust, och tre av fem räcker
  const s = R.nyResa(Mo, sl(6)); const r = T.kallaTing(s); kolla(r[0].typ === 'ting' && !r[0].vann && r[0].svar.length === 5 && !s.resa.slut, 'ting utan röster'); s.bok.stod = {kusten:6, kungariket:7}; kolla(!T.kallaTing(s)[0].vann, 'två röster räckte'); s.bok.stod.dodsriket = 6; const v = T.kallaTing(s); kolla(v[0].vann && s.resa.slut.vem === 'du' && s.resa.slut.med.length === 3, 'tre röster räckte inte'); const d = s.turn; kolla(Array.isArray(R.nyDag(E, s)) && s.turn === d + 1 && s.resa.slut.vem === 'du', 'gick inte att spela vidare som kung'); const vy = JSON.stringify(U.bokvy(s, s.armies.find(a => a.owner === 0))); kolla(!/arbete|flaggor/.test(vy), 'vyn visar det dolda'); }
/** går till det närmaste som hjälten vet om och klarar. uppdrag: söker också uppdragens rutor, och väljer det som trakten gillar */
function spela(f, sort) {
  const s = R.nyResa(Mo, sl(f), 0), a = () => s.armies.find(x => x.owner === 0 && x.hero), l = [], ta = r => { if (Array.isArray(r)) l.push(...r.map(x => ({...x, d:s.turn}))); return r; }, inte = new Map(); let order = 0;
  while (s.turn <= dagar && !s.resa.slut && order++ < dagar * 14) {
    if (s.resa.strid) { E.autoBattle(s, s.resa.strid); ta(R.efterStrid(E, s)); continue; }
    const q = s.players[0], h = a(), stad = s.cities.find(c => c.i === h.i);
    if (sort) { if (T.kanAvsloja(s) && s.bok.rival.roster.length) ta(T.avsloja(s)); if (stad && T.dina(s).length >= T.racker(s)) { ta(T.kallaTing(s)); continue; }
      const v = U.valbara(s, h).find(x => !(inte.get(x.id) > s.turn)); if (v) { const L = E.lead(h.units), b = v.val.filter(x => x.rad && !(x.strid && x.strid * 1.3 > L)).map(x => [Object.values(x.minns).reduce((p, y) => p + y, 0), x]).sort((x, y) => y[0] - x[0])[0]; if (b && (b[0] > 0 || b[0] === 0 && Object.values(b[1].minns).some(y => y > 0))) { ta(R.valj(E, s, v.id, b[1].id)); inte.set(v.id, s.turn + 3); continue; } inte.set(v.id, s.turn + 12); } }
    if (stad) inte.set('stad' + s.cities.indexOf(stad), s.turn + 15); if (stad) for (const t of [...stad.can].reverse()) { const k = R.kopMax(E, s, t); if (k > 0) R.kopTrupp(E, s, t, k); }
    if (s.resa.mal !== null || s.resa.kvar < 3) { ta(R.nyDag(E, s)); continue; }
    const H = {}; for (let i = 0; i < E.N; i++) if (!s.seen[0][i]) H[i] = 1; for (const x of s.armies) if (x.owner) H[x.i] = 1; const D = E.costs(s, h.i, H, 0).D, L = E.lead(h.units), mal = [], na = i => s.seen[0][i] && D[i] < 1e9 && i !== h.i;
    if (sort) { const bok = U.bokvy(s, h); for (const u of [...bok.uppdrag, ...bok.tips.map(q => ({id:'tips' + q.i, mal:[q.i]}))]) if (!(inte.get(u.id) > s.turn)) for (const i of u.mal) { if (na(i)) mal.push([D[i] - 12, i]); else if (!s.seen[0][i]) { let b = -1, bd = 1e9; for (let j = 0; j < E.N; j++) if (na(j) && E.NB[j].some(z => !s.seen[0][z])) { const d = E.dist(j, i) * 2.5 + D[j]; if (d < bd) { bd = d; b = j; } } if (b >= 0) mal.push([bd - 6, b]); } } if (T.dina(s).length >= T.racker(s)) s.cities.forEach(c => { if (s.seen[0][c.i] && na(c.i)) mal.push([D[c.i] - 30, c.i]); }); }
    for (const p of s.sites) if (!p.done && s.seen[0][p.i] && na(p.i)) { const v = s.armies.find(x => x.i === p.i && x.owner); if (!v || E.lead(v.units) * 1.3 < L) mal.push([D[p.i], p.i]); }
    for (const x of s.armies) if (sort && x.owner && s.seen[0][x.i] && s.varld.vagvakt.includes(x.i) && E.lead(x.units) * 1.3 < L) { delete H[x.i]; const j = E.NB[x.i].find(z => D[z] < 1e9); if (j !== undefined) mal.push([D[j] + 2, x.i]); }
    s.cities.forEach((c, k) => { if (s.seen[0][c.i] && na(c.i) && (!s.resa.besokt.includes(k) || q.gold > 150 && L < E.cap(s, h) * .7 && !(inte.get('stad' + k) > s.turn))) mal.push([D[c.i] + 4, c.i]); });
    if (!mal.length) for (let i = 0; i < E.N; i++) if (!H[i] && na(i) && E.NB[i].some(j => !s.seen[0][j])) mal.push([D[i], i]);
    mal.sort((x, y) => x[0] - y[0] || x[1] - y[1]); let r = null; for (const [, i] of mal.slice(0, 6)) { r = ta(R.ga(E, s, i)); if (Array.isArray(r)) break; } if (!Array.isArray(r)) ta(R.nyDag(E, s));
  }
  return {s, l};
}
// för mätningar: andra tal än de i TING
if (process.env.ROST) T.TING.rost = +process.env.ROST; if (process.env.BORJAR) T.TING.borjar = +process.env.BORJAR;
if (process.env.LOGG) { const {s, l} = spela(fran, 1); console.log(l.filter(x => ['uppdrag', 'valt', 'miste', 'stod', 'nederlag', 'baner', 'rivalrost', 'slut'].includes(x.typ)).map(x => `${x.d} ${x.typ} ${x.id || x.trakt || ''} ${x.steg || x.val || x.ord || ''}`).join('\n')); process.exit(); }
for (const [namn, sort] of [['löser uppdrag', 1], ['bara vandrar', 0]]) {
  const ut = {vann:[], forlorade:[], pagar:0}, klara = [], rost = []; for (let f = fran; f < fran + n; f++) { const {s, l} = spela(f, sort); const v = s.resa.slut; if (!v) ut.pagar++; else ut[v.vem === 'du' ? 'vann' : 'forlorade'].push(v.dag); klara.push(s.bok.uppdrag.filter(u => u.steg === 3).length); const o = l.find(x => x.typ === 'stod' && x.ord === 3); rost.push(o ? o.d : '-'); kolla(!l.some(x => x.fel), 'fel i listan'); }
  console.log(namn + ': vann dag', JSON.stringify(ut.vann), 'förlorade dag', JSON.stringify(ut.forlorade), 'pågår', ut.pagar, 'uppdrag klara', JSON.stringify(klara), 'första rösten', JSON.stringify(rost));
}
console.log('fel', fel); process.exit(fel ? 1 : 0);
