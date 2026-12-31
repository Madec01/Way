#!/bin/bash
# Run from the capture directory alongside the checkout way/.
set -eu
dest=../way/docs/reve92
master=../way/tracks/attraction2/music.mp3
ff=(ffmpeg -v error -y -filter_threads 1 -filter_complex_threads 1 -threads 1)
encode=(-c:v libx264 -preset veryfast -crf 21 -threads 2 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart)
clip(){
 "${ff[@]}" -framerate "$2" -start_number "$3" -i "92attraction2${1}wide%d.jpg" -ss "$4" -i "$master" -t "$5" "${encode[@]}" "$dest/$6.mp4"
}
if [ "${1:-}" = proof ];then
 "${ff[@]}" -framerate 30 -i 92attraction2slowwide%d.jpg -framerate 30 -i 92attraction2fastwide%d.jpg -ss 48 -i "$master" -filter_complex '[0:v][1:v]vstack=inputs=2[v]' -map '[v]' -map 2:a -t 28 "${encode[@]}" "$dest/comparatif.mp4"
 clip fast 30 0 48 28 ouverture
 clip stable 10 0 96 39 gravite
 clip clay 8 0 110 20 argile
else
 clip movie 8 0 0 166.2535 traversee
 clip movie 8 772 96.5 31.5 roue
 clip movie 8 1104 138 28.2535 iris
fi
