// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Partiets klockor (Ur i server/klocka.ts) med namn. Ingår i kontrollsumman, så att en ändrad tid syns i samma steg.

/** namn → när klockan går ut, i partiets tid. En fryst klocka har i stället tiden som är kvar, med ett f före */
export const klockorna = parti => Object.fromEntries([parti.ur, parti.liv].flatMap(u => [...(u?.tider ?? [])].map(([namn, t]) => [namn, t.avbryt ? t.fran + t.kvar : `f${t.kvar}`])));
const s = ms => `${+(ms / 1000).toFixed(1)} s`;
export const klocktext = x => (x === undefined ? 'finns inte' : typeof x === 'string' ? `står still med ${s(+x.slice(1))} kvar` : `går ut vid ${s(x)}`);
/** tider och gränser som versionen har ändrat sedan bandet gjordes. Uppspelningen använder bandets, och versionens egna för dem som inte fanns då */
export function andradeTal(version, v) {
  return [['tiden', version.tider, v.TIDER], ['gränsen', version.granser, v.GRANSER]].flatMap(([vad, a, b]) => Object.keys(a).filter(k => k in b && a[k] !== b[k]).map(k => `${vad} ${k}: ${a[k]}  ->  ${b[k]}`));
}
