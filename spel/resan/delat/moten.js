/* Byggd av bygg.mjs från delat/moten.ts. Ändra inte här. 0626be88f253153a */ // Mötena på vägen i Den tomma tronen: små händelser med ett val, som kommer på morgonen när hjälten är ute och reser. Planen: koncept/uppdrag-vilda-trakter.md i ägarens anteckningar.
// Varje möte händer högst en gång på en resa, och spelaren kan stänga av dem. Här finns inga texter. Talen är gissningar tills de är mätta.




/** har: så mycket tycker trakten där hjälten står. tid: resten av dagen går åt */

/** nu: mötet som väntar på svar. sista: dagen för det senaste */


/** dagar mellan mötena, chansen varje morgon efter det, och tacket i en trakt som inte röstar */
export const MOTE = { mellan:6, chans:.2, tack:30 };
export const MOTEN                                         = {
  duellen: [{ id:'dom', tid:true, har:1 }, { id:'vad', kostar:30, chans:.5, guld:80 }],
  bron: [{ id:'bud', tid:true, har:1 }, { id:'bada', kostar:30, folk:['milis', 4] }],
  ryggsacken: [{ id:'kop', kostar:60, sak:'orter'                 }, { id:'ta', guld:45, har:-1 }],
  soldaterna: [{ id:'dina', folk:['svard', 3] }, { id:'hem', har:1 }],
  brollopet: [{ id:'dansa', tid:true, folk:['milis', 5] }, { id:'gava', kostar:40, har:1 }],
  kappan: [{ id:'ta', guld:60, har:-1 }, { id:'stanna', tid:true, har:1 }],
};
export const arMote = (id        )                  => Object.hasOwn(MOTEN, id);
export const motena = (s                            )        => s.bok.moten ||= { haft:[], sista:0, nu:null };

/** En ny morgon. Bara den som är på väg någonstans möter någon, aldrig i en stad */
export function nyttMote(E                             , s     )                   { // any: motorn läser partiets eget slumptal
  const m = motena(s), a = s.armies.find(x => x.owner === 0 && x.hero) , kvar = (Object.keys(MOTEN)               ).filter(x => !m.haft.includes(x)); m.nu = null;
  if (m.av || !kvar.length || s.resa.mal === null || s.resa.strid || s.cities.some(c => c.i === a.i) || s.turn - m.sista < MOTE.mellan || E.rnd(s) >= MOTE.chans) return null;
  m.nu = kvar[Math.floor(E.rnd(s) * kvar.length)] ; m.haft.push(m.nu); m.sista = s.turn; return m.nu;
}
