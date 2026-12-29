# Segervyns mark i askland, gammalt slagfält, ruinstad och kust: slagfältet utan rutnät, målat med samma steg och toner som i striden (malamiljofalt2.py). Stegen är desamma som i malasegermiljo.py, som läses oförändrad.
#   .venv/bin/python koncept/malasegermiljo2.py aska|slagfalt|ruinstad|kust RENDERMAPP MÅLMAPP UTMAPP
import os
_f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'malasegermiljo.py'); _s=open(_f,encoding='utf-8').read(); assert _s.count("'/malamiljofalt.py'")==1,'malasegermiljo.py har ändrats'
exec(compile(_s.replace("'/malamiljofalt.py'","'/malamiljofalt2.py'"),_f,'exec'))
