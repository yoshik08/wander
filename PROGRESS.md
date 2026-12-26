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
- Flashes per second, limit 3: phone 2.0, calm mode 2.0 to 3.0, desktop up to 3.0. Inside the limit, with little to spare on desktop.
- Bots, median: random 14 s, beginner 89 s, cautious 144 s, greedy 107 s, skilled 249 s. No cause of death above 40 % overall.

## Found and fixed on 2026-12-26
- The flash check only ever looked at one run. Other runs and later rushes reached 6.5 a second on desktop. It now covers four more runs with
  late rushes. Fixed by: food settles instead of trembling, half the crumbs at double value, leftovers burst into crumbs at the bell, hatching
  that stays on the paper, softer slams and a tempo ceiling during a rush, teeth that open over 200 ms.
- The checks served dinner without end and built heaps no player can meet. They now use the game's own limits (`MAX_LOOSE`, `RUSH_LOOSE`).
- Long GARLIC or FIZZ could fill the mouth with 160 pieces that never came down. Loose food now goes stale after 7 seconds.
- `npm run verify` could not start a browser on Windows (the browser path was set too late).
- An early version made a run take its first step inside the key press. That only flattered the restart number, so it is gone.

## Not measured yet
Frame rate on a real phone, how it feels on touch, how it sounds.

## Next
1. Second critique, extra juice round, third critique, fresh screenshots for the README.
2. More flash headroom on desktop if anything visual is added: rerun `node scripts/verify.mjs --only=flash` after every visual change.

Owner's requests: keep usage low, Sonnet subagents only, few at a time, no tests while the owner is playing on this PC, at most six test pages at once.
