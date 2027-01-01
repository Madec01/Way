#!/usr/bin/env bash
# Encode the two automated Chromium captures, invoked after the frame generators.
set -eu
out=${1:-../Evolution}
mkdir -p "$out"
if [ -f /tmp/lesson121/1079.jpg ]; then
  ffmpeg -loglevel error -y -framerate 20 -i /tmp/lesson121/%04d.jpg -c:v libx264 -threads 2 -preset veryfast -crf 17 -movflags +faststart -pix_fmt yuv420p "$out/gestes.mp4"
  montage /tmp/lesson121/card??.jpg -background '#090d21' -geometry 480x320+2+2 -tile 3x4 "$out/planche.jpg"
fi
if [ -f /tmp/film121/02973.jpg ]; then
  ffmpeg -loglevel error -y -framerate 12 -i /tmp/film121/%05d.jpg -i tracks/finalbattle/music.mp3 -map 0:v -map 1:a -c:v libx264 -threads 2 -preset veryfast -crf 17 -c:a aac -b:a 192k -pix_fmt yuv420p -movflags +faststart "$out/partie.mp4"
  for t in 59 179; do
    ffmpeg -loglevel error -y -ss "$t" -i "$out/partie.mp4" -t 9 -c:v libx264 -threads 2 -crf 17 -c:a aac -movflags +faststart "$out/breach-$t.mp4"
  done
fi
