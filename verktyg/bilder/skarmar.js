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
const flik = n => async s => { await s.klick('#s3'); if (n) await s.klick('.nyflik [role=tab]', {n}); };
// slutskärmen målar hela landet. På svenska görs det, på engelska visas spelets reservkarta, som går fort
const sv = (w, sprak) => sprak === 'sv';
const liten = w => w.w <= 1000;

module.exports = [
  // ---- start
  {id:'start', namn:'Startskärmen, första gången'},
  {id:'start-sparat', namn:'Startskärmen med ett sparat parti', lage:'mitt', fortsatt:false},
  {id:'rike', namn:'Val av rike', steg:async s => { await s.klick('#s2'); }},
  {id:'rike-nere', namn:'Val av rike, rullat längst ned', steg:async s => { await s.klick('#s2'); await s.js(() => { const d = document.querySelector('#dlg'); d.scrollTop = d.scrollHeight; }); }},
  {id:'ljud', namn:'Ljudpanelen från startskärmen', steg:s => s.klick('#start .ljk')},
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
  // ---- stad, köp, värvning, föremål
  {id:'stad', namn:'Stad med hjälte', lage:'stad', steg:s => tillstad(s, true)},
  {id:'stad-tom', namn:'Stad utan hjälte', lage:'stad', steg:s => tillstad(s, false)},
  {id:'kop', namn:'Efter köp i staden', lage:'stad', steg:async s => { await tillstad(s, true); await s.klick('#kSida [data-b][data-n="1"]:not(:disabled)'); await s.klick('#kSida [data-b]:not([data-n="1"]):not(:disabled)', {valfri:true}); }},
  {id:'stad-lamnad', namn:'Hjälten i staden, sedd från kartan', lage:'stad', steg:async s => { await tillstad(s, true); await s.klick('#svUt'); }},
  {id:'varva', namn:'Värva hjälte', lage:'varva', steg:async s => { await tillstad(s, true); await s.klick('#kH'); }},
  {id:'foremal', namn:'Två hjältar byter trupper och föremål', lage:'byt', steg:s => hjalte(s)},
  {id:'fynd', namn:'Nytt föremål med full packning', lage:'fynd'},
  // ---- uppdrag och fynd
  {id:'uppdrag-karavan', namn:'Uppdrag: karavanen', lage:'karavan', steg:async s => { await hjalte(s); if (!await s.finns('.uppv')) s.saknas('inget uppdrag i läget'); }},
  {id:'uppdrag-skurk', namn:'Uppdrag: skurkens erbjudande', lage:'skurk', steg:async s => { await hjalte(s); if (!await s.finns('.uppv')) s.saknas('inget uppdrag i läget'); }},
  {id:'kista', namn:'En kista: guld eller ledarskap', lage:'kista', steg:async s => { await klarmed(s); await s.vanta(() => !document.querySelector('#dlg').hidden || spel.F || spel.phase === 'plan', 'kistan'); if (!await s.finns('#dlg:not([hidden]) [data-v=l]')) s.saknas('läget ger ingen kista i den här versionen'); }},
  // ---- strid
  {id:'stridsval', namn:'Val mellan flera strider', lage:'flera', steg:async s => { await klarmed(s); await s.vanta(() => document.querySelector('#dlg:not([hidden]) .stridsval') || spel.F || spel.phase === 'plan', 'valet'); if (!await s.finns('#dlg:not([hidden]) .stridsval')) s.saknas('versionen har inget val av strid här'); }},
  {id:'strid', namn:'Strid, truppval', lage:'strid', steg:strid},
  {id:'strid-malad', namn:'Strid i kartans miljö', lage:'strid', malad:true, sprak:['sv'], bara:w => w.id === '1440x900' || w.id === '844x390', steg:strid},
  {id:'strid-mal', namn:'Strid, en trupp har fått ett mål', lage:'strid', steg:async s => { await strid(s); await s.tangent('ArrowRight'); await s.tangent('ArrowDown'); await s.ga(300); }},
  {id:'strid-prognos', namn:'Strid, prognos mot ett mål som nås', lage:'strid', steg:async s => { await strid(s); for (let k = 0; k < 3 && !await over(s); k++) await runda(s); if (await over(s)) s.saknas('striden tog slut för tidigt'); for (let a = 0; a < 6; a++) { for (let b = 0; b < 6; b++) { await s.tangent('ArrowDown'); if (await s.js(() => /\d/.test((document.querySelector('#bMal em') || {}).textContent || ''))) { await s.ga(300); return; } } await s.tangent('ArrowRight'); } s.saknas('ingen trupp når ett mål'); }},
  {id:'strid-tips', namn:'Strid med tips', lage:'strid', tips:true, steg:async s => { await strid(s); await s.ga(2500); }},
  {id:'magi', namn:'Hjältens panel med magi', lage:'strid', steg:async s => { await strid(s); await magi(s); }},
  {id:'magi-fiende', namn:'Fiendehjältens panel', lage:'strid', steg:async s => { await strid(s); const z = await s.js(() => 1 - spel.F.act.side); await s.klick(`#hjl [data-hj="${z}"]`); }},
  {id:'magi-mal', namn:'Magi, välj mål', lage:'strid', steg:async s => { await strid(s); await magi(s); await s.klick('#hjP [data-k]:not(:disabled)'); }},
  {id:'strid-sent', namn:'Sent i striden', lage:'strid', steg:async s => { await strid(s); for (let k = 0; k < 3 && !await over(s); k++) await runda(s); if (await over(s)) s.saknas('striden tog slut för tidigt'); }},
  {id:'strid-over', namn:'Striden är över', lage:'strid', steg:async s => { await strid(s); await tillsover(s); }},
  {id:'seger', namn:'Segerskärmen, vinst', lage:'strid', steg:async s => { await strid(s); await tillsover(s); if (!await s.js(() => !!window.Segervy)) s.saknas('versionen har ingen segerskärm'); await s.vanta(() => document.querySelector('.sv') || !spel.F, 'segerskärmen'); if (!await s.finns('.sv')) s.saknas('versionen har ingen segerskärm'); await s.ga(600); }},
  {id:'nederlag', namn:'Segerskärmen, förlust', lage:'nederlag', steg:async s => { await strid(s); await tillsover(s); if (!await s.js(() => !!window.Segervy)) s.saknas('versionen har ingen segerskärm'); await s.vanta(() => document.querySelector('.sv') || !spel.F, 'segerskärmen'); if (!await s.finns('.sv')) s.saknas('versionen har ingen segerskärm'); await s.ga(600); }},
  // ---- slutet
  {id:'vinst', namn:'Slutskärmen, vinst', lage:'vinst', webgl:sv, tung:true, steg:s => slutet(s)},
  {id:'forlust', namn:'Slutskärmen, förlust', lage:'forlust', webgl:sv, tung:true, steg:s => slutet(s)},
  {id:'tidslut', namn:'Slutskärmen, tiden är ute', lage:'tidslut', webgl:false, sprak:['sv'], steg:s => slutet(s)},
  {id:'slut-karta', namn:'Slutskärmen, Se kartan', lage:'vinst', webgl:false, sprak:['sv'], steg:async s => { await slutet(s); await s.klick('.sl-karta'); }},
];
// äldre versioner visar bara slutskärmen när partiet tar slut, inte när ett avslutat parti laddas. Då öppnas den direkt
const slutet = async s => { await s.ga(1000); if (await s.js(() => { if (!spel.S.win || !window.Slutvy || document.querySelector('.slutvy')) return false; Slutvy.visa({S:spel.S, E:Engine.motorFor ? Engine.motorFor(spel.S) : Engine, tittare:0, nytt:() => {}}).catch(() => 0); return true; })) s.anm.push('Slutskärmen öppnades direkt, den här versionen visar den inte när ett avslutat parti laddas'); await s.vanta(() => { const d = document.querySelector('.slutvy'), n = d && d.querySelector('.sl-nytt'); return n && d.querySelector('.sl-vanta.klar') || !document.querySelector('#dlg').hidden; }, 'slutskärmen', 60000); await s.ga(300); };
