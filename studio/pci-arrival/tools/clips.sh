#!/bin/bash
# Cuts the real footage and the Blender sequences into 60 fps 1920x1080 frames: assets/clips/<name>/NNNN.jpg
#   tools/clips.sh [name...]
cd "$(dirname "$0")/.." || exit 1
R=assets/raw; O=assets/clips; ARR=${ARR:-/tmp/arr}
enc(){ n=$1; shift; mkdir -p $O/$n; rm -f $O/$n/*.jpg; nice ffmpeg -v error -y "$@" -q:v 2 -start_number 0 $O/$n/%04d.jpg; echo "$n $(ls $O/$n | wc -l)"; }
COOL="colorbalance=rs=-.10:gs=.0:bs=.10:rm=-.08:bm=.06:rh=-.03:bh=.02,eq=contrast=1.12:saturation=.85:brightness=-.015"
# bloom: the highlights, blurred wide, screened back over the picture
bloom(){ echo "split=3[a][b][c];[b]curves=all='0/0 .55/0 1/1',gblur=sigma=$2[b1];[c]curves=all='0/0 .7/0 1/1',gblur=sigma=$3[c1];[a][b1]blend=all_mode=screen:all_opacity=$1[d];[d][c1]blend=all_mode=screen:all_opacity=$1"; }
MCI="minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1"
cut(){ case $1 in
  storm_a) enc $1 -ss 21.27 -t 1.7 -i $R/5116864.mp4 -vf "crop=iw*.74:ih*.74:iw*.22:ih*.05,hqdn3d=5:4:9:9,scale=1920:1080:flags=lanczos,$COOL,framerate=60" ;;
  storm_b) enc $1 -ss 1.30 -t 2.45 -i $R/32943917.mp4 -vf "crop=iw*.68:ih*.68:0:ih*.25,hqdn3d=4:3:6:6,scale=1920:1080:flags=lanczos,$COOL" ;;
  fire_a) enc $1 -ss 0.95 -t 1.8 -i $R/5121750.mp4 -vf "crop=iw*.80:ih*.80:0:0,scale=1920:1080:flags=lanczos,eq=contrast=1.08:saturation=1.05,framerate=60" ;;
  fire_b) enc $1 -ss 3.6 -t 1.8 -i $R/5121754.mp4 -vf "crop=iw*.66:ih*.66:iw*.31:ih*.06,scale=1920:1080:flags=lanczos,colorbalance=rh=.06:bh=-.12:rm=.05:bm=-.08,eq=contrast=1.08,framerate=60" ;;
  fire_c) enc $1 -ss 4.2 -t 1.8 -i $R/5121753.mp4 -vf "crop=iw*.86:ih*.86:iw*.02:ih*.06,scale=1920:1080:flags=lanczos,colorbalance=rh=.05:bh=-.10:rm=.04:bm=-.06,eq=contrast=1.1,framerate=60" ;;
  sparks) enc $1 -ss 1 -t 5 -i $R/m3463.mp4 -vf "scale=1920:1080,framerate=60" ;;
  mark|strike|storm|hot) enc $1 -framerate 30 -i $ARR/$1/%04d.png -filter_complex "[0]format=gbrp,$MCI,$(bloom .55 14 60),format=yuvj444p" ;;
  landmark) mkdir -p $O/$1; rm -f $O/$1/*; nice ffmpeg -v error -y -framerate 30 -i $ARR/landmark/%04d.png -vf "scale=1400:-1" -start_number 0 $O/$1/%04d.png; echo "$1 $(ls $O/$1 | wc -l)" ;;
  inside) rm -rf $ARR/inside; mkdir -p $ARR/inside; for f in $ARR/inside_a/*.png; do nice ffmpeg -v error -y -i $f -vf "scale=1920:1080:flags=lanczos" $ARR/inside/$(basename $f); done; cp $ARR/inside_b/*.png $ARR/inside/
    enc $1 -framerate 30 -i $ARR/inside/%04d.png -filter_complex "[0]format=gbrp,$MCI,$(bloom .5 14 60),format=yuvj444p" ;;
  city) nice uv run -q tools/city.py ;;
esac; }
for n in ${@:-storm_a storm_b fire_a fire_b fire_c sparks city}; do cut $n; done
