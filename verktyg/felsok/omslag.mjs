// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Bildverktygets uppställningar (flerserver.mjs) med inspelning: samma server och samma spelare, men varje parti får ett band.
import { join } from 'node:path';
import { inspelande } from './band.mjs';
import { hamta } from './version.mjs';
export default async rot => { const v = await hamta(rot); return val => inspelande(v, { tider: val.tider, granser: val.granser, nyckel: val.nyckel, fil: id => join(process.env.FELSOK_UT, `${process.env.FELSOK_NAMN}-${id}.band`) }); };
