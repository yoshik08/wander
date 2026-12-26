#!/usr/bin/env bash
# Finds Godot 4.8. Cloud: installed by setup_cloud.sh. Windows: set GODOT in tools/local.env (git-ignored).
cd "$(dirname "${BASH_SOURCE[0]}")/.."
[ -f tools/local.env ] && . tools/local.env
GODOT="${GODOT:-$HOME/godot/Godot_v4.8-stable_linux.x86_64}"
[ -f "$GODOT" ] || { echo "Godot 4.8 not found at: $GODOT"; exit 1; }
