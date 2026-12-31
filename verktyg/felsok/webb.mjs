// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Webbdelen av felsökningsläget: spelets sida med serverns adress insatt, bron som trycker sig fram till en skärm, och insynens sida.
// Allt lyssnar bara på 127.0.0.1. Insynen och bron har dessutom en slumpad kod i adressen, så att ingen annan sida i webbläsaren når dem.
import { randomBytes } from 'node:crypto';
import { readFile, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, extname, join, normalize, sep } from 'node:path';
import { lasBand } from './band.mjs';
import { helaText, skiljerText, skillnadText, spelarText, Uppspelare } from './insyn.mjs';
import { passar } from './lage.mjs';

const HOST = '127.0.0.1', TOM = '<meta name="furstbane-server" content="">';
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
const kod = () => randomBytes(12).toString('hex'), json = x => JSON.stringify(x).replace(/</g, '\\u003c');

/** En server på den egna datorn. svar(vag, fraga, req, res). Frågor med ett annat namn än 127.0.0.1 nekas */
function lyssna(svar) {
  const s = createServer((q, r) => {
    const port = s.address().port; if (q.headers.host !== `${HOST}:${port}`) { r.writeHead(403); return r.end(); }
    const u = new URL(q.url, `http://${HOST}`); Promise.resolve(svar(u.pathname, u.searchParams, q, r)).catch(e => { if (!r.headersSent) r.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }); r.end(String(e.stack || e)); });
  });
  return new Promise((ok, nej) => { s.on('error', nej); s.listen(0, HOST, () => ok({ port: s.address().port, bas: `http://${HOST}:${s.address().port}/`, stang: () => { s.close(); s.closeAllConnections(); } })); });
}
const skicka = (r, typ, text) => { r.writeHead(200, { 'content-type': TYP[typ], 'cache-control': 'no-store' }); r.end(text); };

/** Körs i sidan före spelet: platsen i partiet, sparat läge och bron. Skriver bara över en gång per flik, så att det går att ladda om och spela vidare */
function iSidan({ plats, lage, tips, webgl, laddat, bro, omgang }) {
  try {
    if (sessionStorage.getItem('felsok') !== omgang) {
      sessionStorage.setItem('felsok', omgang); if (laddat) sessionStorage.setItem('furstbane-laddat', '1'); localStorage.removeItem('furstbane-plats');
      if (plats) localStorage.setItem('furstbane-plats', JSON.stringify(plats));
      if (lage) for (let n = 3; n < 12; n++) localStorage.setItem('baner-relik-' + n, JSON.stringify(lage)); else for (let n = 3; n < 12; n++) localStorage.removeItem('baner-relik-' + n);
      if (!tips) localStorage.setItem('furstbane-tips', JSON.stringify({ av: 1, sedda: [], mal: null, malAv: 0 })); else localStorage.removeItem('furstbane-tips');
    }
  } catch (e) { console.error('felsök: läget gick inte att lägga i webbläsaren', e); }
  if (!webgl) { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }
  addEventListener('load', async () => {
    for (let svar = { hej: 1 }; ;) {
      const r = await fetch(bro, { method: 'POST', body: JSON.stringify(svar) }).then(r => r.json(), () => ({ slut: 1 })); if (r.slut) return;
      try { svar = { nr: r.nr, svar: await (0, eval)(r.kod) }; } catch (e) { svar = { nr: r.nr, fel: String(e) }; }
    }
  });
}

/**
 * Spelets sida för en spelare. port är serverns port, eller null när ingen server ska svara. s har js(f, arg) som kör en funktion i sidan, för skarm.mjs.
 * laddat: sidan tror att den redan har laddats om en gång, så att beskedet om en ny version visas. Varje spelare har en egen port, och därför ett eget minne i webbläsaren
 */
export async function spelsida({ rot, port, plats = null, lage = null, tips = false, webgl = true, laddat = false, fraga = '', storlek = null }) {
  const bro = `/__felsok-${kod()}`, ram = `${bro}/ram`, meta = port ? TOM.replace('content=""', `content="ws://${HOST}:${port}/furstbane"`) : TOM;
  let vantar = null, jobb = null, nr = 0, slut = false; const skript = `<script>(${iSidan})(${json({ plats, lage, tips, webgl, laddat, bro, omgang: kod() })})</script>`;
  const ge = () => { if (!vantar) return; if (slut) { skicka(vantar, '.json', '{"slut":1}'); vantar = null; } else if (jobb && !jobb.givet) { jobb.givet = true; skicka(vantar, '.json', JSON.stringify({ nr: jobb.nr, kod: jobb.kod })); vantar = null; } };
  const srv = await lyssna(async (vag, _, q, r) => {
    if (vag === bro && q.method === 'POST') {
      let t = ''; for await (const d of q) t += d; const m = JSON.parse(t);
      if (m.hej && jobb?.givet) { jobb.nej(new Error('sidan laddades om')); jobb = null; } else if (jobb && m.nr === jobb.nr) { const j = jobb; jobb = null; if (m.fel) j.nej(new Error(m.fel)); else j.ok(m.svar); }
      vantar = r; r.on('close', () => { if (vantar === r) vantar = null; }); return ge();
    }
    if (vag === ram) return skicka(r, '.html', `<!DOCTYPE html><meta charset="utf-8"><title>${storlek.id}</title><style>body{margin:0;background:#444;display:grid;place-items:center;min-height:100vh}iframe{border:0;width:${storlek.w}px;height:${storlek.h}px}</style><iframe src="/index.html${fraga}" allow="fullscreen"></iframe>`);
    const f = normalize(join(rot, decodeURIComponent(vag === '/' ? '/index.html' : vag))); if (!f.startsWith(rot + sep)) { r.writeHead(403); return r.end(); }
    readFile(f, (e, d) => {
      if (e) { r.writeHead(404); return r.end(); } if (basename(f) !== 'index.html') return skicka(r, TYP[extname(f)] ? extname(f) : '.json', d);
      const html = String(d); if (!html.includes(TOM)) { r.writeHead(500); return r.end('sidan har ingen plats för serverns adress'); }
      skicka(r, '.html', html.replace(TOM, () => meta + skript));
    });
  });
  return {
    ...srv, adress: `${srv.bas.slice(0, -1)}${storlek ? ram : `/index.html${fraga}`}`, slapp: () => { slut = true; ge(); },
    js: (f, arg) => new Promise((ok, nej) => { jobb = { nr: ++nr, kod: `(${f})(${arg === undefined ? '' : JSON.stringify(arg)})`, ok, nej, givet: false }; ge(); }),
  };
}

// ---- insynen
/** Banden som visas läses från filerna, även medan partiet pågår. v är versionen de spelas upp i */
export class Insyn {
  constructor(v, filer, las = lasBand) { this.v = v; this.filer = filer; this.las = las; this.lasta = new Map(); }
  band(k) {
    const fil = this.filer()[k]; if (!fil) return null; const { size } = statSync(fil); let x = this.lasta.get(fil); if (x?.size === size) return x;
    const b = this.las(fil), oklart = b.steg.at(-1)?.ofullstandigt ? b.steg.pop() : null;
    if (!x) x = { u: new Uppspelare(this.v, b) }; else x.u.bandet = b; x.size = size; x.oklart = oklart; this.lasta.set(fil, x); return x;
  }
  svar(vad, q) {
    if (vad === 'lista') return { filer: this.filer().map(f => basename(f)) };
    const x = this.band(+q.get('b') || 0); if (!x) return { rader: [], tomt: 'Inget parti är inspelat än.' }; const { u } = x;
    // ett fel i ett steg ska synas i insynen, inte stoppa den
    if (vad === 'rader') { const rader = []; for (let n = +q.get('fran') || 0; n <= u.sista; n++) rader.push(u.rad(n)); return { rader, anm: u.bandet.anm?.join('\n'), manniskor: u.band?.d.l.manniskor ?? [], forsta: u.forsta && skiljerText(u.forsta), oklart: x.oklart && `Steg ${x.oklart.n} har börjat men är inte klart` }; }
    if (vad === 'hitta') { const ord = q.get('ord'), fran = +q.get('n'), at = +q.get('at') || 1; for (let n = fran + at; n >= 0 && n <= u.sista; n += at) if (passar({ ...u.steg(n), e: u.bandet.steg[n].e }, ord)) return { n }; return { n: null }; }
    if (vad === 'steg') { const n = Math.min(+q.get('n') || 0, u.sista), s = u.steg(n), mot = q.get('mot') === '' || q.get('mot') === null ? n - 1 : +q.get('mot'); return { n, hela: helaText(this.v, s), spelare: spelarText(this.v, s, +q.get('p') || 0), skillnad: mot >= 0 ? skillnadText(u.steg(mot).d, s.d) : '  det första steget\n', mot }; }
    return null;
  }
}
export async function insynssida(insyn) {
  const har = `/${kod()}/`, html = readFileSync(new URL('./insyn.html', import.meta.url), 'utf8');
  const srv = await lyssna((vag, q, _, r) => {
    if (vag === har) return skicka(r, '.html', html); const x = vag.startsWith(har) ? insyn.svar(vag.slice(har.length), q) : null;
    if (!x) { r.writeHead(404); return r.end(); } skicka(r, '.json', JSON.stringify(x));
  });
  return { ...srv, adress: srv.bas.slice(0, -1) + har };
}
