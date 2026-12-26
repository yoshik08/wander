# Broski Inc.
Vertical idle tycoon, Godot 4.8, typed GDScript. Full spec: BROSKI_INC_BUILD_PROMPT.md (read only the section your task names).

## If Yoshik pastes the build prompt again
The prompt is already in this repo and Phase 1 is done. Do not start over, do not run its unpack command, do not replace
BROSKI_INC_BUILD_PROMPT.md with the pasted copy. Read what he asks for, then go to "Start of every session". tasks.json says where you are.

## Start of every session
1. `git log --oneline -5`, then read HANDOFF.md and tasks.json
2. Cloud: `bash tools/setup_cloud.sh`
3. `bash tools/check.sh` must pass before you add anything
4. Take the first task whose status is "todo". One task at a time.

## Commands
- Check everything: `bash tools/check.sh`
- Screenshot without a phone: `bash tools/shot.sh NAME SECONDS`
- On the phone: `bash tools/phone.sh run`, then `shot NAME`, `log`, `fps`

## Several phases without stopping
When Yoshik says so ("do p2 to p5 without stopping"), that replaces every "stop at the end of the phase" and "then wait":
1. Go through tasks.json from the first "todo" to 5.8. After a phase, write its report into HANDOFF.md, push, and start the next one in the same turn.
2. Never end the turn to ask, report or suggest a new session while a "todo" is left. Give short progress lines between tasks.
3. Something only Yoshik can do never stops the run. Build all that can be built, put his step under "Needs Yoshik" in HANDOFF.md, go on.
4. No phone connected (`adb devices` is empty, or this is the cloud)? Do not wait for one. Build it, check it with `tools/shot.sh`, contact sheets
   and tests that click the real scene like tests/test_play.gd. If the task's check names the phone, set "blocked" with evidence
   "built, checked in the cloud: ..., open: phone check". Never write "done" for a check that did not run.
5. With a phone connected, first run the open phone checks of earlier tasks and turn them to "done".
6. Two strikes and the fallbacks work as always. A blocked task is not a reason to stop.
7. After 5.8: `bash tools/check.sh` once more, then one final report: works, blocked, open phone checks, "Needs Yoshik".

Even then, never without Yoshik: uploading or publishing anything to Google Play, creating accounts, spending money, inventing AdMob or product
IDs (use Google's public test IDs), or committing a keystore or password.

## Rules
- Done means the task's check passed and you showed its output. Then set status "done" and fill "evidence" in tasks.json, update HANDOFF.md, commit, push to main (or to the branch your session was given). No PRs.
- In tasks.json change only `status` and `evidence`.
- Same error twice: stop trying variations. Use the task's fallback, set status "blocked" with the exact error, go on.
- Unsure a Godot method exists? Look it up in `~/godot/api/doc/classes/<Class>.xml` (make it with `--doctool`). For plugins, open the installed plugin source.
- Never change numbers in core/economy.gd or text in data/*.json. If the economy test fails, your code is wrong, not the numbers.
- Only build what the task says. New ideas go under "Ideas" in HANDOFF.md.
- Every price and balance in the game is $. Workers are "broskis".
- No Apple names, logos, product shapes or real people's faces anywhere.
