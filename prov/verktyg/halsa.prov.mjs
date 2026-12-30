// deploy/halsa.sh mot en låtsad server på den egna datorn.   node prov/verktyg/halsa.prov.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const BRA = { '/health': '{"ok":true,"connections":0}', '/kille/halsa': '{"ok":true,"bord":0}', '/ormtornet/halsa': '{"ok":true,"torn":0,"version":"a1"}', '/ubatssim/halsa': '{"rum":0}', '/k114/halsa': '{"alla_rum": 0}', '/tornet/halsa': '{"spelare":0,"kö":0}', '/furstbane/halsa': '{"spelare":0,"partier":3,"rum":0}' };
let svar = {}; const s = createServer((q, r) => { const v = svar[q.url]; r.writeHead(v == null ? 502 : 200).end(v ?? ''); }); await new Promise(r => { s.listen(0, '127.0.0.1', r); }); s.unref();
function fall(vad, kod, text, andring = {}, miljo = {}) {
  test(vad, async () => {
    svar = { ...BRA, ...andring }; const b = spawn('sh', [fileURLToPath(new URL('../../deploy/halsa.sh', import.meta.url)), 'x'], { env: { ...process.env, HALSA_BAS: `http://127.0.0.1:${s.address().port}`, ...miljo } }); let ut = ''; b.stdout.on('data', d => { ut += d; });
    const k = await new Promise(r => { b.on('close', r); }), sist = ut.trim().split('\n').at(-1); assert.equal(k, kod, ut); assert(sist.includes(text), sist);
  });
}
fall('alla lugna', 0, 'ingen spelar');
for (const [v, t] of [['/health', '{"connections":2}'], ['/k114/halsa', '{"alla_rum": 1}'], ['/tornet/halsa', '{"spelare":0,"kö":1}'], ['/kille/halsa', '{"bord":12}'], ['/furstbane/halsa', '{"spelare":10}']]) fall(`någon spelar ${v}`, 3, 'någon spelar', { [v]: t });
fall('Furstbane inte utlagt', 1, 'Furstbane', { '/furstbane/halsa': null }); fall('Furstbane inte utlagt, väntat', 0, 'ingen spelar', { '/furstbane/halsa': null }, { UTAN_FURSTBANE: '1' });
fall('ett spel nere', 1, 'Ubåtssim', { '/ubatssim/halsa': null }); fall('fel svar, fast 200', 1, 'Ormtornet', { '/ormtornet/halsa': 'Reläet' });
