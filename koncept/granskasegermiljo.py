# Sätter ihop koncept/granska-segermiljo.jpg av bilderna från arbete/segermiljo/prov/bilder.py: dagens äng överst, sedan de fyra miljöerna. Seger, nederlag och oavgjort på dator, sedan stående och liggande telefon.
#   .venv/bin/python koncept/granskasegermiljo.py
import cv2,numpy as np,os
H=os.path.dirname(os.path.abspath(__file__)); B=H+'/../arbete/segermiljo/bilder/'; G=(46,46,46); HO=520
def las(n): a=cv2.imread(B+n+'.png'); assert a is not None,n; return cv2.resize(a,(round(a.shape[1]*HO/a.shape[0]),HO),interpolation=cv2.INTER_AREA)
R=[]
for m in('ang','oken','trask','tat','sno'):
    U=[np.full((HO,10,3),G,np.uint8)]
    for n in(f'fange-{m}-1440x900',f'forlust-{m}-1440x900',f'holl-{m}-1440x900',f'fange-{m}-390x844',f'forlust-{m}-390x844',f'fange-{m}-844x390'): U+=[las(n),U[0]]
    R.append(cv2.copyMakeBorder(np.hstack(U),10,0,0,0,cv2.BORDER_CONSTANT,value=G))
ut=cv2.copyMakeBorder(np.vstack(R),0,10,0,0,cv2.BORDER_CONSTANT,value=G); cv2.imwrite(H+'/granska-segermiljo.jpg',ut,[1,88]); print(ut.shape,os.path.getsize(H+'/granska-segermiljo.jpg')//1024,'kB')
