# Broski Inc.
Vertical idle tycoon, Godot 4.8, typed GDScript. Full spec: BROSKI_INC_BUILD_PROMPT.md (read only the section your task names).

## Start of every session
1. `git log --oneline -5`, then read HANDOFF.md and tasks.json
2. Cloud: `bash tools/setup_cloud.sh`
3. `bash tools/check.sh` must pass before you add anything
4. Take the first task whose status is "todo". One task at a time.

## Commands
- Check everything: `bash tools/check.sh`
- Screenshot without a phone: `bash tools/shot.sh NAME SECONDS`
- On the phone: `bash tools/phone.sh run`, then `shot NAME`, `log`, `fps`

## Rules
- Done means the task's check passed and you showed its output. Then set status "done" and fill "evidence" in tasks.json, update HANDOFF.md, commit, push to main. No PRs.
- In tasks.json change only `status` and `evidence`.
- Same error twice: stop trying variations. Use the task's fallback, set status "blocked" with the exact error, go on.
- Unsure a Godot method exists? Look it up in `~/godot/api/doc/classes/<Class>.xml` (make it with `--doctool`). For plugins, open the installed plugin source.
- Never change numbers in core/economy.gd or text in data/*.json. If the economy test fails, your code is wrong, not the numbers.
- Only build what the task says. New ideas go under "Ideas" in HANDOFF.md.
- Every price and balance in the game is $. Workers are "broskis".
- No Apple names, logos, product shapes or real people's faces anywhere.
