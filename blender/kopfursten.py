# Köpfursten i Den tomma tronen, byggd på köpmannen i kopman.py: svart rock med saffran, ljus päls, sammetsmössa med guldspänne och ett mynt i handen.
#   /Applications/Blender.app/Contents/MacOS/Blender -b -noaudio --factory-startup -t 3 -P blender/rendera.py -- fil:kopfursten UTMAPP
import os
os.environ['NAMN']=''; os.environ['NAMN']='ingen'
_k=open('/PROJEKT/baner-koncept/kopman.py',encoding='utf-8').read(); _k=_k[:_k.index('exec(compile(KOP')]
exec(compile(_k,'kopman','exec'))
import re
def b_(a,c,n=1):
    global KOP
    assert KOP.count(a)>=n,a; KOP=KOP.replace(a,c)
for namn,ny in dict(ROCK="mt('#1f1d24','#3a3640',.95,0,4,.2)",ROCKM="mt('#121015','#211e26',.95,0,4,.2)",FALL="mt('#a8741c','#e0a832',.7,.2,4,.2)",PALSK="mt('#a89c88','#e0d6c2',.95,0,8,.4)",PALSM="mt('#6a5f50','#9a8d78',.95,0,8,.4)",HATT="mt('#6a4a14','#a87a24',.95,0,4,.2)",SKJ="mt('#b8ad98','#e6dcc8',.95,0,4,.2)").items():
    KOP,n=re.subn(r'\b'+namn+r"=mt\([^)]*\)",namn+'='+ny,KOP,count=1); assert n,namn
KOP+="\nHARK=mt('#151013','#33262a',.9,0,12,.4); RUB=mt('#5a1220','#a82a3a',.5,0,3,0); BUXG=HARK\n"
i=KOP.index("    # packramen på ryggen"); j=KOP.index("    # lång rock, öppen"); KOP=KOP[:i]+KOP[j:]
KOP='\n'.join(r for r in KOP.split('\n') if not r.lstrip().startswith('[tube([(-.20,s*.15,1.50)'))   # han bär ingen packning och inga remmar
i=KOP.index("    # huvudet:"); j=KOP.index("MGRON="); KOP=KOP[:i]+r'''
    # huvudet: välmående, uppåtvriden mustasch, kort spetsigt skägg, platt sammetsmössa på sned
    huvudlage(-.26 if nara else -.42,-4 if nara else -36); skalk(1.10); ansiktet('osric',HUDV)
    blob([((-.052,0,1.668),(.077,.088,.088)),((-.070,0,1.60),(.052,.078,.062))],HARK,.008,2)
    for t in(-1,-.66,-.33,0,.33,.66,1): tube([(.060-.030*t*t,t*.050,1.560),(.104-.040*t*t,t*.040,1.535),(.118-.030*t*t,t*.010,1.470+.030*abs(t))],[.012,.019,.003],HARK)
    [tube([(.114,s*.004,1.606),(.118,s*.034,1.598),(.104,s*.066,1.604),(.088,s*.082,1.632)],[.010,.013,.009,.002],HARK) for s in(-1,1)]
    M.append(M[-1]@TR((-.018,0,1.735))@RY(-7)@RX(-11)); ring((0,0,.006),.098,.020,FALL,(1.06,.98,1.3)); blob([((-.020,.015,.050),(.150,.165,.042)),((-.035,.060,.040),(.125,.120,.038),(20,0,0))],HATT,.008,3); sph((.085,-.060,.040),(.020,.026,.030),MASS); sph((.100,-.066,.040),(.010,.014,.018),RUB)
    [tube([(.070,-.070,.045),(.0,-.150,.130+.02*k),(-.120,-.190-.02*k,.120-.03*k)],[.006,.022,.003],PALSK) for k in(0,1)]; M.pop()
    M.pop(); M.pop()
'''+KOP[j:]
b_("vagen((0,0,.01),1.22 if nara else 1.45)","(cyl((0,-.010,.085),(0,.010,.085),.052,.052,GULP,28),ring((0,-.011,.085),.046,.005,MASS,rot=(pi/2,0,0)))")
exec(compile(KOP,'kop','exec'),g)
bild('kopfurst-butik.png',12,-.62,2.5,1.02,1250,lambda:g['kopman'](1))
result='ok'
