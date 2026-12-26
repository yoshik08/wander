# Progress

## Done
- MEADOW archived on `meadow`. Concept, pure simulation, bots, renderer, art, sound, menus, save, service worker takeover, nine mouths, all hidden content with tests.
- First cold critique (originality 5, chaos/calm 4, polish 4, phone 3, readability 2) and its fixes: tongue above every effect, one banner at a time, white bite warning,
  legible labels.

- Work moved to the owner's Windows PC (2026-12-26). Tests use the real graphics card there.

## Last numbers (RTX 3050 Laptop, headless Chromium, Direct3D 11)
- 144 fps on both viewports at peak chaos (that is the display's limit), p95 frame time 7.1 ms. 7 draw calls, 2 full-screen passes.
- Simulation step p95 0.7 ms. Garbage: 237 bytes per step (limit 256), about 9 KB per frame (limit 24 KB).
- Restart, press to first step: desktop 12 ms, phone layout 27 ms (medians, limit 100).
- Audio peak 0.68 before the clipper.
- Flashes per second, limit 3: see the last `.verify/report.json`; readings vary by about half a flash between runs, so aim for 2.5 or less.
- Bots, median: random 14 s, beginner 89 s, cautious 144 s, greedy 107 s, skilled 249 s. No cause of death above 40 % overall.

## Critiques
Scores out of 5 from new agents that only saw screenshots:

| | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| originality | 5 | 5 | 5 | 5 | 5 |
| readability at peak | 2 | 2 | 2 | 3 | 3 |
| chaos / calm | 4 | 3 | 4 | 4 | 3 |
| phone layout | 3 | 3 | 3 | 4 | 4 |
| polish | 4 | 4 | 4 | 4 | 4 |

The "rush" picture and the burst in rounds 2 to 5 were taken as a rush was ending, 16 ms apart. `scripts/capture.mjs` now waits for a bite in the
middle of a fresh rush and spaces the burst 80 ms apart.

Rounds 6 and 7 saw a real rush for the first time: originality 5, readability 2 then 3, chaos / calm 4, phone 3, polish 4. Fixed after them: one danger
colour (lime) for teeth and spikes and no flavour in lime, the mouth keeps its colour while flavours repaint the face, dinner on dark plates, flavours
say what they do, discovery slips wait for the calm or the bill, a "Drag here" mark on phones, a readable title line.

Rounds 2 to 5 were done by a parallel cloud session and merged here: doomed teeth turn lime with spikes, titles sit on
the moustache, the bell meter is at the top, solid mint cards, quieter calm, clearer death card. The extra round is in too: 42 secrets now, four rare events.
From that session two changes were left out on purpose: a flash meter that counts quick reversals as one event, and a first step inside the
key press. The stricter versions stay, and the game passes them.

## Found and fixed on 2026-12-26
- The flash check only ever looked at one run. Other runs and later rushes reached 6.5 a second on desktop. It now covers four more runs with
  late rushes. Fixed by: food settles instead of trembling, about a third of the crumbs at three times the value, leftovers burst into crumbs at the bell, hatching
  that stays on the paper, softer slams and a tempo ceiling during a rush, teeth that open over 200 ms.
- The checks served dinner without end and built heaps no player can meet. They now use the game's own limits (`MAX_LOOSE`, `RUSH_LOOSE`).
- Long GARLIC or FIZZ could fill the mouth with 160 pieces that never came down. Loose food now goes stale after 7 seconds.
- `npm run verify` could not start a browser on Windows (the browser path was set too late).
- An early version made a run take its first step inside the key press. That only flattered the restart number, so it is gone.

- The takeover from MEADOW takes up to a minute on a real graphics card: Chrome only looks for a new worker once the page is quiet or a minute
  has passed, and the old game never stops drawing. It happens by itself during the first visit. The test allowed 20 s, a guess; now 90 s.
- The swipe test started before the tongue was home again, which only showed on a fast machine.

## Not measured yet
Frame rate on a real phone, how it feels on touch, how it sounds.

## Next
1. Owner's own play test, then tuning from that.
2. More flash headroom on desktop if anything visual is added: rerun `node scripts/verify.mjs --only=flash` after every visual change.

Owner's requests: keep usage low, Sonnet subagents only, few at a time, no tests while the owner is playing on this PC, at most six test pages at once.
