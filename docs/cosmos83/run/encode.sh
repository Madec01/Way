set -eu
d=docs/cosmos83
ffmpeg -loglevel error -y -framerate 12 -i bmoviewide%d.jpg -i tracks/attraction2/music.mp3 -t 166.2535147 -c:v libx264 -preset fast -crf 18 -threads 3 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$d/full.mp4"
for s in "48 29 conjunction" "88 35 rupture" "134 32.2535147 bloom"; do
 set -- $s
 ffmpeg -loglevel error -y -ss "$1" -i "$d/full.mp4" -ss "$1" -i tracks/attraction2/music.mp3 -map 0:v -map 1:a -t "$2" -c:v libx264 -preset fast -crf 17 -threads 3 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$d/$3.mp4"
done
