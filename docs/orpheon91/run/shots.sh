#!/bin/bash
set -eu
cd "$1"
export LP_NUM_THREADS=2 EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1
node capture.cjs 89 boss1 pair wide 12
for mode in pair movie frozen fixed clay;do
 fps=8
 if [ "$mode" = pair ];then fps=12;fi
 node capture.cjs 91 boss1 "$mode" wide "$fps"
done
for mode in checks dense;do
 for profile in wide portrait;do
  node capture.cjs 91 boss1 "$mode" "$profile" 1 "$(cat check)"
 done
done
