// Fursten värvar alltid en viss klass när den värvar, så länge den finns kvar. I övrigt spelar den som datorn. Exempel: --strategi varva:krigare
// Svarar på frågan om en klass alltid är bäst. Villkoren för när och var är samma som i datorns egen aiPlan.
'use strict';
module.exports = klass => ({
  namn:'värvar alltid ' + klass,
  kolla(E) { if (!E.KLASS || !E.varvbara) throw new Error('Motorn har inga hjälteklasser'); if (!E.KLASS[klass]) throw new Error(`Ingen klass heter "${klass}". Välj mellan ${Object.keys(E.KLASS).join(', ')}`); },
  order({E, s, p, dator}) {
    const q = s.players[p], egna = s.cities.filter(c => c.owner === p), x = E.varvbara(s, p).find(x => x.klass === klass);
    if (x && egna.length && q.heroes.length < Math.min(E.MAXH, 1 + egna.length / 2) && q.gold >= E.hireCost(s, p) + 60) {
      const lager = c => c.can.reduce((a, t) => a + (t === c.can[0] ? 0 : Math.floor(c.stock[t]) * E.U[t].lead), 0); E.hire(s, p, egna.reduce((a, c) => lager(c) > lager(a) ? c : a).i, x.namn);
    }
    dator();
  },
});
