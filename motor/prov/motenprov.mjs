// Mötena på vägen: när de kommer, vad varje val ger, och att de aldrig kommer två gånger. node --experimental-strip-types motor/prov/motenprov.mjs [antal världar] [första fröet]
import { Engine } from '../../delat/motor.ts';
import * as R from '../../delat/resa.ts';
import * as U from '../../delat/uppdrag.ts';
import { MOTE, MOTEN } from '../../delat/moten.ts';
const antal = +(process.argv[2] || 6), forsta = +(process.argv[3] || 1); let fel = 0, n = 0; const kolla = (ok, t) => { n++; if (!ok) { fel++; console.log('FEL', t); } };
const slump = fro => { let a = fro; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, kopia = x => JSON.parse(JSON.stringify(x));
const dagar = [], gick = {};
for (let v = forsta; v < forsta + antal; v++) {
  const s0 = R.nyResa(Engine, slump(v), 0), E = Engine.motorFor(s0), hjalte = s => s.armies.find(a => a.owner === 0 && a.hero); s0.players[0].gold = 1000;
  // på resande fot mellan städerna: mötena kommer glest, inte i stad och aldrig två gånger
  const s = kopia(s0), sett = []; s.seen[0].fill(1); s.armies = [hjalte(s)]; let k = 0, r = v; for (let d = 0; d < 200; d++) {
    if (s.resa.mal === null) { r = r * 48271 % 2147483647; R.ga(E, s, s.cities[r % s.cities.length].i); } if (s.resa.strid) break; const stad = s.cities.some(c => c.i === hjalte(s).i), mal = s.resa.mal, x = R.nyDag(E, s), m = Array.isArray(x) && x.find(q => q.typ === 'mote'); if (!m) { if (s.resa.strid || s.resa.slut) break; continue; }
    kolla(!stad && mal !== null, `${v}: möte utan marsch eller i stad`); kolla(!sett.some(q => q.id === m.id), `${v}: ${m.id} två gånger`); kolla(!sett.length || s.turn - sett.at(-1).d >= MOTE.mellan, `${v}: för tätt`); kolla(s.turn > MOTE.mellan - 1, `${v}: för tidigt`);
    kolla(!x.some(q => q.typ === 'gick') && s.resa.mal === mal, `${v}: marschen gick vidare`); kolla(U.bokvy(s, hjalte(s)).val.some(q => q.id === m.id), `${v}: mötet syns inte`); sett.push({ id:m.id, d:s.turn }); const y = R.valj(E, s, m.id, 'vidare'); kolla(Array.isArray(y) && y.some(q => q.typ === 'gick' || q.typ === 'trott' || q.typ === 'hinder' || q.typ === 'strid') && R.valj(E, s, m.id, 'vidare').fel, `${v}: gick inte vidare`); k++; if (s.resa.strid) break;
  }
  if (k > 1) dagar.push((sett.at(-1).d - sett[0].d) / (k - 1));
  // av: inga möten alls
  const av = kopia(s0); av.seen[0].fill(1); av.armies = [hjalte(av)]; av.bok.moten = { haft:[], sista:0, nu:null, av:true }; for (let d = 0; d < 60 && !av.resa.strid; d++) { if (av.resa.mal === null) R.ga(E, av, av.cities[d % av.cities.length].i); const x = R.nyDag(E, av); kolla(!Array.isArray(x) || !x.some(q => q.typ === 'mote'), `${v}: möte fast de är av`); }
  // varje val, i en trakt som röstar och i en som inte gör det
  for (const [id, val] of Object.entries(MOTEN).flatMap(([id, l]) => l.map(x => [id, x]))) for (const trakt of ['kungariket', 'oknen']) {
    const q = kopia(s0), a = hjalte(q); a.units = [{ t:'milis', n:5 }]; a.i = q.cities.find(c => q.varld.trakter[q.varld.ruta[c.i]].namn === trakt).i; q.resa.mal = null; q.bok.moten = { haft:[id], sista:1, nu:id }; const g = q.players[0].gold, st = q.bok.stod[trakt] || 0, vasor = JSON.stringify(q.utr.packning), marsch = q.resa.kvar;
    const vy = U.bokvy(q, a).val.find(x => x.id === id).val.find(x => x.id === val.id), fattig = kopia(q); fattig.players[0].gold = 0; if (val.kostar) kolla(R.valj(E, fattig, id, val.id).fel === 'guld' && fattig.bok.moten.nu === id, `${id}/${val.id}: gick utan guld`);
    const x = R.valj(E, q, id, val.id); kolla(Array.isArray(x) && q.bok.moten.nu === null, `${id}/${val.id}: blev inte klart`); if (!Array.isArray(x)) continue; const gav = x.some(y => y.typ === 'valt'); if (val.chans) gick[gav] = (gick[gav] || 0) + 1; else kolla(gav, `${id}/${val.id}: gav inget`);
    const rostar = trakt === 'kungariket', tack = val.har === 1 && !rostar ? MOTE.tack : 0; kolla(q.players[0].gold - g === (gav ? (val.guld || 0) + tack : 0) - (val.kostar || 0), `${id}/${val.id} ${trakt}: guldet ${q.players[0].gold - g}`); kolla((q.bok.stod[trakt] || 0) - st === (rostar ? val.har || 0 : 0), `${id}/${val.id} ${trakt}: stödet`); kolla((vy.tack || 0) === tack && Object.keys(vy.minns).length === (rostar && val.har ? 1 : 0), `${id}/${val.id} ${trakt}: det som visas`);
    kolla(q.resa.kvar === (val.tid ? 0 : marsch), `${id}/${val.id}: dagen`); if (val.folk && gav) kolla(hjalte(q).units.find(u => u.t === val.folk[0]).n >= val.folk[1], `${id}/${val.id}: folket`); if (val.sak) kolla(JSON.stringify(q.utr.packning) !== vasor, `${id}/${val.id}: saken`); kolla(R.valj(E, q, id, val.id).fel, `${id}/${val.id}: gick två gånger`);
  }
}
console.log(`${n} kontroller, mellan mötena i snitt ${(dagar.reduce((a, b) => a + b, 0) / Math.max(1, dagar.length)).toFixed(1)} dagar, vadet ${JSON.stringify(gick)}`); console.log('fel ' + fel); process.exit(fel ? 1 : 0);
