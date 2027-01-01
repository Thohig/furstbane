// Order (PLAN.md 3.3 och 3.4). Regeln: ett avslag får bara bero på det som står i spelarens vy, annars är ordern en fråga om det dolda.
//   svaraOrder(h, l, p, m)   tar emot meddelandet o och ger svaren till spelaren. Det är den servern anropar
//   kolla(P, p, o)           går ordern? P är vyn i motorns form (somParti)
//   utfor(h, l, P, p, o)     utför en order som kolla har godtagit. Får inte avvisa något, utan kastar ett fel om motorn gör det
//   planeraDator(l, p)       datorns order för en plats          betalaLosen(l)   när orderfasen är slut
//   stridsorder(b, sida, ord, magi)   en sidas order i en runda
import { Engine } from './motor.ts';
import type { Arme, Foremalsnamn, Loggorder, Magi, Parti, Plats, Ruta, Sida, Strid, Stridsorder, Truppslag } from './motor.ts';
import type { FranServer, In, Kod, Order } from './protokoll.ts';
import { egetFor, marscherat, somParti, vyFor } from './vy.ts';
import type { Hemligt, Partilage, Vyparti } from './vy.ts';

const kopia = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const helt = (n: unknown, min: number, max: number) => Number.isInteger(n) && (n as number) >= min && (n as number) <= max;
const arSlag = (t: string): t is Truppslag => Object.hasOwn(Engine.U, t);

// ---- kontrollen, bara mot vyn
export function kolla(P: Vyparti, p: Plats, o: Order): boolean {
  const E = Engine.motorFor(P), jag = P.players[p];
  const arme = (id: number) => P.armies.find(a => a.id === id && a.owner === p && a.hero);
  const hjalte = (id: number) => jag.heroes.find(x => x.id === id);
  switch (o.o) {
    case 'marsch': {
      const a = arme(o.a);
      if (!a || !helt(o.till, 0, E.N - 1) || o.till === a.i) return false;
      if (!a.units.length && P.armies.some(x => x.i === o.till && x.owner !== p)) return false; // en ensam hjälte anfaller inte
      return !!E.findPath(P, p, a.i, o.till)?.length; // vatten och berg går inte att gå till
    }
    case 'stopp': return !!arme(o.a);
    case 'grav': {
      const a = arme(o.a);
      return !!a && typeof o.pa === 'boolean' && (!o.pa || (jag.pieces.length >= E.DIG && !E.cityAt(P, a.i) && !E.siteAt(P, a.i)));
    }
    case 'kop': {
      const a = arme(o.a);
      return !!a && arSlag(o.slag) && helt(o.n, 1, E.buyMax(P, a, o.slag));
    }
    case 'ge': {
      const a = arme(o.a), b = arme(o.till);
      if (!a || !b || a === b || a.i !== b.i || !arSlag(o.slag)) return false;
      return helt(o.n, 1, Math.min(a.units.find(u => u.t === o.slag)?.n ?? 0, E.canAdd(P, b, o.slag)));
    }
    case 'varva': {
      if (!helt(o.i, 0, E.N - 1) || E.cityAt(P, o.i)?.owner !== p || jag.heroes.length >= E.MAXH || jag.gold < E.hireCost(P, p)) return false;
      return o.namn === undefined || E.varvbara(P, p).some(x => x.namn === o.namn); // utan namn tar motorn nästa lediga
    }
    case 'losen': {
      const x = hjalte(o.h);
      return !!x && x.by != null && x.back > 0 && jag.gold >= E.ransom(x);
    }
    case 'foremal': {
      const K = kopia({ ...P, map: [], road: [], seen: [] }), a = arme(o.a), b = arme(o.till), i = (x: Arme) => K.armies.find(y => y.id === x.id)!;
      return !!a && !!b && E.geForemal(K, i(a), i(b), o.f as Foremalsnamn);
    }
    case 'fynd': return !!E.fyndFor(P, p).find(x => x.h === o.h)?.val.includes(o.bort as Foremalsnamn);
    case 'uppdrag': {
      const a = arme(o.a);
      return !!a && (o.val === null || (Object.hasOwn(P.uppval, a.hero) && P.uppval[a.hero].some(x => x.val === o.val)));
    }
    case 'lamna-uppdrag': { const a = arme(o.a); return !!a && !!hjalte(a.hero)?.upp; }
    // köpen. En vara som har sålts sedan spelaren såg den godtas: annars vore svaret en fråga om de andras köp
    case 'vakt': return arSlag(o.slag) && E.forstarkHinder(P, p, o.i, o.slag, o.n) === null;
    case 'vara': { const a = arme(o.a); return !!a && E.kopHinder(P, a, o.f as Foremalsnamn) === null; }
    case 'angra-vara': return !!arme(o.a)?.kop;
    case 'hyra': { const a = arme(o.a); return !!a && E.hyrHinder(P, a, o.i, o.n) === null; }
    case 'joker': {
      if (o.k === null) return o.a === undefined && jag.joker?.t === P.turn;
      const a = o.a === undefined ? null : arme(o.a);
      return (o.k === 'vapenvila' ? o.a === undefined : !!a) && E.jokerHinder(P, p, o.k, a) === null;
    }
    default: return false;
  }
}

// ---- utförandet
/** Fursten som ordern anfaller, så som spelaren vet det. -1 om ingen */
function motstandare(P: Parti, p: Plats, i: Ruta): Plats {
  const f = P.armies.find(a => a.i === i && a.owner >= 0 && a.owner !== p);
  if (f) return f.owner;
  const c = Engine.cityAt(P, i);
  return c && c.owner >= 0 && c.owner !== p ? c.owner : -1;
}
/**
 * Den riktiga vägen, räknad med hela kartan och hindren vid turens början. Går målet inte att nå blir det till rutan närmast:
 * kortast avstånd, sedan kortast väg, sedan lägst nummer. Den egna rutan räknas, och då blir vägen tom. Främmande städer och
 * kända arméer räknas inte, annars kunde bytet starta ett anfall. Spelaren får aldrig veta att målet byttes.
 */
function riktigVag(bas: Parti, p: Plats, fran: Ruta, till: Ruta): { vag: Ruta[]; bytt: boolean } {
  const E = Engine.motorFor(bas), hinder = E.blocks(bas, p), res = E.costs(bas, fran, hinder, p);
  if (res.D[till] < 1e9) return { vag: E.pathTo(res, till)!, bytt: false };
  let b = fran;
  for (let i = 0; i < E.N; i++) if (res.D[i] < 1e9 && !hinder[i] && (E.dist(i, till) - E.dist(b, till) || res.D[i] - res.D[b] || i - b) < 0) b = i;
  return { vag: E.pathTo(res, b)!, bytt: true };
}

/** Utför en order med riktiga id. mal är rutan spelaren ska se som mål, null om ingen. Svarar med den värvade armén */
function verkstall(l: Partilage, p: Plats, o: Loggorder, mal: Ruta | null = null): Arme | null {
  const { S, bas } = l, E = Engine.motorFor(S), q = S.players[p];
  const arme = (id: number) => S.armies.find(a => a.id === id && a.owner === p && a.hero)!;
  let ok = true, ny: Arme | null = null;
  switch (o.o) {
    case 'marsch': {
      const a = arme(o.a);
      // En tom väg betyder att målet inte går att nå. Allt march gör måste göras ändå, annars syns det på svaret
      if (o.vag.length) ok = E.march(S, a, o.vag, o.mot); else { E.stopp(S, a); E.grav(S, a, false); if (a.val === 'trupper') E.valjUppdrag(S, a, null); }
      if (mal === null) delete l.mal[o.a]; else l.mal[o.a] = mal;
      break;
    }
    case 'stopp': E.stopp(S, arme(o.a)); delete l.mal[o.a]; break;
    case 'grav': ok = E.grav(S, arme(o.a), o.pa); if (ok && o.pa) { E.stopp(S, arme(o.a)); delete l.mal[o.a]; } break; // den som gräver står still den turen
    case 'kop': ok = E.buy(S, arme(o.a), o.slag, o.n); break;
    case 'ge': ok = E.give(S, arme(o.a), arme(o.till), o.slag, o.n); break;
    case 'varva': {
      // Id:t räknas ur turen och spelaren i stället för s.nid. Annars skulle det bero på vem som hann värva först
      const id = 10_000_000 + S.turn * 100 + p * 10 + 2 * (q.heroes.length - bas.players[p].heroes.length);
      ny = E.hire(S, p, o.i, o.namn || undefined); ok = !!ny;
      if (ny) { q.heroes[q.heroes.length - 1].id = ny.hero = id; ny.id = id + 1; }
      break;
    }
    case 'losen': {
      // Fångvaktaren får guldet först när orderfasen är slut. Annars visar det egna guldet vad den andre gör
      const x = q.heroes.find(y => y.id === o.h)!, till = x.by!, fore = q.gold;
      ok = E.payRansom(S, p, o.h);
      if (ok) { const guld = fore - q.gold; S.players[till].gold -= guld; l.losen.push({ fran: p, till, guld, post: S.log.pop()! }); }
      break;
    }
    case 'foremal': ok = E.geForemal(S, arme(o.a), arme(o.till), o.f); break;
    case 'fynd': ok = E.valjFynd(S, p, o.h, o.bort); break;
    case 'uppdrag': {
      ok = E.valjUppdrag(S, arme(o.a), o.val);
      if (ok && o.val === 'trupper') delete l.mal[o.a]; // den som tar emot en skurk står still
      break;
    }
    case 'lamna-uppdrag': ok = E.lamnaUppdrag(S, arme(o.a)); break;
    case 'vakt': {
      // Huvudstaden har ingen vakt i tur 1. Då skapas en ny armé, och dess id får inte bero på vem som hann köpa först, som vid varva
      const fore = E.garrison(S, p, o.i);
      ok = E.forstark(S, p, o.i, o.slag, o.n);
      if (ok && !fore) E.garrison(S, p, o.i)!.id = 10_000_000 + S.turn * 100 + p * 10 + 9;
      break;
    }
    case 'vara': ok = E.kopa(S, arme(o.a), o.f); break;
    case 'angra-vara': ok = E.kopAngra(S, arme(o.a)); break;
    case 'hyra': ok = E.hyra(S, arme(o.a), o.i, o.n); break;
    case 'joker': ok = E.spelaJoker(S, p, o.k, o.a ? arme(o.a) : null); break;
    default: throw new Error(`okänd order: ${(o satisfies never as Loggorder).o}`);
  }
  if (!ok) throw new Error(`motorn avvisade en godkänd order: ${o.o}`); // aldrig innehållet, det kan hamna i journalen
  return ny;
}

export function utfor(h: Hemligt, l: Partilage, P: Parti, p: Plats, o: Order): void {
  /** från alias till id, bara bland spelarens egna */
  const arme = (alias: number) => l.S.armies.find(a => a.owner === p && a.hero && h.alias(p, a.id) === alias)!;
  const hjalte = (alias: number) => l.S.players[p].heroes.find(x => h.alias(p, x.id) === alias)!;
  switch (o.o) {
    case 'marsch': {
      const a = arme(o.a), { vag, bytt } = riktigVag(l.bas, p, a.i, o.till);
      verkstall(l, p, { o: 'marsch', a: a.id, till: vag.at(-1) ?? a.i, vag, mot: bytt ? -1 : motstandare(P, p, o.till) }, o.till);
      return;
    }
    case 'stopp': verkstall(l, p, { o: 'stopp', a: arme(o.a).id }); return;
    case 'grav': verkstall(l, p, { o: 'grav', a: arme(o.a).id, pa: o.pa }); return;
    case 'kop': verkstall(l, p, { o: 'kop', a: arme(o.a).id, slag: o.slag as Truppslag, n: o.n }); return;
    case 'ge': verkstall(l, p, { o: 'ge', a: arme(o.a).id, till: arme(o.till).id, slag: o.slag as Truppslag, n: o.n }); return;
    case 'varva': verkstall(l, p, { o: 'varva', i: o.i, ny: 0, hjalte: 0, namn: o.namn ?? '' }); return;
    case 'losen': verkstall(l, p, { o: 'losen', h: hjalte(o.h).id }); return;
    case 'foremal': verkstall(l, p, { o: 'foremal', a: arme(o.a).id, till: arme(o.till).id, f: o.f as Foremalsnamn }); return;
    case 'fynd': verkstall(l, p, { o: 'fynd', h: hjalte(o.h).id, bort: o.bort as Foremalsnamn }); return;
    case 'uppdrag': verkstall(l, p, { o: 'uppdrag', a: arme(o.a).id, val: o.val }); return;
    case 'lamna-uppdrag': verkstall(l, p, { o: 'lamna-uppdrag', a: arme(o.a).id }); return;
    case 'vakt': verkstall(l, p, { o: 'vakt', i: o.i, slag: o.slag as Truppslag, n: o.n }); return;
    case 'vara': verkstall(l, p, { o: 'vara', a: arme(o.a).id, f: o.f as Foremalsnamn }); return;
    case 'angra-vara': verkstall(l, p, { o: 'angra-vara', a: arme(o.a).id }); return;
    case 'hyra': verkstall(l, p, { o: 'hyra', a: arme(o.a).id, i: o.i, n: o.n }); return;
    case 'joker': verkstall(l, p, { o: 'joker', k: o.k, a: o.a === undefined ? 0 : arme(o.a).id }); return;
    default: throw new Error(`okänd order: ${(o satisfies never as Order).o}`);
  }
}

/** Tar emot en order till formen redan kontrollerad av kollaIn. Den som är klar eller övertagen avvisas av anroparen */
export function svaraOrder(h: Hemligt, l: Partilage, p: Plats, m: In<'o'>): FranServer[] {
  const nej = (kod: Kod): FranServer => ({ t: 'nej', kod, nr: m.nr });
  if (marscherat(l) || l.S.win) return [nej('fas')];
  if (m.tur !== l.S.turn) return [nej('tur')];
  const P = somParti(vyFor(h, l, p, true)), ok = kolla(P, p, m);
  if (ok) utfor(h, l, P, p, m);
  const eget: FranServer = { t: 'eget', nr: m.nr, eget: egetFor(h, l, p) };
  return ok ? [eget] : [nej('order'), eget];
}

/**
 * Datorn planerar för plats p på en egen kopia av turens början, och orderna utförs i läget. Svarar med antalet order.
 * Högst en gång per tur, och bara för en plats som inte har gett några order: den räknar med allt guld från turens början.
 * En plats i taget: planeringen kan ta en halv sekund, så släpp fram annat emellan.
 */
export function planeraDator(l: Partilage, p: Plats): number {
  const K = kopia(l.bas), logg: Loggorder[] = K.logg = [];
  Engine.motorFor(K).aiPlan(K, p);
  const ids = new Map<number, number>(), id = (x: number) => ids.get(x) ?? x; // de värvades id i kopian → i läget
  const tittar = l.manniskor.includes(p);
  for (const o of logg) {
    if (o.o === 'varva') { const ny = verkstall(l, p, o)!; ids.set(o.ny, ny.id).set(o.hjalte, ny.hero); }
    else if (o.o === 'ge' || o.o === 'foremal') verkstall(l, p, { ...o, a: id(o.a), till: id(o.till) });
    else if (o.o === 'vakt') verkstall(l, p, o); // gäller en stad, ingen armé
    else if (o.o === 'joker') verkstall(l, p, { ...o, a: o.a && id(o.a) });
    else if (o.o === 'losen' || o.o === 'fynd') verkstall(l, p, { ...o, h: id(o.h) });
    // spelaren som datorn spelar åt får se målet, men aldrig en osedd ruta
    else if (o.o === 'marsch') verkstall(l, p, { ...o, a: id(o.a) }, tittar && l.bas.seen[p][o.till] ? o.till : null);
    else verkstall(l, p, { ...o, a: id(o.a) });
  }
  return logg.length;
}

/** Guldet till fångvaktarna, i ordning efter vem som betalade */
export function betalaLosen(l: Partilage): void {
  for (const x of l.losen.sort((a, b) => a.fran - b.fran)) { l.S.players[x.till].gold += x.guld; l.S.log.push(x.post); }
  l.losen = [];
}

// ---- striden
/**
 * En sidas order i nästa runda. Ett nytt objekt byggs av de egna levande trupperna, och klientens nycklar används aldrig rakt av.
 * En trupp utan giltig order får datorns förslag. Utan ord (spelaren svarade inte) gäller hela förslaget, även magin.
 */
export function stridsorder(b: Strid, sida: Sida, ord?: In<'strid'>['ord'] | null, magi?: In<'strid'>['magi']): Stridsorder {
  const forslag = Engine.aiBattle(b, sida);
  if (!ord) return forslag;
  const ut: Stridsorder = {}, fiender = new Set(Engine.alive(b, 1 - sida).map(x => x.id));
  for (const { id } of Engine.alive(b, sida)) {
    const o = Object.hasOwn(ord, id) ? ord[id] : null;
    if (o && 'target' in o && fiender.has(o.target)) ut[id] = { target: o.target };
    else if (o && 'to' in o && helt(o.to, 0, b.W * b.H - 1)) ut[id] = { to: o.to };
    else if (forslag[id]) ut[id] = forslag[id];
  }
  if (magi && Object.hasOwn(Engine.SPELL, magi.s) && Engine.canCast(b, sida, magi.s as Magi)) {
    const s = magi.s as Magi, { on } = Engine.SPELL[s], t = magi.t ?? null;
    const mal = on === 'vän' ? Engine.alive(b, sida) : on === 'fiende' ? Engine.alive(b, 1 - sida) : null;
    if (mal ? mal.some(x => x.id === t) : t === null) ut.spell = { s, t };
  }
  return ut;
}
