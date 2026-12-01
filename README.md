# MEADOW

*An ambitious, cozy 2D top-down nature exploration world built entirely from scratch.*

<img src="public/icon.svg" alt="MEADOW icon" width="96">

## Overview
MEADOW is a meditative, deeply atmospheric nature simulation where wandering, noticing, collecting, and resting are the sole pursuits. It features a fully procedural, seeded, infinite world filled with biomes, weather systems, dynamic lighting, procedural wildlife, and gentle interactions.

Built with modern WebGL2 (and an automatic Canvas 2D fallback), this project contains **zero** external game engines or heavy frameworks. All assets, textures, and sounds are 100% procedurally generated using code.

## Key Features
- **Deterministic World Generation**: Infinite seeded worlds, multi-layer procedural noise, and worker pool chunk streaming.
- **Custom WebGL2 Rendering**: Thin sprite batching pipeline for drawing tens of thousands of quads at 120+ FPS.
- **Dynamic Weather & Seasons**: Real-time cycles of day, night, thunderstorms, clear skies, rainbows, and seasonal transitions.
- **Procedural Wildlife**: Flocking birds, wandering deer, foxes, a cat companion, and procedurally generated species.
- **Activities & Keepsakes**: Fishing, stone skipping, wind chimes, and a full collectible keepsake journal.
- **Procedural Audio**: 100% synthesized Web Audio API soundscapes (binaural wind, spatialized flowing water, generative music).
- **Quality of Life**: Save manager (localStorage/IndexedDB), PWA support, gamepads, touch controls, and accessibility options.

## Getting Started

### Run locally
```sh
npm install
npm run dev        # http://127.0.0.1:5173/wander/
```

The app is built for the `/wander/` base path (`vite.config.ts`), and the service worker registers there too.

### Building & Testing
- **Production build**: `npm run build` (runs `tsc --noEmit`, then `vite build` into `dist/`)
- **Preview the build**: `npm run preview`
- **Tests**: `npm test` (Vitest, specs in `tests/`)

Development notes live in [HANDOFF.md](./HANDOFF.md) (milestone status), [ROADMAP.md](./ROADMAP.md) and [PLAN.md](./PLAN.md).

## Controls
- **Movement**: WASD, Arrow Keys, or Virtual Joystick on mobile
- **Interact**: `E`, or the amber action button on mobile
- **Action**: `Space`
- **Debug overlay**: `F3`
- **Photo Mode**: `P`
- **Journal**: `J`
- **Map**: `M`
- **Calm Mode**: `C` (Hides all UI for auto-wandering)

## Credits
- Created by Yoshik.
- See [CREDITS.md](./CREDITS.md) for more details.