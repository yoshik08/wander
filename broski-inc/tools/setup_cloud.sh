#!/usr/bin/env bash
# Cloud only. Safe to run twice. Installs Godot 4.8, a virtual screen, and the offline class reference.
set -e
D="$HOME/godot"; V=4.8-stable; B="$D/Godot_v${V}_linux.x86_64"; mkdir -p "$D"
if [ ! -f "$B" ]; then
  curl -fsSL -o "$D/g.zip" "https://github.com/godotengine/godot-builds/releases/download/$V/Godot_v${V}_linux.x86_64.zip"
  (cd "$D" && unzip -oq g.zip && rm g.zip)
fi
command -v xvfb-run >/dev/null || { apt-get update -qq && apt-get install -y -qq xvfb libgl1-mesa-dri libgl1 libxcursor1 libxinerama1 libxrandr2 libxi6 fontconfig >/dev/null; }
[ -d "$D/api/doc/classes" ] || { mkdir -p "$D/api" && "$B" --headless --doctool "$D/api" >/dev/null 2>&1; }
"$B" --headless --version; echo "class reference: $D/api/doc/classes (one XML per class)"
