#!/bin/zsh
# kor.sh n ppm : rendera och teckna
ROT=${0:A:h:h:h:h}; PY=$ROT/.venv/bin/python; [ -x $PY ] || PY=python3   # projektets .venv om den finns
cd ${0:A:h:h}; mkdir -p exr arbete/stor
for n in ${(s::)1}; do nice -n 5 /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 4 -P bl/furstar.py -- $n ${2:-1000} 2>&1 | grep -A8 "Error\|Traceback\|File"; done
OMP_NUM_THREADS=4 nice -n 5 $PY arbete/rita.py ${2:-1000} $1
