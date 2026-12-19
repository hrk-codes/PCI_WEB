#!/usr/bin/env bash
# Real machine footage for the making chapter (film.js FOOTAGE): upscaled frames (x4, Real-ESRGAN) of the client's
# clips, each conformed to its slot at 60 fps (motion-interpolated), sized to 3840x2160, graded to the film (cooler
# shadows, warm highlights, a touch less saturation, vignette, fine grain) and written as the JPEG sequence the film
# loads frame by frame. Copper wire is turned to aluminium (tools/copper_lut.py) where the line says al.
#   tools/footage.sh <ref3 upscaled dir> <last-year upscaled dir> <out: pci-exhibition/assets/clips> [name...]
# (names: only those clips)
# haul: tools/plateblur.py then blanks the machine nameplate (tracked, so no maker's name shows).
# warehouse: cropped to 90 % so the edge of a burned-in caption never rises in at the bottom.
# Line: name  source(ref3|prev)  first-frame  speed  slot-seconds  crop  colour(al|-)  [frames dir, if not the name]
#   prev frames are upscaled from the full-resolution crop of the 1080p source (not a half-size copy).
#   ref3 frames are 24 fps 2880x1620 (a 2160x1215 window is used); prev frames are 25 fps 3840x2160.
set -euo pipefail
R3=$1; PREV=$2; OUT=$3; shift 3; ONLY=" $* "
LUT=$(mktemp --suffix .cube); python3 "$(dirname "$0")/copper_lut.py" "$LUT"
GRADE="eq=contrast=1.06:saturation=0.92:gamma=0.97,colorbalance=rs=-0.03:bs=0.04:rh=0.03:bh=-0.02,vignette=angle=PI/4.6,noise=alls=4:allf=t"
while read -r name src first speed slot crop al from; do
  [ -z "$name" ] && continue
  [ "$ONLY" != "  " ] && [[ "$ONLY" != *" $name "* ]] && continue
  n=$(python3 -c "print(round($slot*60))")
  if [ "$src" = ref3 ]; then dir=$R3/$name; fps=24; else dir=$PREV/${from:-$name}; fps=25; fi
  col=$([ "$al" = al ] && echo "lut3d=file=$LUT," || echo "")
  mkdir -p "$OUT/$name"; rm -f "$OUT/$name"/*.jpg
  ffmpeg -nostdin -hide_banner -loglevel error -y -framerate $fps -start_number "$first" -i "$dir/%04d.png" \
    -vf "crop=$crop,setpts=PTS/$speed,tpad=stop_mode=clone:stop_duration=1,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,scale=3840:2160:flags=lanczos,${col}$GRADE" \
    -frames:v "$n" -q:v 2 -start_number 1 "$OUT/$name/%04d.jpg"
  echo "$name: $(ls "$OUT/$name" | wc -l)/$n frames"
done <<'LIST'
rolling prev 0 0.5 1.5 3840:2160:0:0 al spool
drawing prev 0 0.69 3.0 3840:2160:0:0 al whitemc
capstan prev 0 0.96 1.5 3840:2160:0:0 -
strander prev 0 0.69 3.75 3840:2160:0:0 al
cage prev 0 0.96 1.5 3840:2160:0:0 al
extrusion prev 0 1.0 1.5 3840:2160:0:0 - teal
extrude prev 0 0.96 1.5 3840:2160:0:0 -
trough ref3 2 1.0 1.5 2160:1215:360:405 -
haul prev 0 0.96 1.5 3840:2160:0:0 -
drum ref3 0 0.89 2.25 2160:1215:360:202 -
reddrum prev 0 0.63 2.25 3840:2160:0:0 -
condrum prev 0 0.92 2.25 3840:2160:0:0 -
warehouse prev 0 0.63 2.25 3456:1944:0:0 -
hall prev 0 0.8 2.25 3840:2160:0:0 -
machine prev 21 0.37 2.25 3840:2160:0:0 -
yellow prev 0 0.54 2.25 3840:2160:0:0 -
aluwind prev 0 0.73 1.5 3840:2160:0:0 -
LIST
rm -f "$LUT"
