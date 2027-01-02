// Provar uppdragen i Den tomma tronen: node --experimental-strip-types motor/prov/uppdragprov.mjs [världar] [första fröet]. Varje värld går igenom alla åtta uppdragen, och valen skiftar mellan världarna. Slutar med kod 1 om något är fel.
const m = await import('../bygge/engine.mjs'), Mo = m.default || m.Engine || m, R = await import('../../delat/resa.ts'), U = await import('../../delat/uppdrag.ts');
const sl = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const n = +process.argv[2] || 12, fran = +process.argv[3] || 1, E = Mo.skapaMotor(R.nyResa(Mo, sl(1)).karta), valda = {}, ord = {}; let fel = 0;
const kolla = (ok, vad) => { if (!ok) { fel++; if (fel < 25) console.log('FEL', vad); } };
for (let f = fran; f < fran + n; f++) {
  let s = R.nyResa(Mo, sl(f), f % 4); const samma = R.nyResa(Mo, sl(f), f % 4), v = `värld ${f}`; kolla(JSON.stringify(s) === JSON.stringify(samma), v + ': samma frö ger inte samma uppdrag');
  const a = () => s.armies.find(x => x.owner === 0 && x.hero), upptaget = new Set([...s.cities.map(c => c.i), ...s.sites.map(x => x.i), ...s.armies.map(x => x.i)]), egna = [];
  for (const p of s.bok.uppdrag) { const u = U.UPPDRAG[p.id], alla = [p.start, ...p.spar, p.mal, ...(p.extra === undefined ? [] : [p.extra])];
    kolla(alla.every(i => i >= 0 && s.map[i] !== 'w' && s.map[i] !== 'm'), `${v} ${p.id}: en ruta går inte att stå på ${alla}`); kolla(new Set(p.spar).size === p.spar.length, `${v} ${p.id}: samma spår två gånger`);
    if (u.mal !== 'bort') kolla(alla.every(i => s.varld.trakter[s.varld.ruta[i]].namn === u.trakt), `${v} ${p.id}: utanför trakten`); else kolla(s.varld.trakter[s.varld.ruta[p.mal]].namn !== u.trakt, `${v} ${p.id}: ska till en annan trakt`);
    egna.push(...(u.gomd ? [p.start] : alla).filter(i => !s.cities.some(c => c.i === i))); }
  kolla(new Set(egna).size === egna.length && !egna.some(i => upptaget.has(i)), v + ': två saker på samma ruta');
  // en armé som klarar allt, för här är det uppdragen som provas
  a().units = [{t:'riddare', n:60}, {t:'svard', n:200}, {t:'bage', n:120}]; s.players[0].gold = 3000; s.seen[0].fill(1);
  const logg = [], ta = r => { kolla(Array.isArray(r), `${v}: nekad ${JSON.stringify(r)}`); if (Array.isArray(r)) logg.push(...r); return r; };
  const ga = i => { for (let k = 0; k < 400 && a().i !== i; k++) { if (s.resa.strid) { E.autoBattle(s, s.resa.strid); ta(R.efterStrid(E, s)); } else if (s.resa.kvar < 3) ta(R.nyDag(E, s)); else { const r = R.ga(E, s, i); if (!Array.isArray(r)) { if (!Array.isArray(R.nyDag(E, s))) break; } else { logg.push(...r); if (a().i !== i && !s.resa.strid) ta(R.nyDag(E, s)); } } s.seen[0].fill(1); } if (s.resa.strid) { E.autoBattle(s, s.resa.strid); ta(R.efterStrid(E, s)); } s.resa.mal = null; return a().i === i; };
  for (const id of Object.keys(U.UPPDRAG)) { if (U.UPPDRAG[id].gomd) continue;
    s = JSON.parse(JSON.stringify(s)); const u = U.UPPDRAG[id], p = () => s.bok.uppdrag.find(x => x.id === id), q = p(); a().units = [{t:'riddare', n:60}, {t:'svard', n:200}, {t:'bage', n:120}]; s.players[0].gold = 3000;
    if (!ga(q.start)) { kolla(false, `${v} ${id}: kom inte till starten ${q.start}`); continue; } kolla(p().steg > 0, `${v} ${id}: började inte`);
    const val = u.val[(f + id.length) % u.val.length]; if (val.kraver) { kolla(ga(q.extra), `${v} ${id}: nådde inte det dolda`); kolla(s.bok.flaggor.includes(val.kraver), `${v} ${id}: ingen upptäckt`); }
    else if (u.extra && !s.bok.flaggor.includes(u.extra[1])) kolla(!U.bokvy(s, a()).val.some(x => x.val.some(y => y.id === 'stenen')), v + ': det dolda valet syns');
    for (const i of q.spar) kolla(ga(i), `${v} ${id}: nådde inte spåret ${i}`); kolla(p().steg === 2, `${v} ${id}: steg ${p().steg} efter spåren`);
    if (!ga(q.mal)) { kolla(false, `${v} ${id}: nådde inte målet`); continue; } const vy = U.bokvy(s, a()); kolla(vy.val.some(x => x.id === id), `${v} ${id}: inget val vid målet`);
    if (val.kostar) { const g = s.players[0].gold; s.players[0].gold = 0; const r = R.valj(E, s, id, val.id); kolla(r.fel === 'guld' && p().steg === 2, `${v} ${id}: gick utan guld`); s.players[0].gold = g; }
    const fore = s.players[0].gold, st = {...s.bok.stod}; let k = 0;
    while (p().steg === 2 && k++ < 40) { const r = ta(R.valj(E, s, id, val.id)); if (!Array.isArray(r)) break; if (s.resa.strid) { kolla(R.valj(E, s, id, val.id).fel === 'strid', 'val mitt i striden'); E.autoBattle(s, s.resa.strid); ta(R.efterStrid(E, s)); kolla(a().i === q.mal, `${v} ${id}: flyttades av striden`); } }
    kolla(p().steg === 3 && p().val === val.id, `${v} ${id}/${val.id}: blev inte klart`); kolla(R.valj(E, s, id, val.id).fel, `${v} ${id}: gick att välja två gånger`); kolla(s.bok.strid === null, 'striden hänger kvar');
    for (const [t, x] of Object.entries(val.stod || {})) kolla((s.bok.stod[t] || 0) - (st[t] || 0) === x, `${v} ${id}/${val.id}: stödet ${t}`); if (val.kostar && !val.chans) kolla(s.players[0].gold === fore - val.kostar, `${v} ${id}: fel pris`);
    if (val.fria) kolla(!s.armies.some(x => x.owner !== 0 && s.varld.vagvakt.includes(x.i) && s.varld.trakter[s.varld.ruta[x.i]].namn === u.trakt), `${v} ${id}: vägarna är inte fria`);
    if (id === 'karavanen' || id === 'farjan') { // billigare varor i Öknen och fri båt från Träsket, bara för den som valde så, och bara där
      const d = JSON.parse(JSON.stringify(s)), da = d.armies.find(x => x.owner === 0 && x.hero), i = (t, l) => l.find(c => d.varld.trakter[d.varld.ruta[c.i]].namn === t)?.i; d.bok.rival.tecken = null;
      if (id === 'karavanen') { da.i = i('oknen', d.cities); const har = R.kopMer(d); da.i = i('kungariket', d.cities); kolla(har === (val.id === 'vanta' ? R.LYCKA.brodern : 1) && R.kopMer(d) === 1, `${v} ${id}/${val.id}: priset ${har}`); }
      else { const h = d.varld.hamn.map(k => d.cities[k]), t = i('trasket', h), k = i('kusten', h); d.resa.besokt = d.cities.map((_, n) => n); d.sallskap = []; d.folj = {}; for (const [x, fritt] of [[t, val.id === 'skrubba'], [k, false]]) if (x !== undefined) { da.i = x; const l = R.batar(E, d); kolla(l.every(b => (b.pris === 0) === fritt), `${v} ${id}/${val.id}: båten`); } }
    }
    if (val.oppnar) { const l = s.sites.filter(x => x.slag === 'unik' && s.varld.trakter[s.varld.ruta[x.i]].namn === u.trakt); kolla(l.length && l.every(x => !s.armies.some(y => y.owner !== 0 && y.i === x.i)), `${v} ${id}: den unika platsen vaktas än`); }
    if (val.broms) { const d = JSON.parse(JSON.stringify(s)); d.turn = 60; d.bok.rival.borta = 60 + val.broms; const x = () => JSON.stringify(d.bok.rival.arbete), x0 = x(); R.nyDag(E, d); kolla(x() === x0 && s.bok.rival.borta === s.turn + val.broms, `${v} ${id}: rivalen arbetar ändå`); }
    if (val.tull) { const g = s.players[0].gold, dg = s.bok.dagguld, d = JSON.parse(JSON.stringify(s)); const r = R.nyDag(E, d); kolla(Array.isArray(r) && r.some(x => x.typ === 'tull' && x.guld === val.tull) && d.players[0].gold === g + dg - val.tull, `${v} ${id}: fel tull`); const f0 = JSON.parse(JSON.stringify(s)); f0.players[0].gold = 0; f0.bok.dagguld = 0; R.nyDag(E, f0); kolla(f0.players[0].gold >= 0, `${v} ${id}: guldet blev mindre än noll`); }
    if (val.visar) { const t = U.bokvy(s, a()).tips.filter(x => x.tjuv), ska = val.visar.filter(y => s.bok.uppdrag.find(x => x.id === y).steg === 0); kolla(t.length === ska.length && ska.every(y => t.some(x => x.i === s.bok.uppdrag.find(z => z.id === y).start)), `${v} ${id}: spåren efter reliken syns inte`); }
    if (u.tjuv) kolla(U.bokvy(s, a()).karta >= 1, `${v} ${id}: ingen del av kartan`);
    (valda[id] ||= {})[val.id] = (valda[id]?.[val.id] || 0) + 1;
  }
  { // huvudhistoriens slut: graven syns först efter tre delar, kräver två trakter som litar på hjälten, och reliken har tre val
    const post = id => s.bok.uppdrag.find(x => x.id === id), g = post('relikgrav'), rik = () => { a().units = [{t:'riddare', n:60}, {t:'svard', n:200}, {t:'bage', n:120}]; }; kolla(g.steg === 2 && post('relik').steg === 0, v + ': graven är inte känd efter skurkarna'); rik();
    const nara = JSON.parse(JSON.stringify(s)); if (!ga(g.mal)) kolla(false, v + ': nådde inte graven'); else {
      const utan = JSON.parse(JSON.stringify(s)), ua = utan.armies.find(x => x.owner === 0 && x.hero); utan.bok.stod = { kungariket:3 }; kolla(U.bokvy(utan, ua).val[0].val[0].rad === false && R.valj(E, utan, 'relikgrav', 'in').fel === 'okand', v + ': graven gick att öppna utan vänner');
      const styrka = stod => { const d = JSON.parse(JSON.stringify(s)); d.bok.stod = stod; d.bok.rival.roster = []; kolla(!Array.isArray(R.valj(E, d, 'relikgrav', 'in')) || d.resa.strid, v + ': ingen strid'); return d.resa.strid.st.filter(x => x.side === 1).reduce((n, x) => n + x.n * E.U[x.t].lead, 0); };
      kolla(styrka({ kungariket:3, kusten:3, bergariket:3, dodsriket:3 }) < styrka({ kungariket:3, kusten:3, bergariket:-2, dodsriket:-2 }), v + ': vännerna märks inte');
      s.bok.stod = { kungariket:4, kusten:3, skogsriket:1, bergariket:0, dodsriket:-2 }; rik(); let k = 0; while (post('relikgrav').steg === 2 && k++ < 40) { ta(R.valj(E, s, 'relikgrav', 'in')); if (!s.resa.strid) break; E.autoBattle(s, s.resa.strid); ta(R.efterStrid(E, s)); rik(); }
      kolla(post('relik').steg === 2 && post('relik').mal === a().i, v + ': reliken ligger inte i graven'); const kvar = JSON.stringify(s);
      for (const [val, ska] of [['ge', { kungariket:6, kusten:3, skogsriket:1, bergariket:0, dodsriket:-2 }], ['tinget', { kungariket:5, kusten:4, skogsriket:2, bergariket:0, dodsriket:-2 }], ['behall', { kungariket:4, kusten:3, skogsriket:1, bergariket:0, dodsriket:-2 }]]) { s = JSON.parse(kvar); ta(R.valj(E, s, 'relik', val)); kolla(post('relik').steg === 3 && Object.entries(ska).every(([t, x]) => (s.bok.stod[t] || 0) === x), `${v} relik/${val}: ${JSON.stringify(s.bok.stod)}`); } s = JSON.parse(kvar); s.bok.stod = nara.bok.stod; }
  }
  const vy = JSON.stringify(U.bokvy(s, a())); kolla(!/flaggor|extra|granssten/.test(vy), v + ': boken visar något dolt'); { const ska = s.bok.uppdrag.filter(p => p.steg === 3 && U.UPPDRAG[p.id].val.find(x => x.id === p.val)?.marke).length; kolla(ska > 7 && s.bok.marken.length === ska, `${v}: ${s.bok.marken.length} märken, skulle vara ${ska}`); }
  if (s.bok.dagguld) { const g = s.players[0].gold, r = R.nyDag(E, s); if (Array.isArray(r)) kolla(s.players[0].gold >= g + s.bok.dagguld, v + ': inget guld om dagen'); }
  for (const t of s.bok.rostar) { const o = U.stodOrd(s.bok.stod[t]); (ord[t] ||= [0, 0, 0, 0])[o]++; }
}
console.log('val', JSON.stringify(valda)); console.log('stöd i ord', JSON.stringify(ord)); for (const [id, u] of Object.entries(U.UPPDRAG).filter(([, u]) => !u.gomd)) if (n >= 12) kolla(Object.keys(valda[id] || {}).length === u.val.length, `${id}: alla val blev inte provade`); console.log('fel', fel); process.exit(fel ? 1 : 0);
