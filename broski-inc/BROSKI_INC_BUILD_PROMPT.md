# BROSKI INC. Build prompt for Claude Code

**Claude: read lines 1 to 408 only. Phase 1 is done and the appendix is unpacked. CLAUDE.md says how to go on.**

You are building a vertical idle tycoon for Android in Godot 4.8. The economy, the data for 100 phones and 60 broskis, the art tool and the animation rig already exist, tested, in the appendix. Your job is to turn them into a game that feels alive every single second.

---

## A. For Yoshik: what to paste

**Before Phase 1:** make a GitHub repo called `broski-inc`, upload only this file, open it in Claude Code cloud.

**Phase 1, in the cloud**
> Read BROSKI_INC_BUILD_PROMPT.md, lines 1 to 408. Do Phase 1 only: tasks 1.1 to 1.7, in order, one at a time. After each task run its check, show me the output, commit and push to main. After 1.7 write the phase report and stop. Do not start Phase 2.

**Phases 2 to 5, on the PC with the phone on USB** (pull the repo first, new session per phase, change both numbers)
> Read CLAUDE.md, HANDOFF.md and sections 1 to 12 of BROSKI_INC_BUILD_PROMPT.md, plus Phase 2 in section 13. Do Phase 2 only, one task at a time. After each task run its check on my phone, show me the screenshot, commit and push. At the end write the phase report and stop.

**If the session dies or you hit a limit**
> Read CLAUDE.md, HANDOFF.md and tasks.json. Run tools/check.sh. Continue with the next "todo" task of the current phase. Stop at the end of the phase.

**If it goes in circles**
> Stop. In 3 lines: what you're doing, the exact error, what you tried. Then take that task's fallback, mark it blocked, and go to the next task.

---

## 1. The game

You talk a phone company's board into giving you sales for all of Brazil. You run one tall building. Every floor sells one phone, from Phone 1 to Phone 100. Floors sell on their own, you upgrade them, you staff them with idiots called broskis, you spin crates for better broskis. At Phone 100 you rebirth: everything resets, income doubles, and you go again.

**The feeling:** a street party where money keeps falling out of things. The first 3 hours are a firehose. After that it slows into something you open every day.

## 2. Names (locked)

- Title **Broski Inc.** Company **Guava Inc.** Phones **Guava Phone 1** to **Guava Phone 100**, each with its own name, tagline, look and animation in `data/phones.json`. Never add Pro, Max, Plus, Air or SE models.
- Founder **Steve Jobless**: round, huge moustache, guava-pink turtleneck.
- Workers are **broskis**. All are adults. Setting is Brazil, forever. All money is **$**.
- It is a parody with its own look. No Apple names, logos, sounds or product shapes, and no real person's face, in the game, the icon or the store page.

## 3. The look: cordel (locked)

Cordel is Brazilian street-fair woodcut printing: loud flat colour, thick carved black lines, booklets hung on strings with clothes pegs. The whole game is printed like that.

- **Every drawing goes through `art/cut.py`.** It carves the uneven ink line, cuts the shading gouges, and prints the colour slightly off its outline. That offset is the signature. Never draw outside it and never use gradients, glows, soft shadows, glass or emoji.
- **Colours:** only the named ones in `cut.py`. Rooms use a tinted line colour so black-ink characters pop in front.
- **Everything in the interface hangs.** Goals, tabs and cards are paper on a string with pegs. They swing when touched and settle.
- **Silhouette first.** Fill any two characters in black: if you can't tell them apart, redraw one.
- **Type:** Bowlby One for money and headings, Grandstander for small text.
- **Reference:** `art_reference/` is a running Godot project with 9 broskis, 6 phones, 3 rooms and the full play screen. Match its quality. `demo.gd` shows the exact layout, coin flight, slams and bubbles.

## 4. The motion law (locked)

1. **One clock.** `Beat` drives everything. 100 BPM calm, 150 in hype. Characters, tabs, pegs, coins and music share it, so the whole building dances together.
2. **Every phone and broski has its own move**, written in the `move` field of its data. Build that exact move. A generic bob is a failed task.
3. **Nothing arrives at once.** Body first, head later, hair, chains, feathers and tails last. Lag is 0.08 to 0.25 of a beat.
4. **Hits have three parts:** squash (0.04 s), overshoot (0.06 s), settle (0.06 s). Never fade something in when it could slam in.
5. **Nobody is ever still**, except the Capybara CEO, which is the joke.

## 5. Snap budget (locked)

| Thing | Limit |
|---|---|
| Any touch gets a visible reaction | next frame |
| Purchase result on screen | same frame |
| Hold to buy | 8 a second, rising to 30 after 1 s |
| Tab switch | 0.12 s |
| Popup in / out | 0.15 s / 0.10 s |
| Crate reel | 2.2 s, tap to skip |
| New phone card | 1.2 s, never blocks buying |
| Cold start to playable | 3 s |

No loading screens. No OK buttons: tap anywhere closes. No animation ever blocks an upgrade.

## 6. Screen

Top to bottom, 1080 wide: money banner (level badge left, broskis button right), three goal tickets on a string, the tower, the fuse, five tabs on a string.

- **Tabs, left to right: CRATES, PASS, PLAY (big, middle), REBIRTH, STUFF.** Red dot only when something is really claimable.
- **Tower:** Phone 1 at the bottom, newest on top, next phone locked as a black slab with its price. Floor height 480. The floor slab itself is the sale progress bar.
- **Floor:** phone on the left, 3 broski spots, level panel and upgrade button on the right.
- Buy mode: x1, x10, NEXT, MAX. Default NEXT (up to the next milestone, or as many as you can afford).

## 7. Floor logic

All numbers come from `core/economy.gd`. Phone 1 starts at one sale every 30 s. The $750 gift buys exactly 10 upgrades, so the first thing a player does triggers the first x2 slam.

- **Sale:** progress fills, pays, resets. Extra time carries over. Under 0.5 s per sale, show a solid flowing bar and pay in batches four times a second.
- **Tap a floor:** skips 1 s of its sale. Taps can skip at most half of each sale.
- **Jackpot:** 2% of sales pay x10. At most one jackpot roll per floor per second. Online only.
- **Milestones:** levels 10, 25, 50, 100, 200 halve the sale time. From level 300, every 100 levels double the money.
- **Broski bonuses on one floor add up.** They multiply the floor's income once.
- **Offline:** full normal income for up to 8 hours. No jackpots, hype or events.

## 8. The chaos layer

This is what makes it addictive. It lives in `core/director.gd` as pure logic, so it can be tested without a screen.

**Hype fuse.** 0 to 100. +1 a second while playing, +1 per tap, +3 per upgrade press, +10 per walk-in caught. At 100 the firecracker shakes and waits for a tap. Then 12 seconds: all income x3, 150 BPM, everyone jumps, colour plates slide out of register on the beat. The fuse never drains by itself.

**Walk-ins** (`data/walkins.json`). Every 25 to 45 s someone crosses the screen. Tap for a reward in seconds of current income.

**Events** (`data/events.json`). Every 180 to 260 s, one of 12. An event never costs the player anything, and settles itself after 12 s.

**Goals** (`data/goals.json`). Three tickets, always. At least one must be doable in under 60 s. Never the same type twice in a row. Each pays 30 s of income and 10 XP, then tears off, and a new one drops in within 0.4 s.

**Chatter.** Every 6 to 10 s a broski on screen says one of their lines. Two on the same floor may answer each other.

**Headlines** (`data/headlines.json`). A paper strip slides across the locked floor every 40 s.

**The quiet rule.** In the first 30 minutes the player never goes 8 s without something new happening, or 25 s without something extra to tap. The Director tracks both timers and pulls the next walk-in forward when needed.

**The stage rule.** One big moment at a time (slam, event, level-up, new phone, hype). Others queue with a 0.4 s gap. Small stuff overlaps freely: at most 40 coins and 60 paper scraps alive.

**New toys arrive in this order**, each dropping onto its string with one short line of text, no tutorial wall:

| When | Unlocks |
|---|---|
| First 10 upgrades | first x2 slam |
| Phone 2 | Crates tab. Five free crates are ready. A marked gift crate comes first and contains Gary |
| Phone 3 | goal tickets |
| Phone 4 | the fuse |
| Phone 5 | walk-ins |
| Phone 7 | events |
| Phone 10 | level badge, Pass tab |
| Phone 20 | Rebirth tab |
| Phone 30 | cash shop inside Crates |

## 9. Broskis and crates

60 broskis in `data/broskis.json`. Tiers worst to best: D, C, B, A, S, SSS. `B` is the tier bonus times the star bonus from `economy.gd`.

| Perk | What it does |
|---|---|
| price | floor earns +B |
| speed | floor sells B faster |
| duo | 0.6B here, 0.4B on the floor below |
| tower | 0.15B on every floor |
| nap | 0.5B here, plus 0.5B on this floor's offline income |
| cheap | upgrades here cost less: D 3%, C 5%, B 8%, A 12% |
| tap | taps on this floor count double |
| xp | +5% level XP |
| clock | free crate timers 5% shorter |
| luck | 5% chance of one extra card per crate, shown in the odds table |

- Slots per floor open at levels 1, 25 and 50. One broski works one floor. **AUTO** puts the best on the top earners.
- Copies raise stars at 3, 8, 20 and 50 total. Each star adds 25% to the perk.
- **Crates:** cards, cash, timers and odds are in `economy.gd`. Common 1h, 3h, 6h, 12h and Rare 24h are free timers. A timer holds one crate and does not stack.
- **Order of rarity:** Common, Rare, Mythical, Divine, Ethereal.
- The odds shown and the odds rolled must read the same table. Odds are one tap from every crate, and beside the buy button on Ethereal.

| | One ad | Real money | Game cash |
|---|---|---|---|
| Mythical | yes, 3 a day | no | 8 h |
| Divine | no | no | 16 h |
| Ethereal | no | product `ethereal_crate` | 30 h |
| Pick an S / SSS broski | no | no | 40 h / 100 h |
| Battle pass | no | product `battle_pass` | 120 h |

Cash prices are hours of your best-ever income per second, always live, +25% per repeat buy until midnight. That is the endless money sink. For real money, show only the price text Play returns.

## 10. Level, pass, rebirth

- **XP:** 1 per level bought, 25 per new phone, 15 per crate, 10 per goal, 200 per rebirth. Every level pays 2 minutes of income. Every 5th also a Rare crate, every 25th a Divine, every 50th an Ethereal (best one only).
- **Pass:** 1st to the 30th (last day in February). On day 31 show next month's teaser. 30 tiers of 100 points. Login 30, three daily missions 40 each. Season names in `data/seasons.json`, year added from the second year.
  - Free: odd tiers 10 minutes of income, even tiers a Common 6h, every 5th a Rare, tier 30 a Mythical.
  - Premium: odd tiers a Rare, even tiers a Mythical, every 5th a Divine, tier 15 a season outfit, tier 30 an Ethereal.
- **Rebirth:** at Phone 100. Income x2 each time: 2, 4, 8, 16. Costs rise x1.8, already in `economy.gd`. Wipes cash, floors and upgrades. Keeps broskis, stars, crates, timers, level, pass and profile. Warn first if the player can afford something in the cash shop.

## 11. Intro

Under 40 s, tap to skip, once only.

1. **Keynote.** Dark stage. Steve Jobless: "People said phones need buttons. People also said I need a job." Drumroll. "Guava Phone 1. It's a phone. It's one." One man in the crowd faints.
2. **Boardroom.** Five bored directors, a table far too long. "Who let you in?" You pick: **I want Brazil** / **All of Brazil, please** / **Brazil. Now.** "Nobody wants Brazil. The last guy went for lunch in 2003." "Fine. Take it."
3. A gift box: **"$750. Thanks for playing."** Hard cut to the ground floor, already selling, a hand pointing at UPGRADE.

Rebirth reuses the boardroom: they look at your numbers, look at each other, "Do it again."

## 12. Rules that keep you from getting stuck

1. **One task at a time**, in order. Each is small on purpose. Finish, check, commit, push, next.
2. **Done means proven.** Paste the check's output or show the screenshot. "Should work" is not done.
3. **Two strikes.** The same error twice means stop varying the fix. Take the fallback, mark the task `blocked` with the exact error, move on.
4. **One polish round.** Look at the screenshot, list at most 3 faults, fix them once, commit. No second round.
5. **No guessing APIs.** Check the class XML, or the installed plugin's source, before using a method you haven't used in this repo.
6. **Logic never touches the screen.** `core/` is plain classes with no nodes and no autoloads, so tests can create them directly. One thin autoload called `Game` owns them at runtime.
7. **The game always runs.** A phone that isn't drawn yet shows as a shape under a cloth with two eyes. A broski that isn't drawn yet shows as Intern #4.
8. **Stop at the end of the phase.** Report: what works, what is blocked, 3 screenshots, what Yoshik should try. Then wait, unless Yoshik asked for several phases without stopping (see CLAUDE.md).

---

## 13. The five phases

### Phase 1: BRAIN

**Where:** Claude Code cloud only. **Goal:** The whole game as tested logic with a plain grey screen. No art, no Android, no plugins, no phone.

**1.1 Unpack**
- Build: Run the unpack command at the top of the appendix. Then `bash tools/setup_cloud.sh`, `bash tools/fonts.sh`, `bash art/build.sh`, `bash tools/check.sh`. Commit.
- Check: `ALL CHECKS PASS` with the ten pacing lines, and `shots/reference.png` exists.
- Fallback: If the Godot download is refused, tell Yoshik to set the cloud environment's network access to Limited with package managers allowed, and stop.

**1.2 Data, state, save**
- Build: `core/data.gd` loads the JSON files. `core/game_state.gd` holds cash, floors, broskis, timers, level, pass, rebirths. `core/save.gd` writes versioned JSON to a temp file, swaps it in, keeps one backup.
- Check: `tests/test_data.gd`: 100 phones and 60 broskis, unique names, tier counts match `economy.gd`, walk-in weights add to 100. `tests/test_save.gd`: round trip is identical, a broken save falls back to the backup.
- Fallback: Skip the backup, keep temp and swap.

**1.3 Floors**
- Build: `core/floors.gd`: section 7. Selling, carry-over, taps, buy modes, unlocking, milestones, jackpots, offline.
- Check: `tests/test_floors.gd`: one level-1 sale takes 30 s, $750 buys 10 upgrades, ten 0.1 s ticks equal one 1 s tick, 20 h offline pays 8 h, taps never skip more than half a sale.
- Fallback: Drop batching for fast floors, pay each sale.

**1.4 Broskis and crates**
- Build: `core/broskis.gd`, `core/crates.gd`: section 9. Rolls, copies, stars, all 10 perks, slots, AUTO, five timers, cash prices.
- Check: `tests/test_broskis.gd`: every perk changes the right number by the right amount, a broski can't be on two floors, AUTO beats 50 random staffings, timers don't stack.
- Fallback: Ship `luck` and `clock` as no-ops and note it.

**1.5 The Director**
- Build: `core/director.gd`: section 8. Fuse, hype, walk-ins, 12 events, goals, chatter, headlines, the quiet rule, the stage queue, the unlock order. It returns messages like `{type, id, reward_s}`. It never draws.
- Check: `tests/test_director.gd`: 100 simulated half-hour sessions with a tapping bot. No quiet gap over 8 s or 25 s. Two big moments never overlap. No goal type repeats back to back. No event ever lowers cash.
- Fallback: Ship the first 6 events and list the rest as todo in HANDOFF.md.

**1.6 The long game**
- Build: `core/progress.gd`: section 10 plus the clock. Online time from an HTTPS `Date` header. Offline, the clock never runs backward and at most 8 h forward counts until verified.
- Check: `tests/test_progress.gd`: 3 full rebirths keep and wipe exactly the right things. Pass dates for February, a 30-day and a 31-day month. Moving the clock back gives nothing.
- Fallback: Use phone time with only the never-backward rule.

**1.7 Grey screen**
- Build: `game/main.tscn`: section 6 with plain boxes and text, all five tabs working, wired to `core/`. A `demo` argument lets a bot play it.
- Check: `tests/test_play.gd`: the real systems together reach Phone 10 in 2 to 7 minutes of simulated play. `tools/shot.sh` images of all five tabs with readable text.
- Fallback: Ship PLAY and CRATES, list the other tabs as todo.

### Phase 2: BODY

**Where:** PC, phone on USB. **Goal:** The grey game becomes a real building on a real phone.

**2.1 Phone pipeline**
- Build: Android preset: package `com.yoshik.broskiinc`, arm64, portrait, target API 36. Put the Godot path in `tools/local.env`. Yoshik first opens Godot once and lets it install the Android SDK, Java and export templates.
- Check: `tools/phone.sh run` starts the grey game. `tools/phone.sh shot first` shows it on the phone.
- Fallback: Export without Gradle first. Turn Gradle on in 2.2.

**2.2 Plugin proof**
- Build: Install AdMob by Poing Studios and GodotGooglePlayBilling. Wrap them in `services/ads.gd` and `services/shop.gd`, each with a fake mode that is on in debug builds.
- Check: A Google test rewarded ad plays on the phone. Billing logs its connection result (a refusal is fine, the app isn't on Play yet).
- Fallback: Keep fake mode, write the exact versions and error in HANDOFF.md, move on. Task 5.5 tries again. Don't spend this phase on it.

**2.3 Puppets**
- Build: Copy `rig.gd` and `beat.gd` from `art_reference/` into `game/`. Put the 9 reference broskis on one test screen. Tap to poke.
- Check: Phone screenshot next to `shots/reference.png`: same look, all 9 moving, poke works.
- Fallback: If SVGs look soft, import them at scale 1.5.

**2.4 The tower**
- Build: Section 6 for real, using `demo.gd` as the layout. Only floors on screen exist, at most 6 alive, reused while scrolling. Scroll with momentum. JUMP TO NEWEST button.
- Check: 100 unlocked floors, fast flick top to bottom: `tools/phone.sh fps` shows under 5% janky frames.
- Fallback: Freeze rigs while the scroll is moving fast.

**2.5 Rooms 1 to 3**
- Build: Garage, mall kiosk, beach shop, from `data/eras.json`, in `art/rooms_ui.py`. Two variants each.
- Check: One contact sheet of 6 rooms. Characters stand out in every one.
- Fallback: One variant each.

**2.6 Phones 1 to 20**
- Build: Draw each from its `draw` field in `art/phones.py`, animate its `move` in `game/phone_moves.gd`. The cloth-with-eyes stand-in for all others.
- Check: One contact sheet. 20 different silhouettes. Scroll past them on the phone, each doing its own move.
- Fallback: Up to 3 may keep the cloth. List them.

**2.7 The other 10 D broskis**
- Build: Duda, Beto, Larry, Carlos, Paula, Manny, Sil, Caio, Marta, Edu. Look and move from the data.
- Check: One contact sheet, and all of them on one phone screen.
- Fallback: Up to 2 may stay as Intern #4. List them.

### Phase 3: DOPAMINE

**Where:** PC, phone on USB. **Goal:** Every touch pays off. Play each task on the phone before calling it done.

**3.1 Touch and money**
- Build: Section 5. Squash on every button, hold to buy, coins that burst and get sucked into the banner, ticking balance, haptics (light tap, medium milestone, heavy S and SSS).
- Check: A 10 s screen recording: every press reacts, holding UPGRADE speeds up, coins land and the banner kicks.
- Fallback: Keep the coins, drop the suck-in path.

**3.2 Big moments**
- Build: The stage queue on screen: x2 slam, jackpot, new phone card with name and tagline, level-up, torn-paper confetti.
- Check: Demo mode for 60 s: nothing overlaps, buying is never blocked.
- Fallback: Use one shared slam for all of them.

**3.3 Fuse and hype**
- Build: The rope burns, the spark crackles, the cracker shakes. Hype: 150 BPM, everyone jumps, plates slide out of register. Interface text stays sharp.
- Check: Phone screenshot in hype, and `fps` still under 5% janky.
- Fallback: Drop the plate shader, keep the jumping.

**3.4 Sound**
- Build: Bake loops and effects with `art/beat_music.py`: surdo, shaker, tamborim, agogo, bass, and a sound for each kind of hit. Calm and hype loops, crossfaded, locked to `Beat`.
- Check: On the phone the drum lands when the characters do. Sale sounds never stack above 6 voices.
- Fallback: One loop, pitch-free tempo change skipped: switch loops on the next bar.

**3.5 The reel**
- Build: Crates tab: five crates on a string with live timers, odds, the reel spin, open all, S and SSS full-screen reveals.
- Check: Open 5 crates in a row under 15 s with skipping. Odds page matches `economy.gd`.
- Fallback: Replace the reel with flip cards. Same timing.

**3.6 The crew**
- Build: Broskis screen: collection by tier, stars, perk text, their lines, assign, AUTO. Undiscovered ones are black cut-outs.
- Check: Assign, move and remove one on the phone. Income changes instantly.
- Fallback: AUTO only, manual assign listed as todo.

**3.7 Tickets and strangers**
- Build: Goals as swinging tickets that tear off. All 6 walk-ins cross the tower. Chatter bubbles and headlines.
- Check: 3 minutes of real play on the phone without the quiet rule ever breaking.
- Fallback: Ship 3 walk-ins.

**3.8 The 12 events**
- Build: Each with its own little scene on the tower, not a plain popup.
- Check: A debug menu starts each one. All 12 finish, pay, and settle themselves after 12 s.
- Fallback: Two-choice events share one card layout.

### Phase 4: ART FACTORY

**Where:** PC, phone on USB. **Goal:** Pure drawing, same recipe every time. Safe to stop after any task. Add no features here.

**4.1 Phones 21 to 40**
- Build: Recipe: draw from `draw`, animate from `move`, contact sheet, one polish round, commit.
- Check: 20 different silhouettes on the sheet, all moving on the phone.
- Fallback: Up to 3 keep the cloth.

**4.2 Phones 41 to 60**
- Build: Same recipe.
- Check: Same check.
- Fallback: Same fallback.

**4.3 Phones 61 to 80**
- Build: Same recipe.
- Check: Same check.
- Fallback: Same fallback.

**4.4 Phones 81 to 100**
- Build: Same recipe. Phone 100 is the gold copy of Phone 1.
- Check: Same check.
- Fallback: Same fallback.

**4.5 Rooms 4 to 10**
- Build: Seven eras, two variants each. A short curtain of falling paper when the player first scrolls into a new era.
- Check: One contact sheet of 14 rooms, all clearly different.
- Fallback: One variant each.

**4.6 The other 12 C broskis**
- Build: Same recipe as 2.7.
- Check: One contact sheet.
- Fallback: Up to 2 stay as Intern #4.

**4.7 The other 11 B broskis**
- Build: Same recipe.
- Check: One contact sheet.
- Fallback: Up to 2 stay as Intern #4.

**4.8 A tier**
- Build: 10 broskis. These need to look expensive: more layers, one extra moving part each.
- Check: One contact sheet.
- Fallback: Up to 1 stays as Intern #4.

**4.9 S and SSS**
- Build: The other 4 S and all 4 SSS. Each gets its own full-screen reveal.
- Check: Open each from the debug menu on the phone.
- Fallback: S share one reveal, SSS keep their own.

### Phase 5: SHIP

**Where:** PC, phone on USB. **Goal:** The story, the long game, and the Play Store.

**5.1 Intro and first five minutes**
- Build: Section 11, then the unlock order from section 8.
- Check: Fresh install, no help: first slam within 20 s of play, first crate within 90 s.
- Fallback: Stills with captions instead of an animated keynote.

**5.2 Rebirth**
- Build: The boardroom, the hold-to-confirm, the building taking off like a rocket and landing as a new ground floor with a trophy.
- Check: From the debug menu at Phone 100: rebirth, check what is kept and wiped on screen.
- Fallback: A slam and a cut instead of the rocket.

**5.3 Pass and level road**
- Build: PASS tab as a long hanging strip of 30 tickets, free and premium, plus missions. Level rewards on the badge.
- Check: Debug date switch: day 1, 15, 30 and 31 all show the right thing.
- Fallback: Drop the season outfit, give a Mythical.

**5.4 Profile and settings**
- Build: Profile: name, stats, best broski. STUFF: sound, music, haptics, English and Portuguese, notifications, odds, restore, privacy, reset with two confirmations.
- Check: Every text fits in both languages on the phone.
- Fallback: English only, Portuguese listed as todo.

**5.5 Real ads and payments**
- Build: Consent form, rewarded ads in two places (Mythical 3 a day, double offline income 4 a day), two products. Grant once, consume, handle pending and interrupted buys.
- Check: Test ad gives exactly one reward. A Play internal test purchase survives killing the app halfway.
- Fallback: Ship without the failing one and hide its button.

**5.6 Come back**
- Build: One notification a day at most, for something real, in a broski's voice. Ask permission after the first Rare crate.
- Check: Fires on the phone with the app closed.
- Fallback: Skip notifications in version 1.

**5.7 Speed pass**
- Build: Cold start, memory after 30 minutes, battery, app size.
- Check: Playable in 3 s, `fps` under 5% janky in hype, bundle under 100 MB.
- Fallback: Fix the worst one, list the rest.

**5.8 Release**
- Build: Icon, 6 store screenshots, listing, privacy policy, signed bundle, and a checklist for Yoshik: keystore, Play Console, AdMob IDs, content rating, 12 testers for 14 days. Ask him to confirm the package name before the first upload, because it can never change.
- Check: The bundle uploads to internal testing without errors.
- Fallback: Stop and list exactly what Yoshik has to do.

---

# APPENDIX

Unpacked in task 1.1 and removed here on purpose: the files live in the repo now, and several have changed since.
Never unpack the original appendix over this repo, it would overwrite tasks.json, HANDOFF.md, project.godot and tools/check.sh.
The original is in git history (commit "Broski Inc 1.1").
