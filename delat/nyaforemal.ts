// De 24 föremålen som bara finns i Den tomma tronen. Talen är godkända av ägaren, se koncept/nya-foremal.md.
// Motorn läser bonusen ur sin tabell FOREMAL. Där läggs de så att de går att slå upp men aldrig räknas upp: det vanliga spelet drar föremål ur samma tabell och får aldrig dela ut dem.
import type { Foremalsdata } from '../motor/typer.ts';
import type { Kroppsplats } from './utrustning.ts';
export type Nytt = 'kroningssvard' | 'haroldfana' | 'rep' | 'glodmask' | 'benlur' | 'timglas' | 'slagruta' | 'flojt' | 'spegel' | 'sandaler' | 'vargskinn' | 'broddar' | 'rokpulver' | 'parla' | 'rostkrona' | 'kniv' | 'skold' | 'dubbelvaska'
  | 'amulett' | 'ormskinn' | 'ljusspegel' | 'ormenspipa' | 'fjallmantel' | 'parlkrona';
/** trakt: finns bara där. forbannad: har en baksida. namngiven: går inte att sälja. b: det som motorn räknar */
export interface Nyttdata { plats: Kroppsplats; trakt?: string; forbannad?: 1; namngiven?: 1; b: Omit<Foremalsdata, 'v'> }
export const NYA: { readonly [f in Nytt]: Nyttdata } = {
  kroningssvard:{plats:'vapen', trakt:'kungariket', namngiven:1, b:{nar:.07}}, haroldfana:{plats:'baner', trakt:'kungariket', b:{led:5}},
  rep:{plats:'balte', trakt:'bergariket', b:{}}, glodmask:{plats:'balte', trakt:'bergariket', b:{sikt:1}},
  benlur:{plats:'baner', trakt:'dodsriket', b:{}}, timglas:{plats:'smycke', trakt:'dodsriket', b:{}},
  slagruta:{plats:'balte', trakt:'skogsriket', b:{}}, flojt:{plats:'balte', trakt:'skogsriket', b:{}},
  spegel:{plats:'smycke', trakt:'oknen', b:{}}, sandaler:{plats:'stovlar', trakt:'oknen', b:{}},
  vargskinn:{plats:'rustning', trakt:'snolandet', b:{varn:.03}}, broddar:{plats:'stovlar', trakt:'snolandet', b:{marsch:1}},
  rokpulver:{plats:'balte', trakt:'trasket', b:{}}, parla:{plats:'smycke', trakt:'trasket', forbannad:1, b:{guld:25}},
  rostkrona:{plats:'smycke', trakt:'ruinlandet', forbannad:1, b:{led:8}}, kniv:{plats:'vapen', trakt:'ruinlandet', forbannad:1, b:{}},
  skold:{plats:'rustning', trakt:'kusten', b:{varn:.03}}, dubbelvaska:{plats:'balte', trakt:'kusten', b:{}},
  amulett:{plats:'smycke', b:{}}, ormskinn:{plats:'rustning', forbannad:1, b:{varn:.04}},
  ljusspegel:{plats:'smycke', b:{sikt:1}}, ormenspipa:{plats:'baner', b:{}}, fjallmantel:{plats:'rustning', b:{varn:.05}}, parlkrona:{plats:'smycke', forbannad:1, namngiven:1, b:{led:8, guld:25}},
};
/** två delar och det de blir */
export const PAR: readonly (readonly [Nytt, Nytt, Nytt])[] = [['spegel', 'glodmask', 'ljusspegel'], ['benlur', 'flojt', 'ormenspipa'], ['amulett', 'ormskinn', 'fjallmantel'], ['rostkrona', 'parla', 'parlkrona']];
/** dagar mellan gångerna, verkan i strid och risken per dag att förbannelsen skickar någon */
export const NYTAL = {timglas:10, flojt:10, pipa:5, rok:10, vakt:1.15, skott:.03, knivSteg:.01, knivMax:.08, jagad:.1, djur:.08, slagruta:3, spegel:6, vaska:4, fynd:.25, los:.06, bakhall:.5};
export const arNytt = (f: string): f is Nytt => Object.hasOwn(NYA, f);
export function medForemal<M>(E: M): M {
  const F = (E as { FOREMAL: { [f: string]: Foremalsdata } }).FOREMAL;
  for (const f in NYA) if (!Object.hasOwn(F, f)) Object.defineProperty(F, f, { value: { v:0, ...NYA[f as Nytt].b }, enumerable:false }); return E;
}
