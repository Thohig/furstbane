// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Partierna på servern: en lista, och ett partis fil och logg till den egna datorn. Bara läsning, med ägarens egen ssh.
// Serverns namn kommer från --vard eller FURSTBANE_SSH. Det skrivs aldrig ut eller sparas, och därför visas inte heller det som ssh själv säger.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const KODER = { 2: 'servern förstod inte frågan', 3: 'mappen med partier gick inte att läsa. Användaren måste vara root, se deploy/STEG.md', 4: 'partiet finns inte på servern, varken fil eller logg', 127: 'servern har inget node i sökvägen', 255: 'ssh kom inte fram. Prova själv med ssh för att se varför: här visas det inte, eftersom serverns namn kan stå i svaret' };
function fraga(vard, ...ord) {
  if (!vard) throw new Error('ange servern med --vard=<det du skriver efter ssh>, eller i FURSTBANE_SSH');
  if (!/^[A-Za-z0-9_][A-Za-z0-9_.@:-]*$/.test(vard)) throw new Error('--vard ska vara det du skriver efter ssh, utan flaggor');
  return new Promise((ok, nej) => {
    // skriptet skickas på stdin, så inget läggs på servern. Lägst prioritet och lite minne, så att spelen inte märker det
    const b = spawn('ssh', ['-T', '-o', 'ConnectTimeout=15', '--', vard, `nice -n 19 node --max-old-space-size=96 --input-type=module - ${ord.join(' ')}`], { stdio: ['pipe', 'pipe', 'ignore'] }), ut = [];
    b.on('error', () => nej(new Error('ssh finns inte på den här datorn'))); b.stdout.on('data', d => ut.push(d)); b.stdin.on('error', () => {});
    b.on('close', kod => (kod ? nej(new Error(KODER[kod] ?? `servern svarade med felkod ${kod}`)) : ok(Buffer.concat(ut))));
    b.stdin.end(readFileSync(new URL('./fjarrlasning.mjs', import.meta.url)));
  });
}
export async function partilista(vard) {
  const l = (await fraga(vard, 'lista')).toString().split('\n').filter(Boolean).map(x => JSON.parse(x)); return l.sort((a, b) => b.senast - a.senast);
}
/** Svarar med de sparade filerna. Varje hämtning får en egen mapp under mapp, så att inget skrivs över */
export async function hamtaParti(vard, id, mapp) {
  if (!/^[a-z0-9]{6}$/.test(id)) throw new Error('partiets namn är sex tecken, a-z och 0-9. De står i listan'); const svar = await fraga(vard, 'hamta', id), k = svar.indexOf(10), hel = new Error('svaret från servern är inte helt. Hämta igen');
  let h; try { h = JSON.parse(svar.subarray(0, k).toString()); } catch { throw hel; } if (svar.length !== k + 1 + (h.fil ?? 0) + (h.logg ?? 0)) throw hel;
  const till = join(mapp, 'partier', `${id}-${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-')}`), ut = []; mkdirSync(till, { recursive: true, mode: 0o700 }); let vid = k + 1;
  for (const [langd, slut] of [[h.fil, 'json'], [h.logg, 'handelser']]) if (langd !== null) { const f = join(till, `${id}.${slut}`); writeFileSync(f, svar.subarray(vid, vid += langd), { mode: 0o600 }); ut.push(f); } return ut;
}
