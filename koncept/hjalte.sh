#!/bin/zsh
# hjalte.sh NUMMER [figur|portratt|allt] [rutor|-]     renderar, tecknar och lägger in en hjälte i stridens bildark
# HJALTAR=.../hjaltar.py väljer källfil, STRIDMAPP målet (annars spel/strid här)
PY=${0:A:h:h}/.venv/bin/python; [ -x $PY ] || PY=python3   # projektets .venv om den finns
cd ${0:h}; ./kor.sh "$@"; if grep -qE "Traceback|^Error" log; then echo "FEL, se log"; exit 1; fi
ID=$($PY -c "
import re,sys;s=open('stridshjalte.py').read();m=re.search(r'^ '+sys.argv[1]+r':dict\(id=.(\w+)',s,re.M);print(m.group(1) if m else 'h'+sys.argv[1])" $1)
nice $PY tecknastridshjalte.py exr ${STRIDMAPP:-spel/strid} $ID
