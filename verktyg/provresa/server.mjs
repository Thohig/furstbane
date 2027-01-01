// Provsida för resan i Den tomma tronen, bara på den egna datorn: node verktyg/provresa/server.mjs [port]. Öppna sedan adressen som skrivs ut.
// Lämnar ut spel/ som den är och ts-filerna i motor/ och delat/ utan typer. Spelets riktiga server startar på porten 1000 högre, och resorna sparas i ut/provresa/. Ingår aldrig i det som läggs ut.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { stripTypeScriptTypes } from 'node:module'; import { fileURLToPath } from 'node:url';
const HAR = path.dirname(fileURLToPath(import.meta.url)), ROT = path.join(HAR, '../..'), port = +process.argv[2] || 8695;
const TYP = {html:'text/html; charset=utf-8', js:'text/javascript', mjs:'text/javascript', css:'text/css', webp:'image/webp', png:'image/png', jpg:'image/jpeg', svg:'image/svg+xml', json:'application/json', woff2:'font/woff2', mp3:'audio/mpeg', ogg:'audio/ogg'};
http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), [bas, del] = /^\/(motor|delat)\//.test(u) ? [path.join(ROT, u.split('/')[1]), u.slice(7)] : u === '/' || u.startsWith('/prov/') || u.startsWith('/skiss-') ? [HAR, u === '/' ? 'index.html' : u.replace(/^\/(prov\/)?/, '')] : [path.join(ROT, 'spel'), u.slice(1)], f = path.join(bas, del);
  if (!f.startsWith(bas + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  const slut = path.extname(f).slice(1), ts = slut === 'ts'; r.writeHead(200, {'content-type':ts ? 'text/javascript' : TYP[slut] || 'application/octet-stream', 'cache-control':'no-store'}); r.end(ts ? stripTypeScriptTypes(fs.readFileSync(f, 'utf8')) : fs.readFileSync(f));
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
const {starta} = await import('../../server/index.ts'), {nyFabrik} = await import('../../server/parti.ts'), {nyKlocka} = await import('../../server/klocka.ts'), {GRANSER, TIDER} = await import('../../delat/tal.ts'), logg = t => console.log(t);
await starta({fabrik:nyFabrik({klocka:nyKlocka(logg), tider:TIDER, granser:GRANSER, logg}), port:port + 1000, lokalt:true, logg, resor:process.env.PROVRESOR || path.join(ROT, 'ut/provresa'), resgranser:{nyaPerTimme:1000}});
