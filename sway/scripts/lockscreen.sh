#!/bin/sh

args=""
for out in $(swaymsg -t get_outputs | jq -r '.[] | select(.active) | .name'); do
    img=/tmp/lock-$out.png
    grim -o "$out" -t ppm - | ffmpeg -y -loglevel error -f image2pipe -i - \
        -vf "scale=iw*0.10:ih*0.10,scale=iw*10:ih*10:flags=neighbor" \
        "$img" &
    args="$args -i $out:$img"
done
wait

swaylock -efFkl $args
