# Slagfälten bergspass, flodvad, hed, bränd by och grotta utan rutnät, till segervyn. Samma scen, kamera och ljus som miljofalt3.py, bara rutnätets linjer är borttagna.
#   MILJO=hed UT=MAPP LADA=-400,-200,2000,1200 PPU=2 nice -n 10 Blender -b --factory-startup -t 3 -P blender/rendera.py -- fil:segermiljo3
# Målas sedan med koncept/malasegermiljo3.py.
import os
os.environ['DEL']='falt'
s_=open('/PROJEKT/baner-koncept/miljofalt3.py').read(); a_="'NYA.update(NYA3); exec(s2)'"; assert s_.count(a_)==1,'miljofalt3.py har ändrats'
UTANNAT="r_='def rutnat(f): hexkant('; assert s2.count(r_)==1,'miljofalt.py har ändrats'; s2=s2.replace(r_,'def rutnat(f): return\\ndef rutnat_(f): hexkant('); NYA.update(NYA3); exec(s2)"
exec(compile(s_.replace(a_,'UTANNAT'),'miljofalt3','exec'))
