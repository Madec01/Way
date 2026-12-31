#!/bin/bash
set -eu
out=$PWD/docs/fractures93
music=$PWD/tracks/boss1/music.mp3
cd "$1"
encode(){ ffmpeg -y -loglevel error -threads 2 "$@" -c:v libx264 -threads 2 -preset veryfast -crf 20 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$out/$film.mp4"; }
proof(){
 film=$1
 encode -framerate "$2" -i "93boss1${1}wide%d.jpg" -ss "$3" -i "$music" -t "$4"
}
proof clay 5 60 20
proof mark 5 3 12.6
film=frozen
encode -framerate 5 -i '93boss1frozenwide%d.jpg' -ss 66 -t 11 -i "$music" -ss 118 -t 17 -i "$music" -filter_complex '[1:a][2:a]concat=n=2:v=0:a=1[a]' -map 0:v -map '[a]' -t 28
test -s 93boss1moviewide1179.jpg
proof movie 8 0 147.453515
pair(){
 film=$1
 encode -framerate 8 -start_number "$2" -i "91boss1${5}wide%d.jpg" -framerate 8 -start_number $(($3*8)) -i '93boss1moviewide%d.jpg' -ss "$3" -i "$music" -filter_complex '[0:v][1:v]hstack=inputs=2[v]' -map '[v]' -map 2:a:0 -t "$4"
}
pair place 0 18 12 ab
pair arche 96 66 11 ab
pair couronne 184 118 17 ab
pair coda 0 135 12.453515 coda
for film in place arche couronne coda clay mark frozen; do
 ffmpeg -y -loglevel error -ss 2 -i "$out/$film.mp4" -frames:v 1 -q:v 3 "$out/$film.jpg"
done
cp 93boss1moviewide1034.jpg "$out/front.jpg"
for file in "$out"/*.mp4; do
 echo "$(basename "$file") $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$file")"
done >"$out/films.txt"
