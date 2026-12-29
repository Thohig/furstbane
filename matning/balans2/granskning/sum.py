import json,glob,math,collections,sys
def lad(v,l):
    r=[]
    for f in sorted(glob.glob(f'ut/{v}-{l}-*.json')): r+=json.load(open(f))
    return r
R='Ku Be Dö Sk'.split();med=lambda x:sorted(x)[len(x)//2]
fm=lambda k,n:196*math.sqrt(k/n*(1-k/n)/n)
for v,l in [('fore','normal'),('forslag','normal'),('enkel','normal'),('mal10','normal'),('ruin2','normal'),('fore','kort'),('forslag','kort')]:
    d=lad(v,l)
    if not d: continue
    print('\n==',v,l,len(d),'fel:',[x[15] for x in d if x[15] and x[15]!='lott;'][:3],'lott',sum(x[15]=='lott;' for x in d))
    for r in range(4):
        g=[x for x in d if r in x[1:3]];w=sum(x[1+x[3]]==r for x in g);print(R[r],'%.1f ±%.1f'%(100*w/len(g),fm(w,len(g))),end='  ')
    print()
    for a in range(4):
        for b in range(a+1,4):
            g=[x for x in d if {a,b}==set(x[1:3])];w=sum(x[1+x[3]]==a for x in g);print(R[a]+'-'+R[b],'%.1f'%(100*w/len(g)),end=' ')
    print('± %.1f'%fm(len(g)//2,len(g)))
    T=[x[5] for x in d];F=[x[6] for x in d if x[6]]
    sd=lambda z:(sum((q-sum(z)/len(z))**2 for q in z)/len(z))**.5
    print('T %.2f ±%.2f (%d) strid %.2f ±%.2f (%d) utan strid %d'%(sum(T)/len(T),1.96*sd(T)/len(T)**.5,med(T),sum(F)/len(F),1.96*sd(F)/len(F)**.5,med(F),len(d)-len(F)),'<=11: %.1f'%(100*sum(t<=11 for t in T)/len(T)))
    for h in('relic','cities','time'):
        g=[x for x in d if x[4]==h];print(' ',h,'%.1f ±%.1f'%(100*len(g)/len(d),fm(len(g),len(d))),end=' ')
        for r in range(4):
            q=[x for x in g if r in x[1:3]];w=sum(x[1+x[3]]==r for x in q);print(R[r],'%.1f'%(100*w/max(1,len(q))),end=' ')
        print()
    n=len(d);print(' plats0 %.1f vänster %.1f'%(100*sum(x[3]==0 for x in d)/n,100*sum((x[7]^x[3])==0 for x in d)/n),end=' ')
    n9=[x for x in d if x[8] or x[9]]
    print('nått 9 städer: %.1f %%; '%(100*len(n9)/n),end='')
    o=[x for x in n9]; fw=[(0 if x[8] and (not x[9] or x[8]<=x[9]) else 1,x) for x in o]
    print('förste till 9 vinner %.1f, varav på alla städer %.1f, relik %.1f, tid %.1f; motståndaren vinner %.1f'%tuple(100*sum(c(p,x) for p,x in fw)/max(1,len(fw)) for c in [lambda p,x:x[3]==p,lambda p,x:x[3]==p and x[4]=='cities',lambda p,x:x[3]==p and x[4]=='relic',lambda p,x:x[3]==p and x[4]=='time',lambda p,x:x[3]!=p]))
    gap=[x[5]-(x[8+x[3]]) for x in d if x[4]=='cities' and x[8+x[3]]]
    if gap: print(' turer från 9 till vinst, median',med(gap),'snitt %.1f'%(sum(gap)/len(gap)))
    print(' djupa ruiner',collections.Counter(x[10] for x in d),'ledare i städer tur 11 vinner: %.1f'%(100*sum((x[14][0]>x[14][1])==(x[3]==0) for x in d if x[14] and x[14][0]!=x[14][1])/max(1,sum(1 for x in d if x[14] and x[14][0]!=x[14][1]))))
