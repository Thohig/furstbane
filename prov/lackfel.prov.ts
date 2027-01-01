// Punkt 4 i läckprovet (PLAN.md avsnitt 13): läckor läggs med flit in i en kopia av vyn och orderna, en i taget, och lacka.prov.ts måste fånga varje.
// "PASSAR INTE" betyder att raden i koden har ändrats: rätta texten här. Högst två prov samtidigt.
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

type Fil = 'delat/vy.ts' | 'delat/order.ts' | 'delat/segerrapport.ts';
const V = 'delat/vy.ts', O = 'delat/order.ts', G = 'delat/segerrapport.ts';
const LACKOR: [string, Fil, string, string][] = [
  // de tio
  ['riktigt id på andras arméer', V, 'path: [], dig: false', 'id: a.id, path: [], dig: false'],
  ['truppernas ini i striden', V, 'root: x.root, guard: x.guard,', 'root: x.root, guard: x.guard, ini: x.ini,'],
  ['motorns väg i stället för målet', V, 'Object.hasOwn(mal, a.id) ? [mal[a.id]] : []', 'a.path.slice(-1)'],
  ['motorns ordning i listan över arméer', V, 'l.sort((a, b) => a.i - b.i || a.id - b.id)', 'l'],
  ['andra ur läget nu i stället för turens början', V, 'const andras = bas.armies', 'const andras = l.S.armies'],
  ['motståndarens mana', V, 'sida ? [null, b.mana[1]] : [b.mana[0], null]', '[b.mana[0], b.mana[1]]'],
  ['tömda platser försvinner utom synhåll', V, 'l.minne[p].filter(x => sedd[x.i])', 'paRuta(bas.sites.filter(x => !x.done && sedd[x.i]).map(fyndvy))'],
  ['rutan bredvid när någon kommer i sikte', V, 'from: to, to, t0, t1', 'from, to, t0, t1'],
  ['avslag efter den riktiga kartan', O, 'ok = kolla(P, p, m)', 'ok = kolla({ ...P, map: l.bas.map, road: l.bas.road }, p, m)'],
  ['lösen syns i fångvaktarens guld direkt', O, 'S.players[till].gold -= guld; ', ''],
  // fler
  ['tiden när någon går ur sikte', V, 't1: t0 + 0.125', 't1'],
  ['stegen i motorns ordning', V, '.sort((a, b) => a.t0 - b.t0 || a.t1 - b.t1 || a.a - b.a)', ''],
  ['var en armé kom ifrån', V, '[{ ...a, i }]', '[a]'],
  ['alla hjältar, även de som inte syns', V, 'andras.filter(a => a.owner === k && a.hero).map(a => annanHjalte(h, p, E.hero(bas, a.hero)!))', 'q.heroes.map(x => annanHjalte(h, p, x))'],
  ['osedd mark', V, "(sedd[i] ? t : '?')", 't'],
  ['skattkartans platser i osedd mark', V, 'alla.filter(i => S.seen[p][i])', 'alla'],
  ['hela skattkartan', V, 'har.includes(S.pmap[k]) ?', 'true ?'],
  ['decimalerna i lagret', V, 'Math.floor(c.stock[t])', 'c.stock[t]'],
  ['andras rapporter', V, 'rader(S.log.filter(x => x.p === p))', 'rader(S.log)'],
  ['motorns frö', V, 'seed: h.bild, karta', 'seed: bas.seed, karta'],
  ['strider utom synhåll', V, '.filter(i => V.has(i)).sort(tal)', '.sort(tal)'],
  ['den värvades id efter hur många som har skapats', O, 'const id = 10_000_000 + S.turn * 100', 'const id = S.nid * 1000'],
  // föremål, klasser och uppdrag
  ['det andras hjältar bär', V, 'annanHjalte(h, p, E.hero(bas, a.hero)!)', '({ ...annanHjalte(h, p, E.hero(bas, a.hero)!), fm: E.hero(bas, a.hero)!.fm })'],
  ['det andras hjältar bär, i marschen', V, '({ p: x.p, ...annanHjalte(h, p, x) })', '({ p: x.p, ...annanHjalte(h, p, x), lvl: x.lvl + (Engine.hero(S, x.id)?.fm.length ?? 0) })'],
  ['motståndarens föremål i striden', V, '(z === sida ? b.bon?.[z] : klass[z] && Engine.KLASS[klass[z]])', 'b.bon?.[z]'],
  ['ledarnas riktiga id i striden', V, 'sida, styr,\n', 'sida, styr, hid: b.hid,\n'],
  ['andras val vid ett uppdrag', V, '...(a.odjur ? { odjur: a.odjur } : null),\n', '...(a.odjur ? { odjur: a.odjur } : null), ...(a.val ? { val: a.val } : null),\n'],
  ['andras fynd', V, 'fynd: E.fyndFor(S, p)', 'fynd: S.players.flatMap((_, k) => E.fyndFor(S, k))'],
  ['andras frågor om fynd', V, 'const fynd = Engine.fyndFor(K, p);', 'const fynd = K.players.flatMap((_, k) => Engine.fyndFor(K, k));'],
  ['uppdrag som andra känner till', V, 'E.uppdragFor(bas, p).filter', 'bas.players.flatMap((_, k) => E.uppdragFor(bas, k)).filter'],
  ['uppdragens verkliga ruta', V, 'typ: x.typ, i: x.i, namn: x.namn', 'typ: x.typ, i: bas.upp.find(q => q.id === x.id)!.i, namn: x.namn'],
  ['uppdragen i motorns ordning', V, 'upp: iOrdning(E.uppdragFor(bas, p)', 'upp: (E.uppdragFor(bas, p)'],
  ['uppdragens riktiga id', V, 'id: h.alias(p, x.id), typ: x.typ', 'id: x.id, typ: x.typ'],
  ['uppdragens riktiga id i valen', V, 'id: h.alias(p, x.id), val: x.val', 'id: x.id, val: x.val'],
  ['hjältarnas riktiga id i valen', V, 'val.filter(x => x.val.length)).map(x => [x.id, x.val])', 'val.filter(x => x.val.length)).map((x, k) => [E.heroes(S, p)[k].hero, x.val])'],
  ['valet står kvar när målet inte går att nå', O, " if (a.val === 'trupper') E.valjUppdrag(S, a, null);", ''],
  // miljön
  ['miljön på osedd mark', V, 'miljo: miljovy(l.miljo, E, bas, sedd)', 'miljo: l.miljo'],
  ['miljön på osedd mark, en ruta i taget', V, 'const ar = (i: Ruta) => !!sedd[i];', 'const ar = (i: Ruta) => !!sedd[i] || i === 200;'],
  ['kusten vid en sjö som inte är sedd', V, 'kandaSjoar(E, S, ar), E.W', 'S.map, E.W'],
  ['miljön som någon annan har sett', V, 'miljo: miljovy(l.miljo, E, bas, sedd)', 'miljo: miljovy(l.miljo, E, bas, bas.seen[0])'],
  ['hela miljön i marschen', V, 'miljo: miljovy(l.miljo, Engine.motorFor(S), S, l.bas.seen[p].map((x, i) => (x || V.has(i) ? 1 : 0)))', 'miljo: l.miljo'],
  ['miljön där någon annan slåss', V, '(x || V.has(i) ? 1 : 0)', '(x || V.has(i) || m.strider.some(b => b.i === i) ? 1 : 0)'],
  ['miljön i en strid utom synhåll, i listan över strider', V, 'strider: m.strider.map(b => b.i).filter(i => V.has(i)).sort(tal)', 'strider: m.strider.map(b => b.i).filter(i => V.has(i) || l.miljo[i] === \'o\').sort(tal)'],
  ['osedd miljö som en siffra i seed', V, 'seed: h.bild, karta', 'seed: [...l.miljo].filter(t => t === \'t\').length, karta'],
  // köpen
  ['varorna så som de är nu', V, 'handel: Engine.guldvy(eget, p),', 'handel: (g => ({ ...g, kopman: g.kopman && { ...g.kopman, varor: [...eget.kop!.varor] } }))(Engine.guldvy(eget, p)),'],
  ['en sedd vara har sålts sedan dess', V, 'handel: Engine.guldvy(eget, p),', 'handel: (g => ({ ...g, kopman: g.kopman && { ...g.kopman, varor: g.kopman.varor?.map(f => (f && eget.kop!.varor.includes(f) ? f : null)) ?? null } }))(Engine.guldvy(eget, p)),'],
  ['någon annan har köpt hos köpmannen', V, 'handel: Engine.guldvy(eget, p),', 'handel: (g => ({ ...g, kopman: g.kopman && { ...g.kopman, kopt: eget.kop!.kopt.some(Boolean) } }))(Engine.guldvy(eget, p)),'],
  ['varorna i svaret på en order', V, 'handel: Engine.guldvy(S, p)', 'handel: (g => ({ ...g, kopman: g.kopman && { ...g.kopman, varor: [...S.kop!.varor] } }))(Engine.guldvy(S, p))'],
  ['legoknektar i alla städer', V, 'handel: Engine.guldvy(eget, p),', 'handel: { ...Engine.guldvy(eget, p), lego: eget.cities.flatMap(c => (c.wild ? [{ i: c.i, t: c.wild, hyrd: 0 }] : [])) },'],
  ['andras legoknektar', V, 'handel: Engine.guldvy(eget, p),', 'handel: (g => ({ ...g, lego: g.lego.map(x => ({ ...x, hyrd: Math.max(...eget.players.map(q => q.lego?.[eget.cities.findIndex(c => c.i === x.i)] ?? 0)) })) }))(Engine.guldvy(eget, p)),'],
  ['andras köp till vakten', V, 'handel: Engine.guldvy(eget, p),', 'handel: { ...Engine.guldvy(eget, p), vakt: eget.players.find(q => q.vakt?.[0] === eget.turn)?.vakt?.[1] ?? null },'],
  ['stadens legoknektar i temat', V, 'owner: c.owner, cap: c.cap, theme: c.theme });', "owner: c.owner, cap: c.cap, theme: c.wild === 'drake' ? 3 : c.theme });"],
  ['andras beställningar', V, 'path: [], dig: false', 'path: [], dig: false, ...(a.kop ? { kop: { f: a.kop.f, g: a.kop.g } } : null)'],
  ['andras beställningar i marschen', V, 'armeer: iOrdning([...andras.map(a => armegrund(h, p, a, S))', 'armeer: iOrdning([...andras.map(a => ({ ...armegrund(h, p, a, S), dig: !!a.kop }))'],
  ['avslag när varan är såld', O, 'ok = kolla(P, p, m)', "ok = kolla(P, p, m) && !(m.o === 'vara' && !l.S.kop!.varor.includes(m.f as Foremalsnamn))"],
  ['avslag när någon annan har beställt varan', O, 'ok = kolla(P, p, m)', "ok = kolla(P, p, m) && !(m.o === 'vara' && l.S.armies.some(a => a.owner !== p && a.kop))"],
  ['avslaget säger om en osedd vara finns', O, "return ok ? [eget] : [nej('order'), eget];", "return ok ? [eget] : [nej(m.o === 'vara' && !l.S.kop?.sett[p] && l.S.kop?.varor.includes(m.f as Foremalsnamn) ? 'borta' : 'order'), eget];"],
  ['avslag när någon annan har hyrt där', O, 'ok = kolla(P, p, m)', "ok = kolla(P, p, m) && !(m.o === 'hyra' && l.S.players.some((q, k) => k !== p && Object.values(q.lego ?? {}).includes(l.S.turn)))"],
  ['orsaken till ett avslag', O, "return ok ? [eget] : [nej('order'), eget];", "return ok ? [eget] : [nej(m.o === 'vara' && l.S.kop?.varor.includes(m.f as Foremalsnamn) ? 'borta' : 'order'), eget];"],
  ['den nya vaktens id efter hur många som har skapats', O, 'if (ok && !fore) E.garrison(S, p, o.i)!.id = 10_000_000 + S.turn * 100 + p * 10 + 9;', 'void fore;'],
  ['turens hemliga ström, där lotten dras', V, 'seed: h.bild, karta', 'seed: (h as unknown as { tal(e: string): number }).tal(`marsch|${bas.turn}`), karta'],
  // jokern
  ['ett falskt rykte genomskådas', V, 'trupper(a.owner === p ? a.units : Engine.synliga(S, a))', 'trupper(a.units)'],
  ['ett rykte syns på armén', V, 'path: [], dig: false', 'path: [], dig: !!a.rykte'],
  ['någon annan har spelat sin joker', V, 'joker: jokervy(h, eget, p),', "joker: jokervy(h, eget, p) ?? (eget.players.some(q => q.joker) ? { k: 'vapenvila', t: 1 } : null),"],
  // segerrapporten
  ['andras rader i segerrapporten', G, 'logg.filter(x => x.p === p)', 'logg'],
  ['den andres erfarenhet', G, 'losen: E.ransom(h), turer: h.back - 1 });', 'losen: E.ransom(h) + h.xp, turer: h.back - 1 });'],
  ['fångens föremål', G, 'if (h) r.fangar.push({', 'if (h) r.foremal.push(...h.fm.map(id => ({ id, namn: h.name }))); if (h) r.fangar.push({'],
  ['den andres riktiga härar', G, 'hjalte: b.hn[s] || null,', 'hjalte: b.hn[s] || null, har: (s ? b.defIds : b.attIds)[0],'],
  ['den andres mana', G, 'rundor: E.ROUNDS,', 'rundor: 1 + b.mana[1 - z],'],
  ['den andres trupper efter striden', G, "for (const q of mina) { const ater", "for (const q of dess) q.bort = summa(S.armies.filter(a => a.owner !== p).flatMap(a => a.units), q.t); for (const q of mina) { const ater"],
  ['den andres guld', G, 'r.rader = rader(kvar);', "r.rader = rader(kvar); if (r.beloning === null) r.beloning = { vem: { k: 'vem.neutralt' }, g: S.players.reduce((s, q, k) => (k === p ? s : s + q.gold), 0) };"],
  ['segerrapporten till fel spelare', G, "const E = Engine.motorFor(S), z = b.ao === p ? 0 : 1, rike", "const E = Engine.motorFor(S), z = b.ao === p ? 1 : 0, rike"],
];

const HAR = fileURLToPath(new URL('..', import.meta.url).href), TS = new URL('../motor/', import.meta.url).href, rot = mkdtempSync(`${tmpdir()}/lackfel-`);
/** kör läckprovet i en egen kopia. Svarar med kod och utskrift */
function kor(nr: number, fil?: Fil, fran = '', till = ''): Promise<{ kod: number | null; text: string }> {
  const mapp = `${rot}/${nr}`;
  for (const m of ['delat', 'server', 'prov', 'package.json']) cpSync(`${HAR}/${m}`, `${mapp}/${m}`, { recursive: true });
  // motorn ligger kvar på sin plats
  for (const f of ['delat/motor.ts', 'prov/lacka.prov.ts']) writeFileSync(`${mapp}/${f}`, readFileSync(`${mapp}/${f}`, 'utf8').replaceAll('../motor/', TS));
  if (fil) {
    const kod = readFileSync(`${mapp}/${fil}`, 'utf8');
    if (kod.split(fran).length !== 2) return Promise.resolve({ kod: -1, text: 'PASSAR INTE: texten ska finnas en gång i filen' });
    writeFileSync(`${mapp}/${fil}`, kod.replace(fran, () => till));
  }
  return new Promise(klar => {
    const p = spawn(process.execPath, [`${mapp}/prov/lacka.prov.ts`], { env: { ...process.env, SNABB: '1' } }); let text = '';
    p.stdout.on('data', (d: Uint8Array) => { text += d; }); p.stderr.on('data', (d: Uint8Array) => { text += d; });
    p.on('close', (kod: number | null) => { rmSync(mapp, { recursive: true, force: true }); klar({ kod, text }); });
  });
}

// DEL=1/3 tar var tredje läcka, så att provet går att dela upp (prova.mjs). Då körs läckprovet utan läcka för sig, som prov/lacka.prov.ts
const [DEL, DELAR] = (process.env.DEL ?? '1/1').split('/').map(Number);
if (!(DEL >= 1 && DEL <= DELAR)) throw new Error('DEL ska vara till exempel 1/3');
test(`${LACKOR.length} inlagda läckor fångas alla${DELAR > 1 ? `, del ${DEL} av ${DELAR}` : ''}`, async () => {
  const fel: string[] = [], ko = LACKOR.map((l, i) => ({ l, i })).filter(x => x.i % DELAR === DEL - 1);
  const orord = DELAR > 1 ? { kod: 0, text: '' } : await kor(99);
  if (orord.kod !== 0) throw new Error(`läckprovet går inte igenom ens utan läcka:\n${orord.text.slice(0, 1500)}`);
  const arbeta = async () => {
    for (let x = ko.shift(); x; x = ko.shift()) {
      const { l: [namn, fil, fran, till], i } = x, { kod, text } = await kor(i, fil, fran, till), rad = text.match(/LÄCKA: .*/)?.[0];
      // ett prov som kraschar av annat skäl räknas inte
      if (kod === 0 || !rad) fel.push(`${namn}: ${kod === 0 ? 'SLAPP IGENOM' : text.slice(0, 300)}`); else console.log(`  fångad: ${namn}. ${rad.slice(7, 90)}`);
    }
  };
  try { await Promise.all([arbeta(), arbeta()]); } finally { rmSync(rot, { recursive: true, force: true }); }
  if (fel.length) throw new Error(fel.join('\n'));
});
