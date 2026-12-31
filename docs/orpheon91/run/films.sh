#!/bin/bash
set -eu
dest="$(cd "$(dirname "$0")/.." && pwd)"
master="$PWD/tracks/boss1/music.mp3"
cd "$1"
encode(){ ffmpeg -y -loglevel error -filter_threads 1 -filter_complex_threads 1 -threads 1 "$@" -threads 1 -c:v libx264 -preset veryfast -crf 21 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$dest/$target.mp4"; }
compare(){
 target=$1
 encode -framerate 12 -start_number "$2" -i 89boss1pairwide%d.jpg -framerate 12 -start_number "$2" -i 91boss1pairwide%d.jpg -ss "$3" -i "$master" -filter_complex '[0:v][1:v]hstack=inputs=2[v]' -map '[v]' -map 2:a:0 -t "$4"
}
test -s 91boss1pairwide335.jpg
compare viaduc-ab 0 66 11
compare pont-ab 132 118 17
for mode in frozen fixed clay;do
 target=$mode
 if [ "$mode" = frozen ];then start=66;mid=118;length=11;end=17;else start=68;mid=124;length=6;end=6;fi
 test -s 91boss1${mode}wide$((8*(length+end)-1)).jpg
 encode -framerate 8 -i 91boss1${mode}wide%d.jpg -ss "$start" -t "$length" -i "$master" -ss "$mid" -t "$end" -i "$master" -filter_complex '[1:a][2:a]concat=n=2:v=0:a=1[a]' -map 0:v -map '[a]' -t "$((length+end))"
done
test -s 91boss1moviewide1179.jpg
target=orpheon
encode -framerate 8 -i 91boss1moviewide%d.jpg -i "$master" -t 147.453515
