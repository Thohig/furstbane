// Resorna på servern: order, sparning efter varje order, nyckel och resekod
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Reselager } from '../server/reselager.ts';
import { Resor, Resrum } from '../server/resrum.ts';
import type { Resorder, Ressvar } from '../server/resrum.ts';

const sant = (x: unknown, text = '') => assert.equal(!!x, true, text);
function med(f: (o: { oppna: (antal?: number) => Resor }) => void): void {
  const mapp = mkdtempSync(`${tmpdir()}/resrum-`); try { f({ oppna: (antal = 2000) => new Resor(new Reselager({ mapp, ver: 5, logg: () => {}, datum: () => 1e12, granser: { antal } }), 5, () => 1e12) }); } finally { rmSync(mapp, { recursive: true, force: true }); }
}
const bra = (r: Ressvar) => { if ('fel' in r) throw new Error(`nekad: ${r.fel}`); return r; };
const rummet = (r: Resrum | 'borta' | 'gammal') => { if (!(r instanceof Resrum)) throw new Error(r); return r; };

test('en resa går att spela genom order, och varje order är sparad', () => med(({ oppna }) => {
  // världen är ny varje gång, och i några finns det få vakter nära. Därför spelas flera världar tills tre strider är avgjorda
  let strider = 0; for (let v = 0; v < 8 && strider < 3; v++) {
  const R = oppna(), n = R.ny(0)!, rum = rummet(R.medNyckel(n.nyckel)); let r = 1, y = n.vy; const slump = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 250; k++) {
    if (y.resa.slut) { assert.equal(y.resa.slut.vem, 'kopfursten'); assert.deepEqual(rum.order({ o: 'dag' }), { fel: 'slut' }); break; }
    if (y.strid) { strider++; const x = bra(rum.order(strider % 2 ? { o: 'avgor' } : { o: 'runda', ord: {} })); y = x.vy; continue; }
    const mal = y.vakter.length && k % 9 === 0 ? y.vakter[Math.floor(slump() * y.vakter.length)].i : (() => { const l = [...y.map].flatMap((t, i) => (t !== '?' && t !== 'w' && t !== 'm' ? [i] : [])); return l[Math.floor(slump() * l.length)]; })();
    const x = rum.order({ o: 'ga', i: mal }); y = 'fel' in x ? y : x.vy; if (!y.strid && (k % 2 || y.resa.kvar < 2)) y = bra(rum.order({ o: 'dag' })).vy;
    if (k % 50 === 0) assert.deepEqual(rummet(oppna().medNyckel(n.nyckel)).vy(), rum.vy());
  }
  sant(y.turn > 50);
  }
  sant(strider > 2, `${strider} strider`);
}));
test('samma order efter en omläsning ger samma tärningar', () => med(({ oppna }) => {
  const R = oppna(), n = R.ny(2)!; let rum = rummet(R.medNyckel(n.nyckel)), y = n.vy; const ord: Resorder[] = [{ o: 'dag' }, ...y.vakter.slice(0, 3).map(v => ({ o: 'ga' as const, i: v.i })), { o: 'dag' }, { o: 'avgor' }];
  for (const o of ord) { const kopia = new Resrum(rum.id, JSON.parse(JSON.stringify((rum as unknown as { s: unknown }).s)), (rum as unknown as { bild: number }).bild, () => {}); assert.deepEqual(kopia.order(o), rum.order(o)); rum = rummet(oppna().medNyckel(n.nyckel)) && rum; }
}));
test('tavernan: insatsen ligger kvar över en omläsning, partiet måste avgöras, och ryktet säger inte rutan', () => med(({ oppna }) => {
  const R = oppna(), n = R.ny(0)!; let rum = rummet(R.medNyckel(n.nyckel)); sant(n.vy.taverna && n.vy.taverna.bors >= 60 && n.vy.taverna.kvar === 10, 'bordet är dukat från början');
  const guld = n.vy.spelare.gold; let y = bra(rum.order({ o: 'tretton', insats: 10 })).vy; assert.equal(y.spelare.gold, guld - 10); assert.equal(y.taverna!.spel!.jag.length, 1);
  rum = rummet(oppna().medNyckel(n.nyckel)); assert.deepEqual(rum.vy(), y); for (const o of [{ o: 'dag' }, { o: 'hogst', insats: 10 }, { o: 'rykte' }] as Resorder[]) assert.deepEqual(rum.order(o), { fel: 'spel' });
  y = bra(rum.order({ o: 'nog' })).vy; assert.equal(y.taverna!.spel, null); assert.deepEqual(rum.order({ o: 'nog' }), { fel: 'okand' }); assert.deepEqual(rum.order({ o: 'hogst', insats: 7 }), { fel: 'okand' });
  const x = bra(rum.order({ o: 'rykte' })); assert.equal(x.vy.rykten.length, 1); sant(!JSON.stringify([x, rum.vy()]).includes('"mal":{') && Object.keys(x.vy.rykten[0]).join() === 'i,slag' && !('taverna' in x.vy.resa), 'rutan stannar på servern'); sant(!x.h.some(q => 'mal' in q));
}));
test('konstiga order nekas och ändrar inget', () => med(({ oppna }) => {
  const R = oppna(), n = R.ny(1)!, rum = rummet(R.medNyckel(n.nyckel)), fore = JSON.stringify(rum.vy());
  const fel = [{ o: 'x' }, { o: 'ga', i: -1 }, { o: 'ga', i: 1e9 }, { o: 'ga', i: '5' }, { o: 'ga', i: [...n.vy.map].indexOf('?') }, { o: 'kop', slag: '__proto__', n: 1 }, { o: 'kop', slag: n.vy.arme.units[0].t, n: -3 }, { o: 'kop', slag: n.vy.arme.units[0].t, n: 1.5 }, { o: 'kop', slag: n.vy.arme.units[0].t, n: 1e6 },
    { o: 'lamna', slag: n.vy.arme.units[0].t, n: NaN }, { o: 'hamta', slag: 'troll', n: 1 }, { o: 'segla', stad: 0 }, { o: 'av', plats: 'constructor' }, { o: 'av', plats: 'vapen' }, { o: 'pa', id: 9999 }, { o: 'las', id: 1, pa: 'ja' }, { o: 'vara', id: {} }, { o: 'salj', id: null }, { o: 'runda', ord: {} }, { o: 'avgor' }] as unknown as Resorder[];
  for (const o of fel) { sant('fel' in rum.order(o), JSON.stringify(o)); assert.equal(JSON.stringify(rum.vy()), fore); }
}));
test('resekoden flyttar resan till en annan enhet, och den gamla enheten släpps', () => med(({ oppna }) => {
  const R = oppna(), n = R.ny(0)!, gammal = rummet(R.medNyckel(n.nyckel)); bra(gammal.order({ o: 'dag' })); sant(/^\d{1,3}(-\d{1,3}){3}$/.test(n.kod));
  const x = R.medKod(n.kod); if (typeof x === 'string') throw new Error(x); assert.equal(x.rum.vy().turn, 2); assert.equal(R.galler(gammal), false);
  let kastade = false; try { gammal.order({ o: 'dag' }); } catch { kastade = true; } sant(kastade); assert.equal(R.medNyckel(n.nyckel), 'borta'); assert.equal(rummet(R.medNyckel(x.nyckel)).vy().turn, 2); assert.equal(R.medKod('1-2-3-4') === 'borta' || n.kod === '1-2-3-4', true);
}));
test('fullt, ge upp och stängning', () => med(({ oppna }) => {
  const R = oppna(1), n = R.ny(0)!; assert.equal(R.ny(0), null); const rum = rummet(R.medNyckel(n.nyckel)); R.stang(rum); sant(rummet(R.medNyckel(n.nyckel))); R.geUpp(rummet(R.medNyckel(n.nyckel))); assert.equal(R.medNyckel(n.nyckel), 'borta'); sant(R.ny(0));
}));
