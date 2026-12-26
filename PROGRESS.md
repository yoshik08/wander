# Progress

## Done
- MEADOW archived on `meadow`. Concept, pure simulation, bots, renderer, art, sound, menus, save, service worker takeover, nine mouths, all hidden content with tests.
- First cold critique (originality 5, chaos/calm 4, polish 4, phone 3, readability 2) and its fixes: tongue above every effect, one banner at a time, white bite warning,
  legible labels.

## Early push
`main` was pushed at the owner's request so they could test, BEFORE `npm run verify` passed. Everything from here on goes through the full check again.

## Known problems (from the first full verify run, software renderer)
- Flash check fails: 6 flashes in a second in the rush, calm mode included (limit 3).
- Phone restart: 118 ms median, 341 ms worst (limit 100). Part of it may be software drawing.
- About 62 KB of garbage per frame at peak chaos.
- Not measured yet: frame rate on a real GPU or phone, how it feels on touch, how it sounds.

## Next
1. Fix the three above, pass `npm run verify`, push.
2. Second critique, extra juice round, third critique, screenshots for the README.
Owner's request: keep usage low, Sonnet subagents only, few at a time.
