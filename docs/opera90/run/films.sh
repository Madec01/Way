set -eu
dest="$(cd "$(dirname "$0")/.." && pwd)"
master="$PWD/tracks/attraction2/music.mp3"
cd "$1"
encode(){ ffmpeg -y -loglevel error -filter_threads 1 -threads 1 "$@" -threads 1 -c:v libx264 -preset veryfast -crf 24 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$target.mp4"; }
target="$dest/attraction2"
encode -framerate 8 -i 90attraction2moviewide%d.jpg -i "$master" -t 166.253515
for start in 48 96 140;do
 target="$dest/drop$start"
 duration=16
 if [ "$start" = 140 ];then duration=26.253515;fi
 encode -ss "$start" -i "$dest/attraction2.mp4" -t "$duration"
done
test -s 90attraction2claywide377.jpg
target="$dest/volumes"
encode -framerate 6 -i 90attraction2claywide%d.jpg -an
