// Hjältens egen karta i Den tomma tronen, efter den godkända skissen: pergament och tusch. Ritar bara det som servern har skickat. Trakternas namn kommer utifrån, så att de står på rätt språk.
const BRED = 1600, HOG = 1000, INK = '#3a2416', ROD = '#8f2a1c';
let pergament = null;
function slump(fr) { return () => (fr = (fr * 16807) % 2147483647) / 2147483647; }
function papper() {
  if (pergament) return pergament; const c = document.createElement('canvas'); c.width = BRED; c.height = HOG; const g = c.getContext('2d'), R = slump(7);
 const p=g.createLinearGradient(0,0,1600,1000);p.addColorStop(0,'#dcc598');p.addColorStop(.5,'#e6d3aa');p.addColorStop(1,'#cfb483');g.fillStyle=p;g.fillRect(0,0,1600,1000);
 for(let k=0;k<2600;k++){g.fillStyle=`rgba(${R()<.5?'110,76,40':'255,240,205'},${R()*.05})`;g.beginPath();g.ellipse(R()*1600,R()*1000,3+R()*50,2+R()*14,R()*3,0,7);g.fill()}
 const v=g.createRadialGradient(800,500,420,800,500,1000);v.addColorStop(0,'#0000');v.addColorStop(1,'#4a2a12aa');g.fillStyle=v;g.fillRect(0,0,1600,1000);
 for(const x of[533,1066]){g.fillStyle='#7a562e22';g.fillRect(x-2,0,3,1000);g.fillStyle='#fff3d633';g.fillRect(x+1,0,2,1000)}g.fillStyle='#7a562e22';g.fillRect(0,499,1600,3);

  return pergament = c;
}
/** D: {W, H, map, road, seen, ruta, trakter, stader, platser, upp, arme}. Ger kartan som en egen canvas, och mitt(i) för klicken */
export function ritaKarta(D, NAMN) {
  const c = document.createElement('canvas'); c.width = BRED; c.height = HOG; const g = c.getContext('2d'), {W, H, map, road, seen, ruta} = D, K = (BRED - 170) / ((W + .5) * Math.sqrt(3)), DX = K * Math.sqrt(3), DY = K * 1.5, OX = 85, OY = (HOG - H * DY) / 2 + 4;
  // varje ruta har sin egen slump, så att det som redan är ritat ser likadant ut nästa dag
  let fr = slump(1); const R = () => fr(), sa = i => { fr = slump(i * 7919 + 11); R(); R(); }, mitt = i => [OX + (i % W + .5 + ((i / W | 0) & 1) * .5) * DX, OY + (i / W | 0) * DY + K];
  const nb = i => { const x = i % W, y = i / W | 0, o = y & 1; return [[x - 1, y], [x + 1, y], [x - 1 + o, y - 1], [x + o, y - 1], [x - 1 + o, y + 1], [x + o, y + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H).map(([a, b]) => b * W + a); };
  g.drawImage(papper(), 0, 0);
 const t=document.createElement('canvas');t.width=1600;t.height=1000;const h=t.getContext('2d');const ton={w:'#7d9a94',m:'#a8895f',h:'#bf9f67',f:'#98a06a',g:'#d9bd80'};
 for(let i=0;i<map.length;i++)if(seen[i]){const[x,y]=mitt(i);h.fillStyle=ton[map[i]];h.beginPath();h.arc(x,y,K*1.25,0,7);h.fill()}g.save();g.globalAlpha=.5;const l=document.createElement('canvas');l.width=200;l.height=125;const m=l.getContext('2d');m.imageSmoothingQuality='high';const halv=document.createElement('canvas');halv.width=800;halv.height=500;const hh=halv.getContext('2d');hh.drawImage(t,0,0,800,500);hh.globalCompositeOperation='copy';hh.drawImage(halv,0,0,800,500,0,0,400,250);m.drawImage(halv,0,0,400,250,0,0,200,125);g.imageSmoothingQuality='high';g.globalCompositeOperation='multiply';g.drawImage(l,0,0,1600,1000);g.restore();
 g.lineCap=g.lineJoin='round';const linje=(l,b,f)=>{g.strokeStyle=f||INK;g.lineWidth=b;g.beginPath();l.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
 // kusten: linje mellan sedd mark och sett vatten, och två svagare innanför i vattnet
 for(let i=0;i<map.length;i++)if(seen[i]&&map[i]==='w')for(const j of nb(i))if(seen[j]&&map[j]!=='w'){const a=mitt(i),b=mitt(j),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),ux=-dy/L,uy=dx/L;for(const[s,w,f]of[[0,2.1,INK],[-.28,.9,INK+'88'],[-.52,.7,INK+'4a']]){const q=K*.5,sk=(X,Y)=>{const a=Math.round(X/3),b=Math.round(Y/3),n=Math.sin(a*12.9+b*78.2)*43758.5,m=Math.sin(a*39.3+b*11.1)*24634.6;return[X+((n%1+1)%1-.5)*K*.55,Y+((m%1+1)%1-.5)*K*.55]},A=sk(mx-ux*q,my-uy*q),B=sk(mx+ux*q,my+uy*q),o=[dx*s,dy*s];g.strokeStyle=f;g.lineWidth=w;g.beginPath();g.moveTo(A[0]+o[0],A[1]+o[1]);g.quadraticCurveTo(mx+o[0]-dx*.12,my+o[1]-dy*.12,B[0]+o[0],B[1]+o[1]);g.stroke()}}
 for(let i=0;i<map.length;i++)if(seen[i]&&map[i]==='w'&&nb(i).every(j=>map[j]==='w')&&(sa(i),R()<.3)){const[x,y]=mitt(i);linje([[x-6,y],[x-3,y-2],[x,y],[x+3,y-2],[x+6,y]],.8,INK+'77')}
 // vägarna streckas
 g.setLineDash([5,4]);for(let i=0;i<map.length;i++)if(seen[i]&&road[i])for(const j of nb(i))if(j>i&&seen[j]&&road[j])linje([mitt(i),mitt(j)],1.5,'#6b4020');g.setLineDash([]);
 const upptagen=new Set([...D.stader.map(s=>s.i),...D.platser.map(s=>s.i)]);
 for(let i=0;i<map.length;i++)if(seen[i]&&!upptagen.has(i)){sa(i);const[x,y]=mitt(i),r=()=>R()-.5;
  if(map[i]==='m'){const s=K*(1.05+R()*.35),X=x+r()*3,Y=y+K*.6;g.fillStyle='#e0cb9e';g.beginPath();g.moveTo(X-s*.85,Y);g.lineTo(X-s*.05,Y-s*1.5);g.lineTo(X+s*.85,Y);g.fill();linje([[X-s*.85,Y],[X-s*.4,Y-s*.8],[X-s*.05,Y-s*1.5],[X+s*.35,Y-s*.75],[X+s*.85,Y]],1.6);for(let k=0;k<4;k++)linje([[X+s*(.05+k*.13),Y-s*(1.2-k*.3)],[X+s*(.0+k*.17),Y-s*(.75-k*.24)]],.9,INK+'bb')}
  else if(map[i]==='h')linje([[x-K*.7,y+K*.35],[x-K*.3,y-K*.15],[x+K*.1,y-K*.2],[x+K*.55,y+K*.3]],1.1,INK+'bb');
  else if(map[i]==='f'&&!road[i])for(let k=0;k<2;k++){const X=x+(k?.42:-.42)*K+r()*3,Y=y+(k?.25:-.15)*K+r()*3,s=K*.42;linje([[X,Y+s*1.3],[X,Y+s*.4]],1.1);g.fillStyle='#b7b27a';g.beginPath();g.arc(X,Y,s,0,7);g.fill();g.strokeStyle=INK;g.lineWidth=1.1;g.stroke();linje([[X+s*.2,Y+s*.5],[X+s*.6,Y+s*.1]],.8,INK+'99')}}
 const text=(s,x,y,f,b=4,farg=INK)=>{g.font=f;g.textAlign='center';g.strokeStyle='#e6d3aadd';g.lineWidth=b;g.strokeText(s,x,y);g.fillStyle=farg;g.fillText(s,x,y)};
 const torn=(x,y,w,h2)=>{g.fillStyle='#ead8b0';g.fillRect(x-w/2,y-h2,w,h2);g.strokeStyle=INK;g.lineWidth=1.7;g.strokeRect(x-w/2,y-h2,w,h2);g.fillStyle=ROD;g.beginPath();g.moveTo(x-w*.7,y-h2);g.lineTo(x,y-h2-w*1.1);g.lineTo(x+w*.7,y-h2);g.closePath();g.fill();g.stroke()};
 for(const q of D.platser)if(seen[q.i]&&!(q.slag==='kista'&&q.done)){const[x,y]=mitt(q.i);if(q.done){linje([[x-5,y-5],[x+5,y+5]],2,INK+'99');linje([[x+5,y-5],[x-5,y+5]],2,INK+'99')}else if(q.slag==='unik'){g.fillStyle=ROD;g.beginPath();for(let k=0;k<8;k++){const r=k&1?4:10,a=k*Math.PI/4;g.lineTo(x+Math.sin(a)*r,y-Math.cos(a)*r)}g.closePath();g.fill();g.strokeStyle=INK;g.lineWidth=1.2;g.stroke()}else{g.fillStyle='#ead8b0';g.beginPath();g.arc(x,y,5,0,7);g.fill();g.strokeStyle=INK;g.lineWidth=1.8;g.stroke()}}
 for(const s of D.stader)if(seen[s.i]){const[x,y]=mitt(s.i);if(s.b){torn(x-9,y+6,8,12);torn(x+9,y+6,8,12);torn(x,y+7,10,s.cap?24:17);text(s.n,x,y+25,'600 22px "Grenze Gotisch"')}else{g.fillStyle='#ead8b0';g.fillRect(x-7,y-4,14,10);g.strokeStyle=INK;g.lineWidth=1.5;g.strokeRect(x-7,y-4,14,10);linje([[x-9,y-4],[x,y-12],[x+9,y-4]],1.5);text('?',x,y+21,'700 17px "Alegreya Sans"')}}
 D.trakter.forEach((n,k)=>{const l=[];let a=0;for(let i=0;i<map.length;i++)if(ruta[i]===k){a++;if(seen[i])l.push(mitt(i))}if(l.length<90||!NAMN[n])return;g.font='600 38px "Grenze Gotisch"';g.letterSpacing='5px';const w=g.measureText(NAMN[n]).width/2;let bast=null,bd=-1e9;const mx=l.reduce((x,p)=>x+p[0],0)/l.length,my=l.reduce((x,p)=>x+p[1],0)/l.length;
  for(const[x,y]of l){if(x-w<50||x+w>1550)continue;let d=-Math.hypot(x-mx,y-my)*.25;for(const s of D.stader)if(seen[s.i]){const q=mitt(s.i),ox=Math.max(0,Math.abs(q[0]-x)-w-42),oy=Math.max(0,Math.abs(q[1]+6-y+12)-46);if(ox+oy<4)d-=400}for(const s of[...D.platser.map(q=>q.i),...D.upp,D.arme]){const q=mitt(s);if(Math.abs(q[0]-x)<w+8&&Math.abs(q[1]-y+12)<30)d-=40}if(d>bd){bd=d;bast=[x,y]}}
  if(bast)text(NAMN[n],bast[0],bast[1],'600 38px "Grenze Gotisch"',7,'#5a2016');g.letterSpacing='0px'});
 for(const i of D.upp){const[x,y]=mitt(i);g.strokeStyle=ROD;g.lineWidth=3;g.beginPath();g.ellipse(x,y,15,13,.3,.2,6.5);g.stroke()}
 // ryktena: platsen ligger någonstans i den streckade ringen
 g.setLineDash([9,8]);for(const q of D.rykten||[]){const[x,y]=mitt(q.i);g.strokeStyle=ROD+'cc';g.lineWidth=2.4;g.beginPath();g.ellipse(x,y,DX*3.4,DY*3.4,0,0,7);g.stroke();text('?',x,y+10,'600 30px "Grenze Gotisch"',5,ROD)}g.setLineDash([]);
 {const[x,y]=mitt(D.arme);linje([[x,y+7],[x,y-30]],3);g.fillStyle='#c0281f';g.beginPath();g.moveTo(x,y-30);g.lineTo(x+26,y-24);g.lineTo(x+17,y-18);g.lineTo(x+26,y-11);g.lineTo(x,y-11);g.fill();g.strokeStyle=INK;g.lineWidth=1.6;g.stroke()}
 g.strokeStyle=INK;g.lineWidth=3;g.strokeRect(34,34,1532,932);g.lineWidth=1;g.strokeRect(42,42,1516,916);
 {const x=1490,y=885;for(let k=0;k<8;k++){const a=k*Math.PI/4,r=k&1?24:44;g.fillStyle=k&1?'#7a562e':k===0?ROD:INK;g.beginPath();g.moveTo(x+Math.sin(a)*r,y-Math.cos(a)*r);g.lineTo(x+Math.sin(a+.4)*9,y-Math.cos(a+.4)*9);g.lineTo(x+Math.sin(a-.4)*9,y-Math.cos(a-.4)*9);g.fill()}}
 
  return {c, mitt};
}
