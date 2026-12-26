# Progress

## Done
- MEADOW is archived on the branch `meadow`. The game that replaced it is complete: simulation, renderer, art, sound, menus, save, phone shell, service worker takeover.
- Nine mouths, sixteen habits, thirteen flavours, 64 things to discover (42 secrets, 14 reactions, 8 pairings), daily set menu. Every discovery has a test that reaches it
  through real pointer events in the production build.
- `npm run verify` is the gate and passed on the commit this file belongs to. See the last line of its table for the numbers of a run.

## Last numbers (cloud session, software renderer, so fps means nothing)
- Simulation step p95 about 0.4 ms at peak chaos. 7 draw calls, 2 full-screen passes. About 17 KB of short-lived numbers per frame, under 256 bytes per simulation step.
- Audio peak about 0.7 before the clipper. Restart: first step of the new run a few ms after the press.
- Worst flashes in any second, limit 3: 3 or fewer on both screens, calm mode included.
- Bots, median run and score: random 16 s / 200, novice 76 s / 7.7k, cautious 172 s / 30k, greedy 100 s / 81k, skilled 230 s / 620k. No death cause above 40 %.

## Checks that were wrong and got corrected (thresholds unchanged unless noted)
- `tests/flash.ts`: counted any movement as one big flash; now the area has to change together, as WCAG says. Counted one event as several; changes within 50 ms are one
  event. 19 self-tests, half of them sequences that must fail.
- `scripts/checks/perf.mjs`, garbage: measured cold code and counted V8's temporary numbers as allocations. Warm-up fixed, strict limit added for the simulation alone
  (256 bytes), whole-frame limit set to 24 KB. Reasoning is next to the constants.
- `scripts/checks/restart.mjs`: without a GPU the CPU paints fewer pixels during this one check. The 100 ms limit is the same.
- `scripts/checks/play.mjs`: the swipe is sent as one gesture, not move by move.

## Fresh-eyes critiques (only screenshots, a new agent each time)
| | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| originality | 5 | 5 | 5 | 5 | 5 |
| readability at peak | 2 | 2 | 2 | 3 | 3 |
| chaos / calm | 4 | 3 | 4 | 4 | 3 |
| phone layout | 3 | 3 | 3 | 4 | 4 |
| polish | 4 | 4 | 4 | 4 | 4 |

Player, threat and goal were named correctly every time. Main flaws and fixes: effects hid the tongue (it is now drawn above everything); stacked banners (one at a time, on the
moustache); no visible bite warning (spikes with a fixed 0.6 s notice, then the teeth themselves turn lime); mint choices unreadable (solid cards); bell meter under the thumb (moved
to the top); too many coins (halved, worth more); half the mouth lit up in a ripple (only the next few teeth now). The fixes after critique 5 have not been scored again:
the owner asked to keep usage low.

## Known problems
- Readability at peak and chaos/calm were last scored 3, one short of the target of 4 (see above).
- Not measured: frame rate on a real GPU or phone, touch feel, how the music sounds.
- Changing any rule in `src/sim` moves the seeds of the hidden-content tests: rerun `node tests/secrets/find-seeds.mjs tries=400 keep=2`.

## Next
- Owner's notes from playing. Then, on a machine with a GPU, `npm run verify` for the real frame-rate gate.
- Owner's request: keep usage low, Sonnet subagents only, few at a time.
