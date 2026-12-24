#!/usr/bin/env bash
# Footage for pci-applications (film.js SLOTS): each slot cut from its stock source (assets/raw, see
# assets/CREDITS.md), conformed to 60 fps, graded toward the PCI films (cooler shadows, warm highlights, a touch less
# saturation, vignette) and written as a JPEG sequence the film loads frame by frame.
#   tools/clips.sh <width> [name...]     960 for the review preview, 3840 for the master
set -euo pipefail
cd "$(dirname "$0")/.."
WID=$1; shift; ONLY=" $* "; HEI=$((WID * 9 / 16))
GRADE="eq=contrast=1.05:saturation=0.9:gamma=0.98,colorbalance=rs=-0.03:bs=0.04:rh=0.03:bh=-0.02,vignette=angle=PI/4.8"
while read -r name src at speed beats extra; do
  [ -z "$name" ] && continue
  [ "$ONLY" != "  " ] && [[ "$ONLY" != *" $name "* ]] && continue
  n=$(python3 -c "print(round($beats*40))")          # 90 bpm: a beat is 2/3 s = 40 frames at 60 fps
  mkdir -p "assets/clips/$name"; rm -f "assets/clips/$name"/*.jpg
  ffmpeg -nostdin -hide_banner -loglevel error -y -ss "$at" -i "assets/raw/$src.mp4" \
    -vf "setpts=PTS/$speed,fps=60,scale=${WID}:${HEI}:force_original_aspect_ratio=increase:flags=lanczos,crop=${WID}:${HEI},${extra:+$extra,}$GRADE" \
    -frames:v "$n" -q:v 3 -start_number 1 "assets/clips/$name/%04d.jpg"
  echo "$name: $(ls "assets/clips/$name" | wc -l)/$n"
done <<'LIST'
open x_mixkit_poles30219 2 1 6
line t_aerialtowers35168479 0.6 1 8
spin t_below31971852 6 1.2 4
htls t_forest39197838 10 1 4
yard s_infra30915831 4 1 3
bay s_transf10008320 3.5 1 3
wind g_solarwind9789882 0.5 1 2
solar g_solar12858696 4 1 2
rail r_passing12955565 6.5 1 3
route r_woods27893900 2 1 3
dig u_excav38780370 9 1 8
city c_night27869574 2 1 4
dusk t_golden31008623 5 1 8
LIST
