// Vad gör motorn med order som är fel? node ogiltiga.js      Varje order provas på en kopia av samma parti, i båda motorerna.
'use strict';
const J = x => JSON.parse(JSON.stringify(x));
for (const m of ['spel', 'ts']) {
  const E = require('./motorer/' + m + '.js'), s0 = E.newGame(5, 0); s0.players[0].gold = 5000; const a0 = E.heroes(s0, 0)[0], b0 = E.hire(s0, 0, a0.i), c0 = E.cityAt(s0, a0.i), t0 = c0.can[0], u0 = a0.units[0].t, fiende = E.heroes(s0, 1)[0].id;
  const P = { // namn: order. Rätt svar är ett nej och ett orört parti
    'köp 1,5 trupper':(s, a, b) => E.buy(s, b, t0, 1.5), 'köp "2" (text i stället för tal)':(s, a, b) => E.buy(s, b, t0, '2'), 'köp NaN':(s, a, b) => E.buy(s, b, t0, NaN), 'köp -1':(s, a, b) => E.buy(s, b, t0, -1), 'köp oändligt':(s, a, b) => E.buy(s, b, t0, Infinity), 'köp okänt truppslag':(s, a, b) => E.buy(s, b, 'finnsej', 1),
    'ge 1,5 trupper':(s, a, b) => E.give(s, a, b, u0, 1.5), 'ge "1" (text)':(s, a, b) => E.give(s, a, b, u0, '1'), 'ge NaN':(s, a, b) => E.give(s, a, b, u0, NaN), 'ge till sig själv':(s, a) => E.give(s, a, a, u0, 1), 'ge till en fiende':(s, a) => E.give(s, a, s.armies.find(x => x.id === fiende), u0, 1),
    'marsch som hoppar över kartan':(s, a) => E.march(s, a, [s.cities[1].i]), 'marsch genom vatten eller berg':(s, a) => E.march(s, a, [E.NB[a.i].find(i => !E.cost(s, i)) ?? s.map.findIndex(x => x === 'w')]), 'marsch utanför kartan':(s, a) => E.march(s, a, [99999]), 'marsch med tom väg':(s, a) => E.march(s, a, []), 'marsch utan väg':(s, a) => E.march(s, a, null),
    'värva i en stad man inte äger':s => E.hire(s, 0, s.cities[1].i), 'värva på en ruta utan stad':s => E.hire(s, 0, s.relic), 'värva någon som inte finns':s => E.hire(s, 0, a0.i, 'Ingen'), 'lösa en hjälte som är fri':(s, a) => E.payRansom(s, 0, a.hero), 'svara på en fråga som inte finns':(s, a) => E.valjFynd(s, 0, a.hero, 'bok'), 'ge ett föremål man inte har':(s, a, b) => E.geForemal(s, a, b, 'bok'), 'uppdrag som inte finns':(s, a) => E.valjUppdrag(s, a, 'skydda'), 'överge ett uppdrag man inte har':(s, a) => E.lamnaUppdrag(s, a)};
  console.log(`\n${m === 'spel' ? 'spel/engine.js' : 'TypeScript-motorn'}`);
  for (const [n, f] of Object.entries(P)) {
    const s = J(s0), a = s.armies.find(x => x.id === a0.id), b = s.armies.find(x => x.id === b0.id), fore = JSON.stringify(s); let r, sen = ''; try { r = f(s, a, b); } catch (e) { r = 'kastar ' + e.message; }
    const andrat = JSON.stringify(s) !== fore; if (andrat && /marsch/.test(n)) { try { const v = E.resolveMoves(s); sen = v.steps.length ? `, armén flyttades ${E.dist(a0.i, a.i)} rutor i ${v.steps.length} steg` : v.battles.length ? ', anföll på avstånd' : ', armén blev stående'; } catch (e) { sen = ', sedan kastar motorn: ' + e.message; } } if (andrat && /köp|ge /.test(n)) sen = ', trupperna är nu ' + JSON.stringify(b.units);
    console.log(`${!r && !andrat ? 'ok      ' : 'GODTAS  '} ${n}${!r && !andrat ? '' : `: svar ${typeof r === 'object' ? JSON.stringify(r) : r}${sen}`}`);
  }
}
