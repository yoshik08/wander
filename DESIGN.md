# MOUTHFEEL — design

> You are the tongue in a stranger's mouth, and he will not stop eating.

Everything here is open mechanics. Secrets have IDs only (S01...). Their descriptions live in
`docs/SPOILERS.md` and nowhere else.

---

## 1. Fifteen premises, most of them dead

| # | Premise | Verdict |
|---|---|---|
| 1 | **You are the tongue inside a stranger's mouth while he eats.** | keep |
| 2 | **You are a hotel's revolving door and you decide who gets flung out.** | keep |
| 3 | **You are the zip on the sky's trousers: open for loot, shut to survive.** | keep |
| 4 | ~~Your score is a physical monster that grows and hunts you.~~ | seen: "the score is the enemy" is a jam regular |
| 5 | ~~You are both eyebrows of a man lying to the police.~~ | great line, but the hands only match poses (WarioWare) |
| 6 | ~~You kill things by folding the screen in half on them.~~ | seen: Paper Trail, Fold Apart |
| 7 | ~~You are the leash; every dog obeys a different gravity.~~ | seen: tangled-leash games |
| 8 | ~~You are a wedding bouquet trying not to be caught.~~ | keepy-uppy with a hat on |
| 9 | ~~You whip tablecloths from under a dinner that keeps being served.~~ | seen: party-game minigame |
| 10 | ~~You are a yawn spreading through a board meeting.~~ | seen: chain-reaction games |
| 11 | ~~You are the laugh track of a dying sitcom.~~ | plain rhythm game underneath |
| 12 | ~~You are the worm, choosing which fish to lose to.~~ | seen: reverse fishing |
| 13 | ~~You stamp passports for ghosts.~~ | Papers, Please |
| 14 | ~~You are a lift with a grudge.~~ | seen: lift operators, many |
| 15 | ~~You hold a choir of screaming goats in tune by their beards.~~ | a theremin; no reason to die |

## 2. The three pitches

### A. MOUTHFEEL (chosen)
- **Hook:** you are the tongue in a stranger's mouth, and he will not stop eating.
- **Verb:** *lick.* One elastic limb dragged by a thumb: food sticks to it, wipes off onto teeth, flicks off when you snap.
- **Risk, and why take it:** food only pays if it is on a tooth when the jaw slams, and so does your tongue. The more teeth you
  load before a slam, the more every one of them is worth.
- **Second 60:** three foods stuck to you, four teeth loaded, a wasp, two rules rewritten by things you chose to swallow, a slam in half a second.
- **Run 30:** what you swallow rewrites the rules, two flavours at a time, and some pairs react. Other mouths have other teeth.
- **Closest games (web search, Dec 2026):**
  - *Mouth Trap* (Regressive Games, Steam 2024; from an Atari ST game): you steer a mouth through 100+ mazes-of-food levels while germs rot
    the teeth. There you are the eater. Here the eater is the hazard.
  - *Tongue of Dog* (Steam 2025), *Perfect Tongue*, *Tongly*, and frog jams such as *Tongue Tied*: the tongue is a grappling hook or a fly-catcher used by a
    character out in the world. None is set in a mouth and none can be bitten.
  - *Guts of Glory* (board game, 2014): cards held in cheeks and chewed. Turn-based, no tongue, no jaw.
  - Two or three searches found no game where you are a tongue avoiding teeth. That is "not found", not "proved unique".
- **The difference is not the theme:** a safe limb and a lethal, rhythmic *goal* are the same object. Place, then get out.

### B. REVOLVER (killed)
- **Hook:** you are a hotel's revolving door and you decide who gets flung out.
- **Verb:** *spin.* Circles with thumb, mouse or stick; momentum is the whole game.
- **Risk:** spin fast to eject villains, but fast doors break guests, and a jam ends you.
- **Second 60:** a wedding party, a burglar and a piano in one quarter-turn. **Run 30:** new guests, reversing flips day to night.
- **Closest:** a 2026 Steam incremental about one revolving door ("draw circles with the mouse to turn the door yourself") and a listing for *Eight Billion Turns*,
  a revolving-door sim. Ours has inertia and death, but the hands would do the same thing. **Killed: the honest difference is thin, and it is the safest of the three.**

### C. FLY (killed)
- **Hook:** you are the zip on the sky's trousers.
- **Verb:** *tug.* One axis. Above you is open, below is shut; you bisect whatever is in the way.
- **Risk:** the wider the gap, the better the loot and the worse the visitors.
- **Second 60:** half a moon jammed in your teeth. **Run 30:** new things behind the sky.
- **Closest:** *Zipper Simulator* (itch.io: damaged teeth, unstable track), *Zip N Pepper* (after Exidy's 1983 *Pepper II*, zipping edges shut).
  Different game, but **killed: one axis runs out of decisions by run 10.**

**Committed: A.** It is the strangest, and it is the only one where the threat, the goal and the arena are one thing.

---

## 3. Core loop

```
food falls in at the lips ─► lick it (it sticks) ─► wipe it on a tooth ─► GET OUT ─► SLAM ─► points
        ▲                                                                                 │
        └────── raw food you ignore slides into the throat and lodges there (3 = choke) ◄─┘
                                chewed loud flavours fall as a drop: swallow it and the rules change
```

- **The jaw** slams on the beat. The upper teeth lift, hang, then drop. Music and jaw share one clock, so you can play it by ear.
- **Mouthful:** foods crushed by the same slam multiply each other. Loading one more tooth is always the greedy question.
- **Chew streak:** a slam that crushes nothing breaks it.
- **Tongue health** is the tongue: every hurt swells it, and a fat tongue is easier to bite. Third hurt kills.
- **Throat health** is the throat: raw lumps lodge in it, visibly. Three choke him. Clean swallowing pushes them down.
- **Flavours are the rule flips.** Nothing flips by itself. A chewed loud food drops as a glowing drop: let it fall and the rule
  changes for a number of slams; flick it out of the lips to refuse. Two flavours can be active, and some pairs react.
- **The bell.** Eat enough and a bell hangs outside the lips. Ring it (tongue out, past the front teeth) to start the RUSH early and raise your multiplier.
  Leave it and he rings it himself, for nothing.
- **Mouths** (hosts) are unlockable characters with other teeth, other rhythms, other menus.
- **Habits:** after each rush, a calm valley offers two mints. Lick one: it changes the rest of the run.

### Rules a player learns, in order
1. Lick food onto teeth. 2. Don't be there when they shut. 3. Raw food in the throat is bad. 4. White hurts: flick it out, or leave it alone.
5. Swallowed flavours change everything. 6. Ring the bell if you dare.

## 4. Controls (one verb, four devices)

| | move the tongue | let go | flick |
|---|---|---|---|
| **Touch** | drag anywhere, relative, about 1.6x gain, so the thumb stays at the bottom | lift: tongue snaps home and slips out from under its food | swipe and stop, or lift mid-swipe |
| **Mouse** | the tongue follows the pointer | – | sudden stop, or click |
| **Keyboard** | arrows / WASD | Space also snaps home | Space |
| **Gamepad** | left stick is the tongue: centre is home, full tilt is full reach | release the stick | A / RT, or snap the stick |

- Restart: any fresh press or tap. Anything already held at death must be released first. `Esc`/`P` pause, `M` mute.
- Input reacts on `pointerdown`. Flick presses are buffered 100 ms. The bite test is smaller than the art, and there is a 45 ms grace at the slam.

## 5. Art direction: "a face printed on a paper placemat"

Not pixel art, not neon, not gradients. A cheap three-ink screenprint of a very large man, slightly out of register, eating.

- **Frame:** the whole screen is his face. The mouth is a horseshoe of teeth seen like a dentist's chart, and it is the arena. Eyes, nose and moustache live above it and react.
- **Three reserved colours.** Nothing else in the arena may use them:
  - **PINK is you.** The tongue is the only pink object in the game.
  - **WHITE bites.** Teeth, and a jagged white sticker edge on everything that hurts.
  - **GOLD is dinner.** Everything you want has a gold sticker edge.
  - One warning on top: teeth that shut within 0.6 seconds turn lime; empty ones grow lime spikes as the bite gets closer. One danger colour, and nothing else wears it, no flavour either.
  - The mouth keeps its host's colour. Flavours flood the face around it, and say in one line what they do.
- **House inks** (Dennis): ink `#1d1330`, skin teal `#1f8a7d` / shade `#14635f` / light `#58b9a2`, mouth `#26153f`, gum `#4a2b70`, paper `#f3e3c3`.
  Tongue `#ff3f7d`, tooth `#fff6df`, gold `#ffc21f`. Flavours and mouths swap every ink *except* the three reserved ones.
- **Shapes:** fat, wobbly, hand-cut. Ink outlines of uneven width. No straight lines except on teeth cracks and cutlery.
- **Texture:** halftone dots for all shading, plate misregistration of about 1.5 px, paper grain. Never blur, never glow.
- **Type:** one fat display face used huge, slammed and squashed by the jaw; one plain face for reading.
- **Motion:** everything is meat. Squash, stretch, jiggle, follow-through. The face takes the hit of every slam.
- **Signature move:** when a flavour goes down, new ink floods outward from the throat across the whole face behind a halftone edge.

## 6. Audio identity: "a dinner band made of mouth"

- Percussion is teeth, lips, pops and clicks. The slam is the kick drum and lands on beat one. Bass gulps. The lead is a kazoo with vowels.
- Dennis has a formant voice: mm, ah, ow, burp.
- One greasy mambo that thickens with streak, mutates per flavour, goes feral in the rush and drops to a vibraphone in the calm.
- Crush notes climb a pentatonic scale with the mouthful, always in the current key.

## 7. Pacing: a meal is already chaos and calm

`course (build, ~18 slams) → bell → RUSH (overload, ~8 s) → BURP (clears the mouth) → calm valley (two mints, ~5 s) → next course`

Courses advance on what is eaten, not on a clock. The rush rains harmless crumbs, so it is loud, dense and generous; its danger is the teeth.

## 8. Budgets

| | budget |
|---|---|
| Sim step at peak chaos | p95 ≤ 4 ms (goal: under 0.2 ms) |
| Draw calls per frame at peak | ≤ 24 |
| Full-screen passes per frame | ≤ 3 |
| Live food / particles | ≤ 160 / ≤ 1400, all pooled |
| Render scale | ≤ 2x, dropped only after effects are |
| Large-area luminance flashes | ≤ 3 in any second, no saturated red flashes |

## 9. Modules and owners

See section 10 for the frozen interfaces. An owner edits only its own folder; everything crosses at the interfaces.

| Folder | What | Owner |
|---|---|---|
| `src/sim/` | pure deterministic game: no DOM, no rendering, seeded randomness | core |
| `src/game/`, `src/main.ts`, `src/input/` | loop, feel, state machine, input devices, debug hook | core |
| `src/render/` | WebGL2 renderer, camera, face, teeth, tongue, particles, post | renderer |
| `src/art/` | procedural drawings baked into the sprite atlas at boot | art |
| `src/audio/` | bus, music, SFX, voice | audio |
| `src/ui/`, `index.html`, `public/` | DOM screens, HUD, codex, settings, service worker, manifest | UI |
| `src/save/` | versioned save, migration, unlock bookkeeping | UI |
| `scripts/`, `tests/` | bots, verify, captures, end-to-end tests | harness |

## 10. Frozen interfaces

- `src/contracts.ts`: `Renderer`, `AudioEngine`, `Ui`, `View`, `Camera`, `Quality`, `SaveData`, `RunSummary`, `UiActions`.
- `src/sim/sim.ts`: `Sim` is constructed per run, advanced with `step(input)` at 120 Hz, and read directly by renderer, audio and UI. Nobody outside `src/sim` writes to it.
- `src/sim/types.ts`: `SimEvent`. Events are pooled; consumers copy what they need. They are the only signal from sim to presentation.
- `src/sim/oddity.ts`: `Oddity` hooks. Content plugs in here; the sim never knows what is behind a hook.
- Content talks to presentation through `odd` events with a string: `face:<state>` (a = seconds), `fx:<name>` (a = seconds or strength), `caption:<TEXT>`, and through
  props, whose `kind` is also the id of their picture in `src/art`.
- `src/art/index.ts`: `ART` (every picture by id, drawn in world units), `drawPicture()` for the codex. The renderer bakes `ART` into its atlas.
- `src/art/palette.ts`: all colours. No other file invents a colour for the arena.
- Discoveries: 42 secrets, 14 recipes, 8 pairings. Nine mouths, sixteen habits, thirteen flavours.
