// Ger det packade paketet exakt samma svar som källan?   node deploy/jamfor-paket.mjs <källan> <paketet med proven, se testa-paket.sh>
// Hela partier med samma frö och samma order spelas i var sin process, källan med TypeScript-stöd och paketet utan. Varje meddelande till varje
// spelare och det sparade partiet efter varje order jämförs, med omstarter och avbrott på vägen.
//   node deploy/jamfor-paket.mjs spela <mapp>    ena sidan: en rad per parti, till exempel för att jämföra med en annan Node
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const PARTIER = [['MM', 'normal'], ['MA', 'normal'], ['MMA', 'normal'], ['MMAA', 'normal'], ['MMMM', 'normal'], ['MM', 'kort'], ['MMMA', 'kort']];
const [vad, till] = process.argv.slice(2);

async function spela(rot) {
  const fil = ['js', 'ts'].map(x => join(resolve(rot), `prov/bord.${x}`)).find(existsSync), { Bord, text } = await import(pathToFileURL(fil).href);
  for (const [nr, [uppst, langd]] of PARTIER.entries()) for (const k of [nr * 2 + 1, nr * 2 + 2]) {
    const mapp = mkdtempSync(join(tmpdir(), 'furstbane-jamfor-')), summa = createHash('sha256');
    try {
      const b = new Bord(uppst, { k, langd, mapp, robotar: {} }); let meddelanden = 0, order = 0;
      // det som skickas läggs i summan i den ordning det kommer, också mellan spelarna
      b.spelare.forEach((s, p) => { const send = s.send.bind(s); s.send = m => { meddelanden++; summa.update(`${p}${text(m)}\n`); send(m); }; });
      b.in(...b.manniskor());
      b.spela(k, n => {
        order = n; summa.update(b.sparat());
        if (n % 97 || b.parti.d.fas === 'slut') return;
        const ordnat = n % 2 === 0;
        if (!ordnat) b.ga(1); // en order får vänta en halv sekund på att sparas, och robotarna skickar inget två gånger
        b.omstart(ordnat).in(...b.manniskor());
      });
      summa.update(text(b.parti.d));
      console.log(`${uppst} ${langd} frö ${k}: ${b.S.turn} turer, ${order} order, ${meddelanden} meddelanden, ${summa.digest('hex')}`);
    } finally { rmSync(mapp, { recursive: true, force: true }); }
  }
}

if (vad === 'spela') await spela(till);
else {
  const kor = (mapp, val) => promisify(execFile)(process.execPath, [fileURLToPath(import.meta.url), 'spela', mapp], { env: { ...process.env, NODE_OPTIONS: val }, encoding: 'utf8' }).then(r => r.stdout);
  const [kalla, paket] = await Promise.all([kor(vad, ''), kor(till, '--no-experimental-strip-types')]);
  const a = kalla.trim().split('\n'), b = paket.trim().split('\n');
  a.forEach((rad, i) => console.log(rad === b[i] ? `lika  ${rad}` : `OLIKA ${rad}\n      ${b[i]}`));
  if (a.length !== PARTIER.length * 2 || kalla !== paket) { console.error('FEL: paketet svarar inte som källan'); process.exit(1); }
  console.log(`paketet svarar exakt som källan i ${a.length} hela partier`);
}
