# Segervyns mark i öken, träsk, tät skog och snö: slagfältet utan rutnät, målat med samma steg och toner som i striden (malamiljofalt.py).
#   .venv/bin/python koncept/malasegermiljo.py MILJÖ RENDERMAPP MÅLMAPP UTMAPP     MILJÖ: oken|trask|skog|sno
# RENDERMAPP är miljöns mapp med bred/falt.png från blender/segermiljo.py. MÅLMAPP får den stora målningen (görs bara om den saknas). UTMAPP får falt-<miljö>.webp, där skog heter tat som i spelet.
# Utsnittet är BILD i segervy.js: x -400..2000, y -140..1060 i stridens mått. Kvaliteten sänks tills filen är högst TAK byte.
import os,subprocess,sys,cv2,numpy as np
MIL,IN,MAL,UT=sys.argv[1:5]; HAR=os.path.dirname(os.path.abspath(__file__)); TAK=195000; stor=f'{MAL}/falt-{MIL}-bred.webp'; os.makedirs(MAL,exist_ok=True); os.makedirs(UT,exist_ok=True); cv2.setNumThreads(3)
if not os.path.exists(stor): subprocess.run([sys.executable,HAR+'/malamiljofalt.py',MIL,IN,MAL,'bred'],check=True)
im=cv2.imread(stor); assert im.shape==(2800,4800,3); im=cv2.resize(im[120:2520],(2400,1200),interpolation=cv2.INTER_AREA)
def koda(b,q): return cv2.imencode('.webp',b,[cv2.IMWRITE_WEBP_QUALITY,q])[1]
def jamna(b,s): # det finaste kornet tas ned där marken är som mest prickig, kanter ligger kvar
    return cv2.addWeighted(b,1-s,cv2.bilateralFilter(b,7,26,3),s,0) if s else b
for s,q0,q1 in((0,80,68),(.6,76,66),(1,76,40)):
    b=jamna(im,s); q=next((q for q in range(q0,q1-1,-1) if len(koda(b,q))<=TAK),None)
    if q: break
u=f"{UT}/falt-{dict(skog='tat').get(MIL,MIL)}.webp"; open(u,'wb').write(koda(b,q).tobytes()); print(os.path.basename(u),b.shape,'kvalitet',q,'utjämning',s,os.path.getsize(u),'byte')
