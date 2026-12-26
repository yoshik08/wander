# Progress

## Done
- MEADOW archived on `meadow`, removed from here.
- Concept chosen (`DESIGN.md`), pure simulation, five bots, save system, input for four devices, game loop, debug hook, deploy workflow.

## In progress
- Renderer, art, audio, UI shell, hidden content, verify harness (parallel tracks).

## Next
- Integrate, first fresh-eyes critique, first push to `main`.

## Known problems
- None recorded yet.

## Handover note
The parallel tracks were stopped part-way and saved here unfinished. State: `src/render` has engine, shaders, meshes and shapes but `index.ts` is still the 2D stub;
`src/art` lacks heads, props and odd pictures; `src/audio` has instruments, song and scheduler but `index.ts` is still a stub; `src/ui` has the panels but almost no CSS;
`src/sim/content` has the plug-ins but no tests; `scripts/verify.mjs` is a skeleton with one check. Finish them with Sonnet subagents, two at a time (owner's request: keep usage low).
