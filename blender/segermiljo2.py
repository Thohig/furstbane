# Slagfälten askland, gammalt slagfält, ruinstad och kust utan rutnät, till segervyn. Samma scen, kamera och ljus som miljofalt2.py, bara rutnätets linjer är borttagna.
# Körs genom rendera.py med samma miljövariabler som miljofalt2.py (alltid DEL=falt):
#   MILJO=kust UT=MAPP LADA=-400,-200,2000,1200 PPU=2 nice -n 10 Blender -b --factory-startup -t 3 -P blender/rendera.py -- fil:segermiljo2
# Målas sedan med koncept/malasegermiljo2.py.
import os
os.environ['DEL']='falt'
s_=open('/PROJEKT/baner-koncept/miljofalt2.py').read(); a_="exec(s2)"; assert s_.count(a_)==1,'miljofalt2.py har ändrats'
b_="r_='def rutnat(f): hexkant('; assert s2.count(r_)==1,'miljofalt.py har ändrats'; s2=s2.replace(r_,'def rutnat(f): return\\ndef rutnat_(f): hexkant('); exec(s2)"
exec(compile(s_.replace(a_,b_),'miljofalt2','exec'))
