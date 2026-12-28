# Målar kartans byggdelar (renderade med blender/kartdelar.py) och marktexturerna, och skriver koncept/kartprov/delar/ med data.js.
#   python koncept/malakartdelar.py ARBETSMAPP [ra] [mark] [delar] [data]     ra = snabbt utan pensel. KARTUT=mapp skriver till en annan mapp än kartprov/delar
# QU = upplösningen i de färdiga filerna (står som q i data.js); 144 ger skärpa även vid zoom 1,5 och på täta skärmar
import sys,os,json,subprocess,glob,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
A=sys.argv[1]; VAD=sys.argv[2:] or ['mark','delar','data']; RA='ra' in VAD; HAR=os.path.dirname(os.path.abspath(__file__)); UT=os.environ.get('KARTUT') or HAR+'/kartprov/delar'; Q=96; QU=144; F=np.float32; os.makedirs(UT,exist_ok=True); os.makedirs(A+'/m',exist_ok=True)
# Samma penselprogram som maleri.c, men med alfakanal (förmultiplicerad), valfri penselstorlek och drag som går runt kanten så att rutan kan läggas ut.
C=r'''
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef float f; int W,H,V; f*src,*cv,*bl,*hgt; static unsigned long long S=88172645463325252ULL;
static inline f rnd(){S^=S<<13;S^=S>>7;S^=S<<17;return (S%1000003)/1000003.f;}
static inline int ix(int q,int n){return V?((q%n)+n)%n:q<0?0:q>=n?n-1:q;}
static void blur(f*a,int ch,f sg){f*t=malloc(4L*W*H*ch);int r=(int)(sg*2.5)+1;f*k=malloc(4L*(2*r+1)),s=0;for(int i=-r;i<=r;i++)s+=k[i+r]=expf(-i*i/(2*sg*sg));for(int i=0;i<=2*r;i++)k[i]/=s;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){f v[4]={0};for(int i=-r;i<=r;i++){f*p=a+(y*W+ix(x+i,W))*ch;for(int c=0;c<ch;c++)v[c]+=k[i+r]*p[c];}for(int c=0;c<ch;c++)t[(y*W+x)*ch+c]=v[c];}
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){f v[4]={0};for(int i=-r;i<=r;i++){f*p=t+(ix(y+i,H)*W+x)*ch;for(int c=0;c<ch;c++)v[c]+=k[i+r]*p[c];}for(int c=0;c<ch;c++)a[(y*W+x)*ch+c]=v[c];}free(t);free(k);}
static void dab(f x,f y,f dx,f dy,f R,f*col,f op,f*br,int nb,f press){int r=(int)R+2;int X=(int)floorf(x),Y=(int)floorf(y);for(int j=-r;j<=r;j++)for(int i=-r;i<=r;i++){int px=X+i,py=Y+j;f ux=px-x,uy=py-y;f al=ux*dx+uy*dy,ac=-ux*dy+uy*dx;f d=sqrtf(al*al*2.6f+ac*ac)/R;if(d>1)continue;if(V){px=ix(px,W);py=ix(py,H);}else if(px<0||py<0||px>=W||py>=H)continue;
 f b=br[(int)((ac/R*.5f+.5f)*(nb-1))];f a=(1-d*d*d*d)*op*(.35f+.65f*b)*press;if(a<=0)continue;f*q=cv+(py*W+px)*4;for(int c=0;c<3;c++)q[c]+=(col[c]*(.93f+.14f*b)-q[c])*a;q[3]+=(col[3]-q[3])*a;hgt[py*W+px]+=(b-hgt[py*W+px])*a;}}
int main(int n,char**v){W=atoi(v[1]);H=atoi(v[2]);V=atoi(v[3]);f sc=atof(v[4]),rel=atof(v[5]);S^=atoi(v[6])*7919ULL;long N=(long)W*H;src=malloc(16L*N);cv=calloc(N,16);bl=malloc(16L*N);hgt=calloc(N,4);f*m=malloc(4L*N);fread(src,4,4L*N,stdin);fread(m,4,N,stdin);
 if(V)for(long i=0;i<N*4;i++)cv[i]=i%4==3?1:.12f;f Rs[]={34,18,9.5f,5,2.7f};f Th[]={0,.028f,.03f,.034f,.034f};
 for(int L=0;L<5;L++){f R=Rs[L]*sc;memcpy(bl,src,16L*N);if(L<4)blur(bl,4,R*.42f);
  f*lum=malloc(4L*N),*J=malloc(12L*N);for(long i=0;i<N;i++)lum[i]=.3f*bl[i*4]+.59f*bl[i*4+1]+.11f*bl[i*4+2]+.25f*bl[i*4+3];
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){f p=lum[y*W+ix(x+1,W)]-lum[y*W+ix(x-1,W)],q=lum[(long)ix(y+1,H)*W+x]-lum[(long)ix(y-1,H)*W+x];f*z=J+((long)y*W+x)*3;z[0]=p*p;z[1]=p*q;z[2]=q*q;}
  blur(J,3,R*.9f+1.5f);
  int st=(int)(R*(L<2?.55f:.62f));if(st<1)st=1;int nx=W/st+1,cnt=nx*(H/st+1);int*o=malloc(4L*cnt);for(int i=0;i<cnt;i++)o[i]=i;for(int i=cnt-1;i>0;i--){int j=(int)(rnd()*(i+1));if(j>i)j=i;int t=o[i];o[i]=o[j];o[j]=t;}
  for(int q=0;q<cnt;q++){f x=(o[q]%nx+rnd())*st,y=(o[q]/nx+rnd())*st;int xi=x,yi=y;if(xi<0||yi<0||xi>=W||yi>=H)continue;long id=(long)yi*W+xi;
   if(L){f e=0;int k=0;for(int j=-st;j<=st;j+=st)for(int i=-st;i<=st;i+=st){int a=xi+i,b=yi+j;if(!V&&(a<0||b<0||a>=W||b>=H))continue;long z=((long)ix(b,H)*W+ix(a,W))*4;f d=0;for(int c=0;c<4;c++)d+=fabsf(cv[z+c]-bl[z+c])*(c==3?.7f:1);e+=d/(3*(.32f+.9f*(bl[z]+bl[z+1]+bl[z+2])/3));k++;}e/=k;f t=Th[L]*(1.9f-1.5f*m[id]);if(L==4&&m[id]<.25f)t*=2.5f;if(e<t)continue;}
   f col[4];f jt=(rnd()-.5f)*(L<3?.05f:.025f);col[3]=bl[id*4+3];for(int c=0;c<3;c++){col[c]=bl[id*4+c]*(1+jt*2)+(rnd()-.5f)*(L<3?.018f:.008f)*col[3];if(col[c]<0)col[c]=0;}
   f br[24];f w=0;for(int i=0;i<24;i++){w=.55f*w+.45f*rnd()*1.7f;br[i]=w>1?1:w;}
   int len=(int)((L==0?9:L==1?10:L==2?9:7)*(.6f+.8f*rnd()));f pd=0,pe=0;f ra=rnd()*6.283f;f stp=R*.55f;
   for(int s=0;s<len;s++){int a=(int)floorf(x),b=(int)floorf(y);if(V){a=ix(a,W);b=ix(b,H);}else if(a<0||b<0||a>=W||b>=H)break;long z=(long)b*W+a;f*t=J+z*3;f th=.5f*atan2f(2*t[1],t[0]-t[2])+1.5708f;f coh=(t[0]+t[2])>1e-9f?sqrtf((t[0]-t[2])*(t[0]-t[2])+4*t[1]*t[1])/(t[0]+t[2]):0;f en=sqrtf(t[0]+t[2]);if(coh<.25f||en<.0012f)th=s?atan2f(pe,pd):(V?.25f+.45f*sinf(6.2832f*a/W*2+6.2832f*b/H*3):.35f+.5f*sinf(x*.004f+y*.007f))+(ra-3.14f)*.12f;
    f dx=cosf(th),dy=sinf(th);if(s&&dx*pd+dy*pe<0){dx=-dx;dy=-dy;}if(s){dx=.55f*dx+.45f*pd;dy=.55f*dy+.45f*pe;f l=sqrtf(dx*dx+dy*dy)+1e-6f;dx/=l;dy/=l;}else if(rnd()<.5f){dx=-dx;dy=-dy;}
    if(s>2){f d1=0,d2=0;for(int c=0;c<4;c++){d1+=fabsf(bl[z*4+c]-cv[z*4+c]);d2+=fabsf(bl[z*4+c]-col[c]);}if(d1<d2)break;}
    f pr=s<1?.7f:1-.55f*(f)s/len;dab(x,y,dx,dy,R*(.75f+.25f*pr),col,L==0?.95f:.8f,br,24,pr);pd=dx;pe=dy;x+=dx*stp;y+=dy*stp;}}
  free(lum);free(J);free(o);}
 blur(hgt,1,.8f);for(int y=0;y<H;y++)for(int x=0;x<W;x++){f d=hgt[(long)ix(y+1,H)*W+ix(x+1,W)]-hgt[(long)ix(y-1,H)*W+ix(x-1,W)];f g=1-d*rel;g=g<.8f?.8f:g>1.2f?1.2f:g;for(int c=0;c<3;c++)cv[((long)y*W+x)*4+c]*=g;}
 fwrite(cv,4,4L*N,stdout);return 0;}
'''
BIN=A+'/maleri4'
if not RA: open(BIN+'.c','w').write(C); subprocess.run(['cc','-O3','-ffast-math','-o',BIN,BIN+'.c','-lm'],check=True)
def pensla(p,m,runt=0,sc=1,rel=.16,fro=1):
    if RA: return p
    h,w=p.shape[:2]; r=subprocess.run([BIN,str(w),str(h),str(runt),str(sc),str(rel),str(fro)],input=np.ascontiguousarray(p,F).tobytes()+(np.ones((h,w),F)*m).astype(F).tobytes(),stdout=subprocess.PIPE,check=True).stdout; return np.frombuffer(r,F).reshape(h,w,4).copy()
def spara(namn,im,kval):
    "skriver till temp och byter namn, så att den som läser aldrig får en halv fil"
    t=f'{A}/tmp-{namn}'; assert cv2.imwrite(t,(np.clip(im,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,kval]); t2=f'{UT}/.{namn}.ny'; open(t2,'wb').write(open(t,'rb').read()); os.replace(t2,f'{UT}/{namn}')
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
# ---------- mark: periodiskt brus ur frekvensrymden, alltså skarvlöst från början
def mark(namn,n,palett,fro,sc=2,kval=74,m=.45,rel=.13):
    N=n*sc; rg=np.random.default_rng(fro); px=Q*sc
    fy,fx=np.meshgrid(np.fft.fftfreq(N)*px/np.sqrt(.5)*.7071,np.fft.fftfreq(N)*px,indexing='ij')   # varv per meter, y ihoptryckt av kameran
    fy=np.fft.fftfreq(N)[:,None]*px*np.sqrt(.5)*np.ones((1,N))
    def brus(l,ok=1.8,an=1,lmax=99):
        "brus med största våglängd l meter; ok = lutning, an>1 = utdraget i sidled"
        fr=np.hypot(fx*an,fy); a=np.where((fr>1/lmax)&(fr>0),1/(1+(fr*l)**2)**(ok/2),0); z=np.fft.ifft2(np.fft.fft2(rg.normal(0,1,(N,N)))*a).real; return (z/z.std()).astype(F)
    def band(l,b=.5,an=1):
        fr=np.hypot(fx*an,fy)*l; a=np.exp(-(np.log(np.maximum(fr,1e-9))/b)**2/2); z=np.fft.ifft2(np.fft.fft2(rg.normal(0,1,(N,N)))*a).real; return (z/z.std()).astype(F)
    lager=lambda c,c2,t:c+(np.array(c2,F)/255-c)*t[...,None]
    im=palett(np.ones((N,N,3),F),brus,band,lager); im=np.dstack([np.clip(im,0,1),np.ones((N,N),F)]).astype(F)
    p=pensla(im,m,1,1.0,rel,fro)[...,:3]
    p=np.pad(p,((8*sc,8*sc),(8*sc,8*sc),(0,0)),'wrap'); k=8*QU//Q; nu=n*QU//Q; p=cv2.resize(p,(nu+2*k,nu+2*k),interpolation=cv2.INTER_AREA); p=p+(p-cv2.GaussianBlur(p,(0,0),1))*.35; p=p[k:-k,k:-k]
    cv2.imwrite(f'{A}/m/{namn}.png',(np.clip(p,0,1)[...,::-1]*255+.5).astype(np.uint8)); spara(namn+'.webp',p[...,::-1],kval); print('MARK',namn,np.round(p.mean((0,1))*255),flush=True)
def ljus(im,h,k): d=np.roll(h,2,1)-np.roll(h,-2,1)+.4*(np.roll(h,-2,0)-np.roll(h,2,0)); d=-d/d.std(); return im*(1+k*np.clip(d,-2.5,2.5))[...,None]
def virvla(a,u,v,k):
    "drar bruset längs två andra brus, runt kanten; ger mjuka virvlar som penseln kan följa"
    n=a.shape[0]; y,x=np.mgrid[0:n,0:n].astype(F); p=int(k*4)+4; return cv2.remap(np.pad(a,p,'wrap'),np.clip(x+u*k,-p,n+p-1)+p,np.clip(y+v*k*.7,-p,n+p-1)+p,cv2.INTER_LINEAR)
def p_gras(c,brus,band,L):
    u,v=brus(1.6,3,lmax=4),brus(1.6,3,lmax=4); a=virvla(brus(2.6,2.8,lmax=5.5),u,v,70); b,d,e=virvla(brus(.8,2.4,1.5,3),v,u,60),brus(.22,1.5,lmax=1),band(.055,.45); c=c*np.array([84,77,37],F)/255
    c=L(c,(63,62,25),ss(.1,1.9,-a-.2*b)*.85); o=ss(-.55,2.3,a+.26*b+.08*d); c=L(c,(150,114,40),o*.95); c=L(c,(104,84,48),ss(.4,2,b)*.45*(1-o))
    c=L(c,(196,154,62),ss(.5,2.2,e+.6*d)*(.12+.55*o)); c=L(c,(44,44,18),ss(.6,2.3,-e+.6*d)*.36); c=L(c,(46,47,20),ss(1.1,2.4,band(.24,.5))*.38); return ljus(c,brus(.7,2.4,lmax=2.5),.07)
def p_skog(c,brus,band,L):
    a,d,e=brus(1.4,2,lmax=4),brus(.25,1.6,lmax=1),band(.06,.4); c=c*np.array([46,45,21],F)/255; c=L(c,(70,56,28),ss(0,1.6,a)*.7); c=L(c,(29,32,15),ss(0,1.6,-a)*.6)
    c=L(c,(112,80,32),ss(.2,2.6,.7*e+.8*d)*.40); c=L(c,(24,25,13),ss(.1,2.4,-.7*e+.8*band(.16,.6))*.55); return ljus(c,brus(.35,2.2,lmax=1.5),.10)
def p_sten(c,brus,band,L):
    a,b,d,e=brus(1.5,2,lmax=4),brus(.6,1.9,lmax=2),brus(.2,1.5,lmax=1),band(.07,.45); c=c*np.array([99,80,60],F)/255; c=L(c,(70,58,48),ss(0,1.6,-a)*.75); c=L(c,(130,105,76),ss(.1,1.7,a+.4*b)*.7); c=L(c,(84,76,42),ss(.7,2,brus(1.2,2,lmax=3))*.5)
    c=L(c,(148,126,100),ss(.4,2.5,.7*e+.7*d)*.45); c=L(c,(46,38,32),ss(.4,2.4,-.6*e+.8*band(.2,.6))*.5); return ljus(c,brus(.35,1.9,lmax=1.5),.16)
def p_vatten(c,brus,band,L):
    u,v=brus(1.3,3,lmax=3),brus(1.3,3,lmax=3); a,b,d=virvla(brus(2.0,2.4,1.4,5),u,v,70),virvla(brus(.6,2.2,2.5,2),u,v,110),virvla(band(.22,.5,3.5),u,v,110); c=c*np.array([49,93,104],F)/255
    c=L(c,(32,66,82),ss(0,1.9,-a)*.8); c=L(c,(68,118,124),ss(.1,2,a+.4*b)*.6); c=L(c,(26,56,72),ss(.4,2.2,-b)*.5); c=L(c,(92,140,142),ss(.6,2.4,b)*.35); return c*(1+.055*np.clip(d,-2.2,2.2))[...,None]
def p_strand(c,brus,band,L):
    a,d,e=brus(1.0,2,lmax=3),brus(.25,1.6,lmax=1),band(.05,.4); c=c*np.array([138,113,60],F)/255; c=L(c,(108,88,46),ss(0,1.6,-a)*.7); c=L(c,(170,141,82),ss(.1,1.7,a)*.7); c=L(c,(188,160,100),ss(.4,2.5,.6*e+.7*d)*.4); c=L(c,(92,74,40),ss(.5,2.5,-.6*e+.7*band(.2,.6))*.4); return ljus(c,brus(.3,2.2,lmax=1),.07)
MARK=dict(gras=(1536,p_gras,5,72,.34),skogsmark=(1024,p_skog,6,82,.2),sten=(1024,p_sten,7,76,.2),vatten=(1024,p_vatten,8,88,.16),strand=(768,p_strand,9,80,.2))
# ---------- delar
SKOG=('gran','lov','gul','bland','storlov','ensam')
def gradtrad(p):
    "träden: mjukare kontrast och dämpad mättnad, så att kronorna ligger i samma ljus som marken"
    p=p*1.34-.075; p=np.where(p<.12,.12*np.exp(np.minimum((p-.12)/.12,0)),p); l=(p@F([.3,.59,.11]))[...,None]; o=np.clip((p[...,:1]-p[...,1:2]-.02)/.22,0,1); p=l+(p-l)*(1.02-.16*o); p=p*(1-.10*o)+o*l*F([.0,.06,.0]); return np.clip((p+.35*p*(1-p)*p)*F([1.08,1.09,1.0]),0,1).astype(F)
LOV=('lov','gul','blandl','storlov','ensam-3','ensam-4','ensam-5','ensam-6')
def gradlov(p):
    "lövkronorna: mörka undersidor och ljus bara där solen tar, uppmätt mot provkartan"
    p=gradtrad(p); l=np.maximum((p@F([.3,.59,.11]))[...,None],1e-3); o=np.clip((p[...,:1]-p[...,1:2]-.02)/.2,0,1); p=p*l**(.52-.16*o)*(1.04-.03*o); l=(p@F([.3,.59,.11]))[...,None]; return np.clip(l+(p-l)*(.92+.17*o),0,1).astype(F)
def gradbland(p):
    "bara lövträden i de blandade dungarna; granarna är blågröna"
    t=ss(.92,1.02,G(p,2)[...,0]/np.maximum(G(p,2)[...,1],1e-3))[...,None]; return gradlov(p)*t+gradtrad(p)*(1-t)
def gradera(p,bla=0):
    "samma ton som i den målade provkartan: djupare skuggor, klarare ljus, varmare och mättat"
    p=p*1.62-.175; p=np.where(p<.12,.12*np.exp(np.minimum((p-.12)/.12,0)),p); p=np.where(p>.8,.8+.2*np.tanh((p-.8)/.2),p); l=(p@F([.3,.59,.11]))[...,None]; return np.clip(l+(p-l)*1.18+(1-np.clip(l,0,1))**5*F([.012,.018,.052])*bla,0,1).astype(F)
def fyll(c,w):
    "drar ut färgen från täckta ytor över de tomma (pyramid)"
    if min(w.shape)<3: return c*0+(c*w[...,None]).sum((0,1))/max(w.sum(),1e-6)
    h_,w_=w.shape; W2=cv2.resize(w,((w_+1)//2,(h_+1)//2),interpolation=cv2.INTER_AREA); C2=cv2.resize(c*w[...,None],((w_+1)//2,(h_+1)//2),interpolation=cv2.INTER_AREA).reshape(*W2.shape,-1)/np.maximum(W2,1e-6)[...,None]; ner=fyll(C2,np.minimum(W2*4,1)); upp=cv2.resize(ner,(w_,h_),interpolation=cv2.INTER_LINEAR).reshape(h_,w_,-1); t=np.clip(w,0,1)[...,None]; return c*t+upp*(1-t)
SKUGGA=F([13,17,20])/255
def las(f): a=cv2.imread(f,-1); return a[...,2::-1].astype(F)/65535
def del_(namn,M):
    berg=namn.startswith('berg'); bla=1 if berg else .25; gr=gradlov if namn.startswith(LOV) else gradbland if namn.startswith('bland-') else gradtrad if namn.startswith(SKOG) else lambda p:gradera(p,bla); B,C_,m=gr(las(f'{A}/r/{namn}-b.png')),gr(las(f'{A}/r/{namn}-c.png')),las(f'{A}/r/{namn}-m.png')[...,0]; h,w=m.shape
    sa=((C_-B)/np.maximum(C_-SKUGGA,.05))@F([.4,.45,.15]); ute=(m<.02).astype(F)
    if berg: k=cv2.dilate(m,np.ones((3,3)),iterations=2); ute=(k<.02).astype(F); sa=np.where(ute>0,sa,0); sa=G(ss(.12,.75,sa)*.72,2)
    else: ute=cv2.erode(ute,np.ones((5,5))); sa=fyll(sa[...,None],ute)[...,0]; sa=G(ss(.20,.80,G(sa.astype(F),1.5))*.78,1.2)
    if berg:   # marken runt berget ligger i samma nät och är redan skuggad där; ta fram skuggan ur ljusheten i det området
        nat=np.abs(B-C_).sum(-1)
        sa=skuggberg(B,C_,m)
    farg=B if berg else fyll(B,(m>.97).astype(F)); o=farg*m[...,None]; a=m+(1-m)*sa; pm=np.dstack([o+((1-m)*sa)[...,None]*SKUGGA,a]).astype(F)
    grov=namn.startswith(LOV); fok=.5 if berg else .34 if grov else .62; p=pensla(pm,fok,0,1.3 if grov else 1,.16,   # lövkronor med bredare drag
        len(namn)+ord(namn[-1])*3+ord(namn[0]))
    tak=np.clip(cv2.dilate(G(a.astype(F),1.2),np.ones((5,5)))*1.15,0,1); k=np.minimum(1,tak/np.maximum(p[...,3],1e-4)); p=p*k[...,None]
    s=QU/M['q']; W2,H2=round(w*s),round(h*s); p=cv2.resize(p,(W2,H2),interpolation=cv2.INTER_AREA); sk=p+(p-cv2.GaussianBlur(p,(0,0),.9))*.35; sk[...,3]=np.clip(sk[...,3],0,1); sk[...,:3]=np.clip(sk[...,:3],0,sk[...,3:]); p=sk; p[p[...,3]<.012]=0
    ys,xs=np.where(p[...,3]>0); x0,x1,y0,y1=max(xs.min()-1,0),min(xs.max()+2,W2),max(ys.min()-1,0),min(ys.max()+2,H2); p=p[y0:y1,x0:x1]; a=p[...,3]; rgb=fyll(np.clip(p[...,:3]/np.maximum(a,1e-4)[...,None],0,1),(a>.02).astype(F))
    ut=np.dstack([rgb[...,::-1],a]); np.save(f'{A}/m/{namn}.npy',p); spara(namn+'.webp',ut,80 if not berg else 78)
    return namn,dict(fil=namn+'.webp',w=int(x1-x0),h=int(y1-y0),ax=round(float(M['ax']*s-x0),1),ay=round(float(M['ay']*s-y0),1),b=M['b'],typ=M['typ'])
def skuggberg(B,C_,m):
    d=(C_-B)@F([.4,.45,.15])/np.maximum((C_-SKUGGA)@F([.4,.45,.15]),.05); d=G(d.astype(F),7); s_=ss(.70,.96,d); lab,st=cv2.connectedComponentsWithStats((s_>.02).astype(np.uint8))[1:3]; return G((s_*((st[lab,4]>.012*m.size)&(lab>0))).astype(F),2)*.62*(1-m)
if __name__=='__main__':
    if RA or 'mark' in VAD:
        val=[v for v in VAD if v in MARK]
        with ThreadPoolExecutor(2) as ex: list(ex.map(lambda k:mark(k,MARK[k][0],MARK[k][1],MARK[k][2],kval=MARK[k][3],m=MARK[k][4],sc=1 if RA else 2),val or MARK))
    MA=json.load(open(A+'/r/matt.json')); dj=A+'/m/delar.json'; D=json.load(open(dj)) if os.path.exists(dj) else {}
    if RA or 'delar' in VAD:
        val=[v for v in VAD if v in MA]
        with ThreadPoolExecutor(5) as ex: D.update(ex.map(lambda k:del_(k,MA[k]),val or MA))
        json.dump(D,open(dj,'w'))
    grp=lambda *p:[D[k] for k in sorted(D) if k.startswith(p) and k in MA]
    data=dict(q=QU,mark={k:dict(fil=k+'.webp',w=v[0]*QU//Q,h=v[0]*QU//Q,m=[v[0]/Q,round(v[0]/Q/np.sqrt(.5),4)]) for k,v in MARK.items()},delar=dict(skog=grp(*SKOG),berg=grp('berg'),sten=grp('sten'),tuva=grp('tuva')))
    try: g=open(UT+'/data.js',encoding='utf-8').read(); data.update({k:v for k,v in json.loads(g[g.index('window.KARTDELAR=')+17:].rstrip().rstrip(';')).items() if k not in data})   # husen (malakarthus.py) ligger kvar
    except (OSError,ValueError): pass
    s='// Skapad av koncept/malakartdelar.py. Mått i bildpunkter vid q bildpunkter per meter; ax,ay = markpunkten; b = bredd på marken i meter.\nwindow.KARTDELAR='+json.dumps(data,separators=(',',':'),ensure_ascii=False).replace('},{"fil"','},\n{"fil"')+';\n'
    open(UT+'/.data.ny','w',encoding='utf-8').write(s); os.replace(UT+'/.data.ny',UT+'/data.js'); print('data.js',len(D),'delar,',sum(os.path.getsize(f) for f in glob.glob(UT+'/*.webp'))//1024,'kB')
