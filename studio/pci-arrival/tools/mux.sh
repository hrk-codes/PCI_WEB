#!/bin/bash
# tools/mux.sh <n> <video> <name>: scene n's picture + audio/mix_n.wav -> out/pci-arrival/option-n_<name>_1080p.mp4
cd "$(dirname "$0")/../.." || exit 1
o=out/pci-arrival/option-$1_$3_1080p.mp4
ffmpeg -v error -y -i "$2" -i pci-arrival/audio/mix_$1.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$o" && ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration,pix_fmt -show_entries format=duration,size -of compact "$o" && echo "$o"
