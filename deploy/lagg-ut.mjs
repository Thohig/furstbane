// Utläggningen med ett kommando. Körs av lagg-ut.mjs i repots rot. Provas av prov/verktyg/lagg-ut.prov.mjs med ett låtsat gh och en lokal server.
//
// Ordningen, och det som aldrig får hända:
//   1  arbetskopian är ren, och samma commit som main på GitHub
//   2  kontrollerna här på datorn
//   3  servern före sidan. Flödets prov ska vara gröna innan något godkänns
//   4  ingen spelar när servern byts
//   5  en körning godkänns bara om dess commit är just den som ägaren har sagt ja till (--godkand)
//   6  sedan jämförs varje fil på nätet med den byggda sidan, och serverns version med paketet härifrån
// Serverns adress skrivs aldrig ut: allt som skrivs går genom skriv(), som byter den mot <servern>.
import { execFile } from 'node:child_process';
import { closeSync, mkdtempSync, openSync, readFileSync, readdirSync, rmSync, statSync, writeSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, relative } from 'node:path';

export const HJALP = `node lagg-ut.mjs server|sida|allt [--godkand=<commit>] [--utan-snabbt]

  server    prov och ny server
  sida      ny spelsida. Servern måste redan köra versionen som sidan hör ihop med
  allt      servern, och sedan sidan

Utan --godkand startas inget. Då görs alla kontroller, och det som skulle hända skrivs ut.

--godkand=<commit>   hela committen, 40 tecken. SÄTTS BARA NÄR ÄGAREN HAR SAGT JA TILL ATT LÄGGA UT JUST DEN COMMITTEN.
                     Kommandot godkänner då körningen på GitHub i ägarens namn. Ett ja till en tidigare commit gäller inte,
                     och inte heller ett ja till ändringen i allmänhet. Den som inte har fått ett sådant ja kör utan flaggan.
--utan-snabbt        hoppar över "node prova.mjs snabbt" här på datorn. Proven på GitHub körs alltid.

Avbryts kommandot fortsätter det som redan är startat på GitHub, men inget mer godkänns. Kör samma kommando igen, så fortsätter det där det var.

Kräver gh, inloggat som ägaren, och samma Node som flödena. De snabba proven kräver dessutom TypeScript (TSC), Python med Playwright
och filen .kolla-privat, se prov/PROVA.md. Serverns namn läses ur den sida som ligger ute.
Finns det inte där (första gången): sätt FURSTBANE_SERVER i skalet. Det skrivs aldrig ut.

Koder: 0 klart, eller genomgånget utan att något startades.  1 stoppat.  130 avbrutet.`;

const REPO = 'Thohig/furstbane', SIDA = 'https://thohig.github.io/furstbane/', PAHITTAD = 'pahittad.example.test';
const FLODEN = { server: { fil: 'furstbane-server.yml', namn: 'Furstbanes server', prov: 'prov', ut: 'utlaggning', inputs: { gor: 'lägg ut' } }, prova: { fil: 'furstbane-server.yml', namn: 'Furstbanes server, bara prov', prov: 'prov', inputs: { gor: 'prova' } }, sida: { fil: 'furstbane-sida.yml', namn: 'Furstbanes sida', ut: 'publicera', inputs: undefined } };
const MILJOER = ['furstbane-server', 'github-pages'], AKTIVA = ['queued', 'in_progress', 'waiting', 'requested', 'pending'];

export class Stopp extends Error {}
const kort = c => c.slice(0, 10), minuter = ms => `${Math.round(ms / 60000)} minuter`;

/** Kör ett program och ger {kod, ut, fel}. Kastar aldrig */
const program = (cwd, signal) => (fil, a, { inmat, miljo, tid = 20 * 60_000 } = {}) => new Promise(r => {
  const b = execFile(fil, a, { cwd, signal, encoding: 'utf8', maxBuffer: 1 << 28, timeout: tid, env: { ...process.env, ...miljo } }, (e, ut, fel) => r({ kod: e ? (typeof e.code === 'number' ? e.code : 127) : 0, ut, fel: fel || (e && typeof e.code !== 'number' ? String(e.code ?? e.message) : '') }));
  b.stdin.on('error', () => {}); b.stdin.end(inmat ?? '');
});

/** det som går att byta i proven, även ett färdigt bygge. Från skalet används alltid de riktiga */
export function riktiga(rot, signal) {
  return { rot, signal, gh: ['gh'], repo: REPO, sida: SIDA, halsobas: null, skrivrad: t => console.log(t), puls: 15_000, tak: { start: 120_000, prov: 60 * 60_000, ut: 30 * 60_000, byte: 180_000, natet: 15 * 60_000 }, las: join(homedir(), '.furstbane-lagg-ut.las'), kontroller: null, fardigt: null };
}

export async function korFranSkalet(argv, { rot }) {
  const styr = new AbortController(); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (styr.signal.aborted) process.exit(130); styr.abort(); });
  return laggUt(argv, riktiga(rot, styr.signal));
}

/** Hela kommandot. Svarar med koden */
export async function laggUt(argv, m) {
  let hemligt = [], adress = null, las = null, startat = ''; const T = mkdtempSync(join(tmpdir(), 'furstbane-lagg-ut-')), kor = program(m.rot, m.signal);
  // namnet byts oavsett stora och små bokstäver, och alltid innan en text kortas: annars kan början av det bli kvar vid snittet
  const rensa = t => hemligt.reduce((s, h) => s.replace(new RegExp(h.replaceAll('.', '\\.'), 'gi'), '<servern>'), String(t)), skriv = t => m.skrivrad(rensa(t)), korta = (t, n = 200) => rensa(t).trim().slice(...(n < 0 ? [n] : [0, n]));
  const stopp = t => { throw new Stopp(t); }, avbruten = () => m.signal?.aborted, kolla = () => { if (avbruten()) throw new Stopp('avbrutet'); };
  const vila = ms => new Promise(r => { if (avbruten()) return r(); const t = setTimeout(klar, ms); function klar() { clearTimeout(t); m.signal?.removeEventListener('abort', klar); r(); } m.signal?.addEventListener('abort', klar); });

  // ---- argumenten
  const val = argv.filter(a => a.startsWith('-')), [vad, ...mer] = argv.filter(a => !a.startsWith('-')), okand = val.find(a => !/^--(godkand=.*|utan-snabbt)$/.test(a)), flaggor = val.filter(a => a.startsWith('--godkand='));
  if (!['server', 'sida', 'allt'].includes(vad) || mer.length || okand || flaggor.length > 1) { skriv(okand ? `Okänt val: ${okand.split('=')[0]}` : 'Ange server, sida eller allt. Se --hjalp'); rmSync(T, { recursive: true, force: true }); return 1; }
  const godkand = flaggor[0]?.slice('--godkand='.length) ?? null;

  // ---- GitHub, bara genom gh. Läsningar provas tre gånger, för nätet hickar. Det som ändrar något görs en gång
  const gh = async (a, val = {}) => kor(m.gh[0], [...m.gh.slice(1), ...a], { tid: 60_000, ...val });
  const api = async vag => {
    for (let n = 1; ; n++) {
      const r = await gh(['api', `repos/${m.repo}/${vag}`]); kolla();
      if (r.kod === 0) try { return JSON.parse(r.ut); } catch { r.fel = 'svaret är inte JSON'; }
      if (n === 3) stopp(`GitHub svarar inte på ${vag.split('?')[0]}: ${korta(r.fel.trim().split('\n')[0])}`);
      await vila(m.puls / 3);
    }
  };
  const skicka = (vag, kropp) => gh(['api', '-X', 'POST', `repos/${m.repo}/${vag}`, '--input', '-'], { inmat: JSON.stringify(kropp) });
  const korningar = async f => (await api(`actions/workflows/${f.fil}/runs?event=workflow_dispatch&per_page=50`)).workflow_runs;
  const jobb = async (id, namn) => (await api(`actions/runs/${id}/jobs?per_page=50`)).jobs.find(j => j.name === namn);
  const huvudet = async () => (await api('git/ref/heads/main')).object.sha;

  // ---- nätet
  const hamta = async (url, tid = 20_000) => { try { const r = await fetch(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.any([AbortSignal.timeout(tid), ...(m.signal ? [m.signal] : [])]) }); return { kod: r.status, data: Buffer.from(await r.arrayBuffer()) }; } catch { return { kod: 0, data: Buffer.alloc(0) }; } };
  const halsa = async () => { if (!adress) return null; const r = await hamta(`${m.halsobas ?? `https://${adress}`}/furstbane/halsa`, 10_000); if (r.kod !== 200) return null; try { const h = JSON.parse(r.data.toString()); return Number.isInteger(h?.spelare) && h.spelare >= 0 ? h : null; } catch { return null; } };
  // ett namn med bara tillåtna tecken, så att det går att byta ut säkert i allt som skrivs
  const lagg = n => { if (!n || !/^[a-z0-9][a-z0-9.-]{3,252}$/i.test(n) || n === PAHITTAD) return false; if (!hemligt.includes(n)) hemligt = [...hemligt, n].sort((a, b) => b.length - a.length); return true; };
  const MED_ADRESS = ['index.html', 'aventyr.html']; // sidorna som deploy/sida.mjs sätter in serverns adress i
  const ADRESS = /(<meta name="furstbane-server" content="wss:\/\/)([^"\/]+)(\/furstbane">)/;

  try {
    // det som står i skalet går före det som står i sidan
    const egen = process.env.FURSTBANE_SERVER; if (lagg(egen)) adress = egen; else if (egen) stopp('FURSTBANE_SERVER ska bara vara serverns namn, utan https:// och utan väg');

    // läses först av allt, så att adressen byts ut i det som skrivs redan från början
    const ute = await hamta(`${m.sida}index.html?${Date.now()}`); const dar = ADRESS.exec(ute.data.toString())?.[2]; if (lagg(dar)) adress ??= dar; kolla();

    // ---- 1: rätt commit
    const git = async (...a) => { const r = await kor('git', a); if (r.kod) stopp(`git ${a[0]} gick inte: ${korta(r.fel)}`); return r.ut.trim(); };
    const commit = await git('rev-parse', 'HEAD'), smuts = await git('status', '--porcelain'); if (smuts) stopp(`arbetskopian är inte ren:\n${smuts.split('\n').slice(0, 10).join('\n')}`);
    if (godkand !== null && !/^[0-9a-f]{40}$/.test(godkand)) stopp('--godkand ska vara hela committen, 40 tecken');
    if (godkand !== null && godkand !== commit) stopp(`godkänd är ${kort(godkand)}, men här ligger ${kort(commit)}. Ett ja gäller bara den commit det gavs för`);
    // låset ligger i hemmappen och gäller alla arbetskopior och kloner här på datorn. Mot en annan dator skyddar kontrollen före godkännandet i folj()
    las = ta(m.las, stopp);
    const pa = await huvudet(); if (pa !== commit) stopp(`här ligger ${kort(commit)}, men main på GitHub är ${kort(pa)}. Hämta eller pusha först`);
    const flodesnod = /node-version: *([\d.]+)/.exec(readFileSync(join(m.rot, '.github/workflows', FLODEN.server.fil), 'utf8'))?.[1]; if (flodesnod !== process.versions.node) stopp(`flödena har Node ${flodesnod} och den här är ${process.versions.node}. Versionen räknas på filer som kan bli olika, så kör med samma`);
    skriv(`Commit ${commit}\nren, och samma som main på GitHub${godkand ? '. Godkänd av ägaren enligt --godkand' : ''}`);

    // ---- 2: kontrollerna här
    const kontroller = m.kontroller ?? [['byggda filer', process.execPath, ['bygg.mjs', 'kolla']], ['texterna', process.execPath, ['spel/kolla.js', 'spel']], ['inget privat', 'bash', ['kolla-publikt.sh']], ...(val.includes('--utan-snabbt') ? [] : [['snabba prov', process.execPath, ['prova.mjs', 'snabbt']]])];
    skriv('\nKontroller');
    for (const [namn, fil, a] of kontroller) { const r = await kor(fil, a); kolla(); if (r.kod) stopp(`${namn} gick inte igenom:\n${`${r.ut}${r.fel}`.trim().split('\n').slice(-25).join('\n')}`); skriv(`  ok    ${namn}`); }
    const { paket, byggd } = m.fardigt ?? { paket: join(T, 'furstbane.tgz'), byggd: join(T, 'sida') };
    if (!m.fardigt) for (const [namn, fil, a, miljo] of [['serverns paket', 'sh', ['deploy/packa.sh', paket]], ['sidan', process.execPath, ['deploy/sida.mjs', byggd], { FURSTBANE_SERVER: PAHITTAD }], ['sidan och servern hör ihop', process.execPath, ['deploy/par.mjs', 'kolla', byggd, paket]]]) { const r = await kor(fil, a, { miljo }); kolla(); if (r.kod) stopp(`${namn}: ${korta(`${r.ut}${r.fel}`, -600)}`); skriv(`  ok    ${namn}`); }

    // ---- läget på nätet
    const filer = (function ga(d) { return readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? ga(p) : [relative(byggd, p)]; }); })(byggd).sort();
    const utanAdress = d => Buffer.from(d.toString().replace(ADRESS, '$1$3'));
    /** filerna på nätet som inte är som de byggda. L är de som ska kollas */
    const jamfor = async L => {
      const fel = [], ko = [...L]; await Promise.all(Array.from({ length: 8 }, async () => { for (let f; (f = ko.shift()) && !avbruten();) { const r = await hamta(`${m.sida}${f.split('/').map(encodeURIComponent).join('/')}?${kort(commit)}-${Date.now()}`, 60_000), har = readFileSync(join(byggd, f)); if (r.kod !== 200 || !(MED_ADRESS.includes(f) ? ADRESS.test(r.data.toString()) && utanAdress(r.data).equals(utanAdress(har)) : r.data.equals(har))) fel.push(f); } }));
      kolla(); return fel.sort();
    };
    const svarar = async () => { const r = await kor(process.execPath, ['deploy/svarar.mjs', paket], { miljo: { FURSTBANE_SERVER: adress ?? '', ...(m.halsobas ? { FURSTBANE_BAS: m.halsobas } : {}) } }); kolla(); return { ja: r.kod === 0, text: `${r.ut}${r.fel}`.trim().replace(/^STOPP: /, '') }; };
    const spelar = async nar => { const h = await halsa(); kolla(); if (!h) stopp(`serverns hälsa svarar inte ${nar}, så det går inte att veta om någon spelar`); if (h.spelare > 0) stopp(`${h.spelare} spelar just nu. Servern byts inte. ${startat ? 'Körningen på GitHub står kvar och väntar på godkännande: kör samma kommando igen när ingen spelar' : 'Kör igen när ingen spelar'}`); };

    // ---- körningarna på GitHub
    const plan = vad === 'server' ? ['server'] : vad === 'sida' ? ['sida'] : ['server', 'sida'];
    /** den körning som redan är igång, eller null. Någon annans, eller en annan commits, stoppar */
    const igang = async f => { const L = (await korningar(f)).filter(r => AKTIVA.includes(r.status)); if (L.length > 1) stopp(`${L.length} körningar av ${f.namn} är redan igång: ${L.map(r => r.id).join(', ')}. Avsluta dem på GitHub först`); if (L[0] && L[0].head_sha !== commit) stopp(`en körning av ${f.namn} med en annan commit är redan igång: ${L[0].id}, ${kort(L[0].head_sha)}. Den godkänns inte härifrån`); return L[0] ?? null; };
    /** Den senaste provkörningen för committen, eller null. Bara den avgör: en äldre grön säger inget när en senare är röd. En omkörning räknas från när den startade om.
     *  Med vanta väntas en som pågår in, tills den är klar eller står och väntar på godkännande, för då är proven klara */
    const provade = async (vanta = false) => {
      for (let sagt = null, slut = Date.now() + m.tak.prov; ;) {
        const nar = r => r.run_started_at ?? r.created_at ?? '', r = (await korningar(FLODEN.prova)).filter(r => r.head_sha === commit).sort((a, b) => nar(a) < nar(b) ? 1 : nar(a) > nar(b) ? -1 : b.id - a.id)[0]; if (!r) return null;
        const pagar = !['completed', 'waiting'].includes(r.status); if (!pagar || !vanta) return { id: r.id, klar: r.status === 'completed', pagar, gron: !pagar && (await jobb(r.id, 'prov'))?.conclusion === 'success' };
        if (sagt !== r.id) skriv(`  väntar in provkörning ${sagt = r.id}, som redan pågår`);
        if (Date.now() > slut) stopp(`provkörning ${r.id} blev inte klar i tid. Kör samma kommando igen om en stund`);
        await vila(m.puls); kolla();
      }
    };

    if (!godkand) {
      const h = await halsa(), gront = await provade(); skriv('\nLäget');
      skriv(`  servern: ${h ? `svarar, ${h.spelare} spelar, version ${String(h.version).replace(/[^0-9a-f]/g, '').slice(0, 10)}${(await svarar()).ja ? ', samma som här' : ', en annan än här'}` : adress ? 'svarar inte' : 'okänd. Sidan som ligger ute har ingen adress, sätt FURSTBANE_SERVER'}`);
      if (plan.includes('sida')) { const olika = ute.kod === 200 ? await jamfor(filer) : filer; skriv(`  sidan: ${ute.kod === 200 ? `${olika.length} av ${filer.length} filer skiljer sig från det som ligger ute` : 'svarar inte'}${olika.length && olika.length < 12 ? `: ${olika.join(', ')}` : ''}`); }
      for (const p of plan) { const r = await igang(FLODEN[p]); skriv(`  ${FLODEN[p].namn}: ${r ? `körning ${r.id} med den här committen är igång, och skulle fortsättas` : 'ingen körning igång'}`); }
      skriv('\nDet här skulle hända'); let n = 0; const steg = t => skriv(`  ${++n}. ${t}`);
      if (plan.includes('server')) { steg('Furstbanes server startas med "lägg ut", och proven på GitHub väntas in'); steg('ingen får spela. Sedan godkänns körningen, om dess commit är den godkända'); steg('serverns hälsa ska visa den nya versionen'); }
      if (plan.includes('sida')) { if (!plan.includes('server')) { steg('servern ska redan köra versionen som sidan hör ihop med'); steg(gront?.gron ? `proven på GitHub är redan gröna för committen, körning ${gront.id}` : gront?.pagar ? `proven körs redan på GitHub, körning ${gront.id}, och väntas in` : `${gront ? `den senaste provkörningen, ${gront.id}, är inte grön. Proven` : 'proven'} startas på GitHub och väntas in`); } steg('Furstbanes sida startas och godkänns, om dess commit är den godkända'); steg(`${filer.length} filer på nätet jämförs med den byggda sidan`); steg('serverns hälsa frågas en sista gång'); }
      skriv(`\nINGET ÄR STARTAT. När ägaren har sagt ja till just ${commit}:\n  node lagg-ut.mjs ${vad} --godkand=${commit}`); return 0;
    }

    /** startar flödet, eller fortsätter den körning som redan är igång. Svarar med dess nummer */
    const starta = async f => {
      const redan = await igang(f); if (redan) { startat = `${f.namn}, körning ${redan.id}`; skriv(`  fortsätter körning ${redan.id}, som redan är igång`); return redan.id; }
      const fore = new Set((await korningar(f)).map(r => r.id)); if (await huvudet() !== commit) stopp('main på GitHub har ändrats under tiden. Inget är startat');
      kolla(); const r = await skicka(`actions/workflows/${f.fil}/dispatches`, { ref: 'main', ...(f.inputs && { inputs: f.inputs }) }); startat = f.namn; if (r.kod) stopp(`${f.namn} gick inte att starta: ${korta(r.fel)}`);
      for (const slut = Date.now() + m.tak.start; Date.now() < slut;) {
        await vila(m.puls / 5); kolla(); const nya = (await korningar(f)).filter(r => !fore.has(r.id)); if (!nya.length) continue;
        // startade någon annan samtidigt går det inte att veta vilken som är vår
        if (nya.length > 1) stopp(`${nya.length} körningar av ${f.namn} startade samtidigt: ${nya.map(r => r.id).join(', ')}. Ingen av dem godkänns. Avbryt dem på GitHub och kör igen`);
        startat = `${f.namn}, körning ${nya[0].id}`; if (nya[0].head_sha !== commit) stopp(`körning ${nya[0].id} har commit ${kort(nya[0].head_sha)}, inte ${kort(commit)}. Den godkänns inte. Avbryt den på GitHub`);
        skriv(`  startad: körning ${nya[0].id}, https://github.com/${m.repo}/actions/runs/${nya[0].id}`); return nya[0].id;
      }
      return stopp(`${f.namn} startades men syns inte på GitHub. Kör samma kommando igen om en stund, så fortsätter det`);
    };
    /** följer en körning till slutet, och godkänner den när fore() har gått igenom */
    const folj = async (f, id, fore) => {
      const godkanda = new Set(); let sagt = '', slut = Date.now() + m.tak.prov;
      for (;;) {
        const r = await api(`actions/runs/${id}`); if (r.head_sha !== commit) stopp(`körning ${id} har commit ${kort(r.head_sha)}, inte ${kort(commit)}. Den godkänns inte`);
        if (r.status !== sagt) { sagt = r.status; skriv(`  ${{ queued: 'står i kö', in_progress: 'körs', waiting: 'väntar på godkännande', completed: `klar: ${r.conclusion}` }[r.status] ?? r.status}`); }
        if (r.status === 'completed') {
          startat = ''; // inget fortsätter på GitHub längre
          if (r.conclusion !== 'success') { const L = (await api(`actions/runs/${id}/jobs?per_page=50`)).jobs.filter(j => j.conclusion && !['success', 'skipped'].includes(j.conclusion)); stopp(`${f.namn}, körning ${id}, slutade med ${r.conclusion}${L.length ? ` (${L.map(j => j.name).join(', ')})` : ''}. ${godkanda.size ? 'Den var godkänd, så läs loggen på GitHub innan du gör något mer' : 'Inget är utlagt av den'}`); }
          if (f.ut) { const j = await jobb(id, f.ut); if (j?.conclusion !== 'success') stopp(`körning ${id} var bara prov och lade inte ut något. Kör samma kommando igen`); }
          return;
        }
        const vantar = (await api(`actions/runs/${id}/pending_deployments`)).filter(x => !godkanda.has(x.environment.id));
        if (vantar.length) {
          const fel = vantar.find(x => !MILJOER.includes(x.environment.name)); if (fel) stopp(`körning ${id} vill använda miljön ${fel.environment.name}, som inte hör hit. Den godkänns inte`);
          if (vantar.some(x => x.current_user_can_approve === false)) stopp(`gh är inte inloggat som någon som får godkänna körning ${id}`);
          if (f.prov) { const j = await jobb(id, f.prov); if (j?.conclusion !== 'success') stopp(`körning ${id} väntar på godkännande, men proven är inte gröna (${j?.conclusion ?? 'saknas'}). Den godkänns inte`); skriv('  proven på GitHub är gröna'); }
          await fore(); kolla();
          // har någon på en annan dator startat en till av samma flöde skulle samma sak läggas ut två gånger
          const till = (await korningar(f)).filter(r => r.id !== id && AKTIVA.includes(r.status)); if (till.length) stopp(`${f.namn} är igång mer än en gång: ${[id, ...till.map(r => r.id)].join(', ')}. Ingen av dem godkänns. Avbryt alla utom en på GitHub och kör igen`);
          // allra sist, direkt före godkännandet: är det fortfarande rätt commit?
          const igen = await api(`actions/runs/${id}`); if (igen.head_sha !== commit || igen.head_sha !== godkand) stopp(`körning ${id} har commit ${kort(igen.head_sha)}, som inte är godkänd`);
          const ids = vantar.map(x => x.environment.id), g = await skicka(`actions/runs/${id}/pending_deployments`, { environment_ids: ids, state: 'approved', comment: `Godkänd av ägaren för ${commit}, genom lagg-ut.mjs` });
          if (g.kod) { kolla(); const kvar = (await api(`actions/runs/${id}/pending_deployments`)).some(x => ids.includes(x.environment.id)); if (kvar) stopp(`körning ${id} gick inte att godkänna: ${korta(g.fel)}`); }
          for (const x of ids) godkanda.add(x); skriv(`  godkänd: ${vantar.map(x => x.environment.name).join(', ')}, commit ${kort(commit)}`); slut = Date.now() + m.tak.ut;
        }
        if (Date.now() > slut) stopp(`körning ${id} blev inte klar i tid. Den fortsätter på GitHub: kör samma kommando igen`);
        await vila(m.puls); kolla();
      }
    };

    // ---- 3–5: servern
    if (plan.includes('server')) {
      skriv('\nServern'); if (!adress) stopp('serverns namn är okänt, så det går inte att se om någon spelar. Sätt FURSTBANE_SERVER i skalet');
      const redan = await svarar();
      const prov = redan.ja ? await provade(true) : null;
      if (prov?.gron && prov.klar) skriv('  kör redan den här versionen, och proven är gröna för committen. Inget att lägga ut');
      else {
        if (prov?.klar) skriv(`  kör redan den här versionen, men den senaste provkörningen, ${prov.id}, är inte grön. Proven körs igen, och servern byts efteråt`);
        await spelar('före starten'); await folj(FLODEN.server, await starta(FLODEN.server), () => spelar('före bytet')); startat = '';
        let s; for (const slut = Date.now() + m.tak.byte; !(s = await svarar()).ja;) { if (Date.now() > slut) stopp(`flödet är klart, men ${s.text}. Bytet kan vänta på att ingen är ansluten. Se deploy/STEG.md${plan.includes('sida') ? '. Sidan är inte utlagd' : ''}`); await vila(m.puls); kolla(); }
        skriv(`  ${s.text}`);
      }
    }

    // ---- sidan, aldrig före servern
    if (plan.includes('sida')) {
      skriv('\nSidan'); if (!adress) stopp('serverns namn är okänt, så det går inte att se om servern kör rätt version. Sätt FURSTBANE_SERVER i skalet');
      const ratt = async () => { const s = await svarar(); if (!s.ja) stopp(`sidan läggs inte ut: ${s.text}`); }; await ratt();
      const gront = await provade(true); if (gront?.gron) skriv(`  proven på GitHub är gröna för committen, körning ${gront.id}`); else { skriv(gront ? `  den senaste provkörningen för committen, ${gront.id}, är inte grön. Proven körs igen` : '  proven är inte körda på GitHub för den här committen'); const id = await starta(FLODEN.prova); await folj({ ...FLODEN.prova, ut: null }, id, async () => stopp(`körning ${id} är en utläggning av servern och väntar på godkännande. Kör  node lagg-ut.mjs allt  i stället`)); startat = ''; }
      await folj(FLODEN.sida, await starta(FLODEN.sida), ratt); startat = '';
      // ---- 6: är det rätt sida som ligger ute? Nätet kan ha kvar gamla filer i tio minuter
      let kvar = filer; for (const slut = Date.now() + m.tak.natet; (kvar = await jamfor(kvar)).length;) { if (Date.now() > slut) stopp(`${kvar.length} av ${filer.length} filer på nätet är inte som de byggda efter ${minuter(m.tak.natet)}: ${kvar.slice(0, 8).join(', ')}`); skriv(`  ${kvar.length} filer är inte bytta på nätet än`); await vila(m.puls * 2); kolla(); }
      // adressen i den nya sidan ska vara en server som svarar
      const ny = await hamta(`${m.sida}index.html?${Date.now()}`); const nytt = ADRESS.exec(ny.data.toString())?.[2]; if (!lagg(nytt)) stopp('sidan på nätet har ingen serveradress'); adress = nytt; skriv(`  alla ${filer.length} filer på nätet är som de byggda`);
    }
    const h = await halsa(), s = await svarar(); if (!h || !s.ja) stopp(`allt är utlagt, men serverns hälsa stämmer inte: ${h ? s.text : 'inget svar'}`);
    skriv(`\nKLART: ${vad} är utlagt, commit ${commit}. Servern svarar, ${h.spelare} spelar`); return 0;
  } catch (e) {
    const brutet = avbruten();
    skriv(`\n${brutet ? 'AVBRUTET' : 'STOPP'}${brutet ? '' : `: ${e instanceof Stopp ? e.message : `oväntat fel: ${e?.stack ?? e}`}`}`);
    if (startat) skriv(`Igång på GitHub: ${startat}. Det fortsätter där. Inget mer godkänns härifrån förrän samma kommando körs igen, och då fortsätter det där det var`); else if (brutet) skriv('Inget är igång på GitHub härifrån');
    return brutet ? 130 : 1;
  } finally { las?.(); rmSync(T, { recursive: true, force: true }); }
}

/** Tar låset, eller stoppar. Ett lås efter en process som inte finns längre tas över. Svarar med en funktion som släpper det */
function ta(fil, stopp) {
  for (let n = 0; n < 2; n++) {
    try { const f = openSync(fil, 'wx'); writeSync(f, `${process.pid}\n`); closeSync(f); return () => { try { if (readFileSync(fil, 'utf8').trim() === `${process.pid}`) rmSync(fil); } catch { /* redan borta */ } }; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    const pid = Number(readFileSync(fil, 'utf8')); let lever = !pid || statSync(fil).mtimeMs > Date.now() - 2000; if (pid) try { process.kill(pid, 0); lever = true; } catch (e) { lever = e.code === 'EPERM'; }
    if (lever || n) return stopp(`en annan utläggning pågår redan här på datorn${pid ? `, process ${pid}` : ''}`);
    rmSync(fil, { force: true });
  }
}
