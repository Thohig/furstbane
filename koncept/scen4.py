# Utsikt: riddaren ser ut över dalen mot Dödsrikets fäste
FOG=.0052; RES=(1920,1080)
SKYDEF=dict(ramp=[(.0,'#131a22'),(.36,'#4a4a50'),(.5,'#8a6a58'),(.62,'#49465a'),(1,'#141a2a')],sun=(.45,.56),asp=1.78,k=.75,glow='#e08a45',cloud='#171b28')
exec(open('/PROJEKT/baner-koncept/real.py').read())
basalt(-9,8,-9,3.2,.42,lambda x,y:(lambda e:None if y>e else (-.0+.07*noise.noise((x*.9,y*.9,3))-max(0,y-e+1.2)*.35*(1+noise.noise((x*3,y*3,0)))+max(0,-x-3.0)*.42*(1+.7*noise.noise((x*2,y*2,5)))) if (x+1.45)**2+y*y>.4 else 0)(1.5+1.0*noise.noise((x*.5,0,8))),STONE,STONED,7)
with at(-1.45,0,0,pi/2-.22,1.0): real_knight(1.0)
# fana i marken
cyl((-2.55,.35,0),(-2.62,.35,3.5),.025,.018,LEA); cyl((-2.62,.35,3.5),(-2.625,.35,3.75),.04,0,GOLD,4)
surf(lambda u,v:(-2.60+1.15*u,.35+.16*math.sin(u*7+v*1.5)*u**.6,3.36-.75*v*(1-.12*u)-.10*u-.10*u*math.sin(v*17)*(u>.8)+.06*math.sin(u*5)),30,16,CRIM,False,.01)
surf(lambda u,v:(-2.60+1.15*(.2+.4*u),.335+.16*math.sin((.2+.4*u)*7+(.42+.12*v)*1.5)*(.2+.4*u)**.6,3.36-.75*(.42+.12*v)*(1-.12*(.2+.4*u))-.10*(.2+.4*u)+.06*math.sin((.2+.4*u)*5)),16,3,GOLD,False,.012)
surf(lambda u,v:(-2.60+1.15*(.37+.06*v),.335+.16*math.sin((.37+.06*v)*7+(.2+.6*u)*1.5)*(.4)**.6,3.36-.75*(.2+.6*u)*.95-.04+.06*math.sin((.37+.06*v)*5)),16,3,GOLD,False,.012)
for x,y,t in((-3.9,-.6,.3),): cyl((x,y,0),(x+t,y+.1,1.5),.02,.016,LEA)
# dalen
def hz(x,y):
    riv=22*math.sin(y*.028)+6; d=abs(x-riv); v=-17+min(1,max(0,(d-7)/50))**1.5*18; rg=noise.ridged_multi_fractal((x*.014+3,y*.014,1.7),1,2.1,6,1.0,2.0)
    side=min(1,max(0,(abs(x-4)-26)/75)); far=min(1,max(0,(y-150)/110)); return v+1.6*noise.fractal((x*.06,y*.06,0),1,2,5)*min(1,d/12)+rg*(3+13*side)*side+far*(rg*15+5)
ROCK=mt('#1f2228','#4a4a4c',.95,0,.12,1.0); nx,ny=230,190
surf(lambda u,v:(lambda x,y:(x,y,hz(x,y)))(-190+380*v,9+(u**1.35)*300),ny,nx,ROCK,False,sharp=35)
bm=bmesh.new(); bm.faces.new([bm.verts.new(p) for p in((-200,8,-16.4),(200,8,-16.4),(200,330,-16.4),(-200,330,-16.4))]); add(bm,mt('#0c1218','#141d26',.16,.4,.3,.08),Matrix.Identity(4),smooth=False)
# fästet
FX,FY=27,118; base=hz(FX,FY)
CR=mt('#121219','#2b2a35',.95,0,.25,1.0); FT=mt('#0f0f17','#2a2835',.9,0,.5,.6)
surf(lambda u,v:(lambda a,r:(FX+r*math.cos(a),FY+r*.8*math.sin(a),-20+30*(1-u)**.75+3*noise.noise((math.cos(a)*3,math.sin(a)*3,u*5))))(2*pi*v,(8+20*u**1.1)*(1+.3*noise.noise((math.cos(a:=2*pi*v)*2.4,math.sin(a)*2.4,u*2.5)))),26,60,CR,sharp=25)
def gt(x,y,z0,h,w,sp):
    box((x,y,z0+h/2),(w,w,h),FT,(0,0,.2),.02,.82); box((x,y,z0+h),(w*1.05,w*1.05,w*.5),FT,(0,0,.2),.02); cyl((x,y,z0+h+w*.2),(x,y,z0+h+sp),w*.62,0,FT,6,smooth=False)
    for a in range(4): t=a*pi/2+.985; cyl((x+w*.7*math.cos(t),y+w*.7*math.sin(t),z0+h-w*.2),(x+w*.72*math.cos(t),y+w*.72*math.sin(t),z0+h+sp*.42),w*.14,0,FT,5)
    for i in range(int(h/2.2)): box((x+R.uniform(-.2,.2)*w,y-w*.5,z0+h-1.3-i*2.1),(.26,.3,.95),GLOL,(0,0,.2),0)
gt(FX,FY,9,25,5.5,19)
for x,y,zz,h,w,s in((-5.2,-1.5,8,17,3.6,13),(5.4,-1,8,19,3.4,14),(-9,-3.5,5,11,3,10),(9.2,-3,5,12,3,10),(-2.4,-5,7,12,2.4,10),(3,-5.3,7,13,2.4,11),(-12.5,-5.5,0,10,2.6,8),(12.8,-5,0,11,2.6,8),(0,-7,4,8,3.2,7),(-6.2,-7,2,9,2.2,7),(6.6,-7.4,2,9,2.2,7)): gt(FX+x,FY+y,zz,h,w,s)
for a,b in(((-12.5,-6),(-6,-8)),((-6,-8),(0,-8)),((0,-8),(6.6,-8.4)),((6.6,-8.4),(12.8,-6))): 
    p,q=Vector((FX+a[0],FY+a[1],3)),Vector((FX+b[0],FY+b[1],3)); box((p+q)/2,((q-p).length,1.2,9),FT,(0,0,math.atan2(q.y-p.y,q.x-p.x)),.02)
# hären i dalen
AR=mt('#0b0b10','#1c1a20',.9,0,2,0)
for i in range(520):
    y=R.uniform(48,100); x=22*math.sin(y*.028)+6+R.choice([-1,1])*R.uniform(9,21)+(y-48)*.05; h=hz(x,y); cyl((x,y,h),(x,y,h+1.5),.32,.2,AR,5,smooth=False); sph((x,y,h+1.7),.2,AR,seg=6); 
    if i%2: cyl((x+.3,y,h),(x+.3,y,h+3.4),.04,.03,AR,4)
    if i%7==0: sph((x-.3,y,h+2.5),.24,GLOL,seg=6)
# draken
BONE=mt('#5d5444','#a3967a',.75,0,4,.3); BND=mt('#3a3329','#6b604c',.8,0,4,.3); PUR=ROBE; DRK=BLACK; WHT=BONE; GRN=GLO
_o=mat; mat=lambda h,rough=.6,metal=0,emit=0,sss=0:mt('#1d1428','#3c2850',.8,0,3,.2)
with at(4.2,52,11.0,pi+.45,2.1): dragon(False)
lightr('SUN',(-14,90,30),(0,0,0),3.2,'#ff9a55'); lightr('AREA',(-6,-7,6),(-1.5,0,1),330,'#8fa5d8',6); lightr('AREA',(3.2,3.6,3.2),(-1.5,0,1.2),330,'#ff9a55',2)
lightr('POINT',(FX-4,FY-18,2),None,30000,'#37ff78',3); lightr('POINT',(FX-22,FY-28,-8),None,14000,'#37ff78',3)
for a,b,c in((-60,170,70),): lightr('AREA',(a,b,c),(0,60,-15),90000,'#ffb070',40)
shoot((.35,-6.6,2.15),(.75,10,1.75),31,.95,OUT,'#46557a',.45,700)
result={'objs':len(sc.collection.all_objects)}
