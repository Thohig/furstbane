# Duell: riddare och benmagiker
FOG=.035; RES=(1920,1080)
SKYDEF=dict(ramp=[(0,'#10131c'),(.33,'#46506a'),(.6,'#2a3350'),(1,'#10141f')],sun=(.47,.42),asp=1.78,k=.6,glow='#c8622e',cloud='#181c2a')
exec(open('/PROJEKT/baner-koncept/real.py').read())
basalt(-9,9,-3,16,.46,lambda x,y:-.02+.10*noise.noise((x*.6,y*.6,3))-(0 if y<2 else .0)+(max(0,abs(x)-2.6)*.22 if y>-.5 else 0)*(.6+.6*noise.noise((x*2,y*2,1))) if ((x+1.0)**2+y*y>.5 and (x-1.05)**2+(y-.1)**2>.5) else 0,STONE,STONED,3)
with at(-.98,0,0,-pi/2+.42): real_knight(.35)
with at(1.05,.1,.02,-pi/2-.45,1.06): real_lich()
for i in range(90):
    left=i%2; x=R.uniform(-3.2,-.2) if left else R.uniform(.2,3.2); sph((x,R.uniform(-1.5,3),R.uniform(.05,2.6)),R.uniform(.004,.011),mt('#ff5a0a','#ff9a30',.5,0,4,0,3) if left else GLO,seg=6)
for i in range(9): # brutna spjut och fanor i bakgrunden
    x=R.choice([-1,1])*R.uniform(2.2,5.5); y=R.uniform(2,6); t=R.uniform(-.25,.25); cyl((x,y,0),(x+t,y,2.2),.02,.015,LEA); cyl((x+t,y,2.2),(x+t*1.1,y,2.42),.03,0,STEELD,4)
    if i%3==0: cloth(lambda u,v:(x+t*.95+.0+.7*u*(1 if x<0 else -1),y+.08*math.sin(u*7),2.05-.75*v*(1-.5*u)-.12*u+.05*math.sin(u*5)-.09*u*abs(math.sin(v*9))),14,12,CRIM if x<0 else mt('#241a3c','#4a3570',.9))
lightr('AREA',(-4.2,-2.6,3.6),(-.9,0,1.1),230,'#ffc890',1.6); lightr('AREA',(-2.6,3.4,2.8),(-.9,0,1.2),260,'#ff8a42',1.4); lightr('AREA',(3.6,3.0,3.0),(1.0,0,1.2),620,'#6f9bff',1.6); lightr('AREA',(2.6,-3.8,2.9),(1.05,0,1.3),210,'#a9b4ff',1.8); lightr('AREA',(-.2,1.8,2.7),(1.05,0,1.4),260,'#ff9a5a',1.0)
with at(1.05,.1,.02,-pi/2-.45,1.06): g1,g2=M[-1]@Vector((.5,.47,1.45)),M[-1]@Vector((.38,-.4,1.92))
lightr('POINT',tuple(g1),None,26,'#3dff7c',.08); lightr('POINT',tuple(g2),None,26,'#3dff7c',.08); lightr('POINT',(1.0,-.7,.15),None,5,'#3dff7c',.2)
shoot((0,-6.0,1.25),(0,0,1.06),50,.95,OUT,'#28324a',.35,120)
result={'objs':len(sc.collection.all_objects)}
