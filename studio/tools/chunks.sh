#!/usr/bin/env bash
# Crash-safe full render: the film in 12 s chunks (each its own --range video), skipping chunks already finished and
# retrying failed ones, then joined frame-exact and muxed with the mix. Re-run it to resume.
#   tools/chunks.sh <film> <scale> <fps>        e.g. tools/chunks.sh pci-exhibition 2 60
set -u
FILM=${1:-pci-exhibition}; SCALE=${2:-2}; FPS=${3:-60}
cd "$(dirname "$0")/.."
DUR=$(node -e "console.log(require('./$FILM/film.json').duration)")
SUF=$([ "$SCALE" = 2 ] && echo _4k || echo "")
OUT=out/$FILM; mkdir -p "$OUT/chunks"
LIST="$OUT/chunks/list.txt"; : > "$LIST"
for ((a = 0; a < DUR; a += 12)); do
  b=$(( a + 12 < DUR ? a + 12 : DUR ))
  want=$(( (b - a) * FPS ))
  dst="$OUT/chunks/c${SUF}_$(printf %03d $a).mp4"
  for try in 1 2 3; do
    w=$(( ${CHUNK_WORKERS:-4} + 1 - try )); [ $w -lt 1 ] && w=1   # 4 workers (or CHUNK_WORKERS), then one fewer per retry after a crash
    have=$( [ -f "$dst" ] && ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$dst" || echo 0)
    [ "$have" = "$want" ] && break
    echo "$(date +%T) chunk $a-$b ($want frames), try $try"
    node tools/render.mjs --film "$FILM" --scale "$SCALE" --fps "$FPS" --workers "$w" --video-only --range "$a:$b" \
      && mv "$OUT/range${SUF}_$a-$b.mp4" "$dst"
  done
  have=$( [ -f "$dst" ] && ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$dst" || echo 0)
  [ "$have" = "$want" ] || { echo "chunk $a-$b failed after 3 tries"; exit 1; }
  echo "file '$(basename "$dst")'" >> "$LIST"
done
ffmpeg -nostdin -v error -y -f concat -safe 0 -i "$LIST" -i "$FILM/audio/mix.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 \
  -movflags +faststart -shortest "$OUT/$FILM$SUF.mp4" && echo "$(date +%T) done -> $OUT/$FILM$SUF.mp4"
