#!/usr/bin/env bash
# The one command that decides if a task is done. Imports the project, then runs every tests/test_*.gd, a few at a time.
. "$(dirname "$0")/env.sh"; bad=0; export GODOT
out=$("$GODOT" --headless --import 2>&1); echo "$out" | grep -E "SCRIPT ERROR|Parse Error|Failed to load" && bad=1
one() { log=$("$GODOT" --headless -s "res://$1" 2>&1); code=$?
  r=$(echo "$log" | grep -E "PASS|FAIL|SCRIPT ERROR")
  if [ $code -ne 0 ] || echo "$log" | grep -q "SCRIPT ERROR" || ! echo "$log" | grep -q PASS; then printf '%s\n^^ %s failed\n' "$r" "$1"; exit 1; fi; echo "$r"; }
export -f one
ls tests/test_*.gd | xargs -P "${JOBS:-4}" -I{} bash -c 'one {}' || bad=1
[ $bad -eq 0 ] && echo "ALL CHECKS PASS" || echo "CHECKS FAILED"; exit $bad
