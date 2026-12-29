// Kontrollerna. Allt räknas ut här på nytt ur partiets data, så lite som möjligt lånas av motorn.
// ny(E, fel) ger ett objekt med kontroller. fel(kod, text) anropas för varje brott mot en regel.
'use strict';
const kopia = x => JSON.parse(JSON.stringify(x));
// samma sak fast snabbare, för ögonblicksbilderna som kontrollerna jämför med
const klon = x => { if (typeof x !== 'object' || x === null) return x; if (Array.isArray(x)) { const o = new Array(x.length); for (let i = 0; i < x.length; i++) o[i] = klon(x[i]); return o; } const o = {}; for (const k in x) o[k] = klon(x[k]); return o; };
function ny(E, fel) {
  const U = E.U, MAXH = 3, ALLA = Object.keys(E.FOREMAL), led = us => us.reduce((a, u) => a + U[u.t].lead * u.n, 0);
  const hjalte = (s, id) => { for (const q of s.players) for (const h of q.heroes) if (h.id === id) return h; return null; };
  const tak = (s, a) => { const h = hjalte(s, a.hero); let l = 100 + 20 * (h.lvl - 1) + h.bonus; if (h.klass === 'falt') l += 6; for (const f of h.fm) l += E.FOREMAL[f].led || 0; return l; };
  const heltal = n => Number.isInteger(n);
  const antal = us => { const o = {}; for (const u of us) o[u.t] = (o[u.t] || 0) + u.n; return o; };
  // Hur trupperna räknas ihop: {agare: {slag: antal}}
  const summa = s => { const o = {}; for (const a of s.armies) { const q = o[a.owner] = o[a.owner] || {}; for (const u of a.units) q[u.t] = (q[u.t] || 0) + u.n; } return o; };
  const lika = (a, b) => { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if ((a[k] || 0) !== (b[k] || 0)) return k; return null; };

  // ---- det som alltid ska gälla. var: vilket steg som just är gjort
  const INGA = [];
  function alltid(s, var_) {
    const harH = new Map(); for (const a of s.armies) if (a.hero) { const l = harH.get(a.hero); if (l) l.push(a); else harH.set(a.hero, [a]); }
    s.players.forEach((q, p) => {
      if (!heltal(q.gold) || q.gold < 0) fel('guld', `${var_}: spelare ${p} har ${q.gold}`);
      if (q.heroes.length > MAXH) fel('hjaltar', `${var_}: ${q.heroes.length} hjältar`);
      if (new Set(q.heroes.map(h => h.name)).size !== q.heroes.length) fel('hjaltar', `${var_}: samma namn två gånger`);
      if (new Set(q.pieces).size !== q.pieces.length || q.pieces.some(k => !(k >= 0 && k < 8))) fel('kartbitar', `${var_}: ${q.pieces}`);
      for (const h of q.heroes) {
        const as = harH.get(h.id) || INGA;
        if (h.back > 0 ? as.length : as.length !== 1) fel('hjalte-arme', `${var_}: ${h.name} back ${h.back}, ${as.length} arméer`);
        if (as[0] && as[0].owner !== p) fel('hjalte-arme', `${var_}: ${h.name} har fel ägare`);
        if (h.by != null && (h.back <= 0 || h.by === p || !s.players[h.by])) fel('fange', `${var_}: ${h.name} by ${h.by} back ${h.back}`);
        if (h.fm.length > 3) fel('foremal-antal', `${var_}: ${h.name} bär ${h.fm.length}`);
        if (h.upp != null) { const u = s.upp.find(x => x.id === h.upp); if (!u || u.slut || u.h !== h.id || u.p !== p) fel('uppdrag-hjalte', `${var_}: ${h.name} följer ett uppdrag som är slut`); }
      }
    });
    const ids = s.armies.map(a => a.id).concat(s.players.flatMap(q => q.heroes.map(h => h.id)), s.upp.map(q => q.id)); if (new Set(ids).size !== ids.length) fel('id', `${var_}: samma id två gånger`);
    const ruta = new Map();
    for (const a of s.armies) {
      if (!(a.i >= 0 && a.i < E.N) || s.map[a.i] === 'w' || s.map[a.i] === 'm') fel('plats', `${var_}: armé på ${a.i} (${s.map[a.i]})`);
      for (const u of a.units) if (!U[u.t] || !heltal(u.n) || u.n <= 0) fel('trupp', `${var_}: ${u.t} ${u.n}`);
      if (a.units.length > 1 && new Set(a.units.map(u => u.t)).size !== a.units.length) fel('trupp', `${var_}: samma slag två gånger`);
      if (a.hero) { if (a.units.length > 5) fel('truppslag', `${var_}: ${a.units.length} slag hos en hjälte`); if (led(a.units) > tak(s, a)) fel('ledarskap', `${var_}: ${led(a.units)} av ${tak(s, a)} hos ${hjalte(s, a.hero).name}`); }
      else if (!a.units.length) fel('tom-vakt', `${var_}: vakt utan trupper`);
      const f = ruta.get(a.i); if (f !== undefined && f !== a.owner) fel('samma-ruta', `${var_}: ägare ${f} och ${a.owner} på ruta ${a.i}`); ruta.set(a.i, a.owner);
    }
    // föremålen: vart och ett på exakt en plats. Odjurens finns inte förrän odjuret är fällt
    const finns = [...s.gomda, ...s.lagda, ...s.fynd.map(x => x.f), ...s.players.flatMap(q => q.heroes.flatMap(h => h.fm))], ofodda = new Set(s.odjur.concat(s.armies.filter(a => a.odjur).map(a => a.odjur)).map(k => E.ODJUR[k].f));
    const nf = {}; for (const f of finns) nf[f] = (nf[f] || 0) + 1; for (const f of ALLA) { const n = nf[f] || 0; if (n > 1) fel('foremal-dubbelt', `${var_}: ${f} finns ${n} gånger`); else if (n === 0 && !ofodda.has(f)) fel('foremal-borta', `${var_}: ${f} saknas`); else if (n && ofodda.has(f)) fel('foremal-dubbelt', `${var_}: ${f} finns fast odjuret lever`); }
    for (const c of s.cities) for (const t of c.can) if (!(c.stock[t] >= 0) || !Number.isFinite(c.stock[t])) fel('lager', `${var_}: ${c.name} ${t} ${c.stock[t]}`);
  }

  // ---- efter skörden, alltså i början av en ny tur
  function skordat(s, start) {
    for (const c of s.cities) {
      const pa = s.armies.filter(a => a.i === c.i), g = pa.filter(a => !a.hero && a.owner === c.owner);
      if (c.owner >= 0 && g.length !== 1 && !start) fel('stadsvakt', `${c.name}: ${g.length} vakter`);
      if (c.owner < 0 && !pa.some(a => a.owner < 0)) fel('neutral-utan-vakt', `${c.name} har ingen vakt, hjälte där: ${pa.length > 0}`);
      if (c.owner < 0 && pa.some(a => a.hero && a.owner >= 0)) fel('stad-ej-tagen', `hjälte står i neutrala ${c.name}`);
      if (c.owner >= 0 && pa.some(a => a.owner !== c.owner)) fel('stad-ej-tagen', `främmande armé står i ${c.name}`);
    }
    const op = s.upp.filter(q => !q.slut); if (op.length > 4) fel('uppdrag-antal', `${op.length} öppna`);
    for (const q of op) {
      if (q.typ === 'karavan') { if (q.p >= 0) { const h = hjalte(s, q.h); if (!h || h.upp !== q.id) fel('uppdrag-hjalte', 'karavan utan sin hjälte'); if (!s.win && s.turn > q.sista) fel('uppdrag-tid', `karavan kvar i tur ${s.turn}, sista ${q.sista}`); } }
      if (q.typ === 'odjur' && !s.armies.some(a => a.id === q.arme)) fel('uppdrag-kvar', 'odjuret finns inte');
      if (q.typ === 'skurk' && !(s.sites.some(x => x.i === q.i && !x.done) && s.armies.some(a => a.vill === q.namn && a.i === q.i))) fel('uppdrag-kvar', 'skurken finns inte');
    }
    for (const a of s.armies) if (a.odjur && !op.some(q => q.arme === a.id)) fel('uppdrag-kvar', 'odjur utan uppdrag');
    for (const x of s.sites) if (!x.done && x.kind !== 'chest') {
      const vakt = s.armies.some(a => a.i === x.i && a.owner < 0), h = s.armies.some(a => a.i === x.i && a.hero);
      if (x.kind === 'villain' ? !s.armies.some(a => a.i === x.i && a.vill) : !vakt && !h) fel('plats-utan-vakt', `${x.kind} ${x.grav ? 'gravhög' : ''}`);
      if (x.kind === 'ruin' && h && !s.win) fel('ruin-ej-sokt', 'hjälte står på osökt ruin');
    }
    if (new Set(s.sites.filter(x => !x.done).map(x => x.i)).size !== s.sites.filter(x => !x.done).length) fel('plats-dubbel', 'två platser på samma ruta');
  }

  // ---- en strid
  function uppstallt(s, b) {
    const st = b.st.filter(x => x.n > 0), f = {};
    for (const x of st) { if (f[x.pos]) fel('strid-ruta', `start: två trupper på ruta ${x.pos}, ${st.filter(y => y.side === x.side).length} slag på sidan`); f[x.pos] = 1; if (!(x.pos >= 0 && x.pos < 35)) fel('strid-ruta', `utanför: ${x.pos}`); }
    if (!st.some(x => x.side === 0)) fel('strid-tom', `start: ${st.filter(x => !x.side).length} mot ${st.filter(x => x.side).length} slag, tur ${s.turn}`);
    // de som är med ska vara just de arméer som står med i listan
    for (const [z, ids] of [[0, b.attIds], [1, b.defIds]]) { const v = {}; for (const id of ids) { const a = s.armies.find(a => a.id === id); if (!a) { fel('strid-arme', 'armén finns inte'); continue; } if (a.owner !== (z ? b.dp : b.ao)) fel('strid-arme', `armé med ägare ${a.owner} på sidan ${z ? b.dp : b.ao}`); for (const u of a.units) v[u.t] = (v[u.t] || 0) + u.n; } if (lika(v, antal(b.st.filter(x => x.side === z)))) fel('strid-antal', 'trupperna i striden är inte arméernas'); }
  }
  function runda(b, fore) {
    const upp = {}; if (b.round > 8) fel('strid-rundor', String(b.round)); if (b.round === 8 && !b.done) fel('strid-rundor', 'inte slut efter runda 8');
    for (const x of b.st) {
      const g = fore.st.find(y => y.id === x.id);
      if (!heltal(x.n) || x.n < 0 || x.n > x.n0 || x.n0 !== g.n0) fel('strid-antal', `${x.t} ${x.n} av ${x.n0}`);
      if (g.n === 0 && x.n > 0) fel('strid-antal', `${x.t} uppstod från noll`);
      if (x.n > 0) { if (!(x.hp > 0 && x.hp <= U[x.t].hp)) fel('strid-liv', `${x.t} ${x.hp}`); if (upp[x.pos]) fel('strid-ruta', `runda ${b.round}: två trupper på ruta ${x.pos}`); upp[x.pos] = 1; if (b.obs.includes(x.pos)) fel('strid-ruta', 'står på hinder'); }
    }
    for (const z of [0, 1]) if (!(b.mana[z] >= 0)) fel('mana', String(b.mana[z]));
    if (b.done) { const n = z => b.st.some(x => x.side === z && x.n > 0); if (b.done === 'A' && !n(0) || b.done === 'D' && !n(1) || b.done === 'T' && (!n(0) || !n(1))) fel('strid-slut', `${b.done} men ${n(0)}/${n(1)}`); }
  }
  // guld som händelserna i loggen förklarar
  const GULD = {'h.beloning':1, 'h.kista':1, 'h.odjur':1, 'h.karavan.plundrad':1, 'h.karavan.tagen':1, 'h.karavan.framme':1, 'h.karavan.framme.folk':1, 'h.ruin':1, 'h.ruin.folk':1, 'h.hog':1, 'h.hog.folk':1, 'h.losen':1};
  function guldet(fore, s, n0, var_, plus) { const v = fore.map((g, p) => g + (plus ? plus[p] : 0)); for (const l of s.log.slice(n0)) if (GULD[l.k]) v[l.p] += l.d.g; s.players.forEach((q, p) => { if (q.gold !== v[p]) fel('guld-orsak', `${var_}: spelare ${p} har ${q.gold}, loggen förklarar ${v[p]}`); }); }

  // trupper efter en avslutad strid. A och D: arméerna före, b: striden före finishBattle
  function avslutad(s, b, fore, n0) {
    const ids = [b.attIds, b.defIds], log = s.log.slice(n0), dod = z => b.st.filter(x => x.side === z).reduce((a, x) => a + (x.n0 - x.n) * U[x.t].lead, 0);
    const vinner = b.done === 'A' ? 0 : b.done === 'D' ? 1 : -1;
    for (const z of [0, 1]) {
      const kvar = s.armies.filter(a => ids[z].includes(a.id)), nu = antal(kvar.flatMap(a => a.units)), v = {};
      if (vinner === 1 - z) { if (kvar.length) fel('forlorare-kvar', `sida ${z} ${b.done}`); continue; }
      for (const x of b.st) if (x.side === z) v[x.t] = (v[x.t] || 0) + x.n;
      const min = {...v}, max = {...v}; if (vinner === z) {
        const lak = b.bon && b.bon[z].lak || 0; if (lak) for (const x of b.st) if (x.side === z) { min[x.t] += Math.round((x.n0 - x.n) * lak); max[x.t] = min[x.t]; }
        const p = z ? b.dp : b.ao; if (p >= 0 && s.players[p].fac === 2 && kvar.some(a => a.hero)) max.skelett = (max.skelett || 0) + Math.floor(dod(1 - z) * .15 / 2);
        if (b.broke === 1 - z && kvar.some(a => a.hero)) for (const x of b.st) if (x.side === 1 - z && x.n) max[x.t] = (max[x.t] || 0) + Math.ceil(x.n / 2);
      }
      for (const t of new Set([...Object.keys(max), ...Object.keys(nu)])) if ((nu[t] || 0) < (min[t] || 0) || (nu[t] || 0) > (max[t] || 0)) fel('trupper-strid', `sida ${z} ${b.done}: ${t} ${nu[t] || 0}, ska vara ${min[t] || 0}–${max[t] || 0}`);
    }
    // arméer som inte var med ska vara orörda
    const med = new Set([...b.attIds, ...b.defIds]); for (const a of fore.armies) if (!med.has(a.id)) { const n = s.armies.find(x => x.id === a.id); if (!n) { if (!s.armies.some(x => !x.hero && x.owner === a.owner && x.i === a.i)) fel('trupper-strid', 'en utomstående armé försvann'); } else if (a.hero && lika(antal(a.units), antal(n.units))) fel('trupper-strid', 'en utomstående hjälte fick andra trupper'); }
    if (b.done === 'A') { const h = s.armies.filter(a => b.attIds.includes(a.id) && !(b.help || []).includes(a.id)); if (h.some(a => a.i !== b.i)) fel('segrare-plats', 'segraren står inte på rutan'); const c = s.cities.find(c => c.i === b.i); if (c && c.owner !== b.ao) fel('stad-ej-tagen', `anfallaren vann ${c.name} men staden tillhör ${c.owner}. Trupper hos dem som gick dit: ${h.map(a => led(a.units))}, hos dem som ryckte in: ${s.armies.filter(a => (b.help || []).includes(a.id)).map(a => led(a.units))}`); }
  }
  return {kopia, alltid, skordat, uppstallt, runda, guldet, avslutad, hjalte, led, tak, antal, summa, lika};
}
module.exports = {ny, kopia, klon};
