// S4 hela vägen: riktig HTTP och WebSocket på den egna datorn, på en ledig port. Klienten är Nodes egen WebSocket.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { starta } from '../server/index.ts';
import type { Server, Val } from '../server/index.ts';
import { ipKey } from '../server/ws.ts';
import { PROTOKOLL } from '../delat/protokoll.ts';
import { nyFabrik } from './latsasparti.ts';
import { Natklient, NORMAL, ORIGIN, Ra, ram, tills, vila } from './hjalp.ts';

async function med(val: Partial<Val>, f: (s: Server, fabrik: ReturnType<typeof nyFabrik>, logg: string[]) => Promise<void>): Promise<void> {
  const fabrik = nyFabrik(), logg: string[] = [];
  const s = await starta({ fabrik, port: 0, origins: [ORIGIN], logg: t => logg.push(t), ...val });
  try { await f(s, fabrik, logg); } finally { await s.stang(); }
}
const fran = (ip: string) => ({ 'x-forwarded-for': `127.9.9.9, ${ip}` });
const HEJ = JSON.stringify({ t: 'hej', v: PROTOKOLL, ver: 5 }), HAR = '{"t":"har"}';
const hamta = (s: Server, vad: string, headers = {}, method = 'GET') => fetch(`http://127.0.0.1:${s.port}/furstbane/${vad}`, { headers, method });

test('hela vägen: skapa, lista, gå in, starta, spela en tur, tappa förbindelsen, lämna', () => med({}, async (s, fabrik) => {
  const a = await new Natklient(s.port).hej();
  a.skicka({ ...NORMAL, t: 'skapa', antal: 3 });
  const { id } = await a.vanta('rum');
  assert.deepEqual(await (await hamta(s, 'lista')).json(), [{ id, vard: a.sista('valkommen').namn, antal: 3, inne: 1, tomma: 'ai', langd: 'normal', niva: 'normal' }]);
  const b = await new Natklient(s.port).hej();
  b.skicka({ t: 'ga-in', id });
  await b.vanta('rum');
  await a.vanta('rum', 2);
  a.skicka({ t: 'starta' });
  await tills('båda är med', () => b.alla.some(m => m.t === 'lage') && a.sista('lage').lage.platser[1].ansluten);
  a.skicka({ t: 'klar', tur: 1, pa: true });
  b.skicka({ t: 'klar', tur: 1, pa: true });
  await tills('tur 2', () => a.sista('lage').lage.tur === 2);
  const nyckel = b.alla.filter(m => m.t === 'valkommen').at(-1)!.nyckel!;
  b.ws.close();
  await tills('b är borta', () => !a.sista('lage').lage.platser[1].ansluten);
  const h = await (await hamta(s, 'halsa')).json();
  assert.deepEqual([h.spelare, h.partier, h.rum, h.pausade, h.ver, h.version.length], [1, 1, 0, 0, 5, 10]);
  const b2 = await new Natklient(s.port).hej(nyckel);
  assert.equal(b2.sista('valkommen').parti, id);
  await tills('b är tillbaka', () => a.sista('lage').lage.platser[1].ansluten);
  b2.skicka({ t: 'lamna' });
  await tills('datorn tar över', () => a.sista('lage').lage.platser[1].taget);
  assert.deepEqual(fabrik.skapade[0].handelser, ['anslut 0', 'anslut 1', 'klar 0', 'klar 1', 'bruten 1', 'anslut 1', 'lamna 1']);
}));

test('Origin, väg och uppgradering', () => med({}, async s => {
  const status = async (falt: { [n: string]: string }, vag?: string) => { const r = await Ra.anslut(s.port, falt, vag); r.s.destroy(); return r.status; };
  assert.equal(await status({}), 101);
  for (const Origin of ['https://annan.test', 'http://localhost:8000', `${ORIGIN}.ond.test`, 'null', '']) assert.equal(await status({ Origin }), 403, Origin);
  assert.equal(await status({}, '/'), 404);
  assert.equal(await status({ 'Sec-WebSocket-Version': '8' }), 400);
  assert.equal(await status({ 'Sec-WebSocket-Key': '' }), 400);
  const fel = new Natklient(s.port, { origin: 'https://annan.test' });
  await tills('nekad', () => fel.stangd !== null);
  assert.equal(fel.oppen, false);
}));

test('localhost godtas bara när det är påslaget', () => med({ lokalt: true }, async s => {
  for (const [Origin, kod] of [['http://localhost:8000', 101], ['http://127.0.0.1:8765', 101], ['http://localhost.ond.test', 403]] as const) {
    const r = await Ra.anslut(s.port, { Origin }); r.s.destroy();
    assert.equal(r.status, kod, Origin);
  }
}));

test('listan och hälsan: CORS, metod, okänd väg och högst 60 per minut', () => med({}, async s => {
  const r = await hamta(s, 'lista', { origin: ORIGIN });
  assert.deepEqual([r.status, r.headers.get('access-control-allow-origin'), await r.json()], [200, ORIGIN, []]);
  assert.equal((await hamta(s, 'lista', { origin: 'https://annan.test' })).headers.get('access-control-allow-origin'), null);
  assert.equal((await hamta(s, 'halsa', {}, 'POST')).status, 405);
  assert.equal((await hamta(s, 'finns-inte')).status, 404);
  for (let i = 0; i < 56; i++) assert.equal((await hamta(s, 'halsa')).status, 200);
  assert.equal((await hamta(s, 'halsa')).status, 429);
  assert.equal((await hamta(s, 'halsa', fran('127.2.3.4'))).status, 200);
}));

test('versionen: gammal klient får ladda om, även om dess hej ser annorlunda ut', () => med({}, async s => {
  assert.equal(PROTOKOLL, 13); // 3 är klienten före köpen, 5 den före datorns nivåer, 6 den med åtta miljöer, 7 den före Skyttarnas prov, 8 den före De försvunna spejarna, 9 den före Den sista vilan, 10 den före Ödets kort, 12 den före Ormen
  for (const hej of [{ t: 'hej', v: PROTOKOLL + 1, ver: 5 }, { t: 'hej', v: 3, ver: 5 }, { t: 'hej', v: 5, ver: 5 }, { t: 'hej', v: 6, ver: 5 }, { t: 'hej', v: 12, ver: 5 }, { t: 'hej', v: 3, ver: 5, nyckel: '0'.repeat(32) }, { t: 'hej', v: PROTOKOLL, ver: 4 }, { t: 'hej', v: 0, ver: 5, gammalt: 'fält' }]) {
    const k = new Natklient(s.port);
    await tills('öppen', () => k.oppen);
    k.ws.send(JSON.stringify(hej));
    assert.deepEqual(await k.vanta('ladda-om'), { t: 'ladda-om', v: PROTOKOLL, ver: 5 });
    await tills('stängd', () => k.stangd === 1000);
  }
  assert.equal(s.hall.antalKlienter, 0);
}));

test('hej först, inom tiden och bara en gång', () => med({ tider: { hej: 100 } }, async s => {
  const tyst = await Ra.anslut(s.port), fel = await Ra.anslut(s.port), k = await new Natklient(s.port).hej();
  fel.s.write(ram(1, HAR));
  assert.deepEqual([await tyst.stangkod(), await fel.stangkod()], [1008, 1008]);
  await vila(150);
  k.skicka({ t: 'hej', v: PROTOKOLL, ver: 5 });
  assert.equal((await k.vanta('nej')).kod, 'fas');
  assert.equal(k.stangd, null);
}));

test('fel form: nej, och tredje gången stängs förbindelsen', () => med({}, async (s, _, logg) => {
  const k = await new Natklient(s.port).hej();
  k.ws.send('inte json');
  k.ws.send('{"t":"o","nr":7,"tur":1,"o":"stopp","a":1,"extra":1}');
  await k.vanta('nej', 2);
  assert.deepEqual(k.alla.filter(m => m.t === 'nej'), [{ t: 'nej', kod: 'form' }, { t: 'nej', kod: 'form', nr: 7 }]);
  assert.equal(k.stangd, null);
  k.ws.send('null');
  await tills('stängd', () => k.stangd === 1008);
  assert.deepEqual(logg, []);
}));

test('för stora meddelanden', () => med({}, async s => {
  const ett = await new Natklient(s.port).hej(), tva = await new Natklient(s.port).hej();
  ett.ws.send(HAR + ' '.repeat(4096 - HAR.length));
  await ett.vanta('nej');
  assert.deepEqual(ett.koder(), ['fas']);
  tva.ws.send(HAR + ' '.repeat(4097 - HAR.length));
  await tills('stängd', () => tva.stangd === 1009);
  // samma sak i delar, och en ram som bara påstår att den är jättestor
  const delar = await Ra.anslut(s.port), stor = await Ra.anslut(s.port);
  delar.s.write(ram(1, 'x'.repeat(3000), { sista: false })); delar.s.write(ram(0, 'x'.repeat(3000)));
  stor.s.write(Buffer.from([0x81, 0xff, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]));
  assert.deepEqual([await delar.stangkod(), await stor.stangkod()], [1009, 1009]);
}));

test('för många meddelanden: 40 går fram, resten släpps, och 200 släppta i rad stänger', () => med({}, async s => {
  const k = await new Natklient(s.port).hej();
  for (let i = 0; i < 100; i++) k.skicka({ t: 'har' });
  await vila(200);
  const svar = k.koder().length;
  assert(svar >= 39 && svar <= 45, `${svar} svar`);
  assert.equal(k.stangd, null);
  for (let i = 0; i < 250; i++) k.skicka({ t: 'har' });
  await tills('stängd', () => k.stangd === 1008);
}));

test('delade ramar, ping mitt i, och en byte i taget', () => med({}, async s => {
  const r = await Ra.anslut(s.port);
  r.s.write(Buffer.concat([ram(1, HEJ.slice(0, 5), { sista: false }), ram(9, 'hallå'), ram(0, '', { sista: false }), ram(0, HEJ.slice(5))]));
  await tills('välkommen', () => r.text.includes('"valkommen"'));
  assert(r.text.includes('hallå'), 'pong med samma innehåll');
  for (const b of ram(1, HAR)) { r.s.write(Buffer.from([b])); await vila(1); }
  await tills('svar', () => r.text.includes('"fas"'));
  r.s.write(Buffer.concat([ram(1, HAR), ram(1, HAR), ram(8, Buffer.from([3, 232]))])); // flera i samma paket
  assert.equal(await r.stangkod(), 1000);
  assert.equal(r.text.split('"fas"').length - 1, 3);
}));

test('ogiltiga ramar', () => med({ granser: { forbindelserPerAdress: 20 } }, async s => {
  const fall: [string, Buffer, number][] = [
    ['omaskerad', ram(1, HEJ, { mask: false }), 1002],
    ['binär', ram(2, HEJ), 1003],
    ['inte UTF-8', ram(1, Buffer.from([0xff, 0xfe])), 1007],
    ['fortsättning utan början', ram(0, HEJ), 1002],
    ['ny början mitt i', Buffer.concat([ram(1, 'a', { sista: false }), ram(1, 'b')]), 1002],
    ['okänd sort', ram(3, HEJ), 1002],
    ['delad ping', ram(9, 'a', { sista: false }), 1002],
    ['för lång ping', ram(9, 'a'.repeat(200)), 1002],
    ['tillägg', Buffer.concat([Buffer.from([0xc1]), ram(1, HEJ).subarray(1)]), 1002],
    ['många små delar', Buffer.concat([ram(1, 'a', { sista: false }), ...Array.from({ length: 200 }, () => ram(0, '', { sista: false }))]), 1009],
  ];
  for (const [vad, data, kod] of fall) { const r = await Ra.anslut(s.port); r.s.write(data); assert.equal(await r.stangkod(), kod, vad); }
  await hamta(s, 'halsa').then(r => assert.equal(r.status, 200));
}));

test('två flikar: den nya vinner och den gamla stängs', () => med({}, async s => {
  const a = await new Natklient(s.port).hej();
  a.skicka({ ...NORMAL, t: 'skapa' });
  await a.vanta('rum');
  const a2 = await new Natklient(s.port).hej(a.alla.filter(m => m.t === 'valkommen').at(-1)!.nyckel);
  assert.equal((await a.vanta('hejda')).kod, 'annan-flik');
  await tills('stängd', () => a.stangd === 1000);
  assert.equal((await a2.vanta('rum')).platser[0].ansluten, true);
  await vila(50);
  assert.deepEqual([a2.alla.filter(m => m.t === 'rum').length, s.hall.antalKlienter], [1, 1]);
}));

test('60 spelare får 60 olika namn', () => med({}, async s => {
  const ks = await Promise.all(Array.from({ length: 60 }, (_, i) => new Natklient(s.port, fran(`127.1.${i}.1`)).hej()));
  assert.equal(new Set(ks.map(k => k.sista('valkommen').namn.join())).size, 60);
  assert.equal((await (await hamta(s, 'halsa')).json()).spelare, 60);
  for (const k of ks) k.ws.close();
  await tills('alla borta', () => s.hall.antalKlienter === 0);
}));

test('förbindelser per adress, totalt och per minut', async () => {
  const status = async (s: Server, ip: string) => { const r = await Ra.anslut(s.port, { 'X-Forwarded-For': ip }); return { r, kod: r.status }; };
  await med({ granser: { forbindelser: 10 } }, async s => {
    for (let i = 0; i < 8; i++) assert.equal((await status(s, `2001:db8:1:2::${i}`)).kod, 101);
    assert.equal((await status(s, '2001:db8:1:2:ffff::1')).kod, 429); // samma /64
    const b = await status(s, '2001:db8:1:3::1');
    assert.deepEqual([b.kod, (await status(s, '127.1.1.1')).kod, (await status(s, '127.1.1.2')).kod], [101, 101, 429]);
    b.r.s.destroy();
    await vila(50);
    assert.equal((await status(s, '127.1.1.2')).kod, 101);
  });
  await med({}, async s => {
    for (let i = 0; i < 30; i++) { const x = await status(s, '127.1.1.1'); assert.equal(x.kod, 101); x.r.s.destroy(); await tills('borta', () => x.r.stangd); await vila(2); }
    assert.equal((await status(s, '127.1.1.1')).kod, 429);
  });
  assert.equal(ipKey('::1'), '0:0:0:0');
  assert.equal(ipKey('2001:DB8:0a:0::5'), '2001:db8:a:0');
  assert.equal(ipKey('127.2.3.4'), '127.2.3.4');
});

test('puls till alla, och den som inte svarar på två pingar släpps', () => med({ tider: { puls: 60 } }, async s => {
  const k = await new Natklient(s.port).hej(), tyst = await Ra.anslut(s.port);
  tyst.s.write(ram(1, HEJ));
  await tills('två spelare', () => s.hall.antalKlienter === 2);
  await tills('den tysta släpps', () => tyst.stangd, 1000);
  await k.vanta('puls', 6);
  assert.deepEqual([k.stangd, s.hall.antalKlienter], [null, 1]);
}));

test('den som inte läser kopplas bort när kön ut är full', () => med({ granser: { ut: 200 } }, async s => {
  const r = await Ra.anslut(s.port);
  r.s.write(ram(1, HEJ));
  await tills('välkommen', () => r.text.includes('"valkommen"'));
  r.s.write(ram(1, JSON.stringify({ ...NORMAL, t: 'skapa' }))); // svaret rum är större än taket
  assert.equal(await r.stangkod(), 1008);
}));

test('servern stänger: alla får veta', async () => {
  const s = await starta({ fabrik: nyFabrik(), port: 0, origins: [ORIGIN], logg: () => {} });
  const a = await new Natklient(s.port).hej();
  a.skicka({ ...NORMAL, t: 'skapa' });
  await a.vanta('rum');
  await s.stang();
  await tills('stängd', () => a.stangd !== null);
  assert.deepEqual([a.koder(), a.sista('hejda').kod], [['borta'], 'omstart']);
});
