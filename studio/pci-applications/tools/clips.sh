#!/usr/bin/env bash
# Footage for pci-applications (film.js SLOTS): each slot cut from its stock source (assets/raw, see
# assets/CREDITS.md), conformed to 60 fps, graded toward the PCI films (cooler shadows, warm highlights, a touch less
# saturation, vignette) and written as a JPEG sequence the film loads frame by frame.
#   tools/clips.sh <width> [name...]     960 for the review preview, 1920 for the 1080p cut, 3840 for the master
# fields: name source in-point speed beats pre-crop(before scaling, or -) extra-filters
set -euo pipefail
cd "$(dirname "$0")/.."
WID=$1; shift; ONLY=" $* "; HEI=$((WID * 9 / 16))
GRADE="eq=contrast=1.05:saturation=0.9:gamma=0.98,colorbalance=rs=-0.03:bs=0.04:rh=0.03:bh=-0.02,vignette=angle=PI/4.8"
while read -r name src at speed beats pre extra; do
  [ "$pre" = "-" ] && pre=""
  [ -z "$name" ] && continue
  [ "$ONLY" != "  " ] && [[ "$ONLY" != *" $name "* ]] && continue
  n=$(python3 -c "print(round($beats*40))")          # 90 bpm: a beat is 2/3 s = 40 frames at 60 fps
  mkdir -p "assets/clips/$name"; rm -f "assets/clips/$name"/[0-9]*.jpg   # frames only: the w*.jpg wire masks stay
  if [ -n "${SR:-}" ] && [[ " $SR " == *" $name "* ]]; then
    # a low-resolution source for the master: conform natively, Real-ESRGAN x4 (tools/sr4k.py), then grade
    T="assets/sr/$name"; mkdir -p "$T/src"
    [ "$(ls "$T/src" | wc -l)" -ge "$n" ] || ffmpeg -nostdin -hide_banner -loglevel error -y -ss "$at" -i "assets/raw/$src.mp4" \
      -vf "setpts=PTS/$speed,fps=60${pre:+,$pre}" -frames:v "$n" -start_number 1 "$T/src/%04d.png"
    uv run -q tools/sr4k.py "$SR_W/x4v3.pth" "$SR_W/w2/wdn.pth" "$T/src" "$T/up" >&2
    ffmpeg -nostdin -hide_banner -loglevel error -y -framerate 60 -start_number 1 -i "$T/up/%04d.png" \
      -vf "scale=${WID}:${HEI}:flags=lanczos,${extra:+$extra,}$GRADE" -q:v 2 -start_number 1 "assets/clips/$name/%04d.jpg"
    echo "$name: $(ls "assets/clips/$name"/[0-9]*.jpg | wc -l)/$n (sr)"; continue
  fi
  ffmpeg -nostdin -hide_banner -loglevel error -y -ss "$at" -i "assets/raw/$src.mp4" \
    -vf "setpts=PTS/$speed,fps=60,${pre:+$pre,}scale=${WID}:${HEI}:force_original_aspect_ratio=increase:flags=lanczos,crop=${WID}:${HEI},${extra:+$extra,}$GRADE" \
    -frames:v "$n" -q:v 3 -start_number 1 "assets/clips/$name/%04d.jpg"
  echo "$name: $(ls "assets/clips/$name"/[0-9]*.jpg | wc -l)/$n"
done <<'LIST'
open x_mixkit_poles30219 2 1 6 -
line t_aerialtowers35168479 0.6 1 7 -
kv c_bird39471454 0.2 1 4 -
htls t_forest39197838 10 1 4 -
yard s_infra30915831 4 1 3 -
bay s_transf10008320 3.5 1 3 -
wind g_solarwind9789882 0.5 1 2 -
solar g_solar12858696 4 1 2 -
rail r_passing12955565 6.5 1 4 -
cat r_country40849537 0 1 3.5 -
grid d_inter41024595 2 1 8 -
street a_morning29906907 0 0.8 6 crop=iw*0.57:ih*0.57:iw*0.2:0
dusk t_golden31008623 5 1 8 -
LIST
