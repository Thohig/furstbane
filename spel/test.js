const E=require('./engine.js');let GD=0,BR=0,HC=0,how={},won=[0,0,0,0],T=[],bat=0,first=[],ends={A:0,D:0,T:0},pcs=[],rd=0;const n=+process.argv[2]||60;
for(let k=0;k<n;k++){const s=E.newGame(1000+k*77,k%4);if(s.cities.length<20)console.log('few',s.cities.length);let f=0;
 while(!s.win){for(let p=0;p<4;p++)E.aiPlan(s,p);const m=E.resolveMoves(s);for(const b of m.battles){E.autoBattle(s,b);E.finishBattle(s,b);bat++;if(b.broke!=null)BR++;ends[b.done]++;rd+=b.round;if(!f&&b.dp>=0&&b.ao>=0)f=s.turn}s.ask=null;E.harvest(s);s.log=[];
  for(const a of s.armies)if(!E.cost(s,a.i)||a.units.some(u=>!(u.n>0))||(a.owner>=0&&!a.hero&&!E.cityAt(s,a.i)))throw 'bad'}
 GD+=s.players.reduce((a,q)=>a+q.gold,0)/4;HC+=s.players.reduce((a,q)=>a+q.heroes.length,0);how[s.win.how]=(how[s.win.how]||0)+1;won[s.players[s.win.p].fac]++;T.push(s.turn);first.push(f);pcs.push(Math.max(...s.players.map(q=>q.pieces.length)))}
const av=a=>a.reduce((x,y)=>x+y,0)/a.length;console.log("gold",GD/n,"broke",BR/bat,"hj",HC/n/4,how,won,'turns',av(T),'contact',av(first),'battles/turn',bat/n/av(T),ends,'rounds',rd/bat,'pieces',av(pcs));
// kartan och reglerna: rätt mått, allt går att nå, ödemarken vaktas, gravhögar kommer i tid, sparat parti går att fortsätta och samma frö ger samma parti
{const fel=[],ok=(v,t)=>{if(!v&&!fel.includes(t))fel.push(t)};
for(let k=0;k<n;k++){const s=E.newGame(500+k*31,k%4),D=E.CAPS.map(c=>E.costs(s,c,null,-1).D),d=i=>Math.min(...E.CAPS.map(c=>E.dist(c,i))),L=i=>s.armies.filter(a=>a.i===i&&a.owner<0).reduce((x,a)=>x+E.lead(a.units),0);
 ok(s.v===E.VER&&s.map.length===E.W*E.H,'mått');for(const x of[...s.cities,...s.sites,{i:s.relic}])ok(D.every(q=>q[x.i]<1e9),'onåbar plats');
 for(const c of s.cities)if(c.owner<0)ok(d(c.i)>=E.DJUP?L(c.i)>E.REGEL.vakt*.6:L(c.i)<=56,'fel vakt');ok(s.sites.every(x=>x.deep===d(x.i)>=E.DJUP),'fel djup')}
// freden: bara en beordrad attack på en furste som håller freden bryter den
const lage=(f)=>{const s=E.newGame(5,0),a=E.heroes(s,0)[0],b=E.heroes(s,1)[0],led=i=>E.cost(s,i)&&!E.at(s,i).length&&!E.cityAt(s,i)&&!E.siteAt(s,i),g=s.map.findIndex((_,i)=>led(i)&&E.NB[i].some(led)),n=E.NB[g].find(led);a.i=g;b.i=n;f(s,a,b,n,g);return s};
{let m;let s=lage((s,a,b,n)=>{E.march(s,a,[n]);m=E.resolveMoves(s)});ok(m.battles.length===1&&s.brott.join()==='1,0,0,0','beordrat anfall bryter inte freden');
 s=lage((s,a,b,n)=>{s.brott[1]=1;E.march(s,a,[n]);m=E.resolveMoves(s)});ok(m.battles.length===1&&s.brott.join()==='0,1,0,0','svar på fredsbrott');
 s=lage((s,a,b,n,g)=>{b.i=E.CAPS[1];E.march(s,a,[n]);b.i=n;m=E.resolveMoves(s);ok(a.i===g,'krock: hjälten stannade inte')});ok(!m.battles.length&&!s.brott.some(Boolean),'krock under freden');
 s=lage((s,a,b,n)=>{s.turn=E.FRED+1;E.march(s,a,[n]);a.mot=-1;m=E.resolveMoves(s)});ok(m.battles.length===1,'krock efter freden');
 s=E.newGame(5,0);const a=E.heroes(s,0)[0],c=s.cities[1],n=E.NB[c.i].find(i=>E.cost(s,i));s.armies=s.armies.filter(x=>x.i!==c.i);a.i=n;E.march(s,a,[c.i]);E.resolveMoves(s);ok(c.owner===0&&s.brott[0]===1,'obevakad stad under freden');
 ok(s.seen.every(q=>s.cities.every(c=>q[c.i])),'okänd stad')}
const kor=(x,spara)=>{let s=x;while(!s.win){if(spara)s=JSON.parse(JSON.stringify(s));for(let p=0;p<4;p++)E.aiPlan(s,p);for(const b of E.resolveMoves(s).battles){E.autoBattle(s,b);E.finishBattle(s,b)}s.ask=null;E.harvest(s);s.log=[];if(!s.win)ok(s.sites.some(x=>x.grav)===s.turn>=E.REGEL.gravFran,'gravhög i fel tur')}return JSON.stringify(s)};
for(let k=0;k<Math.min(n,6);k++)ok(kor(E.newGame(9+k,k%4))===kor(E.newGame(9+k,k%4),1),'olika parti av samma frö');console.log('regler',fel.length?'FEL: '+fel.join(', '):'ok')}
