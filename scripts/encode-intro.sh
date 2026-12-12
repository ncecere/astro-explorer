#!/bin/sh
set -eu
# Both sequences are rendered at 60 fps, with zero-based frame names.
for spec in pier:674 flight:1739; do
 for i in $(seq 0 "${spec#*:}"); do
  test -s "/tmp/echofall-${spec%:*}/f$(printf '%04d' "$i").jpg" || { echo "Missing frame $spec $i"; exit 1; }
 done
done
"${FFMPEG:-ffmpeg}" -y -loglevel error \
 -framerate 60 -i /tmp/echofall-pier/f%04d.jpg \
 -framerate 60 -i /tmp/echofall-flight/f%04d.jpg \
 -i /tmp/echofall-overture.wav \
 -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0,scale=1920:1080:in_range=full:out_range=tv,format=yuv420p,setsar=1,fps=60,fade=in:d=0.32,fade=out:st=39.97:d=0.28,tpad=stop_mode=add:stop_duration=3,ass=scripts/film.ass[film]" \
 -map '[film]' -map 2:a -t 43 -af loudnorm=I=-18:TP=-2.5:LRA=11,volume=-2.2dB -ar 44100 -c:a aac -b:a 160k -c:v libx264 -threads 8 -crf 20 -maxrate 6000k -bufsize 12000k -pix_fmt yuv420p -movflags +faststart /tmp/echofall-film.mp4
cp /tmp/echofall-film.mp4 media/port-mercy.mp4
