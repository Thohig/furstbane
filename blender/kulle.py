# Kullen som hjälten sitter på: två målade varianter, 0 vänster (grönare) och 1 höger (kargare). Samma mark, ljus och lutning som blender/stridsfalt.py.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 3 -P kulle.py -- UTMAPP [bredd]
import os,sys
_ut=os.path.abspath(sys.argv[sys.argv.index('--')+1]); _br=(sys.argv[sys.argv.index('--')+2:] or ['1500'])[0]; _bl=os.environ.get('BLENDERMAPP',os.path.dirname(os.path.abspath(__file__))); os.makedirs(_ut,exist_ok=True)
sys.argv=[sys.argv[0],'--','hinder',_ut,_br,'16']; __file__=_bl+'/stridsfalt.py'; _s=open(__file__,encoding='utf-8').read()
_s=_s.replace('SID,HOJ,FOT=4.0,3.2,.30','SID,HOJ,FOT=9.0,4.4,.40',1)
_ny='''    HJ_=1.0
    def kulle(v):
        X0=(-6.5,6.5)[v]
        def fk(x,y):
            a=math.atan2(y*1.75,x); r=math.hypot(x/3.05,y/1.60)/(1+.13*noise.noise((math.cos(a)*1.3+v*7,math.sin(a)*1.3,4))+.05*noise.noise((math.cos(a)*4,math.sin(a)*4,v+9)))
            t=1-ss(.30,1.0,r); z=HJ_*t*(1+.10*noise.noise((x*.9,y*.9,v)))+.05*noise.fractal((x*1.3,y*1.3,v+2),1,2,4)-.10*ss(.86,1.08,r)-.02
            c=f(x+X0,y+5.5)[1]; brant=ss(.05,.5,t)*(1-ss(.70,.97,t)); n=noise.fractal((x*1.1,y*1.4,31+v),1,2,5); c=lerp3(c,lerp3(C['m'],C['m2'],ss(0,.5,-n)),brant*ss(-.15,.35,n)*.85); return z,c
        o_=mark(fk,-3.7,3.7,-2.1,2.1,300,180,markmat(1.4,8)); COL[-1].objects.link(o_); sc.collection.objects.unlink(o_); h=lambda x,y:fk(x,y)[0]
        for i in range(260):
            x,y=R.uniform(-3.2,3.2),R.uniform(-1.8,1.7); z=h(x,y)
            if z<.0 or (abs(x)<1.0 and -.35<y<.35): continue
            if noise.noise((x*.9,y*.9,5+v))<.18: inst(R.choice(P5),x,y,z-.01,R.random()*6,R.uniform(.8,1.7))
        for x,y,k,i in(((-2.1,-.75,.95,0),(-1.75,-.95,.55,1),(1.9,-.55,.6,2),(2.3,-.3,.35,3),(.6,-1.2,.3,1)) if v==0 else ((2.0,-.75,1.05,2),(1.6,-1.0,.6,0),(2.45,-.45,.5,1),(-1.9,-.6,.6,3),(-.5,-1.2,.32,2))): inst(P4[i],x,y,h(x,y)-.06,i*1.7+x,k)
    prop=[proto('kulle%d'%v,lambda:kulle(v)) for v in(0,1)]; el=g_(E)
'''
_a=_s.index("    prop=[proto('h%d'"); _b=_s.index("    for i,p in enumerate(prop):"); _s=_s[:_a]+_ny+_s[_b:]
_s=_s.replace("UT+'hinder%d.png'","UT+'kulle%d.png'").replace("UT+'hinder.json'","UT+'kulle.json'")
exec(compile(_s,'stridsfalt','exec'),globals())
