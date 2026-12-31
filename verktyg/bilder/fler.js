// Flerspelets skärmar mot en riktig lokal server (flerserver.mjs), en per bild.
// Sidans och serverns tid flyttas fram tillsammans, 200 ms i taget, och aldrig innan allt som är på väg har kommit fram åt båda hållen.
'use strict';
const fs = require('fs'), path = require('path'), {fork} = require('child_process'), STEG = 200, igang = new Set();
process.on('exit', () => { for (const b of igang) b.kill('SIGKILL'); });

// mappen med serverns kod: vald med --server, annars den som ligger bredvid spelets mapp. null om versionen inte har någon
const serverkod = (mapp, vald) => [vald, path.dirname(mapp), mapp].filter(Boolean).find(m => fs.existsSync(path.join(m, 'server/index.ts')) && fs.existsSync(path.join(m, 'delat/motor.ts'))) || null;

async function starta(rot, vilken, omslag) {
  const b = fork(path.join(__dirname, 'flerserver.mjs'), [path.resolve(rot), vilken, ...(omslag ? [omslag] : [])], {stdio:['ignore', 'ignore', 'pipe', 'ipc'], execArgv:process.features.typescript ? ['--no-warnings'] : ['--no-warnings', '--experimental-strip-types']}), vantar = new Map(); let nr = 0, fel = '', dod = null, klar; igang.add(b);
  b.stderr.on('data', d => { fel = (fel + d).slice(-2000); }); const forst = new Promise((ok, nej) => { klar = {ok, nej}; });
  const slut = t => { if (dod) return; dod = new Error(t); igang.delete(b); klar.nej(dod); for (const v of vantar.values()) v.nej(dod); vantar.clear(); };
  b.on('message', m => { if (m.nr) { const v = vantar.get(m.nr); vantar.delete(m.nr); if (v) m.fel ? v.nej(new Error('den lokala servern: ' + m.fel.split('\n')[0])) : v.ok(m.svar); } else if (m.klar) klar.ok(m); else klar.nej(new Error('den lokala servern: ' + String(m.fel).split('\n')[0])); });
  b.on('error', e => slut('den lokala servern gick inte att starta: ' + e.message)); b.on('exit', () => slut('den lokala servern stannade: ' + (fel.split('\n').find(r => /Error|fel/i.test(r)) || 'okänt fel').trim()));
  const sag = (vad, arg) => new Promise((ok, nej) => { if (dod) return nej(dod); const n = ++nr; vantar.set(n, {ok, nej}); b.send({nr:n, vad, arg}, e => { if (e) { vantar.delete(n); nej(dod || e); } }); }), stang = () => { igang.delete(b); b.kill('SIGKILL'); };
  try { const m = await forst; return {port:m.port, plats:m.plats || null, sag, stang}; } catch (e) { stang(); throw e; }
}

// allt som sidan har skickat är läst av servern, allt servern har skickat är framme, och spelet har fått det i tur och ordning
async function synk(p, srv, tid = 30000) {
  for (const slut = Date.now() + tid; ;) {
    const s = await p.evaluate(() => __klocka.nat()), r = await srv.sag('rakna');
    if (s.vag) { await p.evaluate(() => __klocka.lamna()); continue; }
    if (!s.oppnar && s.ut === r.in && s.in === r.ut && s.stangda === r.bort + s.nekade) return;
    if (Date.now() > slut) throw new Error(`sidan och den lokala servern kom inte i takt: ${JSON.stringify([s, r])}`); await new Promise(r => setTimeout(r, 4));
  }
}
async function ga(p, srv, ms) { await synk(p, srv); for (let kvar = ms; kvar > 0; kvar -= STEG) { const d = Math.min(STEG, kvar); await p.evaluate(d => __klocka.ga(d), d); await synk(p, srv); await srv.sag('ga', d); await synk(p, srv); } }
module.exports = {serverkod, starta, ga, synk};
