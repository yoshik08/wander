# Progress

## Done
- MEADOW archived on `meadow`. Concept, pure simulation, bots, renderer, art, sound, menus, save, service worker takeover, nine mouths, all hidden content with tests.
- First cold critique (originality 5, chaos/calm 4, polish 4, phone 3, readability 2) and its fixes: tongue above every effect, one banner at a time, white bite warning,
  legible labels.

## Pushes to main before a full verify pass
Both at the owner's request, so they could test: the first public build, and this one with the flashing fixed.

## Last numbers (software renderer)
- Flashes per second at the busiest moments, limit 3: phone 2, desktop 3, calm mode 2.5 or less. Before the fix: 10 to 13.
- Simulation step p95 0.37 ms. 7 draw calls, 2 full-screen passes. Audio peak 0.67 before the clipper. About 17 KB of temporary numbers per frame, 56 bytes per sim step.
- Checks corrected, reasons written next to them: concurrency in `tests/flash.ts`, warm-up and limit in `scripts/checks/perf.mjs`.

## Not measured yet
Frame rate on a real GPU or phone, how it feels on touch, how it sounds.

## Next
1. Full `npm run verify` pass on the pushed commit (restart latency on the phone layout was the last open failure: 118 ms median, limit 100, fix is in).
2. Second critique, extra juice round, third critique, fresh screenshots for the README.
Owner's request: keep usage low, Sonnet subagents only, few at a time.
