# Handoff
Phase: 1 of 5, finished
Last finished task: 1.7
Next step: task 2.1, on the PC with the phone on USB
Broken right now: nothing
Decisions: see PROMPT_AUDIT.md, table B. They are settled, do not reopen them.
Map: `core/sim.gd` wires the systems and is the only thing the screen, the tests and the bot call. `game/game.gd` is the autoload `Game`
(save, clock, demo). `game/main.gd` frame and messages, `game/tower.gd` floors, `game/pages.gd` the other tabs, `game/ui.gd` the grey pieces.
Demo: `tools/shot.sh NAME SECONDS demo skip=600 tab=crates nobot`. skip plays that many seconds first, nobot stops the bot, also event=ID and odds=CRATE.
Stand-ins: WATCH pays the ad crate without an ad (5.5). Holding a button buys once (3.1). Settings are saved but do nothing yet (5.4).
Not tested here: the online clock check against a real server, only its parsing and rules. Nothing has run on a phone.
Ideas: AUTO staffs the best earners, often far below the newest floor, so the floors on screen can look empty. A "keep my view lively" rule?

## Needs Yoshik
- Before 5.5 goes live: the paid Ethereal crate and Brazil's loot box law (PROMPT_AUDIT.md, A1). Until he decides, build the product but keep its
  button hidden behind one constant that is off. Free, ad and game-cash crates stay.
- Before the store page: are the names "Steve Jobless" and "Tim Cooked" fine (A2)? Until then keep the text as it is.
- 5.8: keystore, Play Console, AdMob IDs, content rating, 12 testers for 14 days, and confirming the package name `com.yoshik.broskiinc`.

## Machines
- Cloud (seen 2026-12-26): Java, Godot 4.8, its export templates (1.35 GB), Maven, Gradle and the Android SDK (dl.google.com) can be reached, so
  2.1 can try a debug APK there. Installing and playing it still needs a phone. If a host is refused, mark the task blocked and go on.
- PC: Git Bash. Put `GODOT=...` in tools/local.env. Yoshik opens Godot once so it installs the Android SDK, Java and export templates (2.1).
