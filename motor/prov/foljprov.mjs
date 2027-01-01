// Provar följeslagarna i Den tomma tronen: node --experimental-strip-types motor/prov/foljprov.mjs [världar]. Slutar med kod 1 om något är fel.
const m = await import('../bygge/engine.mjs'), Mo = m.default || m.Engine || m, R = await import('../../delat/resa.ts'), F = await import('../../delat/foljeslagare.ts'), { resvyFor } = await import('../../delat/resvy.ts');
const sl = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const n = +process.argv[2] || 6, E = Mo.skapaMotor(R.nyResa(Mo, sl(1)).karta); let fel = 0; const kolla = (ok, vad) => { if (!ok) { fel++; console.log('FEL', vad); } }, J = JSON.stringify;
const sedda = s => s.seen[0].reduce((a, x) => a + !!x, 0), arme = s => s.armies.find(a => a.owner === 0 && a.hero), val = (id, v) => [{typ:'valt', id, val:v, stod:{}}];
for (let f = 1; f <= n; f++) {
  const ny = () => R.nyResa(Mo, sl(f), 0), s = ny(), v = `värld ${f}: `; kolla(F.foljvy(s).length === 0, v + 'någon är med från början');
  // spejarna på riktigt: hjälten ställs vid målet och slår vakterna, och Tyra följer med
  const p = s.bok.uppdrag.find(x => x.id === 'spejarna'), a = arme(s); a.units = [{t:'riddare', n:60}, {t:'svard', n:200}]; s.armies = s.armies.filter(x => x === a || x.i !== p.mal); a.i = p.mal; p.steg = 2; s.seen[0].fill(0); E.look(s); const utan = sedda(s);
  const r = R.valj(E, s, 'spejarna', 'sla'); kolla(r[0]?.typ === 'strid', v + 'ingen strid: ' + J(r)); E.autoBattle(s, s.resa.strid); const h = R.efterStrid(E, s);
  kolla(h.some(x => x.typ === 'folj' && x.vem === 'tyra' && x.hur === 'med') && F.reserMed(s, 'tyra'), v + 'Tyra följde inte med'); kolla(F.foljvy(s)[0]?.ord === 2, v + 'Tyra ska lita på den som slog vakterna'); kolla(sedda(s) > utan, v + 'Tyra ser inte längre');
  const vy = resvyFor(s, 1); kolla(J(vy.folj) === J(F.foljvy(s)) && !J(vy.folj).includes('"lit"'), v + 'vyn visar tal'); kolla(J(JSON.parse(J(s)).folj) === J(s.folj), v + 'går inte att spara');
  // åsikterna: först säger hon ifrån, sedan går hon, och hon kommer inte tillbaka
  const t = ny(); t.bok.flaggor.push('tyra'); F.folketsSvar(t, val('spejarna', 'losen')); kolla(F.foljvy(t)[0].ord === 1, v + 'lösen ger ordet 1');
  let u = F.folketsSvar(t, val('hjorten', 'fall')); kolla(u.length === 1 && u[0].hur === 'sagt' && F.reserMed(t, 'tyra'), v + 'sa inte ifrån först: ' + J(u)); u = F.folketsSvar(t, val('fyren', 'tagover')); kolla(u[0]?.hur === 'gick' && !F.reserMed(t, 'tyra') && !F.foljvy(t).length, v + 'gick inte: ' + J(u));
  kolla(!F.folketsSvar(t, val('kvarnen', 'driv')).length && F.bytFolje(t, 'tyra', true).fel === 'okand', v + 'kom tillbaka');
  // byta i en stad. Den som väntar tycker ingenting
  const w = ny(); w.bok.flaggor.push('ragna', 'ragna-litar'); F.folketsSvar(w, val('skulden', 'slass')); kolla(F.reserMed(w, 'ragna') && !F.foljvy(w).some(x => x.vem === 'tyra'), v + 'bara Ragna ska vara med'); kolla(Array.isArray(F.bytFolje(w, 'ragna', false)) && !F.reserMed(w, 'ragna'), v + 'går inte att lämna i staden');
  kolla(!F.folketsSvar(w, val('fyren', 'tagover')).length && F.foljvy(w)[0].ord === 2, v + 'den som väntar fick en åsikt'); const hem = arme(w).i; arme(w).i = w.map.findIndex((x, i) => x !== 'w' && x !== 'm' && !w.cities.some(c => c.i === i)); kolla(F.bytFolje(w, 'ragna', true).fel === 'stad', v + 'hämtad utanför staden');
  arme(w).i = w.cities.find(c => c.i !== hem).i; kolla(F.bytFolje(w, 'ragna', true).fel === 'stad', v + 'hämtad i fel stad'); arme(w).i = hem; kolla(Array.isArray(F.bytFolje(w, 'ragna', true)) && F.reserMed(w, 'ragna'), v + 'går inte att hämta'); kolla(F.bytFolje(w, 'nej', true).fel === 'okand', v + 'okänt namn');
  // hjälpen i striden: en gång var, Tyra bara före första rundan och bara till en ledig ruta på egen sida
  const y = ny(); y.bok.flaggor.push('tyra', 'ragna'); F.folketsSvar(y, val('skulden', 'slass')); const q = y.bok.uppdrag.find(x => x.id === 'spejarna'); y.armies = y.armies.filter(x => x === arme(y) || x.i !== q.mal); arme(y).i = q.mal; q.steg = 2; arme(y).units = [{t:'riddare', n:60}, {t:'svard', n:200}]; R.valj(E, y, 'spejarna', 'sla'); const b = y.resa.strid, [e1, e2] = b.st.filter(x => x.side === 0), fi = b.st.find(x => x.side === 1), ledig = [...Array(b.W * b.H).keys()].find(i => i % b.W === 2 && !b.obs.includes(i) && !b.st.some(x => x.pos === i));
  kolla(F.tyraFlyttar(y, b, fi.id, ledig)?.fel === 'okand' && F.tyraFlyttar(y, b, e1.id, 3)?.fel === 'plats' && F.tyraFlyttar(y, b, e1.id, e2.pos)?.fel === 'plats' && !y.resa.hjalpt, v + 'otillåten flytt'); kolla(F.tyraFlyttar(y, b, e1.id, ledig) === null && e1.pos === ledig, v + 'flytten'); kolla(F.tyraFlyttar(y, b, e2.id, e1.pos)?.fel === 'okand', v + 'flyttar två gånger');
  kolla(F.ragnaSkyddar(y, b, fi.id)?.fel === 'okand' && F.ragnaSkyddar(y, b, e1.id) === null && e1.stone === F.FOLJ.skydd && F.ragnaSkyddar(y, b, e1.id)?.fel === 'okand', v + 'skyddet'); kolla(J(resvyFor(y, 1).resa.hjalpt) === '["tyra","ragna"]', v + 'vyn vet inte vem som har hjälpt'); E.autoBattle(y, b); R.efterStrid(E, y); kolla(!y.resa.hjalpt, v + 'hjälpen följer med till nästa strid');
  const x = ny(); delete x.folj; kolla(Array.isArray(R.nyDag(E, x)) && !F.foljvy(x).length, v + 'en gammal resa utan följeslagare');
}
console.log('fel', fel); process.exit(fel ? 1 : 0);
