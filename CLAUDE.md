# MOUTHFEEL: rules for whoever works here next

You are the tongue in a stranger's mouth. Read `PROGRESS.md` for the state of things and `DESIGN.md` for the design and the module map.

## Commands
- `npm ci`, `npm run dev`, `npm run build` (type check + build). Node 22.18 or newer: scripts import the TypeScript sources directly.
- `npm run bots -- runs=300` balance report. `npm test` unit tests. `npm run capture` screenshots into `.captures/`.
- `npm run verify` is the gate. It must pass on the exact commit before every push to `main`. A push to `main` deploys to GitHub Pages.

## Rules
- `src/sim` is pure: no DOM, no clock, no `Math.random`, seeded `Rng` only. Same seed and inputs give the same run.
- Modules meet only in `src/contracts.ts`, `src/sim/types.ts`, `src/sim/oddity.ts` and `src/art/index.ts`.
- PINK is the player, WHITE hurts, GOLD is wanted. Nothing else in the arena may use those colours (`src/art/palette.ts`).
- Never loosen a threshold, skip a check or special-case the debug build to get a pass. If a check is wrong, fix it and write down why in `PROGRESS.md`.
- Flash safety is a hard limit: see `scripts/verify.mjs`.
- **Spoilers:** secrets are described only in `docs/SPOILERS.md`. Commits, docs, test output and chat use IDs like S07 or a count.
- Unfinished work goes to the branch `wip`. Leave the branches `3d` and `meadow` alone (`meadow` is the archived previous game).
- Vite `base` stays `/wander/`. `public/sw.js` must stay at that URL: old browsers still have the previous game's worker registered there.
- No visible browser windows, no pinned ports, no committed test output.

## Browser
Cloud: Chrome from `CHROME_PATH`. Windows: `set PLAYWRIGHT_BROWSERS_PATH=0`, `npx playwright-core install chromium` once, then `npm run verify` uses the real GPU.
