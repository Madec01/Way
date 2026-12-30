set -eu
dest=docs/choir81
src=../a81
ffmpeg -v error -y -framerate 16 -i "$src/motionmoviewide%d.jpg" -ss 183.658 -i tracks/finalbattle/music.mp3 -t 64.102 -c:v libx264 -threads 3 -crf 16 -preset fast -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$dest/traversee.mp4"
for range in '18.342 9 202' '46.342 5 230';do
 set -- $range
 ffmpeg -v error -y -ss "$1" -t "$2" -i "$dest/traversee.mp4" -filter_complex "[0:v]crop=252:226:0:0,scale=504:452:flags=lanczos,split[a][b];[a]setpts=PTS-STARTPTS[v1];[b]setpts=2*(PTS-STARTPTS)[v2];[v1][v2]concat=n=2:v=1:a=0[v];[0:a]apad=pad_dur=$((2*$2))[a]" -map '[v]' -map '[a]' -t "$((3*$2))" -r 16 -c:v libx264 -threads 3 -preset fast -crf 16 -c:a aac -b:a 192k -movflags +faststart "$dest/chant$3.mp4"
done
ffprobe -v error -show_entries stream=codec_type,duration,nb_frames,avg_frame_rate,start_time -of json "$dest/traversee.mp4" > "$dest/run/film.json"
