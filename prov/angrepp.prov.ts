// Angrepp på servern: riktig HTTP och WebSocket på den egna datorn, och slumpade följder mot hallen.
// Efter varje angrepp ska servern svara, inget rum vara låst och inget ligga kvar i minnet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { connect } from 'node:net';
import type { Socket } from 'node:net';
import { starta } from '../server/index.ts';
import type { Server, Val } from '../server/index.ts';
import { Forbindelse } from '../server/ws.ts';
import { Hall, Takt } from '../server/rum.ts';
import type { Parti } from '../server/rum.ts';
import { PROTOKOLL } from '../delat/protokoll.ts';
import type { FranKlient } from '../delat/protokoll.ts';
import { GRANSER, TIDER } from '../delat/tal.ts';
import { nyFabrik } from './latsasparti.ts';
import { Natklient, NORMAL, ORIGIN, Provklient, Provklocka, Ra, ram, tills, vila } from './hjalp.ts';

type Fabrik = ReturnType<typeof nyFabrik>;
async function med(val: Partial<Val>, f: (s: Server, fabrik: Fabrik, logg: string[]) => Promise<void>): Promise<void> {
  const fabrik = nyFabrik(), logg: string[] = [];
  const s = await starta({ fabrik, port: 0, origins: [ORIGIN], logg: t => logg.push(t), ...val });
  try { await f(s, fabrik, logg); } finally { await s.stang(); }
}
const fran = (ip: string) => ({ 'x-forwarded-for': ip });
const HEJ = JSON.stringify({ t: 'hej', v: PROTOKOLL, ver: 5 });
const halsa = async (s: Server) => (await fetch(`http://127.0.0.1:${s.port}/furstbane/halsa`, { headers: fran(`h${Math.random()}`) })).json();
/** servern svarar och en ny spelare kan skapa ett spel */
async function lever(s: Server): Promise<void> {
  const k = await new Natklient(s.port, fran(`l${Math.random()}`)).hej();
  k.skicka({ ...NORMAL, t: 'skapa' });
  await k.vanta('rum');
  k.skicka({ t: 'lamna' });
  k.ws.close();
  await tills('borta', () => k.stangd !== null);
}

test('nedräkningen skickas som ett heltal även med den riktiga klockan', () => med({}, async s => {
  const a = await new Natklient(s.port).hej(), b = await new Natklient(s.port).hej();
  let raa = '';
  b.ws.onmessage = e => { raa += e.data as string; };
  a.skicka({ ...NORMAL, t: 'skapa', antal: 2 });
  b.skicka({ t: 'ga-in', id: (await a.vanta('rum')).id });
  await tills('rum', () => raa.includes('"kvar"'));
  b.skicka({ t: 'rike', rike: 1 });
  await tills('två', () => raa.split('"kvar"').length > 2);
  for (const m of raa.matchAll(/"kvar":([^,]+)/g)) assert(/^\d+$/.test(m[1]), `kvar är ${m[1]}`);
}));

test('trasig JSON och fält som __proto__ ger nej, aldrig ett fel', () => med({ granser: { nyaPerMinut: 1000 } }, async (s, _, logg) => {
  const elaka = [
    '{"t":"__proto__"}', '{"t":"constructor"}', '{"t":"toString"}', '{"__proto__":{"t":"starta"}}', '{"t":"starta","__proto__":{}}',
    '{"t":"har","__proto__":null}', '{"t":["starta"]}', '{"t":{"toString":1}}', '[{"t":"starta"}]', '"starta"', '5', 'true', '', ' ', '{', '\u0000',
    '{"t":"o","o":"__proto__","nr":1,"tur":1}', '{"t":"o","o":"constructor","nr":1,"tur":1}', '{"t":"o","o":"kop","nr":1,"tur":1,"a":1,"slag":"kung","n":0.5}',
    '{"t":"o","o":"kop","nr":1,"tur":1,"a":1,"slag":"__proto__","n":1}', '{"t":"o","o":"kop","nr":1e999,"tur":1,"a":1,"slag":"kung","n":1}',
    '{"t":"strid","tur":1,"i":1,"runda":1,"ord":{"__proto__":{"to":1}}}', '{"t":"strid","tur":1,"i":1,"runda":1,"ord":{"1":{"to":1,"target":2}}}',
    '{"t":"ga-in","id":"abcdef\\n"}', '{"t":"ga-in","id":"../../"}', '{"t":"rike","rike":-0.5}', '{"t":"rike","rike":"1"}',
    '{"t":"nej","nr":-1}', '{"t":"x","nr":9007199254740993}', '['.repeat(4000), '{"t":'.repeat(800),
  ];
  for (const e of elaka) {
    const k = await new Natklient(s.port).hej();
    k.ws.send(e);
    assert.equal((await k.vanta('nej')).kod, 'form', e.slice(0, 60));
    k.ws.close();
    await tills('stängd', () => k.stangd !== null);
  }
  assert.deepEqual(logg, []);
  assert.equal(({} as { t?: unknown }).t, undefined);
  await lever(s);
}));

test('slumpade byte och avklippta ramar', () => med({ granser: { nyaPerMinut: 1e6, forbindelserPerAdress: 100 } }, async (s, _, logg) => {
  for (let i = 0; i < 150; i++) {
    const r = await Ra.anslut(s.port), n = 1 + Math.floor(Math.random() * 300);
    const skrap = Uint8Array.from({ length: n }, () => Math.floor(Math.random() * 256));
    r.s.write(i % 3 ? Buffer.concat([ram(1, HEJ), skrap]) : Buffer.from(skrap));
    if (i % 2) r.s.end(); else { await vila(1); r.s.destroy(); }
  }
  await tills('alla släppta', () => s.hall.antalKlienter === 0);
  assert.deepEqual(logg, []);
  await lever(s);
}));

/** en förbindelse som aldrig stänger sin halva, och som bara läser när den blir ombedd */
async function envis(s: Server, falt: { [n: string]: string }, vag = '/furstbane') {
  const c = connect({ port: s.port, host: '127.0.0.1', allowHalfOpen: true }), x = { c, text: '', borta: false };
  c.on('data', (d: Buffer) => { x.text += d.toString('utf8'); });
  c.on('error', () => { x.borta = true; }); c.on('close', () => { x.borta = true; });
  const alla = { Host: 'x', Upgrade: 'websocket', Connection: 'Upgrade', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Version': '13', Origin: ORIGIN, ...falt };
  c.write(`GET ${vag} HTTP/1.1\r\n${Object.entries(alla).map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`);
  await tills('svar', () => x.text.includes('\r\n\r\n'));
  return x;
}
const stangs = async (s: Server) => { let klar = false; void s.stang().then(() => { klar = true; }); await tills('servern går att stänga', () => klar, 4000); };

test('en nekad uppgradering håller inte kvar förbindelsen', () => med({}, async s => {
  const alla = [await envis(s, { Origin: 'https://annan.test' }), await envis(s, {}, '/'), await envis(s, { 'Sec-WebSocket-Version': '8' })];
  await vila(2300);
  for (const x of alla) { x.c.write('x'); await vila(20); x.c.write('x'); }
  await tills('alla släppta', () => alla.every(x => x.borta), 500);
}));

test('den som slutar läsa och stänger sin halva släpps helt', () => med({ granser: { ut: 60 << 20 } }, async (s, fabrik) => {
  const a = await new Natklient(s.port).hej(), x = await envis(s, {});
  a.skicka({ ...NORMAL, t: 'skapa', antal: 2 });
  x.c.write(ram(1, HEJ)); x.c.write(ram(1, JSON.stringify({ t: 'ga-in', id: (await a.vanta('rum')).id })));
  await a.vanta('rum', 2);
  a.skicka({ t: 'starta' });
  await a.vanta('lage');
  x.c.pause();
  for (let i = 0; i < 40; i++) fabrik.skapade[0].start.ut(1, { t: 'puls', fyllning: 'x'.repeat(1 << 20) } as never); // mer än datorns egen kö rymmer
  x.c.end();
  await tills('borta ur hallen', () => s.hall.antalKlienter === 1);
  await stangs(s); // stang väntar på alla förbindelser: hänger en kvar går det inte att stänga servern
}));

test('en full kö ut säger till först när den som skickar är klar', async () => {
  const socket = Object.assign(new EventEmitter(), { writableLength: 0, setNoDelay() {}, write: () => true, end() {}, destroy() {} });
  const f = new Forbindelse(socket as unknown as Socket, { maxIn: 100, maxOut: 10 });
  let stangd = false;
  f.on('close', () => { stangd = true; });
  f.send('x'.repeat(50));
  assert.deepEqual([f.open, stangd], [false, false]); // annars ändras rummet mitt i ett utskick till alla
  await vila(1);
  assert.equal(stangd, true);
});

test('en flod av ping stänger förbindelsen och stör ingen annan', () => med({}, async s => {
  const r = await Ra.anslut(s.port), k = await new Natklient(s.port).hej();
  r.s.write(ram(1, HEJ));
  await tills('välkommen', () => r.text.includes('valkommen'));
  const pingar = Buffer.concat(Array.from({ length: 1000 }, () => ram(9, '')));
  for (let i = 0; i < 20 && !r.stangd; i++) { r.s.write(pingar); await vila(5); }
  await tills('stängd', () => r.stangd);
  k.skicka({ t: 'har' });
  await k.vanta('nej');
  assert.equal(k.stangd, null);
}));

test('en långsam klient i ett rum stoppar inte de andra', () => med({ granser: { ut: 4000 } }, async s => {
  const a = await new Natklient(s.port).hej();
  a.skicka({ ...NORMAL, t: 'skapa' });
  const { id } = await a.vanta('rum'), lat = await Ra.anslut(s.port), b = await new Natklient(s.port).hej();
  lat.s.write(ram(1, HEJ)); lat.s.write(ram(1, JSON.stringify({ t: 'ga-in', id })));
  await a.vanta('rum', 2);
  lat.s.pause();
  b.skicka({ t: 'ga-in', id });
  await a.vanta('rum', 3);
  const fore = b.alla.filter(m => m.t === 'rum').length;
  for (let i = 0; i < 30; i++) { b.skicka({ t: 'rike', rike: i % 2 }); await vila(5); }
  // väntar på svaren, inte på tiden: på en belastad dator är de sista fortfarande på väg
  await b.vanta('rum', fore + 30);
  assert.deepEqual([a.stangd, b.stangd], [null, null]);
  assert.equal(b.sista('rum').platser[2].rike, 1);
  lat.s.destroy();
  await tills('den långsamma syns som frånkopplad', () => !b.sista('rum').platser[1].ansluten);
}));

test('en GET före uppgraderingen på samma förbindelse, och sedan tyst i sju sekunder', () => med({}, async s => {
  const c = connect(s.port, '127.0.0.1');
  let svar = '', stangd = false;
  c.on('data', (d: Buffer) => { svar += d.toString('utf8'); });
  c.on('close', () => { stangd = true; });
  c.write('GET /furstbane/halsa HTTP/1.1\r\nHost: x\r\n\r\n');
  await tills('hälsan', () => svar.includes('spelare'));
  c.write(`GET /furstbane HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nOrigin: ${ORIGIN}\r\n\r\n`);
  await tills('uppgraderad', () => svar.includes('101 '));
  c.write(ram(1, HEJ));
  await vila(7000);
  assert.equal(stangd, false);
  c.destroy();
}));

test('gissade nycklar ger bara nej', () => med({ granser: { nyaPerMinut: 1000, forbindelserPerAdress: 100 } }, async s => {
  const a = await new Natklient(s.port).hej();
  a.skicka({ ...NORMAL, t: 'skapa' });
  await a.vanta('rum');
  const riktig = a.alla.filter(m => m.t === 'valkommen').at(-1)!.nyckel!;
  for (const n of ['0'.repeat(32), 'f'.repeat(32), (riktig[0] === '0' ? '1' : '0') + riktig.slice(1)]) {
    const k = await new Natklient(s.port).hej(n);
    assert.deepEqual([k.koder(), k.sista('valkommen').parti], [['nyckel'], null]);
  }
  for (const n of [riktig.toUpperCase(), `${riktig} `, '', [riktig], null]) {
    const k = await Ra.anslut(s.port);
    k.s.write(ram(1, JSON.stringify({ t: 'hej', v: PROTOKOLL, ver: 5, nyckel: n })));
    if (n === riktig.toUpperCase() && n === riktig) continue;
    await tills('nej', () => k.text.includes('"form"'));
    assert(!k.text.includes('valkommen'));
  }
  assert.equal(a.stangd, null);
}));

test('start medan många går in: högst fyra kommer in, och alla får ett svar', () => med({}, async (s, fabrik) => {
  const a = await new Natklient(s.port).hej();
  a.skicka({ ...NORMAL, t: 'skapa' });
  const { id } = await a.vanta('rum');
  const ks = await Promise.all(Array.from({ length: 12 }, (_, i) => new Natklient(s.port, fran(`10.2.${i}.1`)).hej()));
  ks.forEach((k, i) => { k.skicka({ t: 'ga-in', id }); if (i === 5) a.skicka({ t: 'starta' }); });
  await tills('alla har svar', () => ks.every(k => k.koder().length || k.alla.some(m => m.t === 'rum' || m.t === 'lage')));
  a.skicka({ t: 'starta' });
  await tills('startat', () => fabrik.skapade.length === 1);
  await tills('de som är med har läget', () => ks.filter(k => k.alla.some(m => m.t === 'lage')).length === ks.filter(k => k.sista('valkommen').nyckel).length);
  assert(ks.filter(k => k.sista('valkommen').nyckel).length <= 3);
  for (const k of ks) if (!k.sista('valkommen').nyckel) assert(['fullt', 'startat'].includes(k.koder()[0]));
  assert.equal((await halsa(s)).rum, 0);
}));

test('lämna och gå in om och om igen lämnar inget kvar', () => med({ granser: { meddelandenPerSekund: 1e5, meddelandenSvep: 1e5 } }, async s => {
  const a = await new Natklient(s.port).hej(), b = await new Natklient(s.port).hej();
  a.skicka({ ...NORMAL, t: 'skapa' });
  const { id } = await a.vanta('rum');
  for (let i = 0; i < 1000; i++) { b.skicka({ t: 'ga-in', id }); b.skicka({ t: 'lamna' }); }
  await b.vanta('rum', 1000);
  await tills('b är ute', () => a.sista('rum').platser.filter(p => p.namn).length === 1);
  const h = s.hall as unknown as { nycklar: Map<string, unknown>; rum: Map<string, unknown>; klienter: Map<unknown, unknown> };
  assert.deepEqual([h.nycklar.size, h.rum.size, h.klienter.size], [1, 1, 2]);
}));

test('ett parti som kastar fel stänger inte servern', () => med({ tider: { autostart: 50 } }, async (s, fabrik, logg) => {
  const skapa = fabrik.skapa;
  fabrik.skapa = start => {
    const p = skapa(start) as Parti, anslut = p.anslut.bind(p);
    p.anslut = i => { if (i === 0) throw new Error('trasigt parti'); anslut(i); };
    p.bruten = () => { throw new Error('trasigt parti'); };
    return p;
  };
  const a = await new Natklient(s.port).hej(), b = await new Natklient(s.port).hej();
  a.skicka({ ...NORMAL, t: 'skapa', antal: 2 });
  b.skicka({ t: 'ga-in', id: (await a.vanta('rum')).id }); // fullt: startar av klockan, där ingen annan fångar felet
  await b.vanta('lage'); // den andra kommer med ändå
  a.ws.close(); b.ws.close();
  await tills('borta', () => s.hall.antalKlienter === 0);
  assert(logg.length > 0);
  await lever(s);
}));

test('servern stänger medan partierna sparas: inget nytt börjar', async () => {
  const fabrik = nyFabrik(), skapa = fabrik.skapa;
  let sparat = () => {};
  fabrik.skapa = start => { const p = skapa(start) as Parti; p.stang = () => new Promise<void>(klar => { sparat = klar; }); return p; };
  const klocka = new Provklocka(), hall = new Hall({ fabrik, klocka, tider: TIDER, granser: GRANSER, logg: () => {} });
  const [a, b, c, d, e] = ['a', 'b', 'c', 'd', 'e'].map(ip => { const k = new Provklient(ip); hall.hej(k); return k; });
  for (const [x, y] of [[a, b], [c, d]]) { hall.ta(x, { ...NORMAL, t: 'skapa' }); hall.ta(y, { t: 'ga-in', id: x.sista('rum').id }); }
  hall.ta(a, { t: 'starta' });
  const klart = hall.stang();
  assert.equal(a.sista('hejda').kod, 'omstart'); // alla får veta genast, inte när allt är sparat
  hall.ta(c, { t: 'starta' });
  hall.ta(e, { ...NORMAL, t: 'skapa' });
  hall.ta(a, { t: 'klar', tur: 1, pa: true });
  const sen = new Provklient('f'); hall.hej(sen);
  assert.equal(sen.sista('hejda').kod, 'omstart');
  sparat(); await klart;
  assert.deepEqual([fabrik.skapade.length, hall.rakna().rum, hall.antalKlienter, klocka.antal], [1, 0, 0, 0]);
  assert(!fabrik.skapade[0].handelser.includes('klar 0'));
});

test('40 rum från 20 adresser: listan håller, den 41:a nekas, och när alla går är allt tomt', () => med({ granser: { rumBruten: 0 } as object, tider: { rumBruten: 50 } }, async s => {
  const ks: Natklient[] = [];
  for (let i = 0; i < 41; i++) { const k = await new Natklient(s.port, fran(`10.3.${i >> 1}.1`)).hej(); k.skicka({ ...NORMAL, t: 'skapa' }); ks.push(k); }
  await ks[40].vanta('nej');
  assert.deepEqual(ks[40].koder(), ['server-full']);
  const text = await (await fetch(`http://127.0.0.1:${s.port}/furstbane/lista`)).text();
  assert.equal(JSON.parse(text).length, 40);
  assert(!/10\.3\./.test(text));
  for (const k of ks) k.ws.close();
  await tills('allt är tomt', () => s.hall.rakna().rum === 0 && s.hall.antalKlienter === 0);
}));

test('takten glömmer gamla adresser utan att gå igenom alla varje gång', () => {
  let t = 0;
  const takt = new Takt(5, 60_000, () => t), borjan = performance.now();
  for (let i = 0; i < 30_000; i++) { t += 1; takt.ta(`a${i}`); }
  assert(performance.now() - borjan < 1000, `${performance.now() - borjan} ms`);
  t += 200_000; takt.ta('sist');
  assert((takt as unknown as { tider: Map<string, unknown> }).tider.size < 10);
});

test('slumpade följder: inget låser sig, inget läcker, ingen får se en annans nyckel eller adress', () => {
  for (let varv = 0; varv < 60; varv++) {
    const klocka = new Provklocka(), fabrik = nyFabrik(), logg: string[] = [], hall = new Hall({ fabrik, klocka, tider: TIDER, granser: GRANSER, logg: t => logg.push(t) });
    const alla: Provklient[] = [], oppna = new Set<Provklient>(), nycklar = new Map<string, Set<Provklient>>();
    const val = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
    for (let steg = 0; steg < 400; steg++) {
      const r = Math.random();
      if (r < 0.1 || !oppna.size) {
        const n = Math.random() < 0.6 && nycklar.size ? val([...nycklar.keys()]) : undefined, k = new Provklient(`ip-${Math.floor(Math.random() * 12)}`);
        alla.push(k); oppna.add(k); hall.hej(k, n);
        if (n) nycklar.get(n)!.add(k);
      } else if (r < 0.17) { const k = val([...oppna]); oppna.delete(k); hall.bort(k); }
      else if (r < 0.25) klocka.ga(val([10, 5000, 16_000, 61_000, 400_000]));
      else {
        const idn = [...hall.lista().map(x => x.id), 'aaaaaa'];
        const m = val<Exclude<FranKlient, { t: 'hej' }>>([
          { t: 'skapa', antal: val([2, 3, 4]), tomma: val(['ai', 'tom']), langd: val(['normal', 'kort']), niva: 'normal', rike: val([null, 0, 3]) }, { t: 'ga-in', id: val(idn) }, { t: 'ga-in', id: val(idn) },
          { t: 'rike', rike: val([null, 0, 1, 2, 3]) }, { t: 'val', antal: val([2, 3, 4]), tomma: 'tom', langd: val(['normal', 'kort']), niva: 'normal' }, { t: 'starta' }, { t: 'lamna' }, { t: 'klar', tur: 1, pa: true }, { t: 'har' },
        ]);
        hall.ta(val([...oppna]), m);
      }
      for (const k of alla) {
        for (const m of k.alla) if (m.t === 'valkommen' && m.nyckel && !nycklar.has(m.nyckel)) nycklar.set(m.nyckel, new Set([k]));
        if (k.alla.at(-1)?.t === 'hejda') oppna.delete(k);
      }
      for (const x of hall.lista()) assert(x.inne < x.antal && x.inne > 0);
    }
    for (const k of alla) {
      const text = JSON.stringify(k.alla);
      assert(!text.includes('ip-'));
      for (const [n, agare] of nycklar) if (!agare.has(k)) assert(!text.includes(n), 'en annans nyckel');
    }
    assert.deepEqual(logg, []);
    for (const k of oppna) hall.bort(k);
    // ett fullt rum kan starta medan klockan går, så partierna avslutas efteråt
    for (let i = 0; i < 2; i++) { klocka.ga(TIDER.rumStilla * 2); for (const p of fabrik.skapade) p.start.klar(); }
    const h = hall as unknown as { nycklar: Map<string, unknown> };
    assert.deepEqual([hall.antalKlienter, hall.rakna(), h.nycklar.size, klocka.antal], [0, { partier: 0, ensamma: 0, rum: 0, pausade: 0 }, 0, 0]);
  }
});
