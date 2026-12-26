#!/usr/bin/env bash
# PC only, phone on USB. tools/phone.sh run | shot NAME | log | fps
. "$(dirname "$0")/env.sh"; export MSYS_NO_PATHCONV=1; P=com.yoshik.broskiinc; A=${ADB:-adb}
case "$1" in
 run) mkdir -p build && "$GODOT" --headless --export-debug Android build/broski.apk 2>&1 | grep -iE "error|fail"; [ -f build/broski.apk ] || exit 1
      "$A" install -r build/broski.apk && "$A" logcat -c && "$A" shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null && sleep 5 && "$A" logcat -d -s godot:* AndroidRuntime:E | tail -40;;
 shot) mkdir -p shots; touch shots/.gdignore; "$A" exec-out screencap -p > "shots/$2.png"; ls -la "shots/$2.png";;
 log) "$A" logcat -d -s godot:* AndroidRuntime:E | tail -80;;
 fps) "$A" shell dumpsys gfxinfo $P | grep -E "Total frames|Janky|percentile";;
esac
