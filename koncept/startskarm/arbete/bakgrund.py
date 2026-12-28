# Bakgrunden: ett panorama där himlen går från Kungarikets röda kväll över bergens blå till Dödsrikets lila natt och skogens bärnsten. Målas med penselprogrammet, ingen tusch.
import cv2,numpy as np,subprocess,os,sys; F=np.float32; H_=os.path.dirname(os.path.abspath(__file__)); G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
c=lambda h:F([int(h[i:i+2],16)/255 for i in(1,3,5)])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def brus(W,H,sx,sy,seed,okt=5):
    r=np.random.default_rng(seed); o=np.zeros((H,W),F); s=0
    for i in range(okt): k=2**i; a=r.random((max(3,int(H/sy*k)+3),max(3,int(W/sx*k)+3))).astype(F); o+=cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC)*.55**i; s+=.55**i
    return o/s
def mala(W,H,hor,X4,namn,seed=3,hus=1.):
    """hor = horisonten (andel uppifrån), X4 = rikenas mitt i sidled (andel)"""
    Y,X=np.mgrid[0:H,0:W].astype(F); x=X/W; y=Y/H; U=H   # U: längdenhet
    w=np.stack([np.exp(-((x-m)/b)**2) for m,b in zip(X4,(.20,.17,.17,.20))],-1); w=np.where(x[...,None]<X4[0],F([1,0,0,0]),np.where(x[...,None]>X4[3],F([0,0,0,1]),w)); w/=w.sum(-1,keepdims=True)
    n0=brus(W,H,U*.7,U*.16,seed); n1=brus(W,H,U*.35,U*.10,seed+1); blend=lambda cs:(w[...,None]*np.stack([c(q) for q in cs])[None,None]).sum(2)
    topp=blend(['#2a0f1c','#101a34','#150c2a','#131a16']); mitt=blend(['#7a2620','#25476e','#38225c','#3c4a26']); lag=blend(['#e88a3c','#7ba6c4','#5f4a88','#b98a34'])
    t=np.clip(y/hor,0,1)+(n0-.5)*.34; im=topp+(mitt-topp)*ss(.10,.62,t)[...,None]; im=im+(lag-im)*ss(.60,1.06,t)[...,None]
    mo=ss(.48,.66,n0*.55+n1*.45); im=im*(1-mo[...,None]*.55)+topp*.8*mo[...,None]*.55; ka=np.clip(mo*(1-mo)*4,0,1)*ss(.25,.9,y/hor); im=im+(lag*1.05-im)*(ka*.30)[...,None]
    sol=np.exp(-(((x-X4[0]+.05*0)*W/U/.42)**2+((y-hor+.04)/.20)**2)); im=im+sol[...,None]*c('#ff9a48')*.55
    gron=np.exp(-(((x-X4[2])*W/U/.30)**2+((y-hor+.02)/.22)**2)); im=im+gron[...,None]*c('#2fae66')*.45
    def as_(bas,amp,sk,sd,far,mist,fr=None,skarp=0):
        "en ås tvärs över bilden; fr = vikt per x"
        b=brus(W,3,U*sk,9,sd,6)[1]; b=(b-.5)*2; b=1-np.abs(b)*2.2 if skarp else b; h=hor-(bas+amp*b*(fr if fr is not None else 1)); return h
    wx=w[0]     # vikt per kolumn
    # blå toppar med snö
    rgb_=np.random.default_rng(seed+5); fin=brus(W,H,U*.05,U*.09,seed+9)-.5; grov=brus(W,H,U*.16,U*.16,seed+10)-.5; lag1=blend(['#8a4a3e','#33557c','#3a2c5c','#4d5a34']); lag2=blend(['#c8784a','#8fb8d2','#5a4c84','#8a8a4a'])
    B=[]      # berg: (mitt i andel, höjd, halva bredden/höjden, dis) bakifrån och fram
    for q,(dx,hh,br_) in enumerate(((-.10,.20,1.0),(.10,.19,1.1),(-.02,.30,.85),(-.17,.15,1.2),(.17,.15,1.2),(.07,.23,.9),(-.08,.21,.95),(.015,.15,1.2),(.24,.11,1.5),(-.24,.10,1.5))): B.append((X4[1]+dx*(1 if W>H else 1.3),hh,br_,.42-.03*q))
    for q in range(5): B.append((X4[2]+.10+.075*q,.07+.03*rgb_.random(),1.9,.45))
    for px,hh,br_,dis in B:
        bx=(x-px)*W/U; fot=hor+.03; z=(fot-y)/hh; vag=fin*.10+grov*.10; prof=1-np.abs(bx+grov*.05)/(hh*br_)+vag*.9; m=ss(-.02,.02,prof-z)*(z>-.6); asx=bx-(1-z)*hh*.22*np.sin((1-z)*7+px*40)-fin*.05*(1-z); lj=ss(.02,-.02,asx); veck=ss(-.04,.04,fin+.25*np.sin((bx/hh)*16+grov*9)*.4); lj=lj*(.70+.30*veck)+(1-lj)*.22*veck
        bb=lag1+(lag2-lag1)*lj[...,None]; sn=ss(.50,.60,z+fin*.55+.10*np.sin(bx/hh*22+grov*8))*np.clip(w[...,1]*1.6-.3,0,1)*(hh>.12); bb=bb+(F([.80,.88,.95])*(.42+.55*lj[...,None])-bb)*sn[...,None]*.9; bb=bb+(lag*.80-bb)*np.clip(dis+.55*ss(.45,-.05,z),0,1)[...,None]; im=im*(1-m[...,None])+bb*m[...,None]
    # borgar
    def torn(P,col,ljc,x0,y0,k):
        nonlocal im; La=np.zeros((H*2,W*2),np.uint8); Lb=La.copy()
        for q in P:
            tx,b,h,sp=q[:4]; NM=max(3,int(round(b/.0125))); q0=lambda a,b_:(int((x0*W+a*k*U)*2),int((y0-b_*k)*U*2)); cv2.fillPoly(La,[np.array([q0(tx-b,-.03),q0(tx-b*.88,h),q0(tx+b*.88,h),q0(tx+b,-.03)])],255); cv2.fillPoly(La,[np.array([q0(tx-b*1.25,h),q0(tx,h+sp),q0(tx+b*1.25,h)])],255) if sp>0 else [cv2.fillPoly(La,[np.array([q0(tx-b*1.06+i*2.12*b/(NM-.4),h-.004),q0(tx-b*1.06+i*2.12*b/(NM-.4),h+.016),q0(tx-b*1.06+(i+.6)*2.12*b/(NM-.4),h+.016),q0(tx-b*1.06+(i+.6)*2.12*b/(NM-.4),h-.004)])],255) for i in range(NM)]
            rg=np.random.default_rng(int(abs(tx)*1000)+7)
            for i in range(int(h/.05)):
                if rg.random()<.62: a=tx+rg.uniform(-.4,.4)*b; z=.02+.05*i; cv2.fillPoly(Lb,[np.array([q0(a-.0045,z),q0(a-.0045,z+.020),q0(a+.0045,z+.020),q0(a+.0045,z)])],255)
        La=cv2.resize(La,(W,H),interpolation=cv2.INTER_AREA).astype(F)/255; Lb=cv2.resize(Lb,(W,H),interpolation=cv2.INTER_AREA).astype(F)/255
        dis=ss(y0-.32*k,y0+.03,y)[...,None]; cc=c(col); cc=cc+(lag*.55-cc)*dis*.55; sid=np.clip((X-cv2.GaussianBlur(X,(0,0),1))*0+.5,0,1); im=im*(1-La[...,None])+cc*La[...,None]; im=im+(c(ljc)-im)*Lb[...,None]*.95+G(Lb,U*.008)[...,None]*c(ljc)*.55
    kung=[(0,.194,.055,.0),(0,.150,.10,.0),(-.185,.026,.13,.0),(-.115,.028,.20,.09),(-.055,.022,.15,.0),(0,.036,.29,.12),(.055,.022,.17,.0),(.115,.027,.22,.09),(.185,.026,.13,.0)]
    dod=[(-.15,.018,.15,.12),(-.10,.024,.25,.16),(-.05,.020,.33,.17),(0,.034,.44,.24),(.052,.020,.31,.17),(.10,.024,.22,.15),(.145,.017,.13,.11),(0,.13,.10,.03)]
    torn(kung,'#4a1c20','#ffc060',X4[0]+(.03 if W>H else .0),hor+.02,.95*hus); torn(dod,'#1c1232','#5cffa0',X4[2]-(.105 if W>H else .10)*1.0,hor+.01,.64*hus)
    # skog till höger: granar i tre lager, framför mörkare
    rg=np.random.default_rng(seed)
    for lg,(col,z0,hh,n) in enumerate((('#5a6a34',.0,.20,80),('#324a26',.05,.29,52),('#182a18',.13,.40,26))):
        La=np.zeros((H,W),np.uint8)
        for i in range(n):
            px=rg.normal(X4[3]+.06,.10 if W>H else .20); vv=np.exp(-((px-X4[3]-.02)/.12)**2) if px<X4[3]+.02 else 1; h=hh*U*rg.uniform(.6,1.15)*vv; bx=px*W; by=(hor+z0)*H+rg.uniform(-.01,.02)*U; b=h*.17
            for j in range(6): f=j/6; yy=by-h*(1-f)*1.0; cv2.fillPoly(La,[np.array([(int(bx),int(yy-h*.10)),(int(bx-b*(f+.22)),int(yy+h*.17)),(int(bx+b*(f+.22)),int(yy+h*.17))])],255,cv2.LINE_AA)
        a=La.astype(F)[...,None]/255*.95; cc=c(col)+(lag*.8-c(col))*(ss(hor+z0-.18,hor+z0+.02,y)*(.55-.15*lg))[...,None]; im=im*(1-a)+cc*a
    # marken framför: dimma i dalen, sedan mörk stenterrass
    md=ss(hor-.01,hor+.10,y+(n1-.5)*.05); mark=blend(['#5a2a20','#28405c','#2c2350','#33401f'])*(.62+.7*n1[...,None]); im=im*(1-md[...,None])+mark*md[...,None]; di=np.exp(-((y-hor-.035-(n0-.5)*.06)/.045)**2)*.62; im=im+(lag*.85-im)*di[...,None]
    mo=ss(hor+.10,.98,y)[...,None]; im=im*(1-mo*.80)+c('#0d0710')*mo*.80
    im=np.clip(im,0,1); v=1-.45*np.clip((((x-.5)/.72)**2+((y-.45)/.85)**2),0,1)[...,None]**1.5; im=np.ascontiguousarray((im*v).astype(F)); g=im@F([.3,.59,.11]); m=np.clip(G(np.abs(g-G(g,3)),12)/.02,0,1)*.55
    KP=W/2640 if W>H else W/1000; raw=subprocess.run([H_+'/maleri',str(W),str(H),str(KP)],input=im.tobytes()+m.astype(F).tobytes(),stdout=subprocess.PIPE).stdout; p=np.frombuffer(raw,F).reshape(H,W,3).copy(); p=p*.86+im*.14; b=G(np.maximum(p-.55,0),W/90); p=1-(1-np.clip(p,0,1))*(1-np.clip(b*.8,0,1))
    cv2.imwrite(f'{H_}/stor/{namn}.png',(np.clip(p[...,::-1],0,1)*255+.5).astype(np.uint8))
if __name__=='__main__':
    mala(3840,1600,.50,(.165,.375,.60,.84),'bakgrund')
    mala(1640,2788,.44,(.14,.34,.70,.92),'bakgrund-hog',hus=.7)
