#!/usr/bin/env bash
# The exhibition film with the applications film inside it (v10, 159.67 s): the applications film, rendered in embed
# mode (RENDER_QUERY=embed=1, 0 to b52 = 34.667 s, no end card, unnumbered chapters, the host's chapter bar handing
# over at both ends), cut in at 111.0 s, between 05 TRUSTED BY and 06 REACH. The exhibition film's 4K chunks are
# stream-copied; only the chunk the cut falls in (108-120 s) is split and re-encoded, with the renderer's settings.
#   RENDER_QUERY=embed=1 node tools/render.mjs --film pci-applications --scale 2 --video-only --range 0:34.666667
#   tools/merge_applications.sh            -> out/pci-exhibition/pci-exhibition_v10_4k.mp4 (+ _send, under 400 MB)
set -euo pipefail
cd "$(dirname "$0")/.."
C=out/pci-exhibition/chunks; APP=out/pci-applications/range_4k_0-34.666667.mp4; T=out/pci-exhibition/merge; mkdir -p "$T"
ENC=(-c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv)
# the chunk at 108-120 s, split at 111 s (frame 180)
[ -f "$T/c108a.mp4" ] || ffmpeg -nostdin -v error -y -i "$C/c_4k_108.mp4" -vf "trim=start_frame=0:end_frame=180,setpts=PTS-STARTPTS" "${ENC[@]}" -an "$T/c108a.mp4"
[ -f "$T/c108b.mp4" ] || ffmpeg -nostdin -v error -y -i "$C/c_4k_108.mp4" -vf "trim=start_frame=180,setpts=PTS-STARTPTS" "${ENC[@]}" -an "$T/c108b.mp4"
L="$T/list.txt"; : > "$L"
for a in 000 012 024 036 048 060 072 084 096; do echo "file '$PWD/$C/c_4k_$a.mp4'" >> "$L"; done
echo "file '$PWD/$T/c108a.mp4'" >> "$L"; echo "file '$PWD/$APP'" >> "$L"; echo "file '$PWD/$T/c108b.mp4'" >> "$L"; echo "file '$PWD/$C/c_4k_120.mp4'" >> "$L"
# sound: the exhibition mix to 111 s, the applications mix to b52, the exhibition mix from 111 s (micro-fades at the joins)
ffmpeg -nostdin -v error -y -i pci-exhibition/audio/mix.wav -i pci-applications/audio/mix.wav -filter_complex "
  [0:a]aresample=48000,atrim=0:111,asetpts=PTS-STARTPTS,afade=t=out:st=110.988:d=0.012[a];
  [1:a]aresample=48000,atrim=0:34.666667,asetpts=PTS-STARTPTS,afade=t=in:d=0.008,afade=t=out:st=34.652:d=0.014[b];
  [0:a]aresample=48000,atrim=111,asetpts=PTS-STARTPTS,afade=t=in:d=0.01[c];
  [a][b][c]concat=n=3:v=0:a=1[o]" -map "[o]" -c:a pcm_s24le "$T/mix.wav"
ffmpeg -nostdin -v error -y -f concat -safe 0 -i "$L" -i "$T/mix.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 \
  -movflags +faststart -shortest out/pci-exhibition/pci-exhibition_v10_4k.mp4
echo "master -> out/pci-exhibition/pci-exhibition_v10_4k.mp4"
# a copy under 400 MB to send
ffmpeg -nostdin -v error -y -i out/pci-exhibition/pci-exhibition_v10_4k.mp4 -c:v libx264 -preset medium -profile:v high -pix_fmt yuv420p \
  -b:v 19M -maxrate 26M -bufsize 52M -g 120 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -movflags +faststart -c:a copy out/pci-exhibition/pci-exhibition_v10_4k_send.mp4
echo "send copy -> out/pci-exhibition/pci-exhibition_v10_4k_send.mp4"
