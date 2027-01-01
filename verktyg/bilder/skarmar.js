// Alla skärmar på ett ställe. En ny skärm är en rad här:
//   {id, namn, lage, steg:async s => {…}}
// id       filnamnet på bilden, byt det inte i onödan: det är så två versioner hittar varandra
// lage     ett läge ur lagebygge.js. Verktyget laddar spelet med det sparat och trycker på Fortsätt. Utan lage: spelet startar tomt
// fortsatt false: stanna på startskärmen
// steg     vägen till skärmen, med riktiga tryck. Hittas inte knappen saknas skärmen i den versionen, och det är inget fel
// tips     true: nybörjarhjälpen är på (den är annars av, så att den inte täcker det som ska granskas)
// malad    true: den målade kartan. Den tar 25–60 sekunder utan grafikkort, så de flesta skärmar har den enkla
// bara     villkor på storleken, till exempel w => w.w <= 1000.  sprak: ['sv'] om ett språk räcker
// webgl    false: ingen WebGL alls, och en funktion får storleken och språket, till exempel (w, sprak) => sprak === 'sv'
// maska    väljare för sådant som rör sig och inte ska jämföras, med ett skäl: [['.eld', 'lågorna är olika varje gång']]
// adress   läggs till i adressen, sida är en annan sida än index.html, forbered(page) körs före laddningen (till exempel en låtsad server för flerspel)
// fler     flerspel: namnet på en uppställning i flerserver.mjs. En lokal server startas för bilden, och s.gor(namn, arg) låter något hända hos den eller de andra spelarna
// kraver   ett meddelande som servern måste kunna, till exempel 'mot-datorn'. Kan versionens server inte det saknas skärmen där
// synas    väljare för det som måste synas utan att rulla, till exempel klockan i en fråga: ['#dlgTid']
// tung     true: ritar med WebGL, körs en i taget
//
// s.klick(väljare, {n, valfri})  s.tangent(t)  s.hex(ruta)  s.ga(ms)  s.vanta(funktion i sidan, vad)  s.js(funktion, arg)  s.finns(väljare)  s.saknas(skäl)
'use strict';
const verktyg = async (s, k) => { if (!await s.syns(k) && await s.syns('#bMer')) await s.klick('#bMer'); await s.klick(k); };
const hjalte = (s, n = 0) => s.klick('#kHj [data-h]', {n});
const klarmed = async s => { await s.klick('#bEnd'); };
const strid = async s => { await klarmed(s); await s.vanta(() => { const d = document.querySelector('#dlg'); return spel.F && !spel.F.busy || !d.hidden && d.querySelector('.stridsval') || spel.phase === 'plan' && !spel.F; }, 'striden'); if (!await s.js(() => !!spel.F)) s.saknas('läget ger ingen strid i den här versionen'); await s.ga(600); };
const runda = async s => { await s.klick('#bRound'); if (!await over(s)) await s.klick('#bHop', {valfri:true}); await s.vanta(() => !spel.F || !spel.F.busy, 'rundan'); await s.ga(500); };
const over = s => s.js(() => !spel.F || spel.F.L.every(x => x.b.done));
const tillsover = async s => { for (let k = 0; k < 12 && !await over(s); k++) await runda(s); };
const magi = async s => { const z = await s.js(() => spel.F.act.side); await s.klick(`#hjl [data-hj="${z}"]`); };
const staden = (s, hjalte) => s.js(h => { const S = spel.S, m = new Set(S.armies.filter(a => a.owner === 0 && a.hero).map(a => a.i)), c = S.cities.find(c => c.owner === 0 && m.has(c.i) === h); return c ? c.i : null; }, hjalte);
const tillstad = async (s, h) => { const i = await staden(s, h); if (i == null) s.saknas('ingen sådan stad i läget'); await s.js(i => spel.karta.till(i, true), i); await s.ga(200); await s.hex(i); await s.ga(400); };
// förklaringen vid pekning: musen vilar på talet, eller fingret hålls kvar
const forklara = async (s, v, n = 0) => { const ok = await s.js(([v, n]) => { const e = [...document.querySelectorAll(v)].filter(e => e.getClientRects().length && !e.closest('[inert]'))[n]; if (!e || !window.Nyborjare || !Nyborjare.forklaring) return false; e.scrollIntoView({block:'nearest', inline:'nearest'}); const r = e.getClientRects()[0], pek = matchMedia('(pointer:coarse)').matches; e.dispatchEvent(new PointerEvent(pek ? 'pointerdown' : 'pointerover', {bubbles:true, pointerType:pek ? 'touch' : 'mouse', isPrimary:true, clientX:r.left + r.width / 2, clientY:r.top + r.height / 2})); return true; }, [v, n]); if (!ok) s.saknas('versionen har ingen förklaring av ' + v); await s.ga(700); await s.js(() => dispatchEvent(new PointerEvent('pointerup', {pointerType:'touch'}))); if (!await s.js(() => Nyborjare.forklarar)) s.saknas('förklaringen av ' + v + ' visades inte'); };
const tillseger = async (s, innan) => { await strid(s); if (innan) await s.js(innan); await tillsover(s); await s.vanta(() => document.querySelector('.sv') || !spel.F, 'segerskärmen'); if (!await s.finns('.sv')) s.saknas('versionen har ingen segerskärm'); await s.ga(600); };
const flik = n => async s => { await s.klick('#s3'); if (n) await s.klick('.nyflik [role=tab]', {n}); };
// slutskärmen målar hela landet. På svenska görs det, på engelska visas spelets reservkarta, som går fort
const sv = (w, sprak) => sprak === 'sv';
const liten = w => w.w <= 1000;

module.exports = [
  // ---- start. Startskärmen har en server, som på nätet: utan den går det inte att börja ett parti, och det visas i start-nere och rike-utan
  {id:'start', namn:'Startskärmen, första gången', fler:'tomt', steg:oppnalistan},
  {id:'start-nere', namn:'Startskärmen när servern inte svarar', steg:s => s.ga(1500)},
  {id:'start-sparat', namn:'Startskärmen med ett sparat parti från det gamla ensamspelet', lage:'mitt', fortsatt:false, fler:'tomt', steg:oppnalistan},
  {id:'start-plats', namn:'Startskärmen med ett parti mot datorn att fortsätta', fler:'ensam', kraver:'mot-datorn', steg:s => s.vanta(() => document.querySelector('[data-f="s-fortsatt"]'), 'knappen Fortsätt')},
  {id:'rike', namn:'Nytt parti mot datorn: val av rike', fler:'tomt', steg:rike},
  {id:'rike-utan', namn:'Nytt parti när servern inte svarar', steg:async s => { await s.klick('#s2'); await s.klick('[data-f=val-dator]'); await s.ga(2500); }},
  {id:'rike-nere', namn:'Val av rike, rullat längst ned', fler:'tomt', steg:async s => { await rike(s); await s.js(() => { const d = document.querySelector('#dlg'); d.scrollTop = d.scrollHeight; }); }},
  {id:'ljud', namn:'Ljudpanelen från startskärmen', fler:'tomt', steg:async s => { await oppnalistan(s); await s.klick('#start .ljk'); }},
  {id:'regler-vinna', namn:'Regler: Vinna', steg:flik(0)}, {id:'regler-kartan', namn:'Regler: Kartan', steg:flik(1)}, {id:'regler-striden', namn:'Regler: Striden', steg:flik(2)}, {id:'regler-hjaltar', namn:'Regler: Hjältar', steg:flik(3)},
  {id:'regler-nere', namn:'Regler i ett parti, rullat längst ned', lage:'mitt', steg:async s => { await verktyg(s, '#bHelp'); await s.js(() => { const d = document.querySelector('#dlg'); d.scrollTop = d.scrollHeight; }); }},
  // ---- kartan
  {id:'karta', namn:'Kartan, första turen', lage:'ny'},
  {id:'karta-malad', namn:'Kartan målad, första turen', lage:'ny', malad:true, sprak:['sv']},
  {id:'karta-tips', namn:'Kartan med tips och första målen', lage:'ny', tips:true, steg:s => s.ga(2500)},
  {id:'rapport', namn:'Rapporten när en ny tur börjar', lage:'mitt'},
  {id:'skatt', namn:'Skattkartan', lage:'mitt', steg:s => verktyg(s, '#bSkatt')},
  {id:'furstar', namn:'Furstarna', lage:'mitt', steg:s => verktyg(s, '#bFurst')},
  {id:'meny', namn:'Menyn öppen', lage:'mitt', bara:liten, steg:s => s.klick('#bMer')},
  {id:'ljud-karta', namn:'Ljudpanelen från kartan', lage:'mitt', steg:s => verktyg(s, '#kVerk .ljk')},
  {id:'hjalte', namn:'Vald hjälte på kartan', lage:'mitt', steg:s => hjalte(s)},
  {id:'hjalte-order', namn:'Hjälte med en order, vald igen', lage:'mitt', steg:async s => { await hjalte(s); const i = await s.js(() => { const a = spel.S.armies.find(a => a.id === spel.sel.a), E = Engine.motorFor ? Engine.motorFor(spel.S) : Engine; return E.NB[a.i].find(i => E.cost(spel.S, i) && !E.at(spel.S, i).length && !E.cityAt(spel.S, i)); }); if (i == null) s.saknas('ingen fri ruta'); await s.hex(i); await s.ga(3600); await hjalte(s); }},
  {id:'peka', namn:'Musen över en stad', lage:'mitt', bara:w => !w.pek, steg:async s => { const i = await s.js(() => spel.S.cities.find(c => c.owner !== 0 && spel.S.seen[0][c.i]).i); await s.js(i => spel.karta.till(i, true), i); await s.ga(200); await s.hex(i, {bara:'peka'}); }},
  // ---- förklaringen vid pekning
  {id:'forklara-guld', namn:'Förklaring: guldet', lage:'mitt', steg:s => forklara(s, '#app [data-fk=guld]')},
  {id:'forklara-bitar', namn:'Förklaring: kartbitarna', lage:'mitt', steg:s => forklara(s, '#app [data-fk=bit]')},
  {id:'forklara-hjalte', namn:'Förklaring: en hjältes knapp', lage:'mitt', steg:s => forklara(s, '#kHj [data-h]')},
  {id:'forklara-ledarskap', namn:'Förklaring: ledarskapet i hjältens panel', lage:'mitt', steg:async s => { await hjalte(s); await forklara(s, '[data-fk=led]'); }},
  {id:'forklara-stad', namn:'Förklaring: priset i staden', lage:'stad', steg:async s => { await tillstad(s, true); await forklara(s, '[data-fk=vara]'); }},
  // ---- stad, köp, värvning, föremål
  {id:'stad', namn:'Stad med hjälte', lage:'stad', steg:s => tillstad(s, true)},
  {id:'stad-tom', namn:'Stad utan hjälte', lage:'stad', steg:s => tillstad(s, false)},
  {id:'kop', namn:'Efter köp i staden', lage:'stad', steg:async s => { await tillstad(s, true); await s.klick('#kSida [data-b][data-n="1"]:not(:disabled)'); await s.klick('#kSida [data-b]:not([data-n="1"]):not(:disabled)', {valfri:true}); }},
  {id:'stad-lamnad', namn:'Hjälten i staden, sedd från kartan', lage:'stad', steg:async s => { await tillstad(s, true); await s.klick('#svUt'); }},
  {id:'varva', namn:'Värva hjälte', lage:'varva', steg:async s => { await tillstad(s, true); await s.klick('#kH'); }},
  {id:'vakt', namn:'Stärk stadsvakten', lage:'stad', steg:async s => { await tillstad(s, true); await s.klick('#kV'); }},
  {id:'kopman', namn:'Köpmannens varor', lage:'kopman', steg:async s => { await hjalte(s); if (!await s.finns('.hdv')) s.saknas('versionen har ingen köpman här'); }},
  {id:'kopman-kopt', namn:'Köpmannen, en vara är beställd', lage:'kopman', steg:async s => { await hjalte(s); await s.klick('[data-hk]:not(:disabled)'); }},
  {id:'lego', namn:'Legoknektar', lage:'lego', steg:async s => { await hjalte(s); if (!await s.finns('.hdl')) s.saknas('versionen har inga legoknektar här'); }},
  {id:'foremal', namn:'Två hjältar byter trupper och föremål', lage:'byt', steg:s => hjalte(s)},
  {id:'fynd', namn:'Nytt föremål med full packning', lage:'fynd'},
  // ---- uppdrag och fynd
  {id:'uppdrag-karavan', namn:'Uppdrag: karavanen', lage:'karavan', steg:async s => { await hjalte(s); if (!await s.finns('.uppv')) s.saknas('inget uppdrag i läget'); }},
  {id:'uppdrag-skurk', namn:'Uppdrag: skurkens erbjudande', lage:'skurk', steg:async s => { await hjalte(s); if (!await s.finns('.uppv')) s.saknas('inget uppdrag i läget'); }},
  {id:'uppdrag-prov', namn:'Uppdrag: Skyttarnas prov', lage:'prov', steg:async s => { await hjalte(s); if (!await s.finns('.uppv')) s.saknas('inget uppdrag i läget'); }},
  {id:'uppdrag-by', namn:'Uppdrag: Den förbannade byn', lage:'by', steg:async s => { await s.hex(require('./lagen/by.json').S.upp.find(q => q.typ === 'by').i); }},
  {id:'uppdrag-vila', namn:'Uppdrag: Den sista vilan', lage:'vila', steg:async s => { await s.hex(require('./lagen/vila.json').S.upp.find(q => q.typ === 'vila').i); }},
  {id:'uppdrag-vila-malad', namn:'Den sista vilan på den målade kartan', lage:'vila', malad:true, sprak:['sv'], bara:w => w.id === '1440x900'},
  {id:'uppdrag-spejare', namn:'Uppdrag: De försvunna spejarna', lage:'spejare', steg:async s => { await s.hex(require('./lagen/spejare.json').S.upp.find(q => q.typ === 'spejare').rutor[1]); }},
  {id:'uppdrag-spejare-malad', namn:'De försvunna spejarna på den målade kartan', lage:'spejare', malad:true, sprak:['sv'], bara:w => w.id === '1440x900'},
  {id:'uppdrag-prov-malad', namn:'Skyttarnas prov på den målade kartan', lage:'prov', malad:true, sprak:['sv'], bara:w => w.id === '1440x900'},
  {id:'uppdrag-by-malad', namn:'Den förbannade byn på den målade kartan', lage:'by', malad:true, sprak:['sv'], bara:w => w.id === '1440x900'},
  {id:'kista', namn:'En kista: guld eller ledarskap', lage:'kista', steg:async s => { await klarmed(s); await s.vanta(() => !document.querySelector('#dlg').hidden || spel.F || spel.phase === 'plan', 'kistan'); if (!await s.finns('#dlg:not([hidden]) [data-v=l]')) s.saknas('läget ger ingen kista i den här versionen'); }},
  // ---- strid
  {id:'stridsval', namn:'Val mellan flera strider', lage:'flera', steg:async s => { await klarmed(s); await s.vanta(() => document.querySelector('#dlg:not([hidden]) .stridsval') || spel.F || spel.phase === 'plan', 'valet'); if (!await s.finns('#dlg:not([hidden]) .stridsval')) s.saknas('versionen har inget val av strid här'); }},
  {id:'strid', namn:'Strid, truppval', lage:'strid', steg:strid},
  {id:'strid-malad', namn:'Strid i kartans miljö', lage:'strid', malad:true, sprak:['sv'], bara:w => w.id === '1440x900' || w.id === '844x390', steg:strid},
  {id:'strid-mal', namn:'Strid, en trupp har fått ett mål', lage:'strid', steg:async s => { await strid(s); await s.tangent('ArrowRight'); await s.tangent('ArrowDown'); await s.ga(300); }},
  {id:'strid-prognos', namn:'Strid, prognos mot ett mål som nås', lage:'strid', steg:async s => { await strid(s); for (let k = 0; k < 6 && !await over(s); k++) { for (let a = 0; a < 6; a++) { for (let b = 0; b < 6; b++) { await s.tangent('ArrowDown'); if (await s.js(() => /\d/.test((document.querySelector('#bMal em') || {}).textContent || ''))) { await s.ga(300); return; } } await s.tangent('ArrowRight'); } await runda(s); } s.saknas('ingen trupp når ett mål'); }},
  {id:'strid-tips', namn:'Strid med tips', lage:'strid', tips:true, steg:async s => { await strid(s); await s.ga(2500); }},
  {id:'magi', namn:'Hjältens panel med magi', lage:'strid', steg:async s => { await strid(s); await magi(s); }},
  {id:'magi-fiende', namn:'Fiendehjältens panel', lage:'strid', steg:async s => { await strid(s); const z = await s.js(() => 1 - spel.F.act.side); await s.klick(`#hjl [data-hj="${z}"]`); }},
  {id:'magi-mal', namn:'Magi, välj mål', lage:'strid', steg:async s => { await strid(s); await magi(s); await s.klick('#hjP [data-k]:not(:disabled)'); }},
  {id:'strid-sent', namn:'Sent i striden', lage:'strid', steg:async s => { await strid(s); for (let k = 0; k < 3 && !await over(s); k++) await runda(s); if (await over(s)) s.saknas('striden tog slut för tidigt'); }},
  {id:'strid-over', namn:'Striden är över', lage:'strid', steg:async s => { await strid(s); await tillsover(s); }},
  {id:'seger', namn:'Segerskärmen, vinst', lage:'strid', steg:async s => { await strid(s); await tillsover(s); if (!await s.js(() => !!window.Segervy)) s.saknas('versionen har ingen segerskärm'); await s.vanta(() => document.querySelector('.sv') || !spel.F, 'segerskärmen'); if (!await s.finns('.sv')) s.saknas('versionen har ingen segerskärm'); await s.ga(600); }},
  {id:'forklara-strid', namn:'Förklaring: truppens värden i striden', lage:'strid', steg:async s => { await strid(s); await forklara(s, '#bVald span'); }},
  {id:'forklara-moral', namn:'Förklaring: moralen i striden', lage:'strid', steg:async s => { await strid(s); await forklara(s, '#bNamn>span'); }},
  {id:'forklara-mana', namn:'Förklaring: mana i hjältens panel', lage:'strid', steg:async s => { await strid(s); await magi(s); await forklara(s, '#hjP .mana'); }},
  {id:'nederlag-tips', namn:'Segerskärmen, förlust, med tipset om varför', lage:'nederlag', tips:true, steg:async s => { await tillseger(s); if (!await s.finns('.sv .nyrad')) s.saknas('versionen har inget tips efter en förlust'); }},
  {id:'rapport-tips', namn:'Rapporten med tipset efter en förlust', lage:'nederlag', tips:true, steg:async s => { await tillseger(s, () => { const S = spel.S, n = p => S.cities.filter(c => c.owner === p).length, storst = [1, 2, 3].reduce((a, p) => n(p) > n(a) ? p : a); let k = 4; for (const c of S.cities) if (c.owner === storst && k && !S.armies.some(a => a.i === c.i && a.hero || a.path.includes(c.i))) { c.owner = -1; k--; } }); /* annars vinner den största fursten samma tur */ await s.klick('.sv footer button'); await s.vanta(() => { const v = document.querySelector('#dlg:not([hidden]) [data-v]'); if (v) v.click(); return spel.phase === 'plan'; }, 'nästa tur'); await s.ga(500); if (!await s.finns('#log')) await verktyg(s, '#bRapp'); await s.ga(400); if (!await s.finns('#log .nyrad')) s.saknas('versionen har inget tips i rapporten'); }},
  {id:'nederlag', namn:'Segerskärmen, förlust', lage:'nederlag', steg:async s => { await strid(s); await tillsover(s); if (!await s.js(() => !!window.Segervy)) s.saknas('versionen har ingen segerskärm'); await s.vanta(() => document.querySelector('.sv') || !spel.F, 'segerskärmen'); if (!await s.finns('.sv')) s.saknas('versionen har ingen segerskärm'); await s.ga(600); }},
  // ---- miljöerna: hela landet i en miljö, och en strid och en seger där. De fem senaste även på telefon
  ...['oken', 'trask', 'tat', 'sno', 'aska', 'slagfalt', 'ruinstad', 'kust', 'bergspass', 'flodvad', 'hed', 'brandby', 'grotta'].flatMap((m, k) => { const mer = {malad:true, adress:'miljo=' + m, sprak:['sv'], bara:w => w.id === '1440x900' || k > 7 && w.id === (k & 1 ? '390x844' : '844x390')}, i = f => async s => { if (!await s.js(m => window.Miljo && Miljo.NAMN.includes(m), m)) s.saknas('versionen har inte miljön'); await f(s); }; return [
    {id:`miljo-${m}-karta`, namn:`Kartan i miljön ${m}`, lage:'mitt', ...mer, steg:i(s => s.ga(500))},
    {id:`miljo-${m}-strid`, namn:`Strid i miljön ${m}`, lage:'strid', ...mer, steg:i(strid)},
    {id:`miljo-${m}-seger`, namn:`Segerskärmen i miljön ${m}`, lage:'strid', ...mer, steg:i(async s => { await strid(s); await tillsover(s); await s.vanta(() => document.querySelector('.sv') || !spel.F, 'segerskärmen'); if (!await s.finns('.sv')) s.saknas('versionen har ingen segerskärm'); await s.ga(1200); })},
  ]; }),
  // ---- slutet
  {id:'vinst', namn:'Slutskärmen, vinst', lage:'vinst', webgl:sv, tung:true, steg:s => slutet(s)},
  {id:'forlust', namn:'Slutskärmen, förlust', lage:'forlust', webgl:sv, tung:true, steg:s => slutet(s)},
  {id:'tidslut', namn:'Slutskärmen, tiden är ute', lage:'tidslut', webgl:false, sprak:['sv'], steg:s => slutet(s)},
  {id:'slut-karta', namn:'Slutskärmen, Se kartan', lage:'vinst', webgl:false, sprak:['sv'], steg:async s => { await slutet(s); await s.klick('.sl-karta'); }},
  // ---- partier mot datorn, mot en lokal server. Skärmarna ovan med lage visar samma paneler i ett parti från det gamla ensamspelet, som fortfarande går att spela klart
  {id:'ensam-karta', namn:'Mot datorn, ge order', fler:'ensam', kraver:'mot-datorn', steg:iparti},
  {id:'ensam-malad', namn:'Mot datorn, den målade kartan', fler:'ensam', kraver:'mot-datorn', malad:true, sprak:['sv'], steg:async s => { await iparti(s); await malade(s); }},
  {id:'ensam-hjalte', namn:'Mot datorn, vald hjälte', fler:'ensam', kraver:'mot-datorn', steg:async s => { await iparti(s); await hjalte(s); }},
  {id:'ensam-regler', namn:'Mot datorn, regler och Till startskärmen', fler:'ensam', kraver:'mot-datorn', steg:async s => { await iparti(s); await verktyg(s, '#bHelp'); }},
  {id:'ensam-rapport', namn:'Mot datorn, nästa tur', fler:'ensam', kraver:'mot-datorn', steg:async s => { await iparti(s); await klarmed(s); await s.vanta(() => spel.phase === 'plan' && spel.S.turn === 2, 'nästa tur', 60000); await s.ga(600); }},
  {id:'ensam-kista', namn:'Mot datorn, kistfrågan utan klocka', fler:'ensam-kista', kraver:'mot-datorn', steg:async s => { await iparti(s); await klarmed(s); await s.vanta(() => document.querySelector('#dlg:not([hidden]) [data-v=l], #dlg:not([hidden]) [data-v=folk]'), 'kistan'); await s.ga(400); }},
  {id:'ensam-strid', namn:'Mot datorn, egen strid utan klocka', fler:'ensam-strid', kraver:'mot-datorn', steg:async s => { await iparti(s); await klarmed(s); await s.vanta(() => spel.F && !spel.F.busy, 'striden'); await s.ga(600); }},
  {id:'ensam-paus', namn:'Mot datorn, pausat efter en lång stund utan att spelaren gör något', fler:'ensam', kraver:'mot-datorn', steg:async s => { await iparti(s); await s.gor('hejda', 'stilla'); await natrad(s); }},
  {id:'ensam-omstart', namn:'Mot datorn, servern startar om', fler:'ensam', kraver:'mot-datorn', steg:async s => { await iparti(s); await s.gor('omstart'); await natrad(s); }},
  {id:'ensam-bruten', namn:'Mot datorn, förbindelsen bröts med en vald hjälte', fler:'ensam', kraver:'mot-datorn', steg:async s => { await iparti(s); await hjalte(s); await s.gor('bruten'); await natrad(s); }},
  {id:'ensam-slut', namn:'Mot datorn, slutskärmen', fler:'ensam-slut', kraver:'mot-datorn', webgl:false, sprak:['sv'], steg:async s => { await iparti(s); await klarmed(s); await s.vanta(() => { const b = document.querySelector('.sv button.go'); if (b) b.click(); const d = document.querySelector('.slutvy'); return d && d.querySelector('.sl-nytt') && d.querySelector('.sl-vanta.klar'); }, 'slutskärmen', 90000); await s.ga(300); }},
  // ---- flerspel, mot en lokal server. fler är namnet på en uppställning i flerserver.mjs
  {id:'fler-start', namn:'Startskärmen med öppna spel', fler:'oppna', steg:s => s.vanta(() => document.querySelectorAll('#oppna button').length >= 3, 'de öppna spelen')},
  {id:'spela', namn:'Spela: mot datorn, öppet spel eller privat match', fler:'tomt', steg:async s => { await oppnalistan(s); await s.klick('#s2'); await s.ga(300); }},
  {id:'privat', namn:'Privat match', fler:'tomt', steg:async s => { await oppnalistan(s); await s.klick('#s2'); await s.klick('[data-f=val-privat]'); await s.ga(600); }},
  {id:'privat-kod', namn:'Jag har en kod', fler:'tomt', steg:async s => { await oppnalistan(s); await s.klick('#s2'); await s.klick('[data-f=kod]'); await s.ga(300); }},
  {id:'fler-lista', namn:'Spela med andra: öppna spel i listan', fler:'oppna', steg:lista},
  {id:'fler-tom', namn:'Spela med andra: inga öppna spel', fler:'tomt', steg:lista},
  {id:'fler-skapa', namn:'Skapa ett spel', fler:'tomt', steg:async s => { await lista(s); await s.klick('[data-f="skapa"]'); await s.ga(400); }},
  {id:'fler-skapa-nere', namn:'Skapa ett spel, rullat längst ned', fler:'tomt', steg:async s => { await lista(s); await s.klick('[data-f="skapa"]'); await s.ga(400); await nederst(s); }},
  {id:'fler-rum', namn:'Väntrummet, eget spel', fler:'tomt', steg:async s => { await egetRum(s); await s.gor('gast', 2); await s.ga(600); }},
  {id:'fler-rum-ensam', namn:'Väntrummet, eget spel utan andra', fler:'tomt', steg:egetRum},
  {id:'fler-rum-gast', namn:'Väntrummet hos någon annan', fler:'oppna', steg:async s => { await lista(s); await s.klick('#fler .fSpel button', {n:1}); await s.vanta(() => document.querySelector('#fler[data-vy=rum]'), 'väntrummet'); await s.ga(400); }},
  {id:'fler-rum-nere', namn:'Väntrummet, rullat längst ned', fler:'tomt', steg:async s => { await egetRum(s); await s.gor('gast', 1); await nederst(s); }},
  {id:'fler-uppdaterat', namn:'Spelet har uppdaterats', fler:'gammal', steg:async s => { await lista(s); await s.klick('#fler .fSpel button'); await s.vanta(() => document.querySelector('#fler [data-f="nyladd"]'), 'beskedet'); await s.ga(300); }},
  {id:'fler-karta', namn:'Flerspel, ge order med klocka', fler:'order', steg:iparti},
  {id:'fler-forklara', namn:'Flerspel, förklaring av städerna med klockan framme', fler:'order', steg:async s => { await iparti(s); await forklara(s, '#app [data-fk=stad]'); }},
  {id:'fler-malad', namn:'Flerspel, den målade kartan', fler:'order', malad:true, sprak:['sv'], steg:async s => { await iparti(s); await malade(s); }},
  {id:'fler-furstar', namn:'Flerspel, furstarna', fler:'order', steg:async s => { await iparti(s); await verktyg(s, '#bFurst'); }},
  {id:'fler-vantar', namn:'Flerspel, väntan på andra', fler:'order', steg:async s => { await iparti(s); await klarmed(s); await natrad(s); }},
  {id:'fler-regler-andrade', namn:'Flerspel, reglerna har ändrats under partiet', fler:'order', steg:async s => { await iparti(s); await s.gor('hejda', 'uppdaterad'); await natrad(s); }},
  {id:'fler-omstart', namn:'Flerspel, servern startar om', fler:'order', steg:async s => { await iparti(s); await s.gor('omstart'); await natrad(s); }},
  {id:'fler-bruten', namn:'Flerspel, förbindelsen bröts', fler:'order', steg:async s => { await iparti(s); await s.gor('bruten'); await natrad(s); }},
  {id:'fler-bruten-hjalte', namn:'Flerspel, förbindelsen bröts med en vald hjälte', fler:'order', steg:async s => { await iparti(s); await hjalte(s); await s.gor('bruten'); await natrad(s); }},
  {id:'fler-omstart-strid', namn:'Flerspel, servern startar om under en strid', fler:'strid', steg:async s => { await flerstrid(s); await s.gor('omstart'); await natrad(s); }},
  {id:'fler-paus', namn:'Flerspel, partiet är pausat', fler:'tva', steg:async s => { await iparti(s); await s.gor('paus'); await natrad(s); }},
  {id:'fler-kista', namn:'Flerspel, kistfrågan med klocka', fler:'kista', synas:['#dlgTid'], steg:async s => { await iparti(s); await klarmed(s); await s.gor('andraklar'); await s.vanta(() => document.querySelector('#dlg:not([hidden]) [data-v=l], #dlg:not([hidden]) [data-v=folk]'), 'kistan'); await s.ga(400); }},
  {id:'fler-stridsval', namn:'Flerspel, val mellan flera strider med klocka', fler:'val', synas:['#dlgTid'], steg:async s => { await iparti(s); await klarmed(s); await s.gor('andraklar'); await s.vanta(() => document.querySelector('#dlg:not([hidden]) .stridsval'), 'valet'); await s.ga(400); }},
  {id:'fler-strid', namn:'Flerspel, egen strid med klocka', fler:'strid', steg:flerstrid},
  {id:'fler-strid-vantar', namn:'Flerspel, väntan på motståndaren i striden', fler:'strid', steg:async s => { await flerstrid(s); await s.klick('#bRound'); await natrad(s); }},
];
// ---- flerspel
// startskärmen har fått sitt svar från servern. Utan öppna spel visas ingen rad, men svarar servern inte står det där
async function oppnalistan(s) { await s.ga(1500); await s.vanta(() => !document.querySelector('[data-f="s-igen"]'), 'svaret från servern'); }
async function rike(s) { await oppnalistan(s); await s.klick('#s2'); await s.klick('[data-f=val-dator]'); await s.vanta(() => document.querySelector('#dlg:not([hidden]) .fac'), 'valet av rike'); await s.ga(300); }
async function malade(s) { await s.vanta(() => spel.MK && spel.MK.lage === 'pa', 'den målade kartan', 90000); await s.ga(1500); }
async function lista(s) { await s.klick('#s2'); await s.klick('[data-f=val-oppet]'); await s.vanta(() => document.querySelector('#fler [data-f="skapa"]'), 'listan'); await s.ga(400); }
async function nederst(s) { await s.js(() => { for (const e of [document.querySelector('#fler'), document.querySelector('#fler').firstElementChild, document.querySelector('#fIn')]) e.scrollTop = e.scrollHeight; }); await s.ga(300); }
async function egetRum(s) { await lista(s); await s.klick('[data-f="skapa"]'); await s.klick('[data-f="skapa-ja"]'); await s.vanta(() => document.querySelector('#fler[data-vy=rum]'), 'väntrummet'); await s.ga(400); }
async function iparti(s) { await s.vanta(() => document.querySelector('[data-f="s-fortsatt"]'), 'knappen Fortsätt ditt parti'); await s.klick('[data-f="s-fortsatt"]'); await s.vanta(() => !document.querySelector('#app').hidden && document.querySelector('#start').hidden, 'partiet', 60000); await s.ga(1500); }
async function natrad(s) { await s.vanta(() => { const e = document.querySelector('#nat'); return e && !e.hidden && e.textContent.trim(); }, 'raden om vad partiet väntar på'); await s.ga(600); }
async function flerstrid(s) { await iparti(s); await klarmed(s); await s.gor('andraklar'); await s.vanta(() => spel.F && !spel.F.busy, 'striden'); await s.ga(600); }
// äldre versioner visar bara slutskärmen när partiet tar slut, inte när ett avslutat parti laddas. Då öppnas den direkt
const slutet = async s => { await s.ga(1000); if (await s.js(() => { if (!spel.S.win || !window.Slutvy || document.querySelector('.slutvy')) return false; Slutvy.visa({S:spel.S, E:Engine.motorFor ? Engine.motorFor(spel.S) : Engine, tittare:0, nytt:() => {}}).catch(() => 0); return true; })) s.anm.push('Slutskärmen öppnades direkt, den här versionen visar den inte när ett avslutat parti laddas'); await s.vanta(() => { const d = document.querySelector('.slutvy'), n = d && d.querySelector('.sl-nytt'); return n && d.querySelector('.sl-vanta.klar') || !document.querySelector('#dlg').hidden; }, 'slutskärmen', 60000); await s.ga(300); };
