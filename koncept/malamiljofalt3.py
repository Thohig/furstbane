# Målar slagfälten bergspass, flodvad, hed, bränd by och grotta från blender/miljofalt3.py. Stegen kommer från malamiljofalt.py genom malamiljofalt2.py, som läses oförändrade. Här finns bara de nya miljöernas toner, röken och ljusstrålen.
#   .venv/bin/python koncept/malamiljofalt3.py bergspass|flodvad|hed|brandby|grotta RENDERMAPP UTMAPP bred|hog|hinder|kulle|prov|provhog
import os
_f3=os.path.join(os.path.dirname(os.path.abspath(__file__)),'malamiljofalt2.py'); _s3=open(_f3,encoding='utf-8').read(); _slut="exec(compile(_s,_f,'exec'))"
if _s3.count(_slut)!=1: raise SystemExit('malamiljofalt2.py har ändrats')
NYA_P3=dict(
 bergspass=dict(lo=.6,sat=.92,ton=(.985,.998,1.025),ljus=.73,lugn=.42,vin=.28,skugga=(.06,.065,.075)),
 flodvad=dict(lo=.6,sat=.92,ton=(.98,1.0,1.005),ljus=.86,lugn=.40,vin=.28,skugga=(.045,.065,.065)),
 hed=dict(lo=.6,sat=.86,ton=(1.0,1.0,.99),ljus=.92,lugn=.42,vin=.28,skugga=(.07,.05,.065)),
 brandby=dict(lo=.55,sat=.62,ton=(.99,1.0,1.015),ljus=.84,lugn=.45,vin=.28,skugga=(.05,.042,.04)),
 grotta=dict(lo=.5,sat=.82,ton=(1.03,1.0,.955),ljus=.76,lugn=.42,vin=.30,skugga=(.035,.042,.055)))
NYA_H3=dict(bergspass=(.86,(.040,.041,.043),.78),flodvad=(.90,(.034,.040,.038),.90),hed=(.90,(.042,.034,.040),.90),brandby=(.94,(.030,.027,.026),.95),grotta=(.92,(.030,.031,.035),.74))
FORE3='''    if MIL=='brandby': # rök som stiger och driver åt höger
        for i,(x,y) in enumerate(projicera(K['bloss'],K)):
            t=np.clip((y-Y)/760,0,1); vag=(brusfalt(X*0+i*90,Y,260,40+i)-.5)*150*t; mitt=x+190*t**1.35+vag; b=15+118*t; a=np.exp(-((X-mitt)/b)**2)*np.clip((y-Y)/40,0,1)*(1-t)**.75*(.35+.85*brusfalt(X-mitt+400,Y,120,60+i,1.,3))*.95; a=np.clip(a,0,.78)[...,None]; ljus_=np.float32([.27,.222,.198])*(1-.40*t[...,None])+np.float32([.30,.13,.03])*np.exp(-t*16)[...,None]; im=im*(1-a)+ljus_*a
    if MIL=='grotta': # dagsljus från öppningen ner över golvet, och sken runt facklorna
        P_=projicera(K['bloss'],K); ox,oy=P_[-1]; v=np.arctan2(X-ox,np.maximum(Y-oy,1e-3)+90); s=np.zeros(X.shape,np.float32)
        for v0,b,k in((-.62,.050,.55),(-.47,.075,.9),(-.30,.055,.65),(-.14,.080,1.),(.03,.055,.65),(.17,.050,.5)): s+=k*np.exp(-((v-v0)/b)**4)
        s*=ss(oy-30,oy+60,Y)*np.clip((640-Y)/420,0,1)**1.1*(.55+.6*brusfalt(X,Y,170,3)); im=1-(1-im)*(1-s[...,None]*np.float32([.20,.235,.245]))
        g=np.exp(-(((X-ox)/150)**2+((Y-oy)/300)**2)); im=1-(1-im)*(1-(g*(.45+1.1*brusfalt(X,Y,620,23,.05,2)))[...,None]*np.float32([.16,.20,.22])) # lodräta stråk, så att penseln följer ljuset nedåt
        for x,y in P_[:-1]: r=np.hypot(X-x,(Y-y)); im=1-(1-im)*(1-(np.exp(-(r/26)**2)*.30+np.exp(-r/62)*.20)[...,None]*np.float32([1,.62,.26]))
    if MIL=='hed': # låga disband bakom planen
        d=np.exp(-((Y-205)/95)**2)*(.25+.75*brusfalt(X,Y,210,12,2.6,3)); im=im*(1-.34*d[...,None])+np.float32([.60,.49,.49])*.34*d[...,None]
'''
KONT='np.clip(b*1.25,0,1)*(.90 if MIL in("bergspass","grotta") else .62)' # tätare kontaktskugga under de mörka stenarna
_s3=_s3.replace('np.clip(b*1.25,0,1)*.62',KONT); assert KONT in _s3,'malamiljofalt2.py har ändrats'
_nytt="NYA_P.update(NYA_P3); NYA_H.update(NYA_H3)\n_byt(\"    if MIL=='trask': # irrbloss\",FORE3+\"    if MIL=='trask': # irrbloss\")\n"+_slut
exec(compile(_s3.replace(_slut,_nytt),_f3,'exec'))
