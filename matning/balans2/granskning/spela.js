'use strict';
// node spela.js <variant> <langd> <startfrö> <från> <till> <utfil>
const fs=require('fs');const [,,variant,langd,F0,A,B,ut]=process.argv;
const R=require('path').join(__dirname,'../../ts/bygge/engine.js'),W=process.env.EFTER; // EFTER: den byggda motorn med forslag.patch inlagd
const M=require(variant==='forslag'?W:R);
const EX={mal10:{regler:{mal:1}},ruin2:{ruin:2},enkel:{ruin:2,regler:{mal:1}}}[variant];
const PAR=[];for(let a=0;a<4;a++)for(let b=0;b<4;b++)if(a!==b)PAR.push([a,b]);
const MAL={fore:9,ruin2:9}[variant]||10,SIST=langd==='kort'?18:22,GRAV=langd==='kort'?6:8;
const rader=[];
for(let k=+A;k<+B;k++){
  const par=PAR[k%12],pl=par.map(rike=>({typ:'ai',rike}));let s,E;
  if(EX){const b=M.motorForAntal(2,langd).KARTA;E=M.skapaMotor({...b,...EX,regler:{...b.regler,...EX.regler}});s=E.newGame(+F0+k,0,pl);}
  else{s=M.newGame(+F0+k,0,pl,null,langd);E=M.motorFor(s);}
  let forst=0,nio=[0,0],tur=0,fel='',ledde=null;
  const ruin=s.sites.filter(x=>x.kind==='ruin'),dj=ruin.filter(x=>x.deep).length;
  while(!s.win){
    tur++;if(s.turn!==tur)fel+='tur;';
    E.aiPlan(s,0);E.aiPlan(s,1);
    for(const b of E.resolveMoves(s).battles){if(b.ao>=0&&b.dp>=0&&!forst)forst=tur;E.autoBattle(s,b);E.finishBattle(s,b);}
    const grav=[0,1].filter(p=>s.armies.some(a=>a.owner===p&&a.hero&&a.dig&&a.i===s.relic));
    E.harvest(s);s.log=[];
    const c=[0,1].map(p=>s.cities.filter(x=>x.owner===p).length);
    // egen vinnare
    let v=null;const g=grav.filter(p=>s.players[p].pieces.length>=GRAV);
    if(g.length)v=[g[0],'relic'];
    else if(c[0]>=MAL||c[1]>=MAL)v=[c[0]>=MAL?0:1,'cities'];
    else if(tur>=SIST){const L=p=>s.armies.filter(a=>a.owner===p).reduce((n,a)=>n+a.units.reduce((m,u)=>m+E.U[u.t].lead*u.n,0),0);
      const K=[0,1].map(p=>[c[p]+s.players[p].pieces.length,c[p],L(p),s.players[p].gold]);let d=0;for(let j=0;j<4&&!d;j++)d=K[0][j]-K[1][j];v=[d>0?0:d<0?1:s.win?s.win.p:-1,'time'];if(!d)fel+='lott;';}
    if(!!v!==!!s.win||v&&(v[0]!==s.win.p||v[1]!==s.win.how))fel+=`vinnare ${JSON.stringify(v)} mot ${JSON.stringify(s.win)};`;
    [0,1].forEach(p=>{if(c[p]===9&&!nio[p])nio[p]=tur;});
    if(tur===11)ledde=c[0]+s.players[0].pieces.length*0,ledde=[c[0],c[1],s.players[0].pieces.length,s.players[1].pieces.length];
    if(tur>40)throw 1;
  }
  rader.push([+F0+k,par[0],par[1],s.win.p,s.win.how,tur,forst,s.cities[0].i%E.W<12?0:1,nio[0],nio[1],dj,ruin.length,s.cities.length,s.sites.length,ledde,fel]);
}
fs.writeFileSync(ut,JSON.stringify(rader));
