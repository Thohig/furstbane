// Servern: HTTP, WebSocket, Origin, gränser per adress, hälsan och listan över öppna spel.
//
//   node server/index.ts
//
//   GET /furstbane/halsa   {"spelare":0,"partier":0,"ensamma":0,"rum":0,"pausade":0,"version":"…","ver":5}. partier har flera människor, ensamma är mot datorn. Ändrar inget
//   GET /furstbane/lista   de öppna spelen, det senaste först
//   WebSocket /furstbane   meddelandena i delat/protokoll.ts
//
// Miljö: FURSTBANE_HOST (127.0.0.1), FURSTBANE_PORT (8804), FURSTBANE_ORIGINS (med komma emellan), FURSTBANE_LOKALT=1
// (godtar även localhost som Origin), FURSTBANE_DATA (mappen för sparade partier, utan den glöms de vid omstart),
// FURSTBANE_PARTI (filen med partiet, ./parti.ts räknat från server/, i paketet ./parti.js).
//
// Adresser finns bara i minnet och skrivs aldrig i loggen. Loggen får aldrig innehålla ett meddelande eller ett läge.
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Socket } from 'node:net';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, realpathSync, writeSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { arFranKlient, PROTOKOLL } from '../delat/protokoll.ts';
import type { Kod } from '../delat/protokoll.ts';
import { PAR } from '../delat/par.ts';
import { GRANSER, TIDER } from '../delat/tal.ts';
import type { Granser, Tider } from '../delat/tal.ts';
import { accept, ipKey, slapp } from './ws.ts';
import type { Forbindelse } from './ws.ts';
import type { Fabriksval } from './parti.ts';
import { felText, Hall, Takt } from './rum.ts';
import type { Klient, Partifabrik } from './rum.ts';
import { nyKlocka } from './klocka.ts';
import { arResIn, RESPROTOKOLL } from '../delat/resprotokoll.ts';
import { Resnat } from './resnat.ts';
import type { Inbyggd } from './resnat.ts';
import type { Resklient, RESGRANSER } from './resnat.ts';

const VAG = '/furstbane';
/** .ts i repot och .js i paketet, där typerna är borttagna (deploy/till-js.mjs) */
const SLUT = import.meta.url.slice(import.meta.url.lastIndexOf('.'));

/** Loggen. console.log stoppar hela servern när utskriften inte går att skriva, till exempel till en fil på en full disk. Här går bara raden förlorad */
const skrivLogg = (text: string): void => { try { writeSync(1, `${text}\n`); } catch { /* inget att göra */ } };

export interface Val {
  fabrik: Partifabrik;
  port: number;
  host?: string;
  origins?: string[];
  /** godta localhost som Origin */
  lokalt?: boolean;
  tider?: Partial<Tider>;
  granser?: Partial<Granser>;
  logg?: (text: string) => void;
  /** mappen för resorna i Den tomma tronen. Utan den går läget inte att spela */
  resor?: string;
  resgranser?: Partial<typeof RESGRANSER>;
  /** filen med koden till Den tomma tronen, se server/resnat.ts */
  reslas?: string;
  /** koden som följde med utläggningen, se deploy/lagg-kod.mjs. Filen går före */
  resinbyggd?: Inbyggd | null;
}
export interface Server { port: number; hall: Hall; stang(): Promise<void> }

/** de första tecknen av koden som körs, motorn också, så att hälsan visar vilken version som är utlagd. deploy/furstbane-byt och deploy/svarar.mjs räknar likadant */
function version(): string {
  const summa = createHash('sha256');
  for (const mapp of ['../delat/', './']) {
    const url = new URL(mapp, import.meta.url);
    for (const fil of readdirSync(url).filter(f => f.endsWith(SLUT)).sort()) summa.update(readFileSync(new URL(fil, url), 'utf8'));
  }
  const delat = new URL('../delat/', import.meta.url), motor = /^export \{ Engine \} from '([^']+)';$/m.exec(readFileSync(new URL(`motor${SLUT}`, delat), 'utf8'))?.[1];
  if (motor) summa.update(readFileSync(new URL(motor, delat), 'utf8'));
  return summa.digest('hex').slice(0, 10);
}

/** koden till Den tomma tronen ur paketets package.json. Utan den, eller i repot, är den null */
function inbyggd(): Inbyggd | null {
  try { const a = (JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { aventyr?: Partial<Inbyggd> }).aventyr, hex = /^[0-9a-f]{64}$/; return a && hex.test(a.salt ?? '') && hex.test(a.summa ?? '') ? { salt: a.salt!, summa: a.summa! } : null; } catch { return null; }
}

/** servern och klienten är byggda ihop (delat/par.ts, deploy/par.mjs). Ger vad som inte stämmer, eller null */
function felPar(ver: number | null): string | null {
  const delat = new URL('../delat/', import.meta.url), vag = /^export \{ Engine \} from '([^']+)';$/m.exec(readFileSync(new URL(`motor${SLUT}`, delat), 'utf8'))?.[1];
  const motor = vag ? createHash('sha256').update(readFileSync(new URL(vag, delat), 'utf8')).digest('hex').slice(0, 16) : '';
  if (PROTOKOLL !== PAR.protokoll) return `servern talar protokoll ${PROTOKOLL}, klienten ${PAR.protokoll}`;
  if (motor !== PAR.motor || ver !== null && ver !== PAR.ver) return `servern har motorn ${motor || 'okänd'} (VER ${ver ?? 'okänt'}), klienten hör till motorn ${PAR.motor} (VER ${PAR.ver})`;
  return null;
}

export function starta(val: Val): Promise<Server> {
  const tider: Tider = { ...TIDER, ...val.tider }, granser: Granser = { ...GRANSER, ...val.granser };
  const logg = val.logg ?? skrivLogg, klocka = nyKlocka(logg), origins = val.origins ?? [];
  const hall = new Hall({ fabrik: val.fabrik, klocka, tider, granser, logg });
  val.fabrik.aterta?.(hall);
  const ver = val.fabrik.ver, kodversion = version();
  const resnat = val.resor ? new Resnat({ mapp: val.resor, ver, klocka, logg, granser: val.resgranser, las: val.reslas, lasInbyggd: val.resinbyggd }) : null;
  /** alla öppna förbindelser, även de som inte har sagt hej, med sin adress */
  const oppna = new Map<Forbindelse, string>();
  const nya = new Takt(granser.nyaPerMinut, 60_000, klocka.nu), http = new Takt(granser.httpPerMinut, 60_000, klocka.nu);
  let lista = { nar: -Infinity, text: '[]' }, stangd: Promise<void> | null = null;

  const originOk = (o: string | string[] | undefined): o is string => typeof o === 'string' &&
    (origins.includes(o) || (!!val.lokalt && /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(o)));

  /** adressen som gränserna räknar på. X-Forwarded-For gäller bara från den egna datorn, där Caddy lägger klienten sist */
  function adress(req: IncomingMessage): string {
    let ip = req.socket.remoteAddress ?? '';
    if (['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip)) {
      const sista = String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)!.trim();
      if (sista) ip = sista;
    }
    return ipKey(ip.replace(/^::ffff:(?=\d+\.)/i, ''));
  }

  function svara(req: IncomingMessage, res: ServerResponse): void {
    const falt: { [namn: string]: string } = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin' };
    const origin = req.headers.origin;
    if (originOk(origin)) falt['access-control-allow-origin'] = origin;
    const klart = (kod: number, text: string) => { res.writeHead(kod, falt); res.end(text); };
    if (!http.ta(adress(req))) return klart(429, '{"fel":"manga"}');
    if (req.method !== 'GET') return klart(405, '{"fel":"bara GET"}');
    const vag = (req.url ?? '').split('?')[0];
    if (vag === `${VAG}/halsa`) return klart(200, JSON.stringify({ spelare: hall.antalKlienter + (resnat?.antal ?? 0), ...hall.rakna(), version: kodversion, ver }));
    if (vag === `${VAG}/lista`) {
      if (klocka.nu() - lista.nar >= 1000) lista = { nar: klocka.nu(), text: JSON.stringify(hall.lista()) };
      return klart(200, lista.text);
    }
    klart(404, '{"fel":"finns inte"}');
  }

  function uppgradera(req: IncomingMessage, socket: Socket, head: Buffer): void {
    // först av allt: kopplar klienten ned medan vi svarar är det ett fel på förbindelsen, aldrig på servern
    socket.on('error', () => socket.destroy());
    const neka = (kod: string) => slapp(socket, `HTTP/1.1 ${kod}\r\nConnection: close\r\n\r\n`);
    if (stangd) return neka('503 Service Unavailable');
    if ((req.url ?? '').split('?')[0] !== VAG) return neka('404 Not Found');
    if (!originOk(req.headers.origin)) return neka('403 Forbidden');
    const ip = adress(req);
    let egna = 0;
    for (const a of oppna.values()) if (a === ip) egna++;
    if (oppna.size >= granser.forbindelser || egna >= granser.forbindelserPerAdress || !nya.ta(ip)) return neka('429 Too Many Requests');
    const f = accept(req, socket, head, { maxIn: granser.in, maxOut: granser.ut });
    if (f) anslut(f, ip);
  }

  function anslut(f: Forbindelse, ip: string): void {
    oppna.set(f, ip);
    const klient: Klient = {
      ip, namn: [0, 0],
      send: m => { f.send(JSON.stringify(m)); if (m.t === 'hejda') f.close(1000, m.kod); },
    };
    const resklient: Resklient = { ip, send: m => f.send(JSON.stringify(m)), stang: varfor => f.close(1000, varfor) };
    let reser = false, hej = false, felForm = 0, svep = granser.meddelandenSvep, senast = klocka.nu(), slappta = 0;
    const nej = (kod: Kod, nr?: number) => klient.send({ t: 'nej', kod, nr });
    const avbrytHej = klocka.om(tider.hej, () => f.close(1008, 'inget hej'));
    const fel = (m?: unknown) => {
      const nr = (m as { nr?: unknown } | null | undefined)?.nr;
      nej('form', Number.isSafeInteger(nr) && (nr as number) >= 0 ? nr as number : undefined);
      if (++felForm >= granser.felForm) f.close(1008, 'fel form');
    };
    const ta = (text: string) => {
      const nu = klocka.nu();
      svep = Math.min(granser.meddelandenSvep, svep + (nu - senast) / 1000 * granser.meddelandenPerSekund); senast = nu;
      if (svep < 1) { if (++slappta >= granser.slapptaIRad) f.close(1008, 'för många meddelanden'); return; }
      svep--; slappta = 0;
      let m: unknown;
      try { m = JSON.parse(text); } catch { return fel(); }
      // versionen läses före resten: en gammal klient har kanske andra fält i hej
      const v = m as { t?: unknown; v?: unknown; ver?: unknown } | null;
      if (!hej && v?.t === 'resa-hej' || reser) {
        if (!hej && Number.isInteger(v?.v) && Number.isInteger(v?.ver) && (v?.v !== RESPROTOKOLL || v?.ver !== ver)) { resklient.send({ t: 'ladda-om', v: RESPROTOKOLL, ver }); return f.close(1000, 'ladda om'); }
        if (!arResIn(m)) { resklient.send({ t: 'resa-nej', kod: 'form' }); if (++felForm >= granser.felForm) f.close(1008, 'fel form'); return; }
        if (!resnat) { resklient.send({ t: 'resa-nej', kod: 'stangt' }); return f.close(1000, 'stängt'); }
        if (hej) return resnat.ta(resklient, m);
        hej = reser = true; avbrytHej(); return resnat.hej(resklient);
      }
      if (!hej && v?.t === 'hej' && Number.isInteger(v.v) && Number.isInteger(v.ver) && (v.v !== PROTOKOLL || v.ver !== ver)) {
        klient.send({ t: 'ladda-om', v: PROTOKOLL, ver });
        f.close(1000, 'ladda om');
        return;
      }
      if (!arFranKlient(m)) return fel(m);
      if (m.t === 'hej') {
        if (hej) return nej('fas');
        hej = true; avbrytHej();
        hall.hej(klient, m.nyckel);
      } else if (!hej) f.close(1008, 'hej först');
      else hall.ta(klient, m);
    };
    // ett fel i ett enda meddelande stänger bara den förbindelsen
    f.on('message', (text: string) => {
      try { ta(text); } catch (e) { logg(`Ett meddelande gav fel: ${felText(e)}`); f.close(1011, 'fel'); }
    });
    f.on('close', () => {
      avbrytHej(); oppna.delete(f);
      try { if (reser) resnat!.bort(resklient); else hall.bort(klient); } catch (e) { logg(`En bruten förbindelse gav fel: ${felText(e)}`); }
    });
  }

  const puls = setInterval(() => { for (const f of [...oppna.keys()]) if (f.ping(granser.obesvaradePing)) f.send('{"t":"puls"}'); }, tider.puls);

  const server = createServer(svara);
  server.on('upgrade', uppgradera);

  return new Promise((klar, felade) => {
    server.on('error', felade);
    server.listen(val.port, val.host ?? '127.0.0.1', () => {
      const a = server.address();
      klar({
        port: typeof a === 'object' && a ? a.port : val.port, hall,
        // två SIGTERM i rad väntar på samma stängning, annars avbryter den andra sparandet
        stang: () => stangd ??= (async () => {
          clearInterval(puls);
          await hall.stang(); resnat?.stang();
          for (const f of [...oppna.keys()]) f.close(1012, 'omstart');
          await new Promise<void>(ut => { server.close(ut); setTimeout(() => server.closeAllConnections(), 200); });
        })(),
      });
    });
  });
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const env = process.env, fil = new URL(env.FURSTBANE_PARTI ?? `./parti${SLUT}`, import.meta.url).href;
  // parti.ts får sin klocka och sin mapp här. En fil för prov kan ha en färdig fabrik i stället
  const modul = await import(fil) as { nyFabrik?(u: Fabriksval): Partifabrik; fabrik?: Partifabrik };
  const fabrik = modul.fabrik ?? modul.nyFabrik!({ klocka: nyKlocka(skrivLogg), tider: TIDER, granser: GRANSER, logg: skrivLogg, mapp: env.FURSTBANE_DATA, handelser: { kod: version() } });
  // före starta, som läser in de sparade partierna. En fil för prov kan ha ett eget VER
  const fp = felPar(env.FURSTBANE_PARTI ? null : fabrik.ver);
  if (fp) { skrivLogg(`FEL: servern och klienten hör inte ihop: ${fp}. Servern startar inte.`); process.exit(1); }
  const server = await starta({
    fabrik, port: Number(env.FURSTBANE_PORT ?? 8804), host: env.FURSTBANE_HOST ?? '127.0.0.1',
    origins: (env.FURSTBANE_ORIGINS ?? 'https://thohig.github.io').split(',').map(x => x.trim()).filter(Boolean),
    lokalt: env.FURSTBANE_LOKALT === '1', resor: env.FURSTBANE_DATA && `${env.FURSTBANE_DATA}/resor`, reslas: `${env.FURSTBANE_DATA}/aventyr-kod`, resinbyggd: inbyggd(),
  });
  skrivLogg(`Furstbane lyssnar på port ${server.port}`);
  const slut = () => { void server.stang().then(() => process.exit(0)); };
  process.on('SIGTERM', slut);
  process.on('SIGINT', slut);
}
