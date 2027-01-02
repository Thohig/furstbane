# Graven där reliken ligger, på kartan i Den tomma tronen: vaktad av soldater från alla fem trakterna, och öppen när hjälten har varit där. Fortsätter på marken.py.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 -P blender/graven.py -- UTMAPP [namnbörjan,...]
# koncept/malaunika.py målar, med en egen KARTUT.
import os
H3_=os.path.dirname(os.path.abspath(__file__)); v_=open(H3_+'/marken.py',encoding='utf-8').read(); __file__=H3_+'/marken.py'
exec(compile(v_[:v_.index("\nfor n_,f_,j_,h_ in(")],'marken','exec'))
DUKAR=[mt(a,b,.95,0,4,.3) for a,b in(('#4a1010','#8a221c'),('#162a42','#2f5a86'),('#2c1a40','#5a3a7c'),('#1c3417','#40662a'),('#123c42','#2a7478'))]; GRON=mt('#3a4028','#62683f',.97,0,6,.5); DORR=mt('#3c3a3e','#6a676c',.7,.3,6,.3)
def kulle(x,y,rx,ry,h,m,fro=0,ojamn=.14):
    bm=bmesh.new()
    for v in bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1)['verts']:
        n=1+ojamn*noise.noise(v.co*1.8+Vector((fro,fro*2,0)))+.05*noise.noise(v.co*6); v.co=Vector((x+v.co.x*rx*n,y+v.co.y*ry*n,v.co.z*h*n-.02))
    return add(bm,m,Matrix.Identity(4),smooth=True)
def standar(x,y,m,lut=0,ner=False):
    "ett fälttecken: stång och hängande duk"
    if ner: cyl((x-.2,y,.05),(x+.28,y+.05,.06),.014,.012,STOCK,6); box((x+.12,y+.12,.055),(.24,.20,.014),m,(0,0,.2),.004); return
    cyl((x,y,-.02),(x+lut,y,.62),.014,.011,STOCK,7); cyl((x+lut-.02,y,.56),(x+lut+.19,y,.56),.009,.009,STOCK,6); box((x+lut+.09,y,.43),(.17,.012,.25),m,(0,0,0),.004); sph((x+lut,y,.64),.020,BRONS,seg=8)
BRONS=mt('#5a4220','#c79a4a',.45,.6,6,.3)
def graven(oppen):
    # kullen, med block som tittar fram och en portal av tre stora stenar
    for a in((-.02,.42,.86,.50,.52),(.34,.46,.50,.40,.40),(-.42,.46,.48,.38,.36)): kulle(*a,GRON)
    for a in((-.62,.20,.15,.20),(.66,.24,.16,.22),(.10,.66,.20,.60),(-.20,.64,.16,.52)): klippa(*a)
    with at(0,-.20,0,0):
        for s in(-1,1): box((s*.25,.06,.24),(.14,.34,.54),RU,(0,s*.03,0),.02); block(s*.42,.05,.11,RUM); block(s*.54,.14,.08,RUM)
        box((0,.06,.55),(.72,.38,.14),RU,(0,.02,0),.022); box((0,.03,.66),(.38,.26,.09),RUM,(0,-.03,0),.018); box((0,.0,.24),(.36,.04,.48),MOR)
        if oppen: box((.285,-.22,.23),(.05,.30,.44),DORR,(0,0,-.22),.012); [box((.0,-.14-.12*k,.012),(.36-.03*k,.10,.03),RUM,(0,0,.02*k),.008) for k in range(3)]; [sph((.055*k-.055,-.03,.10+.035*(k%2)),.026,BARN,seg=8) for k in range(3)]; lightr('POINT',(0,-.10,.16),None,2.2,'#ffb050',.06)
        else: box((0,-.05,.24),(.34,.05,.46),DORR,bev=.012); cyl((0,-.07,.25),(0,-.09,.25),.062,.062,BRONS,14); [box((0,-.08,z),(.34,.02,.032),BRONS,bev=.004) for z in(.09,.41)]
    P=[(-.98,-.08),(-.70,-.30),(-.42,-.52),(.40,-.50),(.80,-.20)]
    if oppen: standar(.62,-.50,DUKAR[3],ner=True); standar(-.90,-.34,DUKAR[1],ner=True); [eld(x,y,False) for x,y in((-.42,-.46),(.28,-.50))]
    else:
        for k,(x,y) in enumerate(P): standar(x,y,DUKAR[k],.01*(-1)**k)
        [eld(x,y,True) for x,y in((-.86,-.50),(-.60,-.66),(-.06,-.56),(.64,-.60),(.98,-.44))]
    tuvor([(-.98,.10),(1.0,.14),(.30,-.62)])
def sluten(): "Graven är vaktad: fem fälttecken och fem eldar"; graven(False)
def oppen_(): "Graven är öppen, och vakterna har gått"; graven(True)
for n_,f_,j_,h_ in(('relikgrav-vaktad',sluten,JR_,.95),('relikgrav-oppen',oppen_,JR_,.95)): rita(n_,f_,1.75,(-1.25,1.25,-.90,1.75),(1.0,.72,-.02,*j_,.70),h_)
f=UT+'/hus.json'; d=json.load(open(f)) if os.path.exists(f) else {}; d.update(HUS); json.dump(d,open(f,'w'),indent=1); print('KLART',len(HUS))
