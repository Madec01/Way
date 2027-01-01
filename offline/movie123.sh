#!/bin/bash
# Serve this checkout on 4798, 936ebcb on 4797. Standard on X11.
set -euo pipefail
out=${1:-../Phoenix123}
frames=${2:-/tmp/movie123}
mkdir -p "$out" "$frames"
export RESUME_ART=1
capture(){ node offline/capture123.cjs "$1" "$2" 480x270 "$3" "$4" "$5" 10; }
mux(){
 ffmpeg -y -loglevel error -framerate 10 -i "$1/%05d.jpg" -ss "$2" -i tracks/myboy/music.mp3 -t "$3" -c:v libx264 -pix_fmt yuv420p -threads 2 -crf 16 -movflags faststart -c:a aac -b:a 192k "$out/$4.mp4"
}
case "${3:-all}" in
 all|before)
 for a in 73 107 161; do capture 4797 "$frames-base$a" play "$a" "$((a+7))"; done
 ;;&
 all|fx)
 capture 4798 "$frames-dark" noFire 70 90
 mux "$frames-dark" 70 20 matiere
 ;;&
 all|play)
 capture 4798 "$frames" play 0 202.56
 ;;&
 all|encode)
 mux "$frames" 0 202.56 MyBoy
 for a in 28 71 103 157; do
  ffmpeg -y -loglevel error -ss "$a" -i "$out/MyBoy.mp4" -t 13 -crf 16 -threads 2 -movflags faststart "$out/$a.mp4"
 done
 for a in 73 107 161; do
  ffmpeg -y -loglevel error -framerate 10 -i "$frames-base$a/%05d.jpg" -ss "$a" -i "$out/MyBoy.mp4" -t 7 -filter_complex "[0:v]drawtext=text=V122:x=14:y=10:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.52[left];[1:v]drawtext=text=V123:x=14:y=10:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.52[right];[left][right]hstack=inputs=2[v]" -map '[v]' -map 1:a -threads 2 -crf 16 -movflags faststart "$out/compare$a.mp4"
 done
 for a in 74 162; do
  ffmpeg -y -loglevel error -ss "$a" -t 9 -i "$out/MyBoy.mp4" -filter:v 'setpts=2*PTS' -af 'atempo=0.5' -crf 16 -threads 2 -movflags faststart "$out/slow$a.mp4"
 done
 for i in 106 360 775 1320 1520 1730 1990; do cp "$frames/$(printf '%05d' "$i").jpg" "$out/$i.jpg";done
 ;;
esac
