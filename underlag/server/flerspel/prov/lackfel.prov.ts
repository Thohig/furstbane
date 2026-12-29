// Punkt 4 i läckprovet (PLAN.md avsnitt 13): läckor läggs med flit in i en kopia av vyn och orderna, en i taget, och lacka.prov.ts måste fånga varje.
// "PASSAR INTE" betyder att raden i koden har ändrats: rätta texten här. Högst två prov samtidigt.
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

type Fil = 'delat/vy.ts' | 'delat/order.ts';
const V = 'delat/vy.ts', O = 'delat/order.ts';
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
  ['andras rapporter', V, 'S.log.filter(x => x.p === p && ', 'S.log.filter(x => '],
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
];

const HAR = fileURLToPath(new URL('..', import.meta.url).href), TS = new URL('../../ts-foremal/', import.meta.url).href, rot = mkdtempSync(`${tmpdir()}/lackfel-`);
/** kör läckprovet i en egen kopia. Svarar med kod och utskrift */
function kor(nr: number, fil?: Fil, fran = '', till = ''): Promise<{ kod: number | null; text: string }> {
  const mapp = `${rot}/${nr}`;
  for (const m of ['delat', 'server', 'prov', 'package.json']) cpSync(`${HAR}/${m}`, `${mapp}/${m}`, { recursive: true });
  // motorn ligger kvar på sin plats
  for (const f of ['delat/motor.ts', 'prov/lacka.prov.ts']) writeFileSync(`${mapp}/${f}`, readFileSync(`${mapp}/${f}`, 'utf8').replaceAll('../../ts-foremal/', TS));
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

test(`${LACKOR.length} inlagda läckor fångas alla`, async () => {
  const fel: string[] = [], ko = LACKOR.map((l, i) => ({ l, i }));
  const orord = await kor(99);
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
