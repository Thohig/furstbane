// Lägger ut servern och sidan. All logik ligger i deploy/lagg-ut.mjs, och provas av prov/verktyg/lagg-ut.prov.mjs.
import { fileURLToPath } from 'node:url';
import { HJALP, korFranSkalet } from './deploy/lagg-ut.mjs';

const a = process.argv.slice(2);
if (!a.length || a.some(x => ['--hjalp', '--help', '-h'].includes(x))) { console.log(HJALP); process.exit(a.length ? 0 : 2); }
process.exit(await korFranSkalet(a, { rot: fileURLToPath(new URL('.', import.meta.url)) }));
