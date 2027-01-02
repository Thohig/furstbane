# Närbilder av de fyra skurkarna för dialogen i Den tomma tronen: samma modeller som i skurkar.py, sedda i ansiktshöjd.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 3 -P blender/skurkportratt.py -- <0-3> <mapp>
# 0 Greve Mörkna, 1 Häxan Ysolda, 2 Rövar-Gorm, 3 Benkungen. Tecknas av koncept/skurkportratt.py.
import os
_s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'skurkar.py'),encoding='utf-8').read(); exec(_s[:_s.index('\n# ---- rendering')])
# höjden där bilden har sin mitt, bildens sida i meter, sidled i meter och figurens vridning i radianer utöver kartans
VY={0:(2.50,.90,0,0),1:(2.27,1.0,.2,-.2),2:(2.42,1.05,.2,-.15),3:(2.90,1.35,.36,-.15)}
n=int(_a[0]); UT=_a[1]; ELEV=14; mid,sz,dx,vr=VY[n]
if len(_a)>2: mid,sz,dx,vr=[float(x) for x in _a[2].split(',')]
rensa(); FLAGGA.clear(); M.append(Matrix.Rotation(YAW+vr,4,'Z'))
try: (s0,s1,s2,s3)[n](0)
finally: M.pop()
kamera(dx,sz,mid,900); sc.render.filepath=UT+'/p-%d.png'%n; bpy.context.window.scene=sc; RENDERA(); print('KLART')
