/* Byggd av bygg.mjs från delat/varelser.ts. Ändra inte här. 31b7735a590175d6 */ // Varelserna i Den tomma tronen. De läggs till bland motorns trupper av den som kör äventyret och står aldrig i E.WILD, så det vanliga spelet möter eller säljer dem aldrig.
// Talen är mätta och godkända av ägaren, se koncept/varelser-fran-ormtornet.md.

export const VARELSER                                         = {
  ormyngel:  {hp:9,   d:[1, 4],   spd:3, lead:4, noret:1},
  fjallhund: {hp:13,  d:[2, 5],   spd:4, lead:5, pack:1},
  blekkryp:  {hp:18,  d:[2, 4],   spd:3, lead:6},
  fladder:   {hp:6,   d:[1, 3],   spd:5, lead:3, fly:1, noret:1},
  fjallvakt: {hp:22,  d:[3, 5],   spd:2, lead:7},
  ruvare:    {hp:150, d:[16, 26], spd:2, lead:45},
  benvakt:   {hp:70,  d:[10, 16], spd:3, lead:24},
  stororm:   {hp:260, d:[30, 46], spd:4, lead:60, splash:1},
};
/** Motorns trupptabell är gemensam för alla kartor, så det räcker en gång. De går att slå upp men räknas aldrig upp. Gör ingenting om de redan finns */
export function medVarelser   (E   )    { const U = (E                                        ).U; for (const t in VARELSER) if (!Object.hasOwn(U, t)) Object.defineProperty(U, t, { value: VARELSER[t], enumerable:false }); return E; }
