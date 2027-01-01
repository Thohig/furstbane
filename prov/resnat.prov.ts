// Resan över en riktig förbindelse: ny, order, omstart, resekod, och att den hålls isär från partierna
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { starta } from '../server/index.ts';
import { summa } from '../server/resnat.ts';
import { nyFabrik } from '../server/parti.ts';
import { nyKlocka } from '../server/klocka.ts';
import { GRANSER, TIDER } from '../delat/tal.ts';
import { RESPROTOKOLL } from '../delat/resprotokoll.ts';
import type { ResIn, Resorder, ResUt } from '../delat/resprotokoll.ts';
import { Natklient, ORIGIN, tills } from './hjalp.ts';

const sant = (x: unknown, text = '') => assert.equal(!!x, true, text);
class Resa {
  ws: WebSocket; alla: ResUt[] = []; oppen = false; stangd: number | null = null; nr = 0;
  constructor(port: number) { this.ws = new WebSocket(`ws://127.0.0.1:${port}/furstbane`, { headers: { origin: ORIGIN } }); this.ws.onopen = () => { this.oppen = true; }; this.ws.onmessage = e => { this.alla.push(JSON.parse(e.data as string) as ResUt); }; this.ws.onclose = e => { this.stangd = e.code; }; }
  async fraga(m: ResIn | { t: string }): Promise<ResUt> { await tills('öppen', () => this.oppen); const n = this.alla.length; this.ws.send(JSON.stringify(m)); await tills(`svar på ${m.t}`, () => this.alla.length > n); return this.alla.at(-1)!; }
  async hej(): Promise<this> { assert.equal((await this.fraga({ t: 'resa-hej', v: RESPROTOKOLL, ver: 5 })).t, 'resa-valkommen'); return this; }
  order(o: Resorder): Promise<ResUt> { return this.fraga({ t: 'resa-o', nr: ++this.nr, ...o }); }
}
const som = <T extends ResUt['t']>(m: ResUt, t: T): Extract<ResUt, { t: T }> => { assert.equal(m.t, t, JSON.stringify(m).slice(0, 200)); return m as Extract<ResUt, { t: T }>; };
async function med(f: (o: { oppna(mer?: object): Promise<{ port: number; stang(): Promise<void> }>; logg: string[] }) => Promise<void>): Promise<void> {
  const mapp = mkdtempSync(`${tmpdir()}/resnat-`), logg: string[] = [], alla: { stang(): Promise<void> }[] = [], l = (t: string) => { logg.push(t); };
  try { await f({ logg, oppna: async mer => { const s = await starta({ fabrik: nyFabrik({ klocka: nyKlocka(l), tider: TIDER, granser: GRANSER, logg: l }), port: 0, origins: [ORIGIN], logg: l, resor: `${mapp}/resor`, ...mer }); alla.push(s); return s; } }); }
  finally { for (const s of alla) await s.stang(); rmSync(mapp, { recursive: true, force: true }); }
}

test('en resa skapas, tar order, överlever en omstart och flyttas med koden', () => med(async ({ oppna, logg }) => {
  let s = await oppna(), a = await new Resa(s.port).hej(); const ny = som(await a.fraga({ t: 'resa-ny', rike: 2 }), 'resa'); sant(/^[0-9a-f]{32}$/.test(ny.nyckel!) && ny.kod);
  const halsa = async () => (await (await fetch(`http://127.0.0.1:${s.port}/furstbane/halsa`)).json()) as { spelare: number }; assert.equal((await halsa()).spelare, 1);
  const dag = som(await a.order({ o: 'dag' }), 'resa-svar'); assert.deepEqual([dag.nr, dag.vy.turn], [1, 2]); assert.equal(som(await a.order({ o: 'av', plats: 'vapen' }), 'resa-nej').nr, 2);
  await s.stang(); s = await oppna(); a = await new Resa(s.port).hej(); const igen = som(await a.fraga({ t: 'resa-nyckel', nyckel: ny.nyckel! }), 'resa'); assert.deepEqual(igen.vy, dag.vy); assert.equal(igen.nyckel, undefined);
  const b = await new Resa(s.port).hej(), flytt = som(await b.fraga({ t: 'resa-kod', kod: ny.kod! }), 'resa'); assert.deepEqual(flytt.vy, dag.vy); await tills('tagen', () => a.alla.some(m => m.t === 'resa-nej' && m.kod === 'tagen'));
  assert.equal(som(await a.order({ o: 'dag' }), 'resa-nej').kod, 'fas'); assert.equal(som(await a.fraga({ t: 'resa-nyckel', nyckel: ny.nyckel! }), 'resa-nej').kod, 'borta'); assert.equal(som(await b.order({ o: 'dag' }), 'resa-svar').vy.turn, 3);
  som(await b.fraga({ t: 'resa-ge-upp' }), 'resa-slut'); assert.equal(som(await b.fraga({ t: 'resa-nyckel', nyckel: flytt.nyckel! }), 'resa-nej').kod, 'borta');
  for (const hemlig of [ny.nyckel!, ny.kod!, flytt.nyckel!]) sant(!logg.join('\n').includes(hemlig), 'hemligheten står i loggen');
}));
test('gissade koder tar slut, och även en rätt kod nekas då', () => med(async ({ oppna }) => {
  const s = await oppna({ resgranser: { felKoderPerTimme: 3 } }), a = await new Resa(s.port).hej(), ny = som(await a.fraga({ t: 'resa-ny', rike: 0 }), 'resa'), fel = ny.kod === '0-0-0-0' ? '1-1-1-1' : '0-0-0-0';
  for (let i = 0; i < 3; i++) assert.equal(som(await a.fraga({ t: 'resa-kod', kod: fel }), 'resa-nej').kod, 'kod'); assert.equal(som(await a.fraga({ t: 'resa-kod', kod: ny.kod! }), 'resa-nej').kod, 'manga'); som(await a.order({ o: 'dag' }), 'resa-svar');
}));
test('resan och partierna hålls isär, och fel form stänger', () => med(async ({ oppna }) => {
  const s = await oppna(), p = await new Natklient(s.port).hej(); p.skicka({ t: 'resa-ny', rike: 0 } as never); await p.vanta('nej'); assert.deepEqual(p.koder(), ['form']);
  const r = await new Resa(s.port).hej(); assert.equal(som(await r.fraga({ t: 'skapa' }), 'resa-nej').kod, 'form'); await r.fraga({ t: 'resa-o' }); await r.fraga({ t: 'resa-ny' }); await tills('stängd', () => r.stangd === 1008);
  const g = new Resa(s.port); assert.equal((await g.fraga({ t: 'resa-hej', v: 99, ver: 5 } as ResIn)).t, 'ladda-om');
}));
test('utan mapp finns inga resor, och gränsen per adress gäller', () => med(async ({ oppna }) => {
  const s = await oppna({ resor: undefined }); assert.equal(som(await new Resa(s.port).fraga({ t: 'resa-hej', v: RESPROTOKOLL, ver: 5 }), 'resa-nej').kod, 'stangt');
  const t = await oppna({ resgranser: { oppnaPerAdress: 1 } }), a = await new Resa(t.port).hej(), b = await new Resa(t.port).hej(); som(await a.fraga({ t: 'resa-ny', rike: 0 }), 'resa'); assert.equal(som(await b.fraga({ t: 'resa-ny', rike: 0 }), 'resa-nej').kod, 'manga');
}));
test('koden från utläggningen gäller när filen saknas, och filen går före', () => med(async ({ oppna }) => {
  const m = mkdtempSync(`${tmpdir()}/reslas-`), las = `${m}/kod`, salt = 'a'.repeat(64); try {
    const s = await oppna({ reslas: las, resinbyggd: { salt, summa: summa('prov fras', salt) } }), a = await new Resa(s.port).hej(); assert.equal(som(await a.fraga({ t: 'resa-las', ord: 'nej' }), 'resa-nej').kod, 'last'); assert.equal(som(await a.fraga({ t: 'resa-las', ord: 'Prov-Fras' }), 'resa-valkommen').last, false);
    writeFileSync(las, 'ur filen'); const b = await new Resa(s.port).hej(); assert.equal(som(await b.fraga({ t: 'resa-las', ord: 'prov fras' }), 'resa-nej').kod, 'last'); som(await b.fraga({ t: 'resa-las', ord: 'ur filen' }), 'resa-valkommen');
  } finally { rmSync(m, { recursive: true, force: true }); }
}));
test('låset: inget släpps in utan kod, gissningar tar slut och koden går att byta utan omstart', () => med(async ({ oppna, logg }) => {
  const m = mkdtempSync(`${tmpdir()}/reslas-`), las = `${m}/kod`; try {
    const s = await oppna({ reslas: las, resgranser: { felKoderPerTimme: 3 } }); assert.equal(som(await new Resa(s.port).fraga({ t: 'resa-hej', v: RESPROTOKOLL, ver: 5 }), 'resa-nej').kod, 'stangt');
    writeFileSync(las, 'Hemlig Provfras\n'); const a = new Resa(s.port); assert.equal(som(await a.fraga({ t: 'resa-hej', v: RESPROTOKOLL, ver: 5 }), 'resa-valkommen').last, true);
    for (const q of [{ t: 'resa-ny', rike: 0 }, { t: 'resa-nyckel', nyckel: '0'.repeat(32) }, { t: 'resa-kod', kod: '1-2-3-4' }, { t: 'resa-o', nr: 1, o: 'dag' }, { t: 'resa-lamna' }, { t: 'resa-las', ord: 'fel' }]) assert.equal(som(await a.fraga(q), 'resa-nej').kod, 'last', q.t);
    assert.equal(som(await a.fraga({ t: 'resa-las', ord: ' hemlig-PROVFRAS ' }), 'resa-valkommen').last, false); som(await a.fraga({ t: 'resa-ny', rike: 0 }), 'resa');
    writeFileSync(las, 'en annan'); const b = await new Resa(s.port).hej(); assert.equal(som(await b.fraga({ t: 'resa-las', ord: 'hemlig provfras' }), 'resa-nej').kod, 'last'); som(await b.fraga({ t: 'resa-las', ord: 'en annan' }), 'resa-valkommen'); som(await a.order({ o: 'dag' }), 'resa-svar');
    const c = await new Resa(s.port).hej(); await c.fraga({ t: 'resa-las', ord: 'gissning' }); assert.equal(som(await c.fraga({ t: 'resa-las', ord: 'en annan' }), 'resa-nej').kod, 'manga'); sant(!logg.join().toLowerCase().includes('provfras'));
  } finally { rmSync(m, { recursive: true, force: true }); }
}));
