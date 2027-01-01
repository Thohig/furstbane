// Lägger koden till Den tomma tronen i ett paket från packa.sh, precis innan det skickas till servern:  node deploy/lagg-kod.mjs furstbane.tgz
// Koden kommer ur hemligheten FURSTBANE_AVENTYRSKOD. Saknas den ändras inget, och läget är stängt.
// Bara ett salt och en summa läggs in, i package.json, som inte räknas i serverns version. Paketets id syns i den öppna loggen. Saltet görs därför
// av utläggningsnyckeln, så att ingen kan prova sig fram till koden mot id:t, och samma kod ger samma id och ingen omstart.
import { execFileSync } from 'node:child_process'; import { createHash, createHmac } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path';
const slut = t => { console.error('fel: ' + t); process.exit(1); }, [paket] = process.argv.slice(2), { FURSTBANE_AVENTYRSKOD: kod = '', SSH_KEY = '' } = process.env;
if (!paket) slut('ange paketet');
if (!kod.trim()) { console.log('ingen kod till Den tomma tronen: läget är stängt'); process.exit(0); }
if (SSH_KEY.length < 40) slut('utläggningsnyckeln saknas, och utan den går det inte att salta koden');
if (!/^[\p{L}\d -]{6,40}$/u.test(kod.trim())) slut('koden ska vara 6 till 40 tecken: bokstäver, siffror, blanksteg och bindestreck');
const ren = kod.normalize('NFC').toLowerCase().replace(/[\s-]+/g, ' ').trim(), salt = createHmac('sha256', SSH_KEY).update('furstbane aventyr ' + ren).digest('hex');
const T = mkdtempSync(join(tmpdir(), 'furstbane-kod-')), fil = resolve(paket);
try {
  execFileSync('tar', ['-xzf', fil, '-C', T]); const p = JSON.parse(readFileSync(join(T, 'package.json'), 'utf8'));
  p.aventyr = { salt, summa: createHash('sha256').update(salt + ren).digest('hex') }; writeFileSync(join(T, 'package.json'), JSON.stringify(p, null, 2) + '\n');
  execFileSync('tar', ['-czf', fil, '-C', T, 'package.json', 'motor', 'delat', 'server'], { env: { ...process.env, COPYFILE_DISABLE: '1' } }); console.log('koden till Den tomma tronen är med');
} finally { rmSync(T, { recursive: true, force: true }); }
