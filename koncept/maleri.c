// Penselmåleri: lager av krökta drag som följer formerna, från grova till fina.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef float f; int W,H; f*src,*cv,*bl,*gx,*gy,*hgt; static unsigned long long S=88172645463325252ULL;
static inline f rnd(){S^=S<<13;S^=S>>7;S^=S<<17;return (S%1000003)/1000003.f;}
static void blur(f*a,int ch,f sg){ f*t=malloc(sizeof(f)*W*H*ch);int r=(int)(sg*2.5)+1;f*k=malloc(sizeof(f)*(2*r+1)),s=0;for(int i=-r;i<=r;i++)s+=k[i+r]=expf(-i*i/(2*sg*sg));for(int i=0;i<=2*r;i++)k[i]/=s;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int c=0;c<ch;c++){f v=0;for(int i=-r;i<=r;i++){int q=x+i;q=q<0?0:q>=W?W-1:q;v+=k[i+r]*a[(y*W+q)*ch+c];}t[(y*W+x)*ch+c]=v;}
 for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int c=0;c<ch;c++){f v=0;for(int i=-r;i<=r;i++){int q=y+i;q=q<0?0:q>=H?H-1:q;v+=k[i+r]*t[(q*W+x)*ch+c];}a[(y*W+x)*ch+c]=v;}free(t);free(k);}
static void dab(f x,f y,f dx,f dy,f R,f*col,f op,f*br,int nb,f press){ int r=(int)R+2;int X=(int)x,Y=(int)y;for(int j=-r;j<=r;j++)for(int i=-r;i<=r;i++){int px=X+i,py=Y+j;if(px<0||py<0||px>=W||py>=H)continue;f ux=px-x,uy=py-y;f al=ux*dx+uy*dy,ac=-ux*dy+uy*dx;f d=sqrtf(al*al*2.6f+ac*ac)/R;if(d>1)continue;
 f b=br[(int)((ac/R*.5f+.5f)*(nb-1))];f a=(1-d*d*d*d)*op*(.35f+.65f*b)*press;if(a<=0)continue;f*q=cv+(py*W+px)*3;for(int c=0;c<3;c++)q[c]+=(col[c]*(.93f+.14f*b)-q[c])*a;hgt[py*W+px]+=(b-hgt[py*W+px])*a;}}
int main(int n,char**v){W=atoi(v[1]);H=atoi(v[2]);int N=W*H;src=malloc(12L*N);cv=malloc(12L*N);bl=malloc(12L*N);gx=malloc(4L*N);gy=malloc(4L*N);hgt=calloc(N,4);f*m=malloc(4L*N);fread(src,4,3L*N,stdin);fread(m,4,N,stdin);
 for(int i=0;i<N*3;i++)cv[i]=.12f;f Rs[]={34,18,9.5f,5,2.7f};f Th[]={0,.028f,.03f,.034f,.034f};
 for(int L=0;L<5;L++){f R=Rs[L];memcpy(bl,src,12L*N);if(R>3)blur(bl,3,R*.42f);
  f*lum=malloc(4L*N),*J=malloc(12L*N);memcpy(lum,src,4);for(int i=0;i<N;i++)lum[i]=.3f*bl[i*3]+.59f*bl[i*3+1]+.11f*bl[i*3+2];
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){int a=x?x-1:0,b=x<W-1?x+1:x,c=y?y-1:0,d=y<H-1?y+1:y;f p=lum[y*W+b]-lum[y*W+a],q=lum[d*W+x]-lum[c*W+x];f*z=J+(y*W+x)*3;z[0]=p*p;z[1]=p*q;z[2]=q*q;}
  blur(J,3,R*.9f+1.5f);
  int st=(int)(R*(L<2?.55f:.62f));if(st<1)st=1;int cnt=(W/st+1)*(H/st+1);int*o=malloc(4L*cnt);for(int i=0;i<cnt;i++)o[i]=i;for(int i=cnt-1;i>0;i--){int j=(int)(rnd()*(i+1));if(j>i)j=i;int t=o[i];o[i]=o[j];o[j]=t;}
  for(int q=0;q<cnt;q++){f x=(o[q]%(W/st+1)+rnd())*st,y=(o[q]/(W/st+1)+rnd())*st;int xi=x,yi=y;if(xi<0||yi<0||xi>=W||yi>=H)continue;int id=yi*W+xi;
   if(L){f e=0;int k=0;for(int j=-st;j<=st;j+=st)for(int i=-st;i<=st;i+=st){int a=xi+i,b=yi+j;if(a<0||b<0||a>=W||b>=H)continue;int z=(b*W+a)*3;f d=0;for(int c=0;c<3;c++)d+=fabsf(cv[z+c]-bl[z+c]);e+=d/(3*(.32f+.9f*(bl[z]+bl[z+1]+bl[z+2])/3));k++;}e/=k;f t=Th[L]*(1.9f-1.5f*m[id]);if(L==4&&m[id]<.25f)t*=2.5f;if(e<t)continue;}
   f col[3];f jt=(rnd()-.5f)*(L<3?.05f:.025f);for(int c=0;c<3;c++){col[c]=bl[id*3+c]*(1+jt*2)+(rnd()-.5f)*(L<3?.018f:.008f);if(col[c]<0)col[c]=0;}
   f br[24];f w=0;for(int i=0;i<24;i++){w=.55f*w+.45f*rnd()*1.7f;br[i]=w>1?1:w;}
   int len=(int)((L==0?9:L==1?10:L==2?9:7)*(.6f+.8f*rnd()));f pd=0,pe=0;f ra=rnd()*6.283f;f stp=R*.55f;
   for(int s=0;s<len;s++){int a=x,b=y;if(a<0||b<0||a>=W||b>=H)break;int z=b*W+a;f*t=J+z*3;f th=.5f*atan2f(2*t[1],t[0]-t[2])+1.5708f;f coh=(t[0]+t[2])>1e-9f?sqrtf((t[0]-t[2])*(t[0]-t[2])+4*t[1]*t[1])/(t[0]+t[2]):0;f en=sqrtf(t[0]+t[2]);if(coh<.25f||en<.0012f)th=s?atan2f(pe,pd):.35f+.5f*sinf(x*.004f+y*.007f)+(ra-3.14f)*.12f;
    f dx=cosf(th),dy=sinf(th);if(s&&dx*pd+dy*pe<0){dx=-dx;dy=-dy;}if(s){dx=.55f*dx+.45f*pd;dy=.55f*dy+.45f*pe;f l=sqrtf(dx*dx+dy*dy)+1e-6f;dx/=l;dy/=l;}else if(rnd()<.5f){dx=-dx;dy=-dy;}
    if(s>2){f d1=0,d2=0;for(int c=0;c<3;c++){d1+=fabsf(bl[z*3+c]-cv[z*3+c]);d2+=fabsf(bl[z*3+c]-col[c]);}if(d1<d2)break;}
    f pr=s<1?.7f:1-.55f*(f)s/len;dab(x,y,dx,dy,R*(.75f+.25f*pr),col,L==0?.95f:.8f,br,24,pr);pd=dx;pe=dy;x+=dx*stp;y+=dy*stp;}}
  free(lum);free(J);free(o);}
 // färgens relief, svagt ljus uppifrån vänster
 blur(hgt,1,.8f);for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++){f d=(hgt[(y+1)*W+x+1]-hgt[(y-1)*W+x-1]);f g=1+d*-.16f;for(int c=0;c<3;c++){f*q=cv+(y*W+x)*3+c;*q*=g<.8f?.8f:g>1.2f?1.2f:g;}}
 fwrite(cv,4,3L*N,stdout);return 0;}
