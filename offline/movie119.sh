#!/bin/bash
# Serve the repository on localhost:4798. Uses Playwright and Chromium on X11.
set -euo pipefail
out=${1:-../Phoenix}
tmp=${2:-/tmp/movie119}
fps=${3:-12}
mkdir -p "$out" "$tmp"
record(){
  node offline/capture119.cjs 4798 "$tmp/$1" 480x270 "$1" "$2" "$3" "$fps"
  ffmpeg -y -loglevel error -framerate "$fps" -i "$tmp/$1/%05d.jpg" -ss "$2" -i tracks/myboy/music.mp3 -t "$4" -c:v libx264 -pix_fmt yuv420p -threads 2 -crf 17 -movflags faststart -c:a aac -b:a 192k "$out/$1.mp4"
}
record play 0 202.56 202.56
for a in 28 71 103 157; do
  ffmpeg -y -loglevel error -ss "$a" -i "$out/play.mp4" -t 12 -crf 17 -threads 2 -movflags faststart "$out/$a.mp4"
done
record noFire 73 83 10
