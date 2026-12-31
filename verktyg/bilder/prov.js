// Prov för verktyget:  node prov.js [spelets mapp]      Ska sluta med "bildgranskning ok". Tar ungefär två minuter.
// Lägger in fel i en kopia av spelet och ser att de upptäcks, och att en oförändrad version inte ger något larm.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {spawn, spawnSync} = require('child_process'), {granska, dagbok} = require('./granska.js'), {webblasare, hallbar, STORLEKAR} = require('./fanga.js'), {jamfor, bedomare, iord} = require('./jamfor.js');
const SPEL = path.resolve(process.argv[2] || path.join(__dirname, '../../spel')), T = fs.mkdtempSync(path.join(os.tmpdir(), 'bildprov-')), fel = []; let n = 0; const ok = (v, t) => { n++; if (!v) { fel.push(t); console.log('FEL  ' + t); } else console.log('ok   ' + t); };
// en kopia av spelet där de tunga mapparna är länkar
function kopia(namn, andra) { const m = path.join(T, namn); fs.mkdirSync(m); for (const f of fs.readdirSync(SPEL, {withFileTypes:true})) { const fr = path.join(SPEL, f.name), t = path.join(m, f.name); f.isDirectory() ? fs.symlinkSync(fr, t) : fs.copyFileSync(fr, t); } if (andra) andra(m); return m; }
const css = t => m => fs.appendFileSync(path.join(m, 'kant.css'), '\n' + t + '\n');

(async () => {
  // ---- mätningen på små påhittade sidor
  const brw = await webblasare('chromium'), p = await brw.newPage({viewport:{width:400, height:300}}), kod = fs.readFileSync(path.join(__dirname, 'matning.js'), 'utf8');
  const mat = async (html, synas) => { await p.setContent(`<!DOCTYPE html><style>body{margin:0;font:16px/1.4 sans-serif}.r{background:#ccc}.a{position:absolute}</style>${html}`); return (await p.evaluate(([k, s]) => { (0, eval)(k); return __matning(400, s); }, [kod, synas])).larm.map(l => l.sort); };
  const FALL = [
    ['ren sida', '<div class="r" style="padding:8px"><button>Spela</button> <p>En vanlig text som får plats.</p></div>', []],
    ['kapad text i sidled', '<div class="r" style="width:60px;overflow:hidden;white-space:nowrap">En alldeles för lång rad</div>', ['kapad text']],
    ['kapad text i höjdled', '<div class="r" style="height:30px;overflow:hidden">Rad ett<br>rad två<br>rad tre</div>', ['kapad text']],
    ['text utanför sin ruta', '<div class="r" style="width:60px;white-space:nowrap">En alldeles för lång rad</div>', ['text utanför ruta']],
    ['ruta som går att rulla', '<div class="r" style="height:150px;overflow:auto"><p style="height:400px">Text</p><p>Längst ned</p></div>', []],
    ['låg ruta med gömd rad', '<div class="r" style="height:40px;overflow:auto">Rad ett<br>rad två<br>rad tre</div>', ['gömt i låg ruta']],
    ['låst ruta med gömd rad', '<div class="r" style="height:40px;overflow:auto;pointer-events:none">Rad ett<br>rad två<br>rad tre</div>', ['kapad text']],
    ['täckt knapp', '<button style="width:100px;height:44px">Klar</button><div class="r a" style="left:20px;top:0;width:200px;height:60px"></div>', ['rutor över varandra', 'täckt knapp']],
    ['knapp under en helskärm', '<button style="width:100px;height:44px">Klar</button><div class="r a" role="dialog" aria-modal="true" style="inset:0">Fråga</div>', []],
    ['rutor över varandra', '<div class="r a" style="left:0;top:0;width:100px;height:100px"></div><div class="r a" style="left:80px;top:80px;width:100px;height:100px"></div>', ['rutor över varandra']],
    ['rutor intill varandra', '<div class="r a" style="left:0;top:0;width:100px;height:100px"></div><div class="r a" style="left:100px;top:0;width:100px;height:100px"></div>', []],
    ['text på text', '<div class="r" style="height:80px"><p class="a" style="top:0">Första texten</p><p class="a" style="top:4px">Andra texten</p></div>', ['text på text']],
    ['text under en knapp i samma ruta', '<div class="r" style="display:flex;width:300px"><p style="width:200px;margin:0">Tomma platser står tomma</p><button style="margin-left:-60px;width:100px">Gå in</button></div>', ['täckt text']],
    ['text under en bild som inte tar emot tryck', '<div class="r" style="height:60px;width:300px"><p style="margin:0">En rad med text</p><div class="r a" style="left:30px;top:0;width:40px;height:30px;pointer-events:none"></div></div>', ['täckt text']],
    ['text under ett genomskinligt lager', '<div class="r" style="height:60px;width:300px"><p style="margin:0">En rad med text</p><div class="a" style="left:0;top:0;width:200px;height:30px"></div></div>', []],
    ['text bredvid en knapp i samma ruta', '<div class="r" style="display:flex;width:300px"><p style="width:200px;margin:0">Tomma platser står tomma</p><button style="width:100px">Gå in</button></div>', []],
    ['text som rullar under en fast fot', '<div class="r" style="height:150px;overflow:auto"><p>Rad ett</p><p>Rad två</p><p>Rad tre</p><p>Rad fyra</p><button style="position:sticky;bottom:0;width:100%;height:50px">Fortsätt</button></div>', []],
    ['klockan syns', '<div class="r" style="height:150px;overflow:auto"><p id="tid">12 sekunder</p></div>', [], ['#tid']],
    ['klockan måste rullas fram', '<div class="r" style="height:150px;overflow:auto"><p style="height:200px">Val</p><p id="tid">12 sekunder</p></div>', ['måste synas'], ['#tid']],
    ['klockan finns inte', '<p>Val</p>', ['måste synas'], ['#tid']],
    ['för bred sida', '<div style="width:900px;height:10px"></div>', ['bredare än fönstret']],
    ['knapp utanför fönstret', '<div class="a" style="inset:0;overflow:visible"><button class="a" style="left:10px;top:280px;height:44px;margin:0">Klar</button></div>', ['utanför fönstret']],
    ['text bara för skärmläsare', '<span class="a" style="width:1px;height:1px;overflow:hidden;white-space:nowrap">Dold text</span>', []],
  ];
  for (const [namn, html, vantat, synas] of FALL) { const s = await mat(html, synas), a = [...new Set(s)].sort().join(', '), b = [...vantat].sort().join(', '); ok(a === b, `mätning: ${namn}${a === b ? '' : ` (gav "${a}", väntade "${b}")`}`); }
  await brw.close();

  // ---- bedömda larm och ändringar i ord
  const d = bedomare([{sort:'rutor*', el:'#a', mot:'#b *', dom:'avsikt', varfor:'prov'}]), l = (el, mot) => d({id:'x', storlek:'1x1'}, {sort:'rutor över varandra', el, mot}).dom; ok(l('#a', '#b p') === 'avsikt' && l('#b p', '#a') === 'avsikt' && l('#a', '#c') === 'obedömt', 'bedömda larm: båda ordningarna, och inget annat'); let kast = false; try { bedomare([{sort:'*', dom:'avsikt'}]); } catch (e) { kast = true; } ok(kast, 'bedömda larm: motivering krävs');
  const o = iord([{n:'a', r:[0, 0, 9, 9], t:'x'}, {n:'b', r:[0, 0, 9, 9], t:''}], [{n:'a', r:[0, 5, 9, 9], t:'y'}, {n:'c', r:[0, 0, 9, 9], t:''}]).map(x => x.n + ':' + x.vad); ok(['a:text', 'b:borta', 'c:ny'].every(x => o.includes(x)) && o.some(x => /^a:flyttad/.test(x)), 'ändringar i ord');
  fs.writeFileSync(path.join(T, 'tom.json'), '[]');

  // ---- samma version två gånger, och en version med inlagda fel
  // startskärmen och valet av rike tas med servern uppe, så spelets server måste ligga bredvid
  const SERVER = path.dirname(SPEL), val = {spelmapp:'spel', server:SERVER, skarmar:'karta,hjalte,strid,start', storlek:'1440x900,390x844', sprak:'sv', bedomda:path.join(T, 'tom.json')}, ren = kopia('ren'), felig = kopia('felig', css('#zi{margin-left:-34px}.lage #tGold{display:inline-block;width:22px;overflow:hidden;vertical-align:bottom}'));
  const A = await granska({...val, fore:ren, efter:ren, ut:path.join(T, 'ut1')}); ok(A.summa.bilder === 8 && !A.summa.trasiga, 'oförändrad: alla bilder togs'); ok(A.summa.andrade === 0, `oförändrad: noll skillnader (${A.summa.andrade} ändrade)`); ok(A.summa.nya === 0 && A.summa.borta === 0, 'oförändrad: inga nya larm');
  const B = await granska({...val, skarmar:'karta,start', fore:path.join(T, 'ut1', 'efter'), efter:felig, ut:path.join(T, 'ut2')}), K = B.rader.filter(r => r.id === 'karta'), har = (r, s, e) => r.larm.some(l => l.sort === s && l.nytt && (l.el + ' ' + l.mot).includes(e));
  ok(K.length === 2 && K.every(r => har(r, 'rutor över varandra', '#zi')), 'inlagt överlapp upptäcks'); ok(K.every(r => har(r, 'kapad text', '#tGold')), 'inlagd kapad text upptäcks'); ok(K.every(r => r.antal > 0 && r.ord.some(x => x.n.includes('#tGold'))), 'ändringen syns i bilden och i ord'); ok(B.rader.filter(r => r.id === 'start').every(r => r.antal === 0 && !r.larm.length), 'skärmen som inte ändrades är orörd');
  const html = fs.readFileSync(path.join(T, 'ut2', 'index.html'), 'utf8'), forst = /<article data-id="([^"]+)"/.exec(html); ok(forst && forst[1] === 'karta', 'rapporten har det ändrade och felmärkta först'); ok([...html.matchAll(/(?:src|href)="([^"]+)"/g)].every(m => fs.existsSync(path.join(T, 'ut2', m[1]))) && !/https?:\/\//.test(html), 'rapporten har alla bilder och inget utanför mappen');

  // ---- webbläsaren stannar mitt i jämförelsen: den startas om och inget går förlorat
  const hb = hallbar('chromium'), rader = JSON.parse(fs.readFileSync(path.join(T, 'ut1/efter/matt.json'), 'utf8')); let stannat = 0; try { const R = await jamfor(hb, rader, rader, {ut:path.join(T, 'ut4'), foremapp:path.join(T, 'ut1/efter'), eftermapp:path.join(T, 'ut1/efter'), klar:async n => { if (n === 2) { stannat++; await (await hb.sida()).close(); } }}); ok(stannat === 1 && R.length === 8 && R.every(r => r.antal === 0 && r.bildE), 'stannar webbläsaren i jämförelsen startas den om'); } finally { await hb.stang(); }

  // ---- en körning som avbryts utifrån, till exempel av en tidsgräns, säger det och kan fortsättas
  const bas = ['--efter', ren, '--server', SERVER, '--skarmar', 'start,karta,hjalte', '--storlek', '390x844', '--bedomda', path.join(T, 'tom.json')], avbruten = (ut, vid, ...mer) => new Promise(r => { const b = spawn(process.execPath, [path.join(__dirname, 'granska.js'), ...bas, '--ut', ut, ...mer]); let t = '', skickat = false; const las = d => { t += d; if (!skickat && t.includes(vid)) { skickat = true; b.kill('SIGTERM'); } }; b.stdout.on('data', las); b.stderr.on('data', las); b.on('close', kod => r({kod, t})); });
  const U = path.join(T, 'ut5'), a1 = await avbruten(U, '2/6 '); ok(a1.kod === 143 && /Avbruten av SIGTERM under efter-bilderna/.test(a1.t) && !/has been closed/.test(a1.t), 'avbruten medan bilderna tas: sägs rakt ut');
  const a2 = await avbruten(U, 'Jämför och', '--fortsatt'); ok(a2.kod === 143 && /Avbruten av SIGTERM under jämförelsen/.test(a2.t) && !/has been closed/.test(a2.t), 'avbruten i jämförelsen: sägs rakt ut'); ok(/ [2-5] bilder är redan tagna/.test(a2.t), 'fortsättningen tar bara det som fattas');
  const tid = fs.statSync(path.join(U, 'efter/start_390x844_sv.png')).mtimeMs, a3 = spawnSync(process.execPath, [path.join(__dirname, 'granska.js'), ...bas, '--ut', U, '--fortsatt'], {encoding:'utf8'}); ok(/ 6 bilder är redan tagna/.test(a3.stdout) && /^6 bilder/m.test(a3.stdout) && fs.existsSync(path.join(U, 'index.html')) && fs.statSync(path.join(U, 'efter/start_390x844_sv.png')).mtimeMs === tid, 'rapporten görs om utan att någon bild tas igen');
  const d1 = dagbok(path.join(U, 'efter'), 'annat avtryck', true); ok(d1.gammal && !d1.har.size, 'har versionen ändrats sedan avbrottet tas alla bilder om');

  // ---- flerspel mot en lokal server
  const medserver = fs.existsSync(path.join(SPEL, '../server/index.ts')); if (!medserver) console.log('hoppar över flerspelet: ingen server bredvid spelets mapp');
  else {
    const fv = {spelmapp:'spel', server:path.dirname(SPEL), skarmar:'fler-lista,fler-rum,fler-kista,fler-stridsval,fler-strid,fler-paus,fler-uppdaterat', storlek:'390x844', sprak:'sv', bedomda:path.join(T, 'tom.json')}, D = await granska({...fv, fore:ren, efter:ren, ut:path.join(T, 'ut6')});
    ok(D.summa.bilder === 7 && !D.summa.trasiga, `flerspel: alla bilder togs${D.rader.filter(r => r.efter.trasig).map(r => ` (${r.nyckel}: ${r.efter.trasig})`)}`); ok(D.summa.andrade === 0, `flerspel: två körningar ger samma bilder (${D.rader.filter(r => r.antal).map(r => r.nyckel)})`); ok(!D.summa.konsol, 'flerspel: inga fel i konsolen');
    // en knapp som glider in över texten i samma rad, och klockan i stridsvalet
    const F = await granska({...fv, skarmar:'fler-lista', fore:path.join(T, 'ut6', 'efter'), efter:kopia('felfler', css('.fSpel li button{margin-left:-60px!important}')), ut:path.join(T, 'ut8')}); ok(F.rader[0].larm.some(l => l.sort === 'täckt text' && l.nytt), 'flerspel: text under knappen i samma rad upptäcks'); ok(!D.rader.some(r => r.larm.some(l => l.sort === 'täckt text')), 'flerspel: ingen täckt text i den riktiga versionen');
    const V = await granska({...fv, skarmar:'fler-stridsval', storlek:'844x390,390x844', efter:kopia('klocka', css('#dlgTid{margin-top:900px!important}')), ut:path.join(T, 'ut9')}); ok(V.rader.length === 2 && V.rader.every(r => r.larm.some(l => l.sort === 'måste synas' && l.el === '#dlgTid')), 'flerspel: klockan nedanför kanten upptäcks');
  }
  const G = await granska({...val, server:undefined, skarmar:'fler-lista', storlek:'390x844', efter:kopia('utanserver'), ut:path.join(T, 'ut7')}); ok(/ingen server/.test(G.rader[0].efter.saknas || ''), 'utan server hoppas flerspelets skärmar över');

  // ---- en skärm som saknas i den ena versionen, och fel i kommandot
  const utan = kopia('utan', m => { const f = path.join(m, 'index.html'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('<button id="s3" data-txt="knapp.regler"></button>', '<button id="s3" data-txt="knapp.regler" hidden></button>')); }), C = await granska({...val, skarmar:'regler-vinna', storlek:'390x844', fore:utan, efter:ren, ut:path.join(T, 'ut3')}); ok(C.rader[0].fore.saknas && !C.rader[0].efter.saknas && C.rader[0].bildE && !C.summa.trasiga, 'en skärm som saknas i en version stoppar inget');
  const kor = (...a) => spawnSync(process.execPath, [path.join(__dirname, 'granska.js'), ...a], {encoding:'utf8'}); ok(kor('--efter', 'finns-inte', '--ut', path.join(T, 'u')).status === 2 && kor('--fel', '1').status === 2 && kor('--efter', ren, '--ut', path.join(T, 'u'), '--skarmar', 'finns-inte').status === 2, 'fel i kommandot ger kod 2');
  // ett trasigt spel får aldrig ge 0: en knapp som inte går att trycka på, och ett fel i sidan
  const forr = kor('--efter', ren, '--server', SERVER, '--ut', path.join(T, 'ut10'), '--skarmar', 'start,rike', '--storlek', '390x844', '--sprak', 'sv', '--bedomda', path.join(T, 'tom.json')); ok(forr.status === 0, 'ett helt spel ger kod 0');
  const mot = (namn, andra) => kor('--fore', path.join(T, 'ut10/efter'), '--efter', kopia(namn, andra), '--server', SERVER, '--ut', path.join(T, 'ut-' + namn), '--skarmar', 'start,rike', '--storlek', '390x844', '--sprak', 'sv', '--bedomda', path.join(T, 'tom.json')), sist = t => m => { const f = path.join(m, 'index.html'), s = fs.readFileSync(f, 'utf8'), i = s.lastIndexOf('</body>'); fs.writeFileSync(f, i < 0 ? s + t : s.slice(0, i) + t + s.slice(i)); };
  const t1 = mot('utanknapp', sist('<style>#s2{display:none!important}</style>')); ok(t1.status === 1 && /FANNS FÖRE/.test(t1.stdout) && /1 fanns före/.test(t1.stdout), 'en skärm som har försvunnit ger kod 1'); const t2 = mot('kastar', sist("<script>setTimeout(() => { throw new Error('trasigt spel'); }, 0);</script>")); ok(t2.status === 1 && /Fel i sidan:[\s\S]*trasigt spel/.test(t2.stdout), 'fel i sidan ger kod 1 och skrivs ut');
  const t3 = spawnSync(process.execPath, [path.join(__dirname, 'granska.js'), '--efter', ren, '--server', SERVER, '--ut', path.join(T, 'ut11'), '--skarmar', 'start,rike'], {encoding:'utf8', env:{...process.env, PLAYWRIGHT_BROWSERS_PATH:path.join(T, 'tomt'), BILD_WEBBL:''}}); ok(t3.status === 2 && /gick inte att starta/.test(t3.stderr) && !/stannade och startas om/.test(t3.stdout + t3.stderr), 'saknas webbläsaren sägs det, inte att den stannade');
  const S = require('./skarmar.js'); ok(S.every(k => /^[a-z0-9-]+$/.test(k.id) && k.namn && (!k.maska || k.maska.every(m => m.length === 2 && m[1]))) && new Set(S.map(k => k.id)).size === S.length, 'skärmlistan är hel'); ok(STORLEKAR.length === 4, 'fyra storlekar');
})().catch(e => { fel.push(e.message); console.error(e); }).finally(() => { fs.rmSync(T, {recursive:true, force:true}); console.log(fel.length ? `${fel.length} av ${n} prov föll` : `bildgranskning ok, ${n} prov`); process.exit(fel.length ? 1 : 0); });
