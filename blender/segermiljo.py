# Slagfälten i öken, träsk, tät skog och snö utan rutnät, till segervyn. Samma scen, kamera och ljus som miljofalt.py, bara rutnätets linjer är borttagna.
# Körs genom rendera.py med samma miljövariabler som miljofalt.py (alltid DEL=falt):
#   MILJO=sno UT=MAPP LADA=-400,-200,2000,1200 PPU=1.5 nice -n 10 Blender -b --factory-startup -t 4 -P blender/rendera.py -- fil:segermiljo
# Målas sedan med koncept/malasegermiljo.py.
import os
os.environ['DEL']='falt'
s_=open('/PROJEKT/baner-koncept/miljofalt.py').read(); a_='def rutnat(f): hexkant('; assert s_.count(a_)==1,'miljofalt.py har ändrats'
exec(compile(s_.replace(a_,'def rutnat(f): return\ndef rutnat_(f): hexkant('),'miljofalt','exec'))
