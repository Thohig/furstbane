// Slumpade giltiga och ogiltiga order på alla platser i två motorer. Jämför svar, undantag och hela läget (nyckelordning och undefined) efter varje steg, även med läget sparat mitt i turen eller striden och inläst i den andra motorn, åt båda håll.
//   node motor/prov/slumpprov.js <motor A> <motor B> <antal> <första frö> ['{"W":24,"H":16}' eller null] ['{"bitar":3}']   de två sista är KARTA och SKATT
//   LANGD=kort ger korta partier. FURSTAR=2, 3 eller 4 ger partier med platser i motorn för så många, annars ensamspelet. DATOR=gammal som i jamfor.js.
const [,,fa,fb,antal,fro0,k,sk]=process.argv;
if(k&&k!=='null')globalThis.KARTA=JSON.parse(k); if(sk&&sk!=='null')globalThis.SKATT=JSON.parse(sk);
const FURSTAR=+process.env.FURSTAR||0,LANGD=process.env.LANGD,motor=f=>{const M=require(require('path').resolve(f));const E=FURSTAR||LANGD?M.motorForAntal(FURSTAR||4,LANGD):M;return process.env.DATOR==='gammal'?require('./gammaldator.js')(E):E},ANT=FURSTAR||4;
const A=motor(fa),B=motor(fb); if(A===B)throw 1;
const nytt=(E,f,rike)=>FURSTAR?E.newGame(f,0,Array.from({length:FURSTAR},(_,p)=>({typ:p?'ai':'manniska',rike:(rike+p*(f%2?1:3))%4}))):E.newGame(f,rike);
const noga=v=>JSON.stringify(v,(k,x)=>x===undefined?'(u)':Object.is(x,-0)?'(-0)':typeof x==='number'&&!Number.isFinite(x)?String(x):x);
const innehall=require('./nytt.js'),a0=innehall(A),b0=innehall(B);if(Object.keys(a0).join()!==Object.keys(b0).join())throw new Error('nycklar i Engine');
for(const n in a0){const f=v=>typeof v=='function'?v.length:noga(v);if(f(a0[n])!==f(b0[n])&&innehall.PARAMETRAR[n]!==[A[n].length,B[n].length].join())console.log('Engine-fält skiljer:',n,typeof A[n]=='function'?['antal parametrar',A[n].length,B[n].length].join(' '):'')}
let seed=0;const R=()=>{seed=(seed+0x9E3779B9)|0;let x=Math.imul(seed^seed>>>16,0x21F0AAAD);x=Math.imul(x^x>>>15,0x735A2D97);return((x^x>>>15)>>>0)/4294967296},I=n=>Math.floor(R()*n),ur=a=>a[I(a.length)],P=p=>R()<p;
const st={};const rakna=k=>st[k]=(st[k]||0)+1;
let SA,SB,BA,BB,jmf=0,turer=0,info='';
const lika=(x,y,vad)=>{jmf++;const a=noga(x)??'',b=noga(y)??'';if(a!==b){let i=0;while(a[i]===b[i])i++;console.log('OLIKA',info,vad,'\n A',a.slice(Math.max(0,i-120),i+120),'\n B',b.slice(Math.max(0,i-120),i+120));process.exit(1)}};
// kör samma sak i båda, jämför svar, kast och läge
const kor=(vad,f,full=true)=>{const r=[];for(const [E,s,bt] of [[A,SA,BA],[B,SB,BB]]){try{r.push({v:f(E,s,bt)})}catch(e){r.push({kast:e.constructor.name})}}
 rakna(vad+(r[0].kast?' KAST':r[0].v===false||r[0].v===null?' nej':''));lika(r[0],r[1],vad+' svar');if(full){lika(SA,SB,vad+' läge');if(BA)lika(BA,BB,vad+' strid')}return r[0]};
const om=v=>JSON.parse(JSON.stringify(v));
const TR=[...Object.keys(A.U),'finnsej','toString'],FM=[...Object.keys(A.FOREMAL),'finnsej','toString'],N=A.N;
const kop={};
// ställer en hjälte intill rutan i, i båda motorerna, så att köpen prövas ofta. Får också guld ibland
const stall=(a,i)=>{const E=A,h=E.hero(SA,a.hero);if(!h||h.upp||P(.3))return;const o=E.NB[i].filter(j=>E.cost(SA,j)&&!E.at(SA,j).length);if(!o.length)return;const j=ur(o),id=a.id,g=P(.6)?I(900):0;for(const s of [SA,SB]){const x=s.armies.find(y=>y.id===id);x.i=j;x.path=[];delete x.val;s.players[x.owner].gold+=g}};
const antalord=m=>ur([m,m,m,1,m+1,0,-1,2.5,NaN,undefined,'1',Infinity]);
function order(p){const E=A,s=SA,arm=s.armies,hj=E.heroes(s,p);
 for(let n=2+I(9);n--;){const a=P(.85)&&hj.length?ur(hj):ur(arm);if(!a||!A.NB[a.i])continue;const id=a.id,get=(s,i=id)=>s.armies.find(x=>x.id===i);
  switch(I(27)){
  /* föremål, klasser och uppdrag */
  case 13:{const b=E.partner(s,a)||ur(arm),h=E.hero(s,a.hero),bid=P(.9)?b.id:null;const f=h&&h.fm.length&&P(.9)?ur(h.fm):ur(FM);kor('geForemal',(E,s)=>E.geForemal(s,get(s),bid&&get(s,bid),f));break}
  case 14:{const q=P(.8)?p:I(ANT),x=E.fyndFor(s,q)[0]||ur(s.fynd);const h=x?x.h:7,f=x&&x.val&&P(.8)?ur(x.val):ur(FM);kor('valjFynd',(E,s)=>[E.fyndFor(s,q),E.valjFynd(s,p,h,f)]);break}
  case 15:case 16:{const k=E.uppdragVal(s,a),v=k.length&&P(.85)?ur(k).val:ur(['skydda','plundra','trupper',null,undefined,'finnsej']);kor(k.length?'valjUppdrag':'valjUppdrag utan val',(E,s)=>[E.uppdragVal(s,get(s)),E.valjUppdrag(s,get(s),v),E.mpFor(s,get(s)),E.mpFor(s,get(s),1)]);break}
  case 17:{if(E.eskort(s,a)&&P(.8))break;kor('lamnaUppdrag',(E,s)=>E.lamnaUppdrag(s,get(s)));break}
  case 18:{const u=E.uppdragFor(s,p);if(!u.length)break;const x=ur(u),to=x.typ==='skurk'?ur(E.NB[x.i]):x.eget?ur(E.NB[x.mal]):x.i;kor('mot uppdrag',(E,s)=>{const v=E.findPath(s,p,get(s).i,to);return [v&&E.turerFor(s,get(s),v),E.march(s,get(s),v)]});break}
  case 19:{kor('läsning, nytt',(E,s)=>[E.uppdragFor(s,p),E.varvbara(s,p),E.eskort(s,get(s)),s.players.flatMap(q=>q.heroes).map(h=>[E.foremalAv(s,p,h),E.synligBonus(s,p,h),E.bonus(h)])],false);break}
  /* köpen: stärk vakten, köpmannen, legoknektar */
  case 20:{const mina=s.cities.filter(c=>c.owner===p),i=mina.length&&P(.85)?ur(mina).i:ur([...s.cities.map(c=>c.i),-1,null,'3']),c=E.cityAt(s,i),t=c&&P(.85)?ur(c.can):ur(TR);const m=c&&E.U[t]?E.forstarkMax(s,p,i,t):0,q=P(.7)&&m?1+I(m):antalord(m);kor('forstark',(E,s)=>[E.vaktFor(s,p,i),c&&E.vaktTak(E.cityAt(s,i)),E.forstarkMax(s,p,i,t),E.forstarkHinder(s,p,i,t,q),E.forstark(s,p,i,t,q)]);rakna('forstark '+(kop.f=SA.players[p].vakt&&SA.players[p].vakt[0]===SA.turn?'gick':'nej'));break}
  case 21:case 22:{const k=s.kop;if(!k)break;stall(a,k.i);const f=P(.9)?ur(k.varor):ur(FM);kor('kopa',(E,s)=>[E.kopmanFor(s,p),E.kopHinder(s,get(s),f),E.kopa(s,get(s),f)]);if(get(SA).kop)rakna('vara beställd');break}
  case 23:{const k=s.armies.filter(x=>x.kop&&x.owner===p),y=k.length&&P(.8)?ur(k).id:id;if(P(.5))break;const f=!!get(SA,y).kop;kor('kopAngra',(E,s)=>E.kopAngra(s,get(s,y)));if(f)rakna('vara ångrad');break}
  case 24:case 25:case 26:{const L=E.legoStader(s,p).filter(x=>!x.egen);if(L.length&&P(.7))stall(a,ur(L).i);const x=E.legoFor(s,a)[0],i=x&&P(.9)?x.i:ur([...s.cities.map(c=>c.i),-1,null]),q=x&&x.max&&P(.7)?1+I(x.max):antalord(x?x.max:1),g=s.players[p].gold;kor('hyra',(E,s)=>[E.legoStader(s,p),E.legoFor(s,get(s)),E.hyrHinder(s,get(s),i,q),E.hyra(s,get(s),i,q)]);if(SA.players[p].gold<g)rakna('hyrt');break}
  case 0:case 1:case 2:{const c=E.cityAt(s,a.i),t=c&&P(.9)?ur(c.can):ur(TR);let m=0;try{m=E.buyMax(s,a,t)}catch{}kor('buyMax',(E,s)=>E.buyMax(s,get(s),t),false);const q=antalord(m);kor('buy',(E,s)=>E.buy(s,get(s),t,q));break}
  case 3:{const pt=E.partner(s,a),b=pt&&P(.9)?pt:P(.1)?null:ur(arm);const u=ur(a.units);const t=u&&P(.95)?u.t:ur(TR);const m=u?u.n:1,q=antalord(1+I(m)),bid=b&&b.id;kor('give',(E,s)=>E.give(s,get(s),bid?get(s,bid):null,t,q));break}
  case 4:{const own=s.cities.filter(c=>c.owner===p),i=own.length&&P(.8)?ur(own).i:I(N);if(P(.15))kor('guld',(E,s)=>{s.players[p].gold+=700});const nn=P(.6)&&s.players[p].heroes.length<5?ur(E.varvbara(s,p)).namn:ur([undefined,undefined,'','Ingen',s.players[p].heroes[0].name]);kor('hire',(E,s)=>E.hire(s,p,i,nn));break}
  case 5:{const h=ur(s.players.flatMap(q=>q.heroes));const id=P(.9)?(ur(s.players[p].heroes.filter(h=>h.by!=null))||h).id:999999;kor('payRansom',(E,s)=>E.payRansom(s,p,id));break}
  case 6:case 7:case 8:case 9:{let to=P(.4)?ur(s.cities).i:P(.3)?ur(s.armies).i:P(.4)&&s.sites.length?ur(s.sites).i:I(N);kor('findPath',(E,s)=>E.findPath(s,p,get(s).i,to),false);kor('march',(E,s)=>{const v=E.findPath(s,p,get(s).i,to);return [v&&E.turnsFor(s,v,p),v&&E.turnsFor(s,v),E.march(s,get(s),v)]});break}
  case 10:{const v=ur([[],null,undefined,[I(N)],[I(N),I(N),I(N)],E.NB[a.i].slice(0,2),[ur(E.NB[a.i])],[ur(E.NB[a.i])]]);kor('march ogiltig',(E,s)=>E.march(s,get(s),v));break}
  case 11:{const f=P(.02);kor('grävning',(E,s)=>{const a=get(s);a.dig=true;a.path=[];if(f){s.players[p].pieces=[3,1,0,2,7,6,5,4].slice(0,8);}return E.candidates(s,p)});if(process.env.RELIK&&f&&P(.3))kor('grävning på reliken',(E,s)=>{get(s).i=s.relic});break}
  case 12:{const d=ur(arm),did=d.id,k=P(.5);kor('läsning',(E,s)=>[E.vis(s,p),E.blocks(s,p),E.costs(s,a.i,null),E.costs(s,a.i,E.blocks(s,p),p),E.score(s,p),E.income(s,p),E.goal(s),E.hireCost(s,p),E.partner(s,get(s)),E.garrison(s,p,a.i),E.siteAt(s,a.i),E.at(s,a.i),k&&get(s)&&get(s,did)?E.estimate(get(s).units,I0,get(s,did).units,I1,k,I0?[0,2]:undefined,I1?[{nar:.1,mana:1},{varn:.04}]:undefined):0],false);break}
  }}}
let I0=1,I1=0;
function stridsorder(b,z){const E=A;if(P(.08))return {};const ai=E.aiBattle(b,z),o={};const alla=b.st;
 for(const x of alla){const k=I(10);if(k<3){if(ai[x.id])o[x.id]=ai[x.id]}else if(k<5)o[x.id]={target:ur(alla).id};else if(k<7){const r=Object.keys(E.reach(b,x)).map(Number);o[x.id]={to:P(.8)?ur(r):I(35)}}else if(k<8)o[x.id]={to:x.pos};else if(k<9)o[x.id]=ur([{target:99},{to:ur([-3,40,null])},{},{target:ur(alla).id,to:I(35)}])}
 if(P(.7)){const kan=b.fac[z]>=0?E.spellsOf(b.fac[z]):[];const s=kan.length&&P(.9)?ur(kan):ur([...Object.keys(E.SPELL),'finnsej']);o.spell=P(.1)?null:{s,t:ur([ur(alla).id,ur(alla).id,ur(alla).id,null,undefined,99])}}else if(ai.spell)o.spell=ai.spell;return o}
const t0=Date.now();
for(let g=0;g<+antal;g++){const f=+fro0+g*104729,rike=ur([0,1,2,3]);seed=f*7+1;const typ=g%3; // 0 alla slumpar, 1 två slumpar, 2 en slumpar
 info=`frö ${f} `;SA=SB=BA=BB=null;const r=kor('newGame',(E)=>nytt(E,f,rike),false);if(r.kast){rakna('parti gick inte att skapa');continue}
 SA=nytt(A,f,rike);SB=nytt(B,f,rike);const egna=typ==0?[0,1,2,3]:typ==1?[I(ANT),I(ANT)]:[I(ANT)];
 for(let v=0;!SA.win&&v<60;v++){info=`frö ${f} tur ${SA.turn}`;I0=I(4);I1=I(4);turer++;
  for(let p=0;p<ANT;p++){if(!egna.includes(p)||P(.35))kor('aiPlan',(E,s)=>E.aiPlan(s,p));if(egna.includes(p))order(p);if(P(.25)){[SA,SB]=[om(SB),om(SA)];rakna('omladdat i order');lika(SA,SB,'omladdat')}}
  let ms=[];for(const [E,s] of [[A,SA],[B,SB]]){try{ms.push(E.resolveMoves(s))}catch(e){ms.push({kast:e.constructor.name})}}
  lika(ms[0],ms[1],'resolveMoves');lika(SA,SB,'efter resolveMoves');if(ms[0].kast){rakna('resolveMoves KAST');break}
  let ba=ms[0].battles,bb=ms[1].battles;if(P(.3)){[SA,SB]=[om(SB),om(SA)];[ba,bb]=[om(bb),om(ba)];rakna('omladdat före strid')}
  let brutet=false;
  while(ba.some(b=>!b.closed)&&!brutet){const i=ur(ba.map((b,i)=>i).filter(i=>!ba[i].closed));
   if(!ba[i].done){if(P(.1)){[ba,bb]=[om(bb),om(ba)];[SA,SB]=[om(SB),om(SA)];rakna('omladdat i strid')}
    BA=ba[i];BB=bb[i];const o=[0,1].map(z=>{const w=z?BA.dp:BA.ao;return egna.includes(w)&&P(.85)?stridsorder(BA,z):null});
    kor('aiBattle/reach',(E,s,b)=>[E.aiBattle(b,0),E.aiBattle(b,1),b.st.map(x=>E.reach(b,x)),E.alive(b),E.alive(b,1)],false);
    if(kor('battleRound',(E,s,b)=>E.battleRound(s,b,o[0]||E.aiBattle(b,0),o[1]||E.aiBattle(b,1))).kast)brutet=true}
   else{BA=ba[i];BB=bb[i];rakna('strid slut '+BA.done+(BA.broke!=null?' moral':''));if(kor('finishBattle',(E,s,b)=>E.finishBattle(s,b)).kast)brutet=true;else if(P(.2))kor('finishBattle igen',(E,s,b)=>E.finishBattle(s,b))}
   BA=BB=null}
  if(brutet)break;
  if(FURSTAR&&P(.5))kor('svara',(E,s)=>s.players.map((_,p)=>E.fragor(s,p).map(q=>E.svara(s,p,q.h,'folk'))));
  const kv=P(.5);kor('kistor',(E,s)=>{for(const a of s.ask||[]){const h=E.hero(s,a.h);if(kv&&h)h.bonus+=a.lead;else s.players[0].gold+=a.gold}s.ask=null});
  if(P(.2)){[SA,SB]=[om(SB),om(SA)]}
  if(kor('harvest',(E,s)=>E.harvest(s)).kast)break;
  for(const l of SA.log)rakna('h '+l.k);if(P(.8)){SA.log=[];SB.log=[]}}
 if(SA.win)rakna('vinst '+SA.win.how)}
console.log(`LIKA ${antal} partier${LANGD?' '+LANGD:''}${FURSTAR?', '+FURSTAR+' furstar':''}, ${turer} turer, ${jmf} jämförelser, W${A.W} H${A.H}, ${((Date.now()-t0)/1000).toFixed(0)} s`,process.env.TYST?'':JSON.stringify(st));
