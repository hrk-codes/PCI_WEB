#!/usr/bin/env bash
# Real machine footage for the making act (film.js FOOTAGE): from upscaled crops of reference clip 3, conform each
# piece to its slot at 60 fps (motion-interpolated), scale to 3840x2160, grade it to the film (cooler shadows, warm
# highlights, a touch less saturation, vignette, fine grain) and write a JPEG sequence the film loads frame by frame.
#
#   tools/clips.sh <upscaled dir: <name>/0000.png...> <out dir: pci-exhibition/assets/clips>
#
# Each line: name  first-frame  speed  slot-seconds  crop-x  crop-y   (source is 24 fps, 2880x1620; the crop is a
# 2160x1215 window, so only the machine shows, not the hall around it)
set -euo pipefail
UP=$1; OUT=$2
GRADE="eq=contrast=1.07:saturation=0.9:gamma=0.97,colorbalance=rs=-0.03:bs=0.04:rh=0.03:bh=-0.02,vignette=angle=PI/4.6,noise=alls=5:allf=t"
while read -r name first speed slot cx cy; do
  [ -z "$name" ] && continue
  n=$(python3 -c "print(round($slot*60))")
  mkdir -p "$OUT/$name"; rm -f "$OUT/$name"/*.jpg
  ffmpeg -nostdin -hide_banner -loglevel error -y -framerate 24 -start_number "$first" -i "$UP/$name/%04d.png" \
    -vf "crop=2160:1215:$cx:$cy,setpts=PTS/$speed,tpad=stop_mode=clone:stop_duration=1,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,scale=3840:2160:flags=lanczos,$GRADE" \
    -frames:v "$n" -q:v 2 -start_number 1 "$OUT/$name/%04d.jpg"
  echo "$name: $(ls "$OUT/$name" | wc -l)/$n frames"
done <<'EOF'
rolling 0 0.944 1.5 0 405
drawing 0 0.93 3.0 360 405
extrusion 0 1.0 1.125 720 405
trough 2 1.0 1.875 360 405
drum 0 1.0 1.5 360 202
EOF
