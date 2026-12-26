#!/usr/bin/env bash
# The one command that decides if a task is done. Imports the project, then runs every tests/test_*.gd.
. "$(dirname "$0")/env.sh"; bad=0
out=$("$GODOT" --headless --import 2>&1); echo "$out" | grep -E "SCRIPT ERROR|Parse Error|Failed to load" && bad=1
for t in tests/test_*.gd; do
  log=$("$GODOT" --headless -s "res://$t" 2>&1); code=$?
  echo "$log" | grep -E "PASS|FAIL|SCRIPT ERROR"
  if [ $code -ne 0 ] || echo "$log" | grep -q "SCRIPT ERROR"; then bad=1; echo "^^ $t failed"; fi
done
[ $bad -eq 0 ] && echo "ALL CHECKS PASS" || echo "CHECKS FAILED"; exit $bad
