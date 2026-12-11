#!/bin/sh
set -eu
# Each Blender sequence starts at frame one. Reject truncated renders.
for spec in midnight:144 cabinet2:84 distress:288 launch:120 sortie:192; do
  test -s "/tmp/echofall-${spec%:*}/f$(printf '%04d' "${spec#*:}").png" || { echo "Incomplete Blender shot $spec"; exit 1; }
done
"${FFMPEG:-ffmpeg}" -y -loglevel error \
 -framerate 24 -i /tmp/echofall-midnight/f%04d.png \
 -framerate 16 -i /tmp/echofall-cabinet2/f%04d.png \
 -framerate 18 -i /tmp/echofall-distress/f%04d.png \
 -framerate 24 -i /tmp/echofall-launch/f%04d.png \
 -framerate 24 -i /tmp/echofall-sortie/f%04d.png \
 -i /tmp/echofall-overture.wav \
 -filter_complex "[0:v][1:v][2:v][3:v][4:v]concat=n=5:v=1:a=0,fps=24,format=yuv420p,median=radius=2:enable='between(t,11.25,27.24)',median=radius=1:enable='between(t,6,11.24)+between(t,32.25,40.25)',hqdn3d=7:5:6:5,unsharp=5:5:0.45,fade=in:d=0.45,fade=out:st=39.9:d=0.35,tpad=stop_mode=add:stop_duration=3,ass=scripts/film.ass[film]" \
 -map '[film]' -map 5:a -t 43 -c:a aac -b:a 160k -c:v libx264 -threads 8 -crf 20 -maxrate 3400k -bufsize 5400k -pix_fmt yuv420p -movflags +faststart /tmp/echofall-film.mp4
cp /tmp/echofall-film.mp4 public/launch.mp4
