# Målar slagfälten askland, gammalt slagfält, ruinstad och kust från blender/miljofalt2.py. Stegen är desamma som i malamiljofalt.py, som läses oförändrad. Här finns bara de nya miljöernas toner.
#   .venv/bin/python koncept/malamiljofalt2.py aska|slagfalt|ruinstad|kust RENDERMAPP UTMAPP bred|hog|hinder|kulle|prov|provhog
import os
_f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'malamiljofalt.py'); _s=open(_f,encoding='utf-8').read()
def _byt(a,b):
    global _s
    if _s.count(a)!=1: raise SystemExit('malamiljofalt.py har ändrats, hittar inte: '+a)
    _s=_s.replace(a,b)
NYA_P=dict(
 aska=dict(lo=.55,sat=1.0,ton=(.985,.995,1.01),ljus=.84,lugn=.45,vin=.28,skugga=(.05,.043,.045)),
 slagfalt=dict(lo=.6,sat=.74,ton=(1.0,.985,.985),ljus=.90,lugn=.45,vin=.28,skugga=(.075,.055,.065)),
 ruinstad=dict(lo=.6,sat=.88,ton=(.985,.998,1.03),ljus=.84,lugn=.40,vin=.30,skugga=(.07,.08,.085)),
 kust=dict(lo=.6,sat=.95,ton=(1.0,1.0,1.0),ljus=.85,lugn=.35,vin=.28,skugga=(.075,.07,.07)))
NYA_H=dict(aska=(.92,(.030,.028,.030),1.0),slagfalt=(.88,(.045,.036,.040),.85),ruinstad=(.90,(.040,.045,.046),.85),kust=(.88,(.036,.038,.038),.90))
_byt("P=dict(oken=","P=dict(**NYA_P,oken="); _byt("HK,HL,HS=dict(oken=","HK,HL,HS=dict(**NYA_H,oken=")
_byt("if MIL=='sno' else ()): m=","if MIL in('sno','ruinstad') else ()): m=") # lugnare himmel
# kontaktskugga: mörkt precis under nederkanten på det som står på marken, även framför mitten. Kanter högt över marken, som en fana, räknas inte
def kontakt(al,fy,kx):
    h,w=al.shape; v=al>.6; yy=np.arange(h)[:,None]; bot=np.where(v.any(0),h-1-v[::-1].argmax(0),-9999); d=yy-bot[None]; b=((np.abs(d)<kx*.022)&(bot[None]>fy-kx*.42)).astype(np.float32); b=cv2.GaussianBlur(cv2.warpAffine(b,np.float32([[1,0,kx*.02],[0,1,kx*.012]]),(w,h)),(0,0),kx*.024); return np.clip(b*1.25,0,1)*.62
_byt("(w,h)),(0,0),kx*.07)*.42); ta=","(w,h)),(0,0),kx*.07)*.42); sk=np.maximum(sk,kontakt(al,fy,kx)); ta=")
exec(compile(_s,_f,'exec'))
