// En order som kom fram i tid ska gälla, även om servern var upptagen med ett annat parti när tiden gick ut.
// Annars missar spelaren sin tur för att servern räknade länge någon annanstans. Mätningarna görs av prov/matning.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIDER, GRANSER } from '../delat/tal.ts';
import { starta } from '../server/index.ts';
import { nyKlocka } from '../server/klocka.ts';
import { nyFabrik } from '../server/parti.ts';
import { Natklient, NORMAL, ORIGIN, tills, vila } from './hjalp.ts';

const PORT = Number(process.env.PORT ?? 8904);
// Servern räknar antingen på ett meddelande eller i en klocka (datorns planering). Node går igenom nätet och klockorna i tur och ordning, så de är olika fall
for (const nar of ['ett meddelande', 'en klocka']) test(`en order som kom i tid räknas fast ${nar} i ett annat parti tog all tid`, async () => {
  const tider = { ...TIDER, orderForsta: 600 }, logg = () => {}, server = await starta({ fabrik: nyFabrik({ klocka: nyKlocka(logg), tider, granser: GRANSER, logg }), port: PORT, origins: [ORIGIN], tider, logg });
  const k = [0, 1, 2].map(p => new Natklient(PORT, { 'x-forwarded-for': `127.0.0.${p}` }));
  try {
    for (const x of k) await x.hej();
    k[2].skicka({ ...NORMAL, t: 'skapa' }); await k[2].vanta('rum');
    k[0].skicka({ ...NORMAL, t: 'skapa' }); const { id } = await k[0].vanta('rum');
    k[1].skicka({ t: 'ga-in', id }); await k[1].vanta('rum');
    k[0].skicka({ t: 'starta' }); const { vy, lage } = await k[0].vanta('vy');
    const t = performance.now(), a = vy.armies.find(x => x.owner === vy.jag && x.hero)!;
    let iTid = false;
    const tungt = () => {
      iTid = performance.now() - t < lage.kvar! - 50;
      k[0].skicka({ t: 'o', nr: 1, tur: 1, o: 'stopp', a: a.id });
      while (performance.now() - t < lage.kvar! + 100);
    };
    await vila(lage.kvar! - 400);
    if (nar === 'en klocka') await new Promise<void>(klar => { setTimeout(() => { tungt(); klar(); }, 20); });
    else {
      const ta = server.hall.ta.bind(server.hall);
      server.hall.ta = (vem, m) => { ta(vem, m); if (m.t === 'rike') tungt(); };
      k[2].skicka({ t: 'rike', rike: 1 });
    }
    await tills('svar', () => k[0].alla.some(m => (m.t === 'eget' || m.t === 'nej') && m.nr === 1));
    assert(iTid, 'provet självt var för långsamt');
    assert.deepEqual(k[0].koder(), [], 'ordern kom i tid men avvisades');
    await tills('tiden är ändå ute', () => k[0].alla.some(m => m.t === 'marsch'));
  } finally { for (const x of k) x.ws.close(); await server.stang(); }
});
