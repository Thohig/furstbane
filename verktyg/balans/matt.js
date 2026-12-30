// Alla mått. Ett nytt mått läggs till här och ingen annanstans.
//   id, grupp, namn   grupp är rubriken i tabellen
//   sort              'andel' visas i procent, 'tal' som det är (dec: antal decimaler)
//   vid               vad som ska samlas in under partiet: {start, fore, efter, forflyttat, strid, skord, slut}. Varje funktion får (m, x), där m är måttets eget minne och x är läget, se spela.js
//   varde(m, x)       anropas när partiet är slut. Svaret är ett tal, eller [täljare, nämnare] för en kvot, till exempel [guld, turer]. null: måttet gällde inte i det här partiet
//   finns(har)        falskt om versionen saknar det som mäts, se kannAv i motor.js. Då skrivs "saknas"
//   gissad            finns kan inte avgöras säkert. Måttet visas ändå om något parti gav annat än noll
//   lista             varde ger {namn: tal}, och varje namn blir en egen rad. rad(namn) ger texten
//   djup              visas under Fördjupning och bedöms för sig
//   grans             så stor ska en skillnad vara för att betyda något. Utan grans: 1 procentenhet för andelar, annars 2 % av värdet i A och minst 0,05
'use strict';
const RIKEN = ['Kungariket', 'Bergariket', 'Dödsriket', 'Skogsriket'], PLATSER = ['uppe till vänster', 'uppe till höger', 'nere till vänster', 'nere till höger', 'mitten uppe', 'mitten nere', 'vänster', 'höger'];
const MATT = [], nytt = (...m) => MATT.push(...m);
const sum = a => a.reduce((x, y) => x + y, 0), lagg = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const furstar = b => b.ao >= 0 && b.dp >= 0, raknare = (vid, nar, hur) => ({[vid]:(m, x) => { if (nar(x)) m.n = (m.n || 0) + (hur ? hur(x) : 1); }}), antal = m => m.n || 0;
const medRike = (x, r) => x.riken.indexOf(r), stader = (x, p) => x.s.cities.filter(c => c.owner === p).length;

// ---- vinster
RIKEN.forEach((t, r) => nytt({id:'rike' + r, grupp:'Vinster per rike', namn:t, sort:'andel', varde:(m, x) => medRike(x, r) < 0 ? null : +(x.riken[x.vinnare] === r)}));
PLATSER.forEach((t, k) => nytt({id:'start' + k, grupp:'Vinster per startplats', namn:'Start ' + t, sort:'andel', varde:(m, x) => x.start.includes(t) ? +(x.start[x.vinnare] === t) : null}));
[0, 1, 2, 3].forEach(p => nytt({id:'plats' + p, grupp:'Vinster per spelarnummer', namn:'Spelare ' + p, sort:'andel', varde:(m, x) => p < x.n ? +(x.vinnare === p) : null}));

// ---- den furste som spelar annorlunda. Samma furste mäts i båda versionerna, även där den spelar som vanligt
nytt({id:'avvikare', grupp:'Fursten som spelar annorlunda', namn:'Vinster', sort:'andel', finns:h => h.strategi, varde:(m, x) => +(x.vinnare === x.avvikare)});
RIKEN.forEach((t, r) => nytt({id:'avvikare' + r, grupp:'Fursten som spelar annorlunda', namn:'Vinster som ' + t, sort:'andel', finns:h => h.strategi, varde:(m, x) => x.riken[x.avvikare] === r ? +(x.vinnare === x.avvikare) : null}));

// ---- längd och slut
nytt(
  {id:'turer', grupp:'Partiets längd', namn:'Turer', dec:2, varde:(m, x) => x.s.turn},
  {id:'tidigt', grupp:'Partiets längd', namn:'Slut före två tredjedelar av tiden', sort:'andel', varde:(m, x) => +(x.s.turn < x.E.MAXT * 2 / 3)},
  {id:'relik', grupp:'Vad som avgjorde', namn:'Reliken', sort:'andel', finns:h => h.relik, varde:(m, x) => +(x.s.win.how === 'relic')},
  {id:'stader', grupp:'Vad som avgjorde', namn:'Städerna', sort:'andel', varde:(m, x) => +(x.s.win.how === 'cities')},
  {id:'tid', grupp:'Vad som avgjorde', namn:'Tiden tog slut', sort:'andel', varde:(m, x) => +(x.s.win.how === 'time')},
  {id:'annat', grupp:'Vad som avgjorde', namn:'Något annat', sort:'andel', gissad:true, finns:() => false, varde:(m, x) => +!['relic', 'cities', 'time'].includes(x.s.win.how)},
);

// ---- guld
nytt(
  {id:'guldkvar', grupp:'Guld', namn:'Guld kvar efter order, per furste och tur', dec:0, vid:{efter:(m, x) => { m.g = (m.g || 0) + x.s.players[x.p].gold; m.t = (m.t || 0) + 1; }}, varde:m => [m.g, m.t]},
  ...[5, 10, 15].map(t => ({id:'guldkvar' + t, grupp:'Guld', namn:`Guld kvar efter order tur ${t}, per furste`, dec:0, vid:{efter:(m, x) => { if (x.s.turn === t) { m.g = (m.g || 0) + x.s.players[x.p].gold; m.t = (m.t || 0) + 1; } }}, varde:m => m.t ? [m.g, m.t] : null})),
  {id:'guldslut', grupp:'Guld', namn:'Guld vid partiets slut, per furste', dec:0, varde:(m, x) => sum(x.s.players.map(q => q.gold)) / x.n},
  {id:'inkomst', grupp:'Guld', namn:'Inkomst per furste och tur', dec:0, finns:h => h.inkomst, vid:{forflyttat:(m, x) => { m.g = (m.g || 0) + sum(x.s.players.map((_, p) => x.E.income(x.s, p))); m.t = (m.t || 0) + x.n; }}, varde:m => [m.g || 0, m.t || 0]},
  {id:'guldtrupper', grupp:'Guld', namn:'Guld för trupper, per furste', dec:0, vid:raknare('efter', x => x.kop.truppguld, x => x.kop.truppguld), varde:(m, x) => antal(m) / x.n},
  {id:'guldhjaltar', grupp:'Guld', namn:'Guld för hjältar, per furste', dec:0, vid:raknare('efter', x => x.kop.hjalteguld, x => x.kop.hjalteguld), varde:(m, x) => antal(m) / x.n},
);

// ---- datorns köp: hur många furstar som använder dem, hur ofta och för hur mycket. En vara räknas när den delas ut, så den som förlorar lotten om den syns inte
const kopt = (id, namn, har, ganger, guld) => nytt(
  {id:id + 'andel', grupp:'Datorns köp', namn:namn + ', furstar som gör det någon gång', sort:'andel', finns:har, vid:{efter:(m, x) => { if (ganger(x)) (m.p ||= new Set()).add(x.p); }}, varde:(m, x) => [m.p ? m.p.size : 0, x.n]},
  {id:id + 'ganger', grupp:'Datorns köp', namn:namn + ', gånger per furste', dec:2, finns:har, vid:raknare('efter', ganger, ganger), varde:(m, x) => antal(m) / x.n},
  {id:id + 'guld', grupp:'Datorns köp', namn:namn + ', guld per furste', dec:0, finns:har, vid:raknare('efter', guld, guld), varde:(m, x) => antal(m) / x.n});
kopt('vakt', 'Stärker stadsvakten', h => h.stadsvakt, x => +(x.kop.vakt > 0), x => x.kop.vaktguld);
kopt('lego', 'Hyr legoknektar', h => h.legoknektar, x => x.kop.legoganger, x => x.kop.legoguld);
nytt(
  {id:'kopmanandel', grupp:'Datorns köp', namn:'Köper av köpmannen, furstar som gör det någon gång', sort:'andel', finns:h => h.kopman, varde:(m, x) => [new Set(x.kopman.map(k => k.p)).size, x.n]},
  {id:'kopmanganger', grupp:'Datorns köp', namn:'Köper av köpmannen, gånger per furste', dec:2, finns:h => h.kopman, varde:(m, x) => x.kopman.length / x.n},
  {id:'kopmanguld', grupp:'Datorns köp', namn:'Köper av köpmannen, guld per furste', dec:0, finns:h => h.kopman, varde:(m, x) => sum(x.kopman.map(k => k.g)) / x.n},
  {id:'stadsvakt', grupp:'Datorns köp', namn:'Köpt stadsvakt per furste, i ledarskap', dec:1, finns:h => h.stadsvakt, vid:raknare('efter', x => x.kop.vakt, x => x.kop.vakt), varde:(m, x) => antal(m) / x.n},
  {id:'legoknektar', grupp:'Datorns köp', namn:'Legoknektar per furste, i ledarskap', dec:1, finns:h => h.legoknektar, vid:raknare('efter', x => x.kop.lego, x => x.kop.lego), varde:(m, x) => antal(m) / x.n},
  // visas bara när det finns sådant guld: då har spelet fått något nytt att köpa, som ska få egna mått
  {id:'guldannat', grupp:'Datorns köp', namn:'Guld till något som verktyget inte känner till, per furste', dec:1, gissad:true, finns:() => false, vid:raknare('efter', x => x.kop.annat, x => x.kop.annat), varde:(m, x) => antal(m) / x.n},
);

// ---- strider mellan furstar
nytt(
  {id:'strider', grupp:'Strider', namn:'Strider mellan furstar per parti', dec:2, vid:raknare('strid', x => furstar(x.b)), varde:antal},
  {id:'neutrala', grupp:'Strider', namn:'Strider mot neutrala per parti', dec:2, vid:raknare('strid', x => !furstar(x.b)), varde:antal},
  {id:'forsta', grupp:'Strider', namn:'Första striden mellan furstar, tur', dec:2, vid:{strid:(m, x) => { if (furstar(x.b)) m.t ||= x.s.turn; }}, varde:m => m.t || null},
  {id:'anfallare', grupp:'Strider', namn:'Anfallaren vinner mot en furste', sort:'andel', vid:{strid:(m, x) => { if (furstar(x.b)) { m.a = (m.a || 0) + (x.b.done === 'A'); m.n = (m.n || 0) + 1; } }}, varde:m => m.n ? [m.a, m.n] : null},
  {id:'oavgjort', grupp:'Strider', namn:'Oavgjort mellan furstar', sort:'andel', vid:{strid:(m, x) => { if (furstar(x.b)) { m.a = (m.a || 0) + (x.b.done === 'T'); m.n = (m.n || 0) + 1; } }}, varde:m => m.n ? [m.a, m.n] : null},
  {id:'ronder', grupp:'Strider', namn:'Rundor per strid mellan furstar', dec:2, vid:{strid:(m, x) => { if (furstar(x.b)) { m.a = (m.a || 0) + x.b.round; m.n = (m.n || 0) + 1; } }}, varde:m => m.n ? [m.a, m.n] : null},
  {id:'moral', grupp:'Strider', namn:'Strider där moralen brister', sort:'andel', vid:{strid:(m, x) => { m.a = (m.a || 0) + (x.b.broke != null); m.n = (m.n || 0) + 1; }}, varde:m => m.n ? [m.a, m.n] : null},
  {id:'fredsbrott', grupp:'Strider', namn:'Partier där någon bryter freden', sort:'andel', finns:h => h.fred, varde:(m, x) => +x.s.brott.some(Boolean)},
);

// ---- städer
nytt(
  {id:'stadsbyten', grupp:'Städer', namn:'Stadsbyten per parti', dec:2, finns:h => h.hist, varde:(m, x) => x.s.hist.length},
  {id:'stadfurste', grupp:'Städer', namn:'Städer tagna från en annan furste', dec:2, finns:h => h.hist, varde:(m, x) => x.s.hist.filter(h => h[2] >= 0).length},
  {id:'huvudstad', grupp:'Städer', namn:'Huvudstäder som faller', dec:2, finns:h => h.hist, varde:(m, x) => x.s.hist.filter(h => h[2] >= 0 && x.s.cities[h[1]].cap).length},
  {id:'stadvinnare', grupp:'Städer', namn:'Vinnarens städer vid slutet', dec:2, varde:(m, x) => stader(x, x.vinnare)},
  {id:'stadneutral', grupp:'Städer', namn:'Neutrala städer kvar vid slutet', dec:2, varde:(m, x) => stader(x, -1)},
);

// ---- trupper och hjältar
nytt(
  {id:'trupper', grupp:'Trupper och hjältar', namn:'Köpta trupper per furste, i ledarskap', dec:0, vid:raknare('efter', x => 1, x => x.kop.ledarskap), varde:(m, x) => antal(m) / x.n},
  {id:'hjaltar', grupp:'Trupper och hjältar', namn:'Värvade hjältar per furste', dec:2, vid:raknare('efter', x => x.kop.hjaltar.length, x => x.kop.hjaltar.length), varde:(m, x) => antal(m) / x.n},
  {id:'fallna', grupp:'Trupper och hjältar', namn:'Besegrade hjältar per furste', dec:2, vid:raknare('strid', x => x.fallna, x => x.fallna), varde:(m, x) => antal(m) / x.n},
  {id:'losen', grupp:'Trupper och hjältar', namn:'Utlösta hjältar per furste', dec:2, vid:raknare('efter', x => x.kop.losta, x => x.kop.losta), varde:(m, x) => antal(m) / x.n},
  {id:'niva', grupp:'Trupper och hjältar', namn:'Högsta hjältenivån vid slutet', dec:2, varde:(m, x) => Math.max(0, ...x.s.players.flatMap(q => q.heroes.map(h => h.lvl || 0)))},
);

// ---- föremål, kartbitar och uppdrag
const logg = (...k) => ({slut:(m, x) => { m.n = sum(k.map(q => x.logg[q] || 0)); }}), harLogg = k => h => h.uppdrag && h.nycklar.includes(k);
nytt(
  {id:'foremal', grupp:'Föremål och uppdrag', namn:'Föremål som kommit i spel per parti', dec:2, finns:h => h.foremal, varde:(m, x) => x.sedda.size},
  {id:'foremalvinnare', grupp:'Föremål och uppdrag', namn:'Föremål hos vinnaren vid slutet', dec:2, finns:h => h.foremal, varde:(m, x) => sum(x.s.players[x.vinnare].heroes.map(h => (h.fm || []).length))},
  {id:'bitar', grupp:'Föremål och uppdrag', namn:'Kartbitar hos den som har flest', dec:2, finns:h => h.relik, varde:(m, x) => Math.max(...x.s.players.map(q => (q.pieces || []).length))},
  {id:'karavan', grupp:'Föremål och uppdrag', namn:'Karavaner framme per parti', dec:2, finns:harLogg('h.karavan.framme'), vid:logg('h.karavan.framme', 'h.karavan.framme.folk'), varde:antal},
  {id:'plundrad', grupp:'Föremål och uppdrag', namn:'Plundrade karavaner per parti', dec:2, finns:harLogg('h.karavan.plundrad'), vid:logg('h.karavan.plundrad'), varde:antal},
  {id:'odjur', grupp:'Föremål och uppdrag', namn:'Fällda odjur per parti', dec:2, finns:harLogg('h.odjur'), vid:logg('h.odjur'), varde:antal},
  {id:'skurkar', grupp:'Föremål och uppdrag', namn:'Skurkar som byter sida per parti', dec:2, finns:harLogg('h.skurk.bytte'), vid:logg('h.skurk.bytte'), varde:antal},
);

// ---- fördjupning
const per = (id, namn, dec, vid, varde, finns) => RIKEN.forEach((t, r) => nytt({id:id + r, grupp:namn, namn:t, dec, djup:true, finns, vid, varde:(m, x) => medRike(x, r) < 0 ? null : varde(m, x, medRike(x, r))}));
for (const [h, t] of [['relic', 'reliken'], ['cities', 'städerna'], ['time', 'tiden']]) RIKEN.forEach((rt, r) => nytt({id:h + r, grupp:'Vem som vinner när ' + t + ' avgör', namn:rt, sort:'andel', djup:true, varde:(m, x) => x.s.win.how === h && medRike(x, r) >= 0 ? +(x.riken[x.vinnare] === r) : null}));
const perFurste = f => ({efter:(m, x) => { m[x.p] = (m[x.p] || 0) + f(x); m.t = x.s.turn; }});
per('guldrike', 'Guld kvar efter order per tur', 0, perFurste(x => x.s.players[x.p].gold), (m, x, p) => [m[p], m.t]);
per('trupprike', 'Köpta trupper i ledarskap', 0, perFurste(x => x.kop.ledarskap), (m, x, p) => m[p]);
per('hjalterike', 'Värvade hjältar', 2, perFurste(x => x.kop.hjaltar.length), (m, x, p) => m[p]);
per('koprike', 'Guld till stadsvakt, legoknektar och köpman', 0, {efter:(m, x) => { m[x.p] = (m[x.p] || 0) + x.kop.vaktguld + x.kop.legoguld; }}, (m, x, p) => (m[p] || 0) + sum(x.kopman.filter(k => k.p === p).map(k => k.g)), h => h.stadsvakt || h.kopman || h.legoknektar);
per('stadrike', 'Städer vid slutet', 2, undefined, (m, x, p) => stader(x, p));
nytt(
  {id:'slag', grupp:'Köpta trupper per slag, antal per parti', lista:true, djup:true, dec:1, rad:t => t, vid:{efter:(m, x) => { for (const t in x.kop.slag) lagg(m, t, x.kop.slag[t]); }}, varde:m => m},
  {id:'klass', grupp:'Värvade hjältar per klass, antal per parti', lista:true, djup:true, dec:2, rad:t => t, finns:h => h.klasser, vid:{efter:(m, x) => x.kop.hjaltar.forEach(h => h.klass && lagg(m, h.klass))}, varde:m => m},
  // Allt som motorn själv berättar om. Här syns nya saker i spelet även innan de har fått egna mått.
  {id:'logg', grupp:'Händelser i motorns logg, antal per parti', lista:true, djup:true, dec:2, rad:k => '`' + k + '`', varde:(m, x) => x.logg},
);
if (new Set(MATT.map(m => m.id)).size !== MATT.length) throw new Error('två mått har samma id');
module.exports = {MATT, RIKEN, PLATSER};
