/* Byggd av bygg.mjs från delat/utrustning.ts. Ändra inte här. c888624030a7036c */ // Ryggsäck, utrustning och handel i Den tomma tronen. Det vanliga spelet läser aldrig den här filen.
// Motorn räknar hjältens bonus ur h.fm. Här är h.fm alltid det som sitter på en plats, så motorns regler behöver inte ändras. Ändra aldrig h.fm direkt.
// Varje order svarar null om den gick igenom, annars varför den inte gick. Då är läget orört. Planerna: koncept/utrustning.md och koncept/handel-och-taverna.md.

import { arNytt, NYA, NYTAL, PAR } from './nyaforemal.js';




/** en enda sak. Två likadana har olika id. last: spelaren har låst den. het: gravfynd och stöldgods, säljs bara i Kusten */

/** ater: saken såldes hit av spelaren och går att köpa tillbaka för det här priset */


/** fylld: dagen då boden senast fick nya varor */





export const KROPP                         = ['vapen', 'rustning', 'stovlar', 'smycke', 'baner', 'balte'];
const GAMLA                                    = {
  klinga:'vapen', bage:'vapen', tand:'vapen', brynja:'rustning', hud:'rustning', stovlar:'stovlar', ring:'smycke', kristall:'smycke', fjader:'smycke', ormfjall:'smycke',
  baner:'baner', horn:'baner', orter:'balte', bok:'balte', krona:'balte', oga:'balte', spade:'balte',
};
export const SITTER = { ...GAMLA, ...Object.fromEntries(Object.entries(NYA).map(([f, x]) => [f, x.plats])) }                                ;
/** de sexton som även finns i det vanliga spelet, och som bodarna säljer. Ormfjället hör bara till det vanliga spelets orm */
export const VARDAGS = (Object.keys(GAMLA)                  ).filter(f => f !== 'ormfjall');
/** odjurens saker är namngivna och säljs aldrig */
const NAMNGIVNA                          = ['hud', 'tand', 'horn', 'fjader', 'ormfjall'], OVANLIGA                          = ['baner', 'klinga', 'brynja'];
const VANLIGA = VARDAGS.filter(f => !NAMNGIVNA.includes(f));
export const TAL = {vaska:12, vanlig:150, ovanlig:400, salj:.4, rykte:.15, varorMin:3, varorMax:5, dagar:10};
/** det som traktens bodar helst har */
const INRIKTNING                                               = {bergariket:['brynja', 'klinga'], skogsriket:['bage', 'orter'], ruinlandet:['bok', 'kristall'], dodsriket:['bok', 'krona'], kungariket:['baner', 'krona'], oknen:['stovlar', 'spade'], snolandet:['stovlar', 'orter'], trasket:['orter', 'oga']};

export const namngiven = (f         )          => arNytt(f) ? !!NYA[f].namngiven : NAMNGIVNA.includes(f);
const grund = (f         ) => arNytt(f) || OVANLIGA.includes(f) ? TAL.ovanlig : TAL.vanlig, halla = (r        ) => Math.max(0, Math.min(1, r)) * TAL.rykte;
/** rykte 0 till 1 i trakten. Köp kostar alltid mer än ett sälj ger, hur gott ryktet än är */
export const kopPris = (x      , rykte = 0, mer = 1)         => x.ater ?? Math.round(grund(x.f) * (1 - halla(rykte)) * mer);
export const saljPris = (x     , rykte = 0, mer = 1)         => Math.round(grund(x.f) * TAL.salj * (1 + halla(rykte)) * mer);

const hjalten = (s       , a      )                     => s.players[a.owner]?.heroes.find(h => h.id === a.hero);
const tom = ()           => ({pa:{vapen:null, rustning:null, stovlar:null, smycke:null, baner:null, balte:null}, vaska:[]});
const spegla = (h        , p          ) => { h.fm = KROPP.flatMap(k => p.pa[k] ? [p.pa[k] .f                ] : []); };
/** platser i ryggsäcken. Väskan med dubbel botten ger fler medan den sitter på */
export const rum = (p          )         => TAL.vaska + (p.pa.balte?.f === 'dubbelvaska' ? NYTAL.vaska : 0);

/** Ger partiet utrustning. Det som hjältarna redan bär sätts på sina platser, och resten läggs i väskan. */
export function borjaUtrustning(s       )           {
  const x = s            ; x.utr = {nid:1, packning:{}, bodar:{}};
  for (const q of s.players) for (const h of q.heroes) { const p = x.utr.packning[h.id] = tom(); for (const f of h.fm) { const sak = {id:x.utr.nid++, f}; if (p.pa[SITTER[f]]) p.vaska.push(sak); else p.pa[SITTER[f]] = sak; } spegla(h, p); }
  return x;
}
export const packningFor = (s          , h        )           => s.utr.packning[h.id] ||= tom();

/** Hittat eller vunnet: läggs alltid i väskan, aldrig på kroppen. Är den full får saken inte plats, och den som anropar låter den ligga kvar. */
export function hitta(s          , h        , f         , het          )             {
  const p = packningFor(s, h); if (p.vaska.length >= rum(p)) return null;
  const sak      = {id:s.utr.nid++, f, ...(het ? {het:1         } : null)}; p.vaska.push(sak); return sak;
}

/** Motor: motorn för partiets karta. Prövar ett byte och tar tillbaka det om trupperna då skulle bli fler än hjälten kan leda. */
function provaByte(Motor     , s          , a      , h        , p          , plats             , ny            )                { // any: motorn är ett vanligt skript utan gemensam typ
  const gammal = p.pa[plats], fore = Motor.cap(s, a); p.pa[plats] = ny; spegla(h, p);
  const efter = Motor.cap(s, a); if (efter < fore && Motor.lead(a.units) > efter) { p.pa[plats] = gammal; spegla(h, p); return 'ledarskap'; }
  return null;
}
export function taPa(Motor     , s          , a      , id        )                {
  const h = hjalten(s, a); if (s.ask) return 'strid'; if (!h) return 'okand';
  const p = packningFor(s, h), k = p.vaska.findIndex(x => x.id === id); if (k < 0) return 'okand';
  const sak = p.vaska[k], plats = SITTER[sak.f], bort = p.pa[plats]; if (bort?.last) return 'last'; if (bort?.f === 'dubbelvaska' && p.vaska.length > TAL.vaska) return 'fullt';
  const fel = provaByte(Motor, s, a, h, p, plats, sak); if (fel) return fel;
  if (bort) p.vaska[k] = bort; else p.vaska.splice(k, 1); return null;
}
export function taAv(Motor     , s          , a      , plats             )                {
  const h = hjalten(s, a); if (s.ask) return 'strid'; if (!h || !KROPP.includes(plats)) return 'okand';
  const p = packningFor(s, h), sak = p.pa[plats]; if (!sak) return 'okand'; if (sak.last) return 'last'; if (p.vaska.length >= (sak.f === 'dubbelvaska' ? TAL.vaska : rum(p))) return 'fullt';
  const fel = provaByte(Motor, s, a, h, p, plats, null); if (fel) return fel; p.vaska.push(sak); return null;
}
export function las(s          , a      , id        , pa         )                {
  const h = hjalten(s, a); if (!h) return 'okand'; const p = packningFor(s, h), x = [...p.vaska, ...KROPP.map(k => p.pa[k])].find(q => q?.id === id); if (!x) return 'okand';
  if (pa) x.last = 1; else delete x.last; return null;
}
/** Kastar saken för gott. Bara ur väskan, och aldrig något låst eller namngivet */
export function slang(s          , a      , id        )                {
  const h = hjalten(s, a); if (s.ask) return 'strid'; if (!h) return 'okand'; const p = packningFor(s, h), k = p.vaska.findIndex(x => x.id === id); if (k < 0) return 'okand';
  if (p.vaska[k].last) return 'last'; if (namngiven(p.vaska[k].f)) return 'namngiven'; p.vaska.splice(k, 1); return null;
}

/** Det som saken går ihop med, om båda ligger i ryggsäcken */
export function passarIhop(p          , id        )                                  {
  const x = p.vaska.find(q => q.id === id); if (!x) return null;
  for (const [a, b, blir] of PAR) { const annan = x.f === a ? b : x.f === b ? a : null, med = annan && p.vaska.find(q => q.f === annan); if (med) return {med, blir}; } return null;
}
/** Fogar ihop två saker ur ryggsäcken. Delarna försvinner, så det sker bara när spelaren ber om det */
export function foga(s          , a      , id        )               {
  const h = hjalten(s, a); if (s.ask) return 'strid'; if (!h) return 'okand'; const p = packningFor(s, h), r = passarIhop(p, id), x = p.vaska.find(q => q.id === id); if (!r || !x) return 'okand'; if (x.last || r.med.last) return 'last';
  p.vaska = p.vaska.filter(q => q !== x && q !== r.med); const sak      = {id:s.utr.nid++, f:r.blir}; p.vaska.push(sak); return sak;
}

// ---- handeln
const staden = (s       , a      )         => s.cities.findIndex((c      ) => c.i === a.i);
/** Fyller boden om den är ny eller om tio dagar har gått. Bara den som står i staden får se varorna. slump() ger tal från 0 upp till 1. */
export function oppnaBod(s          , a      , trakt        , slump              , /** en vara som alltid finns utöver de andra */ extra               )             {
  const k = staden(s, a); if (k < 0 || !hjalten(s, a)) return null;
  const b = s.utr.bodar[k]; if (b && s.turn - b.fylld < TAL.dagar) return b;
  const n = TAL.varorMin + Math.floor(slump() * (TAL.varorMax - TAL.varorMin + 1)), egna = INRIKTNING[trakt] || [], kvar = VANLIGA.filter(f => !egna.includes(f)), varor         = [];
  const dra = (l                ) => { varor.push({id:s.utr.nid++, f:l.splice(Math.floor(slump() * l.length), 1)[0]}); };
  if (egna.length) dra([...egna]); while (varor.length < n) dra(kvar);
  if (extra) varor.push({id:s.utr.nid++, f:extra}); return s.utr.bodar[k] = {fylld:s.turn, varor};
}
export function kopVara(s          , a      , id        , rykte = 0, mer = 1)                {
  const h = hjalten(s, a), b = s.utr.bodar[staden(s, a)]; if (s.ask) return 'strid'; if (!h) return 'okand'; if (!b || s.turn - b.fylld >= TAL.dagar) return 'bod';
  const k = b.varor.findIndex(x => x.id === id), p = packningFor(s, h), q = s.players[a.owner]; if (k < 0) return 'okand'; if (p.vaska.length >= rum(p)) return 'fullt';
  const pris = kopPris(b.varor[k], rykte, mer); if (q.gold < pris) return 'guld';
  const { ater, ...sak } = b.varor.splice(k, 1)[0]; q.gold -= pris; p.vaska.push(sak); return null;
}
export function saljSak(s          , a      , id        , trakt        , rykte = 0, mer = 1)                {
  const h = hjalten(s, a), b = s.utr.bodar[staden(s, a)]; if (s.ask) return 'strid'; if (!h) return 'okand'; if (!b || s.turn - b.fylld >= TAL.dagar) return 'bod';
  const p = packningFor(s, h), k = p.vaska.findIndex(x => x.id === id); if (k < 0) return KROPP.some(q => p.pa[q]?.id === id) ? 'plats' : 'okand';
  const x = p.vaska[k]; if (x.last) return 'last'; if (namngiven(x.f)) return 'namngiven'; if (x.het && trakt !== 'kusten') return 'het';
  const pris = saljPris(x, rykte, mer); p.vaska.splice(k, 1); s.players[a.owner].gold += pris; b.varor.push({...x, ater:pris}); return null;
}
