#!/bin/bash

case $1 in
    "window")
	rect=$(swaymsg -t get_tree | jq -r '.. | (.nodes? // empty)[] | select(.pid and .visible) | .rect | "\(.x),\(.y) \(.width)x\(.height)"' | slurp)
	;;
    "current")
	rect=$(swaymsg -t get_tree | jq -r '.. | select(.focused? == true) | .rect | "\(.x),\(.y) \(.width)x\(.height)"')
	;;
    "output")
	rect=$(swaymsg -t get_outputs | jq -r '.[] | select(.active) | .rect | "\(.x),\(.y) \(.width)x\(.height)"' | slurp)
	;;
    *)
	rect=$(slurp)
esac

cursor_flag=""
[ "$2" = "cursor" ] && cursor_flag="-c"

grim $cursor_flag -g "$rect" - | wl-copy -t image/png
# grim -g "$rect" screenshot.png
