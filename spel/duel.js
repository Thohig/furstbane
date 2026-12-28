const Sprak=require('./sprak.js');require('./texter-sv.js');Sprak.satt('sv');
const E=require('./engine.js'),U=E.U,all=Object.keys(U);
const mk=(ts,L)=>ts.map(t=>({t,n:Math.max(1,Math.round(L/ts.length/U[t].lead))}));
// varje trupp mot alla andra, 90 ledarskap
const row={};for(const a of all){let w=0,n=0,T=0;for(const b of all)if(a!==b)for(let k=0;k<12;k++){const s=E.newGame.__s||{rng:k*991+7};const A=mk([a],90),D=mk([b],90);const sw=k%2;const bt=E.autoBattle(s,E._setup(s,sw?D:A,sw?A:D,{}));n++;if(bt.done==='T')T++;else if((bt.done==='A')!==!!sw)w++}row[a]=[Math.round(100*w/n),Math.round(100*T/n)]}
console.log(Object.entries(row).map(([k,v])=>k+' '+v.join('/')).join('  '));
const F=E.FAC;for(let i=0;i<4;i++){let o=Sprak.t('rike.'+i).padEnd(12);for(let j=0;j<4;j++){let w=0,T=0;for(let k=0;k<200;k++){const s={rng:k*77+3},A=mk(F[i].units,160),D=mk(F[j].units,160),sw=k%2;const b=E.autoBattle(s,E._setup(s,sw?D:A,sw?A:D,{ah:2,dh:2,fac:sw?[j,i]:[i,j]}));if(b.done==='T')T++;else if((b.done==='A')!==!!sw)w++}o+=` ${w/2}/${T/2}`}console.log(o)}
