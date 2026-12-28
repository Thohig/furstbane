const E=require('./engine.js'),U=E.U;const u=E.FAC[+process.argv[2]].units;const mk=()=>u.map(t=>({t,n:Math.round(32/U[t].lead)||1}));
for(let k=0;k<3;k++){const s={rng:k*77+3};const b=E.autoBattle(s,E._setup(s,mk(),mk(),{ah:2,dh:2,fac:[3,3]}));console.log(b.round,b.done,b.st.filter(x=>x.n).map(x=>x.side+x.t+x.n+'/'+x.n0+'@'+x.pos).join(' '),b.obs)}
