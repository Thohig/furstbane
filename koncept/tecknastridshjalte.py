# Tecknar hjältens rutor och lägger dem i två bildark: hjalte-<namn>.webp (10 rutor, 5 per rad) och portratt-<namn>.webp (5 rutor i rad).
#   .venv/bin/python tecknastridshjalte.py EXRMAPP STRIDMAPP namn [namn ...]     uppdaterar STRIDMAPP/hjaltar.js
import sys,os,json,glob
_h=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[_h+'/bas',_h+'/../koncept']
import cv2,numpy as np,math; from teckna import teckna
IN,UT=sys.argv[1:3]; FSZ,FMID,FPX=6.0,2.20,1200; PPU=112; PR=300; cv2.setNumThreads(2); fjs=UT+'/hjaltar.js'
D=json.loads(open(fjs).read().split('=',1)[1].rstrip(';\n')) if os.path.exists(fjs) else dict(figurer={})
def platt(r): r=r.copy(); r[...,:3]/=np.maximum(r[...,3:],1e-4); return (np.clip(r,0,1)*255+.5).astype(np.uint8)
def spara(f,S,q): cv2.imwrite(UT+'/'+f,S,[cv2.IMWRITE_WEBP_QUALITY,q]); print(f,S.shape,os.path.getsize(UT+'/'+f)//1024,'kB')
for n in sys.argv[3:]:
    R=[teckna(f,3.6) for f in sorted(glob.glob(f'{IN}/{n}-figur-*.exr'))]; assert len(R)==10,(n,len(R)); J=json.load(open(f'{IN}/{n}-figur.json')); ppu=FPX/FSZ; k=PPU/ppu
    al=np.max([r[...,3] for r in R],0); assert max(al[0].max(),al[-1].max(),al[:,0].max(),al[:,-1].max())<.05,'BESKUREN '+n
    ys,xs=np.where(al>.02); x0,x1,y0,y1=max(xs.min()-4,0),xs.max()+5,max(ys.min()-4,0),ys.max()+5; cw,ch=math.ceil((x1-x0)*k)+2,math.ceil((y1-y0)*k)+2; S=np.zeros((2*ch,5*cw,4),np.float32)
    for i,r in enumerate(R): c=cv2.resize(r[y0:y1,x0:x1],(cw-2,ch-2),interpolation=cv2.INTER_AREA); S[i//5*ch+1:i//5*ch+ch-1,i%5*cw+1:i%5*cw+cw-1]=c
    spara(f'hjalte-{n}.webp',platt(S),82); fot=FPX/2+FMID*math.cos(math.radians(17.7))*ppu
    m=dict(fil=f'hjalte-{n}.webp',w=cw,h=ch,C=5,ax=round((FPX/2-x0)*k+1,1),ay=round((fot-y0)*k+1,1),ppu=PPU,vand=1,fana=[[round((q-(x0 if j%2==0 else y0))*k+1,1) for j,q in enumerate(J[str(i)])] for i in range(10)])
    R=[teckna(f,4.6) for f in sorted(glob.glob(f'{IN}/{n}-portratt-*.exr'))]; assert len(R)==5; spara(f'portratt-{n}.webp',platt(np.hstack([cv2.resize(r,(PR,PR),interpolation=cv2.INTER_AREA) for r in R])),84); m['portratt']=dict(fil=f'portratt-{n}.webp',s=PR); D['figurer'][n]=m
if os.path.exists(UT+'/kulle-meta.json'): D['kullar']=json.load(open(UT+'/kulle-meta.json'))
open(fjs+'.ny','w').write('STRID_DATA.hjaltar='+json.dumps(D)+';\n'); os.replace(fjs+'.ny',fjs)
