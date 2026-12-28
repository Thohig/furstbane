import numpy as np,json
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SC=['oversikt','anfall','pilar','magi','drake','slag']; E={k:json.load(open(f'c/ev-{k}.json')) for k in SC}; T={}; x_=0
for k in SC: T[k]=x_; x_+=E[k]['n']/30
SR=48000; D=x_; N=int(D*SR); rg=np.random.default_rng(5); L=np.zeros((N,2)); W=np.zeros((N,2)); t=np.arange(N)/SR
def bp(x,a,b): return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,a): return sosfilt(butter(3,a,'low',fs=SR,output='sos'),x)
def put(x,at,g=1,pan=0,wet=.3):
    i=int(at*SR); x=x[:max(0,N-i)]; p=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1)*1.41*g; L[i:i+len(x)]+=p*(1-wet*.4); W[i:i+len(x)]+=p*wet
def ax(d): return np.arange(int(d*SR))/SR
def trumma(f=62,d=1.1): q=ax(d); return np.sin(2*np.pi*(f*q+f*.9*(1-np.exp(-q*26))/26))*np.exp(-q*4.6)+lp(rg.normal(0,1,len(q)),900)*np.exp(-q*55)*1.3
def metall(): q=ax(.9); f=rg.uniform(1500,2300); return sum(np.sin(2*np.pi*f*k*q+rg.uniform(0,6))*np.exp(-q*(9+4*k))/k**.6 for k in(1,1.47,2.09,2.76,3.61))*.35+bp(rg.normal(0,1,len(q)),2500,9000)*np.exp(-q*60)*.7
def ben(): q=ax(.22); f=rg.uniform(520,1050); return (np.sin(2*np.pi*f*q)+.6*np.sin(2*np.pi*f*2.63*q))*np.exp(-q*48)+bp(rg.normal(0,1,len(q)),900,4200)*np.exp(-q*75)*.8
def svisch(): q=ax(.26); e=np.sin(np.pi*np.clip(q/.26,0,1))**2; return bp(rg.normal(0,1,len(q)),900,5200)*e
def duns(): q=ax(.5); return np.sin(2*np.pi*58*q)*np.exp(-q*13)+lp(rg.normal(0,1,len(q)),500)*np.exp(-q*20)*1.6

def lag(f,d,k,c): q=ax(d); return lp(rg.normal(0,1,len(q)),c)*np.exp(-q*k)+np.sin(2*np.pi*f*q)*np.exp(-q*k*.7)*.6
def strang(): q=ax(.35); return np.sin(2*np.pi*(150*q-60*q*q))*np.exp(-q*22)+bp(rg.normal(0,1,len(q)),1800,7000)*np.exp(-q*70)*.7
def vissel(): q=ax(.55); return bp(rg.normal(0,1,len(q)),1700,3600)*np.sin(np.pi*q/.55)**1.5
def ton_(d,ff): q=ax(d); return sum(np.sin(2*np.pi*f*q+1.3*np.sin(2*np.pi*(3+i*.7)*q))/(i+1.5) for i,f in enumerate(ff))*np.sin(np.pi*np.clip(q/d,0,1))**1.2
def eld(d): q=ax(d+.6); e=np.clip(q/.18,0,1)*np.clip((d+.6-q)/.7,0,1); return (lp(rg.normal(0,1,len(q)),520)*2.6+bp(rg.normal(0,1,len(q)),500,2800)*.8*(.75+.25*np.sin(2*np.pi*11*q)))*e
def vinge(): q=ax(.55); return lp(rg.normal(0,1,len(q)),420)*np.sin(np.pi*q/.55)**2*2
vind=bp(rg.normal(0,1,N),180,700)*(.5+.5*np.sin(2*np.pi*.11*t+1)); put(vind,0,.06,0,.2)
for k in SC:
    for a,n,x in E[k]['ev']:
        a+=T[k]-E[k]['f0']/30
        if a<0: continue
        s=int(x)
        if n=='st': put(lag(90,.12,42,700 if s==0 else 1700),a,.035 if k=='oversikt' else .06,-.2 if s==0 else .25,.15)
        if n=='hov': put(lag(70,.2,24,650),a,.30,-.1,.25); put(lag(80,.16,30,800),a+.07,.2,.05,.25); put(lag(70,.16,30,650),a+.14,.22,.1,.25)
        if n=='sv': put(svisch(),a,.2,0,.2)
        if n=='tr': put(ben() if s else metall(),a,.32 if s else .24,.2 if s else -.2,.4); put(duns(),a,.16,0,.2)
        if n=='krock': put(duns(),a,.55,.1,.35); put(metall(),a,.2,.1,.4); [put(ben(),a+rg.uniform(0,.3),.16,rg.uniform(-.1,.5),.35) for _ in range(5)]
        if n=='fall':
            put(duns(),a,.3,0,.3); [put(ben() if s else metall(),a+rg.uniform(0,.35),rg.uniform(.07,.16) if s else .05,rg.uniform(-.2,.3),.35) for _ in range(6 if s else 3)]
        if n=='spann': put(bp(rg.normal(0,1,int(.18*SR)),300,900)*np.linspace(0,1,int(.18*SR))**2,a,.05,-.4,.2)
        if n=='pil': put(strang(),a,.26,-.4,.25); put(vissel(),a+.05,.09,.0,.3)
        if n=='mark': put(lag(120,.12,45,1500),a,.18,.3,.2)
        if n=='kast': put(ton_(1.5,(110,165,220,277)),a,.16,.3,.7); put(ton_(1.1,(880,1174,1397)),a+.3,.05,.3,.8)
        if n=='vack': put(ton_(1.2,(73,110,147)),a,.18,.1,.7); [put(ben(),a+.2+i*.11,.10,.1,.4) for i in range(6)]
        if n=='small': put(duns(),a,.5,-.1,.5); put(eld(.2),a,.12,-.1,.5)
        if n=='vinge': put(vinge(),a,.20,.35,.3)
        if n=='eld': put(eld(x),a,.30,0,.35)
q=ax(2.2); ir=np.stack([lp(rg.normal(0,1,len(q)),4200)*np.exp(-q*2.9) for _ in'ab'],1); ir/=np.sqrt((ir**2).sum(0)); wet=np.stack([fftconvolve(W[:,c],ir[:,c])[:N] for c in(0,1)],1)
x=L+wet*.9; x=np.tanh(x/np.percentile(np.abs(x),99.9)*.9); x*=.89/np.abs(x).max(); f=np.minimum(1,(D-t)/1.0)*np.minimum(1,t/.05); wavfile.write('c/ljud.wav',SR,(x*f[:,None]*32767).astype(np.int16))
for k in SC: i=int(T[k]*SR); j=i+int(E[k]['n']/30*SR); print(k,round(T[k],1),round(20*np.log10(np.sqrt((x[i:j]**2).mean())),1),'dB')
