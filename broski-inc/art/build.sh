#!/usr/bin/env bash
# Carves every drawing into the reference project, then takes one picture of it.
set -e; cd "$(dirname "$0")"; P=$(command -v python3 || command -v python); R=../art_reference
$P broskis.py $R/art/broskis; $P phones.py $R/art/phones; $P rooms_ui.py $R/art/ui; rm -f $R/art/*/*_flat.svg
cd ..; . tools/env.sh; "$GODOT" --headless --path art_reference --import 2>&1 | grep -E "SCRIPT ERROR|Parse Error" || true
mkdir -p shots; touch shots/.gdignore; t=$(mktemp -d); run=(); command -v xvfb-run >/dev/null && run=(xvfb-run -a -s "-screen 0 1080x2400x24")
"${run[@]}" "$GODOT" --path art_reference --write-movie "$t/f.png" --fixed-fps 10 --quit-after 22 2>&1 | grep -E "SCRIPT ERROR" || true
mv "$(ls "$t"/f*.png | tail -1)" shots/reference.png; rm -rf "$t"; echo shots/reference.png
