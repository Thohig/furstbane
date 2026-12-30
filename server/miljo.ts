// Partiets miljöer: öken, träsk och så vidare, ett tecken per ruta. Bara utseende. Texten räknas ut en gång när partiet skapas och är hemlig:
// delat/vy.ts skickar bara tecknen på rutor som spelaren har sett. Reglerna för hur miljöerna läggs ut finns i delat/miljo.ts, som görs av spel/miljo.js.
import { Engine } from '../delat/motor.ts';
import type { Parti } from '../delat/motor.ts';
import { Miljo } from '../delat/miljo.ts';
import type { Omraden } from '../delat/miljo.ts';
import { ETIKETT } from './slump.ts';
import type { Slump } from './slump.ts';

const DX = .95 * Math.sqrt(3), DY = .95 * 1.5;
/** 31 punkter per ruta, samma som i spel/miljo.js: det som täcker mest av rutan gäller */
const PUNKT: [number, number][] = [[0, 0]];
for (const r of [.25, .5, .72]) for (let k = 0; k < 10; k++) PUNKT.push([r * Math.cos(k * .6283 + r), r * Math.sin(k * .6283 + r)]);

/**
 * I ensamspelet följer allt av ett enda tal på 32 bitar. Så få går att pröva igenom, och den som har sett en bit av kartan kunde då räkna fram resten.
 * Här ger talet bara vilka miljöer som finns och ungefär hur de ligger. Områdenas mitt och gränsernas slingor har egna strömmar ur partinyckeln.
 */
export function nyMiljo(h: Slump, S: Parti): string {
  const { W, H } = Engine.motorFor(S);
  const flytta = (RG: Omraden) => {
    const nx = Math.max(...RG.C.map(c => c.i)) + 1, ny = Math.max(...RG.C.map(c => c.j)) + 1, lage = h.strom(ETIKETT.miljolage);
    for (const c of RG.C) { c.x = DX * W * (c.i + .5 + (lage() - .5) * .5) / nx; c.y = DY * H * (c.j + .5 + (lage() - .5) * .5) / ny; }
    RG.sd = h.tal(ETIKETT.miljobrus) | 0;
  };
  if (Miljo.ny) return Miljo.ny(h.tal(ETIKETT.miljo), S.map, W, H, flytta); // åtta miljöer
  const RG = Miljo.regioner(h.tal(ETIKETT.miljo), W, H); flytta(RG); // fyra miljöer
  let text = '';
  for (let i = 0; i < W * H; i++) {
    const r = Math.floor(i / W), x = DX * (i % W + .5 * (r & 1)), y = DY * r, v = [0, 0, 0, 0, 0];
    for (const [a, b] of PUNKT) {
      const u = [0, 0, 0, 0]; Miljo.vid(RG, x + a, y + b, u, 0);
      for (let k = 0; k < 4; k++) v[k] += u[k];
      v[4] += 1 - u[0] - u[1] - u[2] - u[3];
    }
    text += `${Miljo.TECKEN.slice(0, 4)}.`[v.indexOf(Math.max(...v))];
  }
  return text;
}
