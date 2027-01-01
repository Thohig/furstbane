// Ett parti steg för steg, med rätt ström till varje steg och utan klockor och nät. parti.ts bestämmer när, den här filen gör det.
//   nyttParti → borjaTur → (planeraDator, svaraOrder) → marschera → raknaRunda … → avslutaAlla → skorda → borjaTur …
// Efter ett fel i något steg får läget inte användas vidare: läs in det senast sparade.
import { Engine } from '../delat/motor.ts';
import type { Motorstridshandelse, Parti, Plats, Platsval, Strid, Stridsorder } from '../delat/motor.ts';
import { betalaLosen } from '../delat/order.ts';
import type { Langd, Seger } from '../delat/protokoll.ts';
import { efterStrid, foreStrid } from '../delat/segerrapport.ts';
import { marscherat, rattaMinne, svaraFynd } from '../delat/vy.ts';
import type { Marsch, Partilage, Svar } from '../delat/vy.ts';
import { nyMiljo } from './miljo.ts';
import { ETIKETT } from './slump.ts';
import type { Slump } from './slump.ts';

const kopia = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Ett nytt parti, redo för orderfasen i tur 1. odet: med Ödets kort. Tomma platser räknas bort */
export function nyttParti(h: Slump, platser: readonly Platsval[], langd: Langd = 'normal', odet = false): Partilage {
  const S = Engine.newGame(h.tal(ETIKETT.ai), 0, platser, h.strom(ETIKETT.karta), langd === 'kort' ? langd : undefined);
  if (odet) S.odda = []; // Ödets kort och jokern, se odeTur i motorn
  const l: Partilage = {
    S, bas: S, manniskor: S.players.flatMap((q, p) => (q.typ === 'manniska' ? [p] : [])),
    mal: {}, malBas: {}, minne: S.players.map(() => []), minneEfter: null, losen: [], miljo: nyMiljo(h, S),
  };
  borjaTur(l);
  return l;
}

/** Efter skörden, när rapporterna är hämtade med rapportFor: de töms här */
export function borjaTur(l: Partilage): void {
  const { S } = l, E = Engine.motorFor(S);
  S.log = [];
  // ett mål visas så länge hjälten har väg kvar
  l.mal = Object.fromEntries(S.armies.filter(a => a.path.length && Object.hasOwn(l.mal, a.id)).map(a => [a.id, l.mal[a.id]]));
  l.minne = (l.minneEfter ?? l.minne).map((m, p) => { if (!l.manniskor.includes(p)) return []; const v = E.vis(S, p); return rattaMinne(m, S, i => !!v[i]); });
  l.minneEfter = null; l.losen = [];
  l.bas = kopia(S); l.malBas = { ...l.mal };
}

/** Orderfasen är slut. Svaret räcker för allas marschvy */
export function marschera(h: Slump, l: Partilage): Marsch {
  if (marscherat(l)) throw new Error('marschen har redan gått');
  const { S, bas } = l, E = Engine.motorFor(S);
  betalaLosen(l);
  // de värvade ligger sist, i den ordning orderna kom. Turen ska inte bero på vem som var snabbast
  const gamla = bas.armies.length;
  S.armies = [...S.armies.slice(0, gamla), ...S.armies.slice(gamla).sort((a, b) => a.id - b.id)];
  const tittar = (p: Plats) => l.manniskor.includes(p), tomt = Array<number>(E.N).fill(0);
  const syn = () => S.players.map((_, p) => (tittar(p) ? E.vis(S, p) : tomt));
  const fore = syn(), armeer = kopia(S.armies), hjaltar = S.players.flatMap((q, p) => q.heroes.map(x => ({ p, id: x.id, name: x.name, lvl: x.lvl, klass: x.klass })));
  const { steps, battles } = h.steg(S, ETIKETT.marsch(S.turn), () => E.resolveMoves(S)), efter = syn();
  const alla = [...S.map.keys()], V = efter.map((v, p) => alla.filter(i => v[i] || fore[p][i])), nytt = V.map((v, p) => v.filter(i => !bas.seen[p][i]));
  V.forEach((v, p) => { for (const i of v) S.seen[p][i] = 1; });
  // Alla rutor i V, även de som bara syntes före: varje steg dit står i marschen, så en kista som togs i förbifarten är ingen hemlighet
  l.minneEfter = l.minne.map((m, p) => { if (!tittar(p)) return []; const syns = new Set(V[p]); return rattaMinne(m, S, i => syns.has(i)); });
  return { tur: S.turn, armeer, hjaltar, steg: steps, strider: battles, V, nytt };
}

/** En stridsrunda med sidornas order. Strider får räknas i vilken ordning som helst */
export const raknaRunda = (h: Slump, S: Parti, b: Strid, anfall: Stridsorder, forsvar: Stridsorder): Motorstridshandelse[] =>
  h.steg(S, ETIKETT.strid(S.turn, b.i, b.round + 1), () => Engine.battleRound(S, b, anfall, forsvar));
/** Datorn spelar båda sidor tills striden är avgjord */
export function avgorStrid(h: Slump, S: Parti, b: Strid): void {
  while (!b.done) raknaRunda(h, S, b, Engine.aiBattle(b, 0), Engine.aiBattle(b, 1));
}
/** nr är stridens plats i Marsch.strider. Alla avslutas i den ordningen, när alla är avgjorda */
export const avslutaStrid = (h: Slump, S: Parti, b: Strid, nr: number): void =>
  h.steg(S, ETIKETT.avslut(S.turn, nr), () => Engine.motorFor(S).finishBattle(S, b));
/** Avslutar alla strider i motorns ordning. Svaret har en segerrapport för varje spelare som tittade på sin egen strid, annars null */
export function avslutaAlla(h: Slump, S: Parti, strider: readonly Strid[], tittar: (nr: number, p: Plats) => boolean): (Seger | null)[] {
  const ut: (Seger | null)[] = S.players.map(() => null);
  strider.forEach((b, nr) => {
    const fore = [b.ao, b.dp].filter(p => p >= 0 && tittar(nr, p)).map(p => ({ p, f: foreStrid(S, b, p) })), n = S.log.length;
    avslutaStrid(h, S, b, nr);
    for (const { p, f } of fore) ut[p] = efterStrid(f, S, p, S.log.slice(n));
  });
  return ut;
}

/**
 * Svaren läggs in först här, ordnade, så att det inte spelar roll vem som svarade först. En hjältes egna svar behåller sin ordning.
 * Obesvarade kistor ger guld, och obesvarade fynd avgör motorn. En fråga om en kista finns alltid kvar, men ett fynd försvinner när hjälten slås av en annan furste.
 */
export function skorda(h: Slump, l: Partilage, svar: readonly Svar[]): void {
  const { S } = l, E = Engine.motorFor(S), etikett = ETIKETT.skord(S.turn);
  const ordnade = [...svar].sort((a, b) => a.p - b.p || a.h - b.h);
  for (const x of ordnade) if (x.typ === 'kista' && !E.svara(S, x.p, x.h, x.val)) throw new Error('svaret hör inte till någon fråga');
  S.players.forEach((_, p) => svaraFynd(S, p, ordnade));
  const sedd = S.seen.map(x => [...x]); h.steg(S, etikett, () => E.harvest(S));
  // det som spejarna berättar om: rutor som blev kända utan att synas under marschen
  l.minneEfter = (l.minneEfter ?? l.minne).map((m, p) => (l.manniskor.includes(p) ? rattaMinne(m, S, i => !sedd[p][i] && !!S.seen[p][i]) : []));
}
