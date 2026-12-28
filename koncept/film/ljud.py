import numpy as np,json
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; T0=dict(utsikt=0,karta=5,duell=10,strid=14,slut=27); D=31; N=D*SR; rg=np.random.default_rng(5); L=np.zeros((N,2)); W=np.zeros((N,2)); t=np.arange(N)/SR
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
# stråkmatta: Dm Bb Gm A, växer mot striden
def ton(f,a,d,g,pan):
    q=ax(d); e=np.clip(q/1.3,0,1)*np.clip((d-q)/1.6,0,1); v=0
    for det in(-.0035,.0,.0042):
        ph=2*np.pi*f*(1+det)*q+.12*np.sin(2*np.pi*4.7*q+rg.uniform(0,6)); v=v+sum(np.sin(k*ph)/k**1.25 for k in range(1,9))
    put(lp(v*e,1500),a,g,pan,.55)
hz=lambda m:440*2**((m-69)/12)
for a,d,ch,g in((0,6,(38,50,57,62,65),.05),(4.6,5.8,(34,46,58,62,65),.055),(9.6,4.8,(31,43,58,62,67),.06),(13.6,4.2,(38,50,57,62,69),.05),(17,4,(34,46,58,65,70),.058),(20.2,4,(31,43,58,67,70),.062),(23.4,4,(33,45,57,61,69),.066),(26.8,4.2,(38,45,50,57,62,66),.07)):
    for i,m in enumerate(ch): ton(hz(m),a,min(d,D-a),g*(1.5 if i<2 else 1),(i-2)*.28)
vind=bp(rg.normal(0,1,N),180,700)*(.5+.5*np.sin(2*np.pi*.11*t+1)); put(vind,0,.035,0,.2)
for a,g in((1.1,.55),(3.0,.4),(5.0,.5),(7.5,.4),(10.0,.75),(12.0,.8),(12.5,.3),(13.0,.35),(13.4,.4),(27.2,.95)): put(trumma(),a,g,0,.45)
for k in range(9): put(trumma(74 if k%4 else 60,.7),14.8+k*.32,.24+.03*k,(-1)**k*.2,.3)
for k in range(18): put(trumma(74 if k%4 else 58,.7),17.55+k*.36,.34 if k%4 else .5,(-1)**k*.22,.3)
for a,k,s in json.load(open('ev.json')):
    a+=T0['strid']; p=-.25 if s==0 else .3
    if k=='st': q=ax(.12); put(lp(rg.normal(0,1,len(q)),700 if s==0 else 1800)*np.exp(-q*42),a,.10 if s==0 else .05,p,.15)
    if k=='sv': put(svisch(),a,.22,p,.2)
    if k=='tr': put(ben() if s else metall(),a,.34 if s else .26,p,.4); put(duns(),a,.18,p,.2)
    if k=='fall':
        put(duns(),a,.35,p,.3)
        for j in range(7 if s else 3): put(ben() if s else metall(),a+rg.uniform(0,.35),rg.uniform(.08,.2) if s else .06,p+rg.uniform(-.2,.2),.35)
q=ax(2.2); ir=np.stack([lp(rg.normal(0,1,len(q)),4200)*np.exp(-q*2.9) for _ in'ab'],1); ir/=np.sqrt((ir**2).sum(0)); wet=np.stack([fftconvolve(W[:,c],ir[:,c])[:N] for c in(0,1)],1)
x=L+wet*.9; x=np.tanh(x/np.percentile(np.abs(x),99.7)*.85); x*=.89/np.abs(x).max(); f=np.minimum(1,(D-t)/1.0)*np.minimum(1,t/.2); wavfile.write('ljud.wav',SR,(x*f[:,None]*32767).astype(np.int16)); print('rms dB',20*np.log10(np.sqrt((x**2).mean())))
for a in range(0,31,3): print(a,round(20*np.log10(np.sqrt((x[a*SR:(a+3)*SR]**2).mean())+1e-9),1),end='  ')
