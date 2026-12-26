# Handoff
Phase: 1 of 5, finished
Last finished task: 1.7
Next step: task 2.1, on the PC with the phone on USB
Broken right now: nothing
Decisions: see PROMPT_AUDIT.md, table B. This copy lives in `wander/broski-inc` on a branch, never push it to that repo's main.
Map: `core/sim.gd` wires the systems and is the only thing the screen, the tests and the bot call. `game/game.gd` is the autoload `Game`
(save, clock, demo). `game/main.gd` frame and messages, `game/tower.gd` floors, `game/pages.gd` the other tabs, `game/ui.gd` the grey pieces.
Demo: `tools/shot.sh NAME SECONDS demo skip=600 tab=crates nobot`. skip plays that many seconds first, nobot stops the bot, also event=ID and odds=CRATE.
Stand-ins: WATCH pays the ad crate without an ad (5.5). Holding a button buys once (3.1). Settings are saved but do nothing yet (5.4).
Not tested here: the online clock check against a real server, only its parsing and rules. Nothing has run on a phone.
Ideas: AUTO staffs the best earners, often far below the newest floor, so the floors on screen can look empty. A "keep my view lively" rule?
