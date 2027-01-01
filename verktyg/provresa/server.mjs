// Provsida för resan i Den tomma tronen, bara på den egna datorn: node verktyg/provresa/server.mjs [port]. Öppna sedan adressen som skrivs ut.
// Lämnar ut spel/ som den är, med spel/aventyr.html på första adressen. Kör node bygg.mjs efter en ändring i delat/. Spelets riktiga server startar på porten 1000 högre, och resorna sparas i ut/provresa/. Ingår aldrig i det som läggs ut.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HAR = path.dirname(fileURLToPath(import.meta.url)), ROT = path.join(HAR, '../..'), port = +process.argv[2] || 8695;
const TYP = {html:'text/html; charset=utf-8', js:'text/javascript', mjs:'text/javascript', css:'text/css', webp:'image/webp', png:'image/png', jpg:'image/jpeg', svg:'image/svg+xml', json:'application/json', woff2:'font/woff2', mp3:'audio/mpeg', ogg:'audio/ogg'};
const META = '<meta name="furstbane-server" content="">';
// resor från den äldre provsidan hade andra namn i webbläsaren
const FLYTTA = "<script>for(const[a,b]of[['provresa-nyckel','tomma-tronen-nyckel'],['provresa-kod','tomma-tronen-kod'],['provresa-karta','tomma-tronen-karta']])if(localStorage.getItem(a)&&!localStorage.getItem(b))localStorage.setItem(b,localStorage.getItem(a))</script>";
http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), bas = path.join(ROT, 'spel'), f = path.join(bas, u === '/' ? 'aventyr.html' : u);
  if (!f.startsWith(bas + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type':TYP[path.extname(f).slice(1)] || 'application/octet-stream', 'cache-control':'no-store'});
  r.end(f.endsWith('.html') ? fs.readFileSync(f, 'utf8').replace(META, `<meta name="furstbane-server" content="ws://127.0.0.1:${port + 1000}/furstbane">${FLYTTA}`) : fs.readFileSync(f));
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
process.env.KOPFURSTEN ??= '1';
const {starta} = await import('../../server/index.ts'), {nyFabrik} = await import('../../server/parti.ts'), {nyKlocka} = await import('../../server/klocka.ts'), {GRANSER, TIDER} = await import('../../delat/tal.ts'), logg = t => console.log(t);
await starta({fabrik:nyFabrik({klocka:nyKlocka(logg), tider:TIDER, granser:GRANSER, logg}), port:port + 1000, lokalt:true, logg, resor:process.env.PROVRESOR || path.join(ROT, 'ut/provresa'), resgranser:{nyaPerTimme:1000}, ...(process.env.PROVLAS ? {reslas:process.env.PROVLAS} : null)});
