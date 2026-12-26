#!/usr/bin/env bash
# tools/shot.sh NAME SECONDS [scene args]   -> shots/NAME.png, the frame at that second. Works in the cloud, no phone needed.
. "$(dirname "$0")/env.sh"; n=$1; s=$2; shift 2; tmp=$(mktemp -d); mkdir -p shots; touch shots/.gdignore; touch shots/.gdignore
run=(); command -v xvfb-run >/dev/null && run=(xvfb-run -a -s "-screen 0 1080x2400x24")
"${run[@]}" "$GODOT" --resolution 1080x2400 --write-movie "$tmp/f.png" --fixed-fps 10 --quit-after $((s*10+1)) -- "$@" 2>&1 | grep -E "SCRIPT ERROR|Parse Error"
last=$(ls "$tmp"/f*.png 2>/dev/null | tail -1); [ -n "$last" ] && mv "$last" "shots/$n.png" && echo "shots/$n.png"; rm -rf "$tmp"
