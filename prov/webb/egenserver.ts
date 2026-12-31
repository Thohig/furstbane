// node prov/webb/egenserver.ts     Den riktiga servern på 127.0.0.1 med egna gränser och tider, för motdatorn.py: PORT, DATA (mappen för partierna), GRANSER och TIDER (JSON, det som skiljer från delat/tal.ts)
import { starta } from '../../server/index.ts';
import { nyKlocka } from '../../server/klocka.ts';
import { nyFabrik } from '../../server/parti.ts';
import { GRANSER, TIDER } from '../../delat/tal.ts';
const granser = { ...GRANSER, ...JSON.parse(process.env.GRANSER ?? '{}') }, tider = { ...TIDER, ...JSON.parse(process.env.TIDER ?? '{}') }, logg = (x: string): void => console.log(x);
const fabrik = nyFabrik({ klocka: nyKlocka(logg), tider, granser, logg, mapp: process.env.DATA });
const s = await starta({ fabrik, port: Number(process.env.PORT), lokalt: true, tider, granser, logg });
process.on('SIGTERM', () => { void s.stang().then(() => process.exit(0)); });
