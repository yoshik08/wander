# BROSKI INC. Build prompt for Claude Code

**Claude: read lines 1 to 408 only. Everything after `APPENDIX` is files. Task 1.1 unpacks them with one command. Never retype them and never read them here.**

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
8. **Stop at the end of the phase.** Report: what works, what is blocked, 3 screenshots, what Yoshik should try. Then wait.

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

Unpack everything from the repo root:

```bash
python3 - <<'PY'
import re,os
s=open("BROSKI_INC_BUILD_PROMPT.md",encoding="utf-8").read()
for p,b in re.findall(r"^~~~~file:(\S+)\n(.*?)^~~~~$",s,re.M|re.S):
    os.makedirs(os.path.dirname(p) or ".",exist_ok=True);open(p,"w",encoding="utf-8",newline="\n").write(b);print(p)
PY
```

~~~~file:CLAUDE.md
# Broski Inc.
Vertical idle tycoon, Godot 4.8, typed GDScript. Full spec: BROSKI_INC_BUILD_PROMPT.md (read only the section your task names).

## Start of every session
1. `git log --oneline -5`, then read HANDOFF.md and tasks.json
2. Cloud: `bash tools/setup_cloud.sh`
3. `bash tools/check.sh` must pass before you add anything
4. Take the first task whose status is "todo". One task at a time.

## Commands
- Check everything: `bash tools/check.sh`
- Screenshot without a phone: `bash tools/shot.sh NAME SECONDS`
- On the phone: `bash tools/phone.sh run`, then `shot NAME`, `log`, `fps`

## Rules
- Done means the task's check passed and you showed its output. Then set status "done" and fill "evidence" in tasks.json, update HANDOFF.md, commit, push to main. No PRs.
- In tasks.json change only `status` and `evidence`.
- Same error twice: stop trying variations. Use the task's fallback, set status "blocked" with the exact error, go on.
- Unsure a Godot method exists? Look it up in `~/godot/api/doc/classes/<Class>.xml` (make it with `--doctool`). For plugins, open the installed plugin source.
- Never change numbers in core/economy.gd or text in data/*.json. If the economy test fails, your code is wrong, not the numbers.
- Only build what the task says. New ideas go under "Ideas" in HANDOFF.md.
- Every price and balance in the game is $. Workers are "broskis".
- No Apple names, logos, product shapes or real people's faces anywhere.
~~~~

~~~~file:HANDOFF.md
# Handoff
Phase: 1 of 5
Last finished task: none
Next step: task 1.1
Broken right now: nothing
Decisions: none yet
Ideas: none yet
~~~~

~~~~file:tasks.json
[
{"id": "1.1", "title": "Unpack", "check": "`ALL CHECKS PASS` with the ten pacing lines, and `shots/reference.png` exists.", "status": "todo", "evidence": ""},
{"id": "1.2", "title": "Data, state, save", "check": "`tests/test_data.gd`: 100 phones and 60 broskis, unique names, tier counts match `economy.gd`, walk-in weights add to 100. `tests/test_save.gd`: round trip is identical, a broken save falls back to the backup.", "status": "todo", "evidence": ""},
{"id": "1.3", "title": "Floors", "check": "`tests/test_floors.gd`: one level-1 sale takes 30 s, $750 buys 10 upgrades, ten 0.1 s ticks equal one 1 s tick, 20 h offline pays 8 h, taps never skip more than half a sale.", "status": "todo", "evidence": ""},
{"id": "1.4", "title": "Broskis and crates", "check": "`tests/test_broskis.gd`: every perk changes the right number by the right amount, a broski can't be on two floors, AUTO beats 50 random staffings, timers don't stack.", "status": "todo", "evidence": ""},
{"id": "1.5", "title": "The Director", "check": "`tests/test_director.gd`: 100 simulated half-hour sessions with a tapping bot. No quiet gap over 8 s or 25 s. Two big moments never overlap. No goal type repeats back to back. No event ever lowers cash.", "status": "todo", "evidence": ""},
{"id": "1.6", "title": "The long game", "check": "`tests/test_progress.gd`: 3 full rebirths keep and wipe exactly the right things. Pass dates for February, a 30-day and a 31-day month. Moving the clock back gives nothing.", "status": "todo", "evidence": ""},
{"id": "1.7", "title": "Grey screen", "check": "`tests/test_play.gd`: the real systems together reach Phone 10 in 2 to 7 minutes of simulated play. `tools/shot.sh` images of all five tabs with readable text.", "status": "todo", "evidence": ""},
{"id": "2.1", "title": "Phone pipeline", "check": "`tools/phone.sh run` starts the grey game. `tools/phone.sh shot first` shows it on the phone.", "status": "todo", "evidence": ""},
{"id": "2.2", "title": "Plugin proof", "check": "A Google test rewarded ad plays on the phone. Billing logs its connection result (a refusal is fine, the app isn't on Play yet).", "status": "todo", "evidence": ""},
{"id": "2.3", "title": "Puppets", "check": "Phone screenshot next to `shots/reference.png`: same look, all 9 moving, poke works.", "status": "todo", "evidence": ""},
{"id": "2.4", "title": "The tower", "check": "100 unlocked floors, fast flick top to bottom: `tools/phone.sh fps` shows under 5% janky frames.", "status": "todo", "evidence": ""},
{"id": "2.5", "title": "Rooms 1 to 3", "check": "One contact sheet of 6 rooms. Characters stand out in every one.", "status": "todo", "evidence": ""},
{"id": "2.6", "title": "Phones 1 to 20", "check": "One contact sheet. 20 different silhouettes. Scroll past them on the phone, each doing its own move.", "status": "todo", "evidence": ""},
{"id": "2.7", "title": "The other 10 D broskis", "check": "One contact sheet, and all of them on one phone screen.", "status": "todo", "evidence": ""},
{"id": "3.1", "title": "Touch and money", "check": "A 10 s screen recording: every press reacts, holding UPGRADE speeds up, coins land and the banner kicks.", "status": "todo", "evidence": ""},
{"id": "3.2", "title": "Big moments", "check": "Demo mode for 60 s: nothing overlaps, buying is never blocked.", "status": "todo", "evidence": ""},
{"id": "3.3", "title": "Fuse and hype", "check": "Phone screenshot in hype, and `fps` still under 5% janky.", "status": "todo", "evidence": ""},
{"id": "3.4", "title": "Sound", "check": "On the phone the drum lands when the characters do. Sale sounds never stack above 6 voices.", "status": "todo", "evidence": ""},
{"id": "3.5", "title": "The reel", "check": "Open 5 crates in a row under 15 s with skipping. Odds page matches `economy.gd`.", "status": "todo", "evidence": ""},
{"id": "3.6", "title": "The crew", "check": "Assign, move and remove one on the phone. Income changes instantly.", "status": "todo", "evidence": ""},
{"id": "3.7", "title": "Tickets and strangers", "check": "3 minutes of real play on the phone without the quiet rule ever breaking.", "status": "todo", "evidence": ""},
{"id": "3.8", "title": "The 12 events", "check": "A debug menu starts each one. All 12 finish, pay, and settle themselves after 12 s.", "status": "todo", "evidence": ""},
{"id": "4.1", "title": "Phones 21 to 40", "check": "20 different silhouettes on the sheet, all moving on the phone.", "status": "todo", "evidence": ""},
{"id": "4.2", "title": "Phones 41 to 60", "check": "Same check.", "status": "todo", "evidence": ""},
{"id": "4.3", "title": "Phones 61 to 80", "check": "Same check.", "status": "todo", "evidence": ""},
{"id": "4.4", "title": "Phones 81 to 100", "check": "Same check.", "status": "todo", "evidence": ""},
{"id": "4.5", "title": "Rooms 4 to 10", "check": "One contact sheet of 14 rooms, all clearly different.", "status": "todo", "evidence": ""},
{"id": "4.6", "title": "The other 12 C broskis", "check": "One contact sheet.", "status": "todo", "evidence": ""},
{"id": "4.7", "title": "The other 11 B broskis", "check": "One contact sheet.", "status": "todo", "evidence": ""},
{"id": "4.8", "title": "A tier", "check": "One contact sheet.", "status": "todo", "evidence": ""},
{"id": "4.9", "title": "S and SSS", "check": "Open each from the debug menu on the phone.", "status": "todo", "evidence": ""},
{"id": "5.1", "title": "Intro and first five minutes", "check": "Fresh install, no help: first slam within 20 s of play, first crate within 90 s.", "status": "todo", "evidence": ""},
{"id": "5.2", "title": "Rebirth", "check": "From the debug menu at Phone 100: rebirth, check what is kept and wiped on screen.", "status": "todo", "evidence": ""},
{"id": "5.3", "title": "Pass and level road", "check": "Debug date switch: day 1, 15, 30 and 31 all show the right thing.", "status": "todo", "evidence": ""},
{"id": "5.4", "title": "Profile and settings", "check": "Every text fits in both languages on the phone.", "status": "todo", "evidence": ""},
{"id": "5.5", "title": "Real ads and payments", "check": "Test ad gives exactly one reward. A Play internal test purchase survives killing the app halfway.", "status": "todo", "evidence": ""},
{"id": "5.6", "title": "Come back", "check": "Fires on the phone with the app closed.", "status": "todo", "evidence": ""},
{"id": "5.7", "title": "Speed pass", "check": "Playable in 3 s, `fps` under 5% janky in hype, bundle under 100 MB.", "status": "todo", "evidence": ""},
{"id": "5.8", "title": "Release", "check": "The bundle uploads to internal testing without errors.", "status": "todo", "evidence": ""}
]
~~~~

~~~~file:.gitignore
.godot/
build/
shots/
tools/local.env
android/build/
*.keystore
*.jks
secrets/
__pycache__/
~~~~

~~~~file:project.godot
config_version=5

[application]

config/name="Broski Inc"
config/features=PackedStringArray("4.8", "Mobile")

[display]

window/size/viewport_width=1080
window/size/viewport_height=2400
window/stretch/mode="canvas_items"
window/stretch/aspect="expand"
window/handheld/orientation=1

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
~~~~

~~~~file:core/economy.gd
class_name Economy
## Every number in the game. Pure functions, no nodes, no state. Do not retune: tests/test_economy.gd proves the pacing.
const PHONES := 100
const MILESTONES: Array[int] = [10, 25, 50, 100, 200]
const TIERS: Array[String] = ["D", "C", "B", "A", "S", "SSS"]
const TIER_COUNT := {"D": 14, "C": 14, "B": 12, "A": 10, "S": 6, "SSS": 4}
const TIER_BONUS := {"D": 0.10, "C": 0.18, "B": 0.30, "A": 0.55, "S": 1.20, "SSS": 3.00}
const STAR_COPIES: Array[int] = [1, 3, 8, 20, 50]
const OFFLINE_CAP := 8.0 * 3600.0
## cooldown seconds (0 = no timer), cards, minutes of income, odds % in TIERS order
const CRATES := {
	"common_1h": {"cd": 3600, "cards": 1, "mins": 2, "odds": [70.0, 25.0, 4.5, 0.5, 0.0, 0.0]},
	"common_3h": {"cd": 10800, "cards": 1, "mins": 4, "odds": [60.0, 30.0, 8.5, 1.4, 0.1, 0.0]},
	"common_6h": {"cd": 21600, "cards": 2, "mins": 8, "odds": [50.0, 34.0, 13.0, 2.7, 0.3, 0.0]},
	"common_12h": {"cd": 43200, "cards": 3, "mins": 15, "odds": [40.0, 36.0, 18.0, 5.4, 0.6, 0.0]},
	"rare": {"cd": 86400, "cards": 5, "mins": 30, "odds": [25.0, 38.0, 26.0, 9.5, 1.45, 0.05]},
	"mythical": {"cd": 0, "cards": 5, "mins": 20, "odds": [10.0, 35.0, 36.0, 16.0, 2.8, 0.2]},
	"divine": {"cd": 0, "cards": 6, "mins": 30, "odds": [0.0, 25.0, 42.0, 26.0, 6.3, 0.7]},
	"ethereal": {"cd": 0, "cards": 8, "mins": 60, "odds": [0.0, 0.0, 40.0, 42.0, 15.5, 2.5]},
}
## cash price in hours of best-ever income per second
const SHOP_HOURS := {"mythical": 8.0, "divine": 16.0, "ethereal": 30.0, "hire_S": 40.0, "hire_SSS": 100.0, "battle_pass": 120.0}

static func income_mult(rebirths: int) -> float: return pow(2.0, rebirths)
static func cost_mult(rebirths: int) -> float: return pow(1.8, rebirths)
static func start_cash(rebirths: int) -> float: return 750.0 * cost_mult(rebirths)
static func unlock_cost(n: int, rebirths: int) -> float:
	return 0.0 if n <= 1 else 500.0 * pow(2.14, n - 2) * cost_mult(rebirths)
## cost of buying k levels on phone n that is now at level lv
static func upgrade_cost(n: int, lv: int, k: int, rebirths: int) -> float:
	return 50.0 * pow(2.08, n - 1) * pow(1.08, lv - 1) * (pow(1.08, k) - 1.0) / 0.08 * cost_mult(rebirths)
static func max_affordable(n: int, lv: int, cash: float, rebirths: int) -> int:
	var first := upgrade_cost(n, lv, 1, rebirths)
	return maxi(0, floori(log(cash * 0.08 / first + 1.0) / log(1.08) + 1e-9))
static func next_milestone(lv: int) -> int:
	for m in MILESTONES:
		if lv < m: return m
	return (lv / 100 + 1) * 100
static func cycle_time(n: int, lv: int) -> float:
	var t := minf(180.0, 30.0 + 1.5 * (n - 1))
	for m in MILESTONES:
		if lv >= m: t *= 0.5
	return t
static func sale_value(n: int, lv: int, rebirths: int) -> float:
	return 10.0 * pow(2.0, n - 1) * lv * pow(2.0, maxi(0, lv / 100 - 2)) * income_mult(rebirths)
static func star(copies: int) -> int:
	var s := 0
	for c in STAR_COPIES:
		if copies >= c: s += 1
	return s
static func broski_bonus(tier: String, copies: int) -> float:
	return TIER_BONUS[tier] * (1.0 + 0.25 * (star(copies) - 1))
static func slots(lv: int) -> int: return 1 + int(lv >= 25) + int(lv >= 50)
static func roll_tier(crate: String, r: float) -> String:   # r in [0, 100)
	var odds: Array = CRATES[crate].odds
	for i in TIERS.size():
		r -= odds[i]
		if r < 0.0: return TIERS[i]
	return TIERS[TIERS.size() - 1] if odds[-1] > 0.0 else TIERS[odds.rfind(odds.filter(func(o: float) -> bool: return o > 0.0)[-1])]
static func xp_to_next(level: int) -> int: return 20 + 5 * level
static func level_crate(level: int) -> String:
	if level % 50 == 0: return "ethereal"
	if level % 25 == 0: return "divine"
	return "rare" if level % 5 == 0 else ""
static func shop_price(item: String, best_income_per_sec: float, bought_today: int) -> float:
	return SHOP_HOURS[item] * 3600.0 * best_income_per_sec * pow(1.25, bought_today)
## three significant digits, then K M B T aa ab ac ... az ba
static func short(v: float) -> String:
	if v < 1000.0: return "$%d" % int(v)
	var e := 0
	while v >= 999.5:
		v /= 1000.0
		e += 1
	var u := ""
	if e <= 4: u = ["", "K", "M", "B", "T"][e]
	else: u = char(97 + (e - 5) / 26) + char(97 + (e - 5) % 26)
	return "$" + ("%.2f" if v < 9.995 else "%.1f" if v < 99.95 else "%.0f") % v + u
~~~~

~~~~file:tests/test_economy.gd
extends SceneTree
## Plays the whole game as a bot and checks the pacing. Run: godot --headless -s res://tests/test_economy.gd
## The bot plays 3.5 h on day one, then 10 minutes four times a day, and always buys the best payback.
const N := 100
const TARGET := {10: 4.0, 20: 7.0, 30: 17.0, 40: 48.0, 50: 108.0, 60: 450.0, 70: 1590.0, 80: 3310.0, 90: 6190.0, 100: 10800.0}  # minutes
const TOLERANCE := 0.25
var rng := RandomNumberGenerator.new()
var own := {}
var ready_at := {}
var day := -1
var xp := 0.0
var level := 1
var mins := 0.0
var clock := 0.0

func _init() -> void:
	var bad := 0
	for c: String in Economy.CRATES:
		var s := 0.0
		for o: float in Economy.CRATES[c].odds: s += o
		if absf(s - 100.0) > 1e-6: bad += _fail("odds of %s add up to %f" % [c, s])
		var seen := {}
		for i in 100000:
			var t := Economy.roll_tier(c, rng.randf() * 100.0)
			seen[t] = seen.get(t, 0) + 1
		for i in 6:
			var want: float = Economy.CRATES[c].odds[i]
			var got: float = seen.get(Economy.TIERS[i], 0) / 1000.0
			if absf(got - want) > 0.6 or (want == 0.0 and got > 0.0): bad += _fail("%s %s: %f%% wanted %f%%" % [c, Economy.TIERS[i], got, want])
	for q: Array in [[0.0, "$0"], [999.0, "$999"], [1000.0, "$1.00K"], [999999.0, "$1.00M"], [1.234e15, "$1.23aa"], [5.05e19, "$50.5ab"]]:
		if Economy.short(q[0]) != q[1]: bad += _fail("short(%s) gave %s, wanted %s" % [q[0], Economy.short(q[0]), q[1]])
	if Economy.max_affordable(1, 1, 750.0, 0) != 10: bad += _fail("the $750 gift must buy exactly 10 upgrades")
	var runs: Array = []
	for s in 5:
		_reset(s)
		runs.append(_run(0, 3.5 * 3600.0))
	for n: int in TARGET:
		var v: Array = runs.map(func(h: Dictionary) -> float: return h.get(n, 1e12) / 60.0)
		v.sort()
		var ok: bool = absf(v[2] / TARGET[n] - 1.0) <= TOLERANCE
		print("phone %3d  %8.1f min  target %8.1f  %s" % [n, v[2], TARGET[n], "ok" if ok else "FAIL"])
		if not ok: bad += 1
	_reset(1)
	var days: Array = []
	for r in 5: days.append(snappedf(_run(r, 3.5 * 3600.0 if r == 0 else 1800.0).get(N, 1e12) / 86400.0, 0.1))
	print("days per rebirth: ", days)
	if days[4] < 3.0 or days[4] > days[0]: bad += _fail("later runs must get shorter, but never under 3 days this early")
	print("ECONOMY %s" % ("PASS" if bad == 0 else "FAIL (%d)" % bad))
	quit(0 if bad == 0 else 1)

func _fail(m: String) -> int:
	print("FAIL ", m)
	return 1
func _reset(s: int) -> void:
	rng.seed = s
	own = {}
	day = -1
	xp = 0.0
	level = 1
	mins = 0.0
	clock = 0.0
	ready_at = {}
func _open(c: String) -> void:
	mins += Economy.CRATES[c].mins
	_xp(15.0)
	for i in int(Economy.CRATES[c].cards):
		var t := Economy.roll_tier(c, rng.randf() * 100.0)
		var id := "%s%d" % [t, rng.randi_range(1, Economy.TIER_COUNT[t])]
		own[id] = [t, own.get(id, [t, 0])[1] + 1]
func _xp(x: float) -> void:
	xp += x
	while xp >= Economy.xp_to_next(level):
		xp -= Economy.xp_to_next(level)
		level += 1
		mins += 2.0
		var c := Economy.level_crate(level)
		if c != "": _open(c)
func _poll() -> void:
	for c: String in Economy.CRATES:
		var cd: int = Economy.CRATES[c].cd
		if cd > 0 and clock >= ready_at.get(c, 0.0):
			_open(c)
			ready_at[c] = clock + cd
	var d := int(clock / 86400.0)
	if d != day:
		day = d
		for i in 3: _open("mythical")
func _active(top: int) -> float:   # hype, walk-ins, goals, events, jackpots and taps, as one multiplier
	return 1.3 if top < 3 else 1.7 if top < 6 else 2.2 if top < 10 else 2.5
func _rate(n: int, lv: int, r: int) -> float:
	return 0.0 if lv < 1 else Economy.sale_value(n, lv, r) / Economy.cycle_time(n, lv)
func _run(r: int, first: float) -> Dictionary:
	var start := clock
	var lv := PackedInt32Array()
	lv.resize(N + 2)
	lv[1] = 1
	var rate := PackedFloat64Array()
	rate.resize(N + 2)
	rate[1] = _rate(1, 1, r)
	var mul := PackedFloat64Array()
	mul.resize(N + 2)
	mul.fill(1.0)
	var top := 1
	var cash := Economy.start_cash(r)
	var hit := {}
	var t := 0.0
	var dur := first
	var visit := 0
	while t < 40.0 * 86400.0:
		var total := _assign(top, lv, rate, mul)
		if visit > 0: cash += total * minf(4.0 * 3600.0 if visit % 4 != 0 else 12.0 * 3600.0, Economy.OFFLINE_CAP)
		var end := t + dur
		var last := -1e9
		var began := t
		while true:
			if t - last > 120.0:
				clock = start + t
				_poll()
				if last > 0.0: _xp(10.0 * (t - last) / 75.0)
				total = _assign(top, lv, rate, mul)
				last = t
				cash += mins * 60.0 * total
				mins = 0.0
			var act := _active(top)
			var inc := total * act
			var best := INF
			var bc := 0.0
			var bn := 0
			var bk := 0
			if top < N:
				var u := Economy.unlock_cost(top + 1, r)
				best = maxf(0.0, u - cash) / inc + (u + Economy.upgrade_cost(top + 1, 1, 9, r)) / (_rate(top + 1, 10, r) * act)
				bc = u
				bn = top + 1
				bk = -1
			for n in range(maxi(1, top - 12), top + 1):
				for k: int in [1, Economy.next_milestone(lv[n]) - lv[n]]:
					var c := Economy.upgrade_cost(n, lv[n], k, r)
					var s := maxf(0.0, c - cash) / inc + c / ((_rate(n, lv[n] + k, r) - rate[n]) * mul[n] * act)
					if s < best:
						best = s
						bc = c
						bn = n
						bk = k
			if bk > 1 and bc > cash:
				bk = 1
				bc = Economy.upgrade_cost(bn, lv[bn], 1, r)
			var w := maxf(0.0, (bc - cash) / inc)
			if t + w > end:
				cash += inc * (end - t)
				break
			t += w
			cash += inc * w - bc
			if bk == -1:
				top = bn
				lv[bn] = 1
				hit[bn] = t
				_xp(25.0)
			else:
				lv[bn] += bk
				_xp(bk)
			total -= rate[bn] * mul[bn]
			rate[bn] = _rate(bn, lv[bn], r)
			total += rate[bn] * mul[bn]
			if bk == -1: total = _assign(top, lv, rate, mul)
			if top >= N:
				clock = start + t
				_xp(200.0)
				return hit
		visit += 1
		t = (end if visit == 1 else began) + (4.0 * 3600.0 if visit % 4 != 0 else 12.0 * 3600.0)
		dur = 600.0
	return hit
func _assign(top: int, lv: PackedInt32Array, rate: PackedFloat64Array, mul: PackedFloat64Array) -> float:
	var v: Array = []
	for id: String in own: v.append(0.8 * Economy.broski_bonus(own[id][0], own[id][1]))
	v.sort()
	v.reverse()
	var order: Array = range(maxi(1, top - 8), top + 1)
	order.sort_custom(func(a: int, b: int) -> bool: return rate[a] > rate[b])
	mul.fill(1.0)
	var i := 0
	for n: int in order:
		for s in Economy.slots(lv[n]):
			if i < v.size(): mul[n] += v[i]
			i += 1
	var sum := 0.0
	for n in range(1, top + 1): sum += rate[n] * mul[n]
	return sum
~~~~

~~~~file:tools/env.sh
#!/usr/bin/env bash
# Finds Godot 4.8. Cloud: installed by setup_cloud.sh. Windows: set GODOT in tools/local.env (git-ignored).
cd "$(dirname "${BASH_SOURCE[0]}")/.."
[ -f tools/local.env ] && . tools/local.env
GODOT="${GODOT:-$HOME/godot/Godot_v4.8-stable_linux.x86_64}"
[ -f "$GODOT" ] || { echo "Godot 4.8 not found at: $GODOT"; exit 1; }
~~~~

~~~~file:tools/setup_cloud.sh
#!/usr/bin/env bash
# Cloud only. Safe to run twice. Installs Godot 4.8, a virtual screen, and the offline class reference.
set -e
D="$HOME/godot"; V=4.8-stable; B="$D/Godot_v${V}_linux.x86_64"; mkdir -p "$D"
if [ ! -f "$B" ]; then
  curl -fsSL -o "$D/g.zip" "https://github.com/godotengine/godot-builds/releases/download/$V/Godot_v${V}_linux.x86_64.zip"
  (cd "$D" && unzip -oq g.zip && rm g.zip)
fi
command -v xvfb-run >/dev/null || { apt-get update -qq && apt-get install -y -qq xvfb libgl1-mesa-dri libgl1 libxcursor1 libxinerama1 libxrandr2 libxi6 fontconfig >/dev/null; }
[ -d "$D/api/doc/classes" ] || { mkdir -p "$D/api" && "$B" --headless --doctool "$D/api" >/dev/null 2>&1; }
"$B" --headless --version; echo "class reference: $D/api/doc/classes (one XML per class)"
~~~~

~~~~file:tools/fonts.sh
#!/usr/bin/env bash
# Bowlby One (headings, money) and Grandstander 800 (small text). Both OFL, both cover Portuguese.
set -e; cd "$(dirname "$0")/.."; mkdir -p fonts art_reference/fonts; t=$(mktemp -d); (cd "$t" && npm pack --silent @fontsource/bowlby-one@6.0.0 @fontsource/grandstander@6.0.0 >/dev/null && for f in *.tgz; do mkdir "${f%.tgz}" && tar xzf "$f" -C "${f%.tgz}"; done)
cp "$t"/fontsource-bowlby-one-6.0.0/package/files/bowlby-one-latin-400-normal.woff2 fonts/bowlby.woff2; cp "$t"/fontsource-bowlby-one-6.0.0/package/LICENSE fonts/OFL-bowlby.txt
cp "$t"/fontsource-grandstander-6.0.0/package/files/grandstander-latin-800-normal.woff2 fonts/grandstander.woff2; cp "$t"/fontsource-grandstander-6.0.0/package/LICENSE fonts/OFL-grandstander.txt
cp fonts/*.woff2 art_reference/fonts/; rm -rf "$t"; ls fonts
~~~~

~~~~file:tools/check.sh
#!/usr/bin/env bash
# The one command that decides if a task is done. Imports the project, then runs every tests/test_*.gd.
. "$(dirname "$0")/env.sh"; bad=0
out=$("$GODOT" --headless --import 2>&1); echo "$out" | grep -E "SCRIPT ERROR|Parse Error|Failed to load" && bad=1
for t in tests/test_*.gd; do
  log=$("$GODOT" --headless -s "res://$t" 2>&1); code=$?
  echo "$log" | grep -E "PASS|FAIL|SCRIPT ERROR"
  if [ $code -ne 0 ] || echo "$log" | grep -q "SCRIPT ERROR"; then bad=1; echo "^^ $t failed"; fi
done
[ $bad -eq 0 ] && echo "ALL CHECKS PASS" || echo "CHECKS FAILED"; exit $bad
~~~~

~~~~file:tools/shot.sh
#!/usr/bin/env bash
# tools/shot.sh NAME SECONDS [scene args]   -> shots/NAME.png, the frame at that second. Works in the cloud, no phone needed.
. "$(dirname "$0")/env.sh"; n=$1; s=$2; shift 2; tmp=$(mktemp -d); mkdir -p shots; touch shots/.gdignore; touch shots/.gdignore
run=(); command -v xvfb-run >/dev/null && run=(xvfb-run -a -s "-screen 0 1080x2400x24")
"${run[@]}" "$GODOT" --resolution 1080x2400 --write-movie "$tmp/f.png" --fixed-fps 10 --quit-after $((s*10+1)) -- "$@" 2>&1 | grep -E "SCRIPT ERROR|Parse Error"
last=$(ls "$tmp"/f*.png 2>/dev/null | tail -1); [ -n "$last" ] && mv "$last" "shots/$n.png" && echo "shots/$n.png"; rm -rf "$tmp"
~~~~

~~~~file:tools/phone.sh
#!/usr/bin/env bash
# PC only, phone on USB. tools/phone.sh run | shot NAME | log | fps
. "$(dirname "$0")/env.sh"; export MSYS_NO_PATHCONV=1; P=com.yoshik.broskiinc; A=${ADB:-adb}
case "$1" in
 run) mkdir -p build && "$GODOT" --headless --export-debug Android build/broski.apk 2>&1 | grep -iE "error|fail"; [ -f build/broski.apk ] || exit 1
      "$A" install -r build/broski.apk && "$A" logcat -c && "$A" shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null && sleep 5 && "$A" logcat -d -s godot:* AndroidRuntime:E | tail -40;;
 shot) mkdir -p shots; touch shots/.gdignore; "$A" exec-out screencap -p > "shots/$2.png"; ls -la "shots/$2.png";;
 log) "$A" logcat -d -s godot:* AndroidRuntime:E | tail -80;;
 fps) "$A" shell dumpsys gfxinfo $P | grep -E "Total frames|Janky|percentile";;
esac
~~~~

~~~~file:data/phones.json
[
{"n":1,"name":"The First One","tag":"It's a phone. It's one.","draw":"slab with one enormous button","move":"button presses itself, body flinches","era":1,"c1":"#EE2F2F","c2":"#1ED69F"},
{"n":2,"name":"The Second One","tag":"Twice the number. Same phone.","draw":"slab with two buttons, one drawn on in pen","move":"pokes the fake button, nothing happens, looks at you","era":1,"c1":"#2F67EE","c2":"#D6691E"},
{"n":3,"name":"Now With Screen","tag":"Finally see who you're ignoring.","draw":"slab, tiny screen with big nervous eyes","move":"eyes track the last thing you tapped","era":1,"c1":"#9EEE2F","c2":"#331ED6"},
{"n":4,"name":"The Brick","tag":"Also works as a brick.","draw":"actual brick with an antenna","move":"lifts itself a little, gives up, thuds with dust","era":1,"c1":"#EE2FD6","c2":"#3ED61E"},
{"n":5,"name":"Loud Boy","tag":"Volume starts at 90.","draw":"slab whose whole face is a speaker mouth","move":"mouth opens on the beat, room props rattle","era":1,"c1":"#2FEECE","c2":"#D61E74"},
{"n":6,"name":"Slippery Fish","tag":"Designed to be dropped.","draw":"fish-shaped, scales, wet","move":"flops, slides off the stand, climbs back","era":1,"c1":"#EE962F","c2":"#1EA9D6"},
{"n":7,"name":"Pocket Heater","tag":"Has kept one leg warm since morning.","draw":"slab with a glowing red back","move":"glows brighter every beat, stand smokes","era":1,"c1":"#5E2FEE","c2":"#D6CC1E"},
{"n":8,"name":"Thin-ish","tag":"3% thinner. Nobody asked.","draw":"wafer with visible layers","move":"turns sideways and disappears for a beat","era":1,"c1":"#37EE2F","c2":"#971ED6"},
{"n":9,"name":"No Button","tag":"We removed the button.","draw":"slab with a plaster where the button was","move":"pats its own front, searching","era":1,"c1":"#EE2F6F","c2":"#1ED661"},
{"n":10,"name":"Still No Button","tag":"We removed the other button.","draw":"slab with dotted outlines of missing buttons","move":"outlines blink out one by one, then return","era":1,"c1":"#2FA6EE","c2":"#D62C1E"},
{"n":11,"name":"Selfie Stick","tag":"The stick is the phone.","draw":"long pole with a tiny phone face","move":"extends out of frame, snaps back with a flash","era":2,"c1":"#DEEE2F","c2":"#1E46D6"},
{"n":12,"name":"Cup Holder","tag":"Finally, a phone that holds your coffee.","draw":"slab with a cup sunk in its chest","move":"coffee sloshes late, one drop always escapes","era":2,"c1":"#C62FEE","c2":"#7CD61E"},
{"n":13,"name":"Unlucky","tag":"We skipped testing this one.","draw":"cracked slab, horseshoe hung upside down","move":"something small falls on it every bar","era":2,"c1":"#2FEE8E","c2":"#D61EB1"},
{"n":14,"name":"Flippy","tag":"Flip it open. Flip it shut. Feel important.","draw":"hinged clamshell","move":"opens and snaps shut like a mouth","era":2,"c1":"#EE562F","c2":"#1ED6C5"},
{"n":15,"name":"Flippier","tag":"It flips back.","draw":"three-part hinge","move":"folds itself into a chair, sits, unfolds","era":2,"c1":"#2F3FEE","c2":"#D68F1E"},
{"n":16,"name":"Backup Dancer","tag":"Vibrates in formation.","draw":"three small slabs with legs","move":"perfect sync, the left one is always a beat late","era":2,"c1":"#77EE2F","c2":"#591ED6"},
{"n":17,"name":"Mirror Mirror","tag":"The screen is off. That's you.","draw":"hand mirror frame","move":"a shine sweeps across, reflection winks","era":2,"c1":"#EE2FAE","c2":"#1ED624"},
{"n":18,"name":"Sticky Note","tag":"Reminders you will also ignore.","draw":"pad of notes with a dial pad","move":"top note peels and flies off, new one underneath","era":2,"c1":"#2FE6EE","c2":"#D61E4E"},
{"n":19,"name":"Piggy Bank","tag":"Every call costs a coin. It keeps the coin.","draw":"clay pig with a keypad","move":"swallows a coin, belly rings, burps","era":2,"c1":"#EEBE2F","c2":"#1E84D6"},
{"n":20,"name":"Escalator","tag":"Goes up. Never comes back down.","draw":"stairs with a screen on every step","move":"steps roll upward forever, tiny man walks the wrong way","era":2,"c1":"#862FEE","c2":"#B9D61E"},
{"n":21,"name":"Sandproof","tag":"Not waterproof. We were very clear.","draw":"slab half buried in a sandcastle","move":"tide comes in, it panics, tide goes out","era":3,"c1":"#2FEE4E","c2":"#BD1ED6"},
{"n":22,"name":"Sunburnt","tag":"Do not touch the back.","draw":"red slab with white sunglasses marks","move":"peels, gets a cold flannel, sizzles","era":3,"c1":"#EE2F47","c2":"#1ED687"},
{"n":23,"name":"Coconut","tag":"Comes with a straw.","draw":"green coconut, straw, tiny umbrella","move":"liquid sloshes, straw slurps, umbrella spins","era":3,"c1":"#2F7FEE","c2":"#D6521E"},
{"n":24,"name":"Flip-Flop","tag":"Sold in pairs. You lose one.","draw":"rubber sandal with a screen","move":"slaps the stand, one of the pair wanders off","era":3,"c1":"#B7EE2F","c2":"#1E20D6"},
{"n":25,"name":"Inflatable","tag":"Pocket size until it isn't.","draw":"pool ring with valve","move":"inflates over four beats, hisses flat in one","era":3,"c1":"#ED2FEE","c2":"#56D61E"},
{"n":26,"name":"Surfboard","tag":"Catches waves and no signal.","draw":"board with fin","move":"rides an invisible wave, wipes out every fourth","era":3,"c1":"#2FEEB5","c2":"#D61E8B"},
{"n":27,"name":"Ice Lolly","tag":"Best used within four minutes.","draw":"phone on a stick, bite mark","move":"melts all the way down, refreezes with a pop","era":3,"c1":"#EE7E2F","c2":"#1EC1D6"},
{"n":28,"name":"Seagull Magnet","tag":"They will take it.","draw":"slab with a chip stuck to it","move":"gull lands, steals it, returns it, unimpressed","era":3,"c1":"#462FEE","c2":"#D6B51E"},
{"n":29,"name":"Tan Lines","tag":"Comes in two shades by accident.","draw":"two-tone slab","move":"slowly rotates like a rotisserie chicken","era":3,"c1":"#4FEE2F","c2":"#7F1ED6"},
{"n":30,"name":"Message in a Bottle","tag":"Delivery takes 6 to 8 years.","draw":"glass bottle, phone inside","move":"bobs, tips, the phone inside knocks on the glass","era":3,"c1":"#EE2F87","c2":"#1ED64A"},
{"n":31,"name":"Red Card","tag":"Sends off your contacts.","draw":"referee card with legs","move":"whips itself out, holds the pose, puts itself away","era":4,"c1":"#2FBFEE","c2":"#D61E28"},
{"n":32,"name":"Whistle","tag":"Only rings at offside.","draw":"steel whistle","move":"cheeks puff, blows, the pea rattles after","era":4,"c1":"#EEE52F","c2":"#1E5ED6"},
{"n":33,"name":"Golden Boot","tag":"It's a shoe. Put it to your ear.","draw":"gold football boot","move":"kicks the air, lace whips behind","era":4,"c1":"#AD2FEE","c2":"#93D61E"},
{"n":34,"name":"Slow Replay","tag":"Let's look at that call again.","draw":"pitch-side monitor","move":"does one jump, then replays it in slow motion","era":4,"c1":"#2FEE76","c2":"#D61EC9"},
{"n":35,"name":"Extra Time","tag":"Lasts 90 minutes plus stoppage.","draw":"sand clock with a phone middle","move":"sand runs out, someone turns it over","era":4,"c1":"#EE3E2F","c2":"#1ED6AD"},
{"n":36,"name":"Own Goal","tag":"It calls you.","draw":"football with a keypad","move":"rolls away, bounces off the wall, hits itself","era":4,"c1":"#2F58EE","c2":"#D6781E"},
{"n":37,"name":"Bench Warmer","tag":"Never used. Very warm.","draw":"slab in a tracksuit on a bench","move":"jiggles a knee, stands up hopefully, sits down","era":4,"c1":"#8FEE2F","c2":"#421ED6"},
{"n":38,"name":"Foam Finger","tag":"Points at who's calling.","draw":"giant foam hand","move":"swings side to side, overshoots, wobbles","era":4,"c1":"#EE2FC7","c2":"#30D61E"},
{"n":39,"name":"Trophy","tag":"You didn't win it. You bought it.","draw":"two-handled cup","move":"lifts itself up, confetti cough","era":4,"c1":"#2FEEDD","c2":"#D61E65"},
{"n":40,"name":"Penalty","tag":"One shot to unlock.","draw":"goalkeeper phone in front of a net","move":"crouches, dives, saves the ball, other side next time","era":4,"c1":"#EEA52F","c2":"#1E9BD6"},
{"n":41,"name":"Bark Mode","tag":"Real wood. Real splinters.","draw":"log with eyes in a dark hole","move":"something inside looks left, looks right, looks at you","era":5,"c1":"#6E2FEE","c2":"#D1D61E"},
{"n":42,"name":"Sloth","tag":"Opens apps by Thursday.","draw":"sloth hanging from a branch, screen belly","move":"slow pendulum, head arrives late, very long blink","era":5,"c1":"#2FEE36","c2":"#A51ED6"},
{"n":43,"name":"Toucan Do It","tag":"The bill is included in the bill.","draw":"toucan with keypad beak","move":"beak clacks on the beat, head tilts a quarter turn","era":5,"c1":"#EE2F60","c2":"#1ED670"},
{"n":44,"name":"Vine Call","tag":"Hangs up by swinging.","draw":"phone tied to a vine","move":"swings across the room, lets go, catches the next vine","era":5,"c1":"#2F97EE","c2":"#D63A1E"},
{"n":45,"name":"Piranha","tag":"It bites back.","draw":"round fish, too many teeth","move":"snaps at your finger when tapped, chews its own cable","era":5,"c1":"#CFEE2F","c2":"#1E38D6"},
{"n":46,"name":"Mushroom","tag":"Grows new features overnight.","draw":"spotted toadstool","move":"cap squashes, tiny mushrooms pop up around it","era":5,"c1":"#D52FEE","c2":"#6DD61E"},
{"n":47,"name":"Rainy Season","tag":"Finally waterproof. Only waterproof.","draw":"raindrop with a face","move":"drips, puddle grows, sucks itself back up","era":5,"c1":"#2FEE9D","c2":"#D61EA3"},
{"n":48,"name":"Chameleon","tag":"You put it down. Good luck.","draw":"chameleon wrapped on the stand","move":"fades to the wall colour, eyes stay, tongue takes a fly","era":5,"c1":"#EE652F","c2":"#1ED6D3"},
{"n":49,"name":"Anaconda","tag":"Nine metres. Fits most pockets.","draw":"coiled snake, screen on the head","move":"coils tighten like a spring, tail rattles last","era":5,"c1":"#2F30EE","c2":"#D69D1E"},
{"n":50,"name":"Halfway","tag":"Halfway there. The other half is worse.","draw":"phone cut clean in half","move":"hops around on its one corner looking for the rest","era":5,"c1":"#68EE2F","c2":"#681ED6"},
{"n":51,"name":"Feather Boa","tag":"Sheds on your calls.","draw":"slab in a pink boa","move":"flips the boa over its shoulder, feathers keep falling","era":6,"c1":"#EE2F9F","c2":"#1ED632"},
{"n":52,"name":"Confetti","tag":"Every text is a celebration.","draw":"party popper","move":"winds up, holds it, holds it, bang","era":6,"c1":"#2FD7EE","c2":"#D61E3F"},
{"n":53,"name":"Drumline","tag":"The ringtone is a guy.","draw":"snare drum with sticks","move":"plays the real beat of the game's music","era":6,"c1":"#EECD2F","c2":"#1E75D6"},
{"n":54,"name":"Masked Caller","tag":"Unknown number, known vibes.","draw":"slab behind a venetian mask","move":"lowers the mask, wrong face, raises it again","era":6,"c1":"#952FEE","c2":"#ABD61E"},
{"n":55,"name":"Glitter","tag":"You will find it in 2060.","draw":"slab that is mostly glitter","move":"shakes like a dog, glitter stays on the floor for good","era":6,"c1":"#2FEE5D","c2":"#CB1ED6"},
{"n":56,"name":"Stilts","tag":"Better signal up there.","draw":"tiny phone, very long legs","move":"walks with terrible balance, recovers every time","era":6,"c1":"#EE2F38","c2":"#1ED696"},
{"n":57,"name":"Disco Ball","tag":"Sixty-four screens. None flat.","draw":"mirror ball","move":"spins, throws moving light spots over the room","era":6,"c1":"#2F70EE","c2":"#D6601E"},
{"n":58,"name":"Tuba","tag":"Speakerphone only.","draw":"brass horn","move":"swells, blasts, blows the nearest broski's hair","era":6,"c1":"#A8EE2F","c2":"#2B1ED6"},
{"n":59,"name":"Morning After","tag":"Dims itself. Please whisper.","draw":"slab with an ice pack and sunglasses","move":"winces on every beat","era":6,"c1":"#EE2FDF","c2":"#47D61E"},
{"n":60,"name":"Afterparty","tag":"Battery at 1%. Still dancing.","draw":"sweaty slab, tie around its head","move":"dances hard, nearly dies, plugs itself in, dances","era":6,"c1":"#2FEEC4","c2":"#D61E7D"},
{"n":61,"name":"Neon Sign","tag":"Always on. One letter is broken.","draw":"bent neon tube","move":"buzzes, last letter flickers off the beat","era":7,"c1":"#EE8D2F","c2":"#1EB2D6"},
{"n":62,"name":"Vending","tag":"Insert coin to answer.","draw":"vending machine","move":"item gets stuck, it headbutts itself, item drops","era":7,"c1":"#552FEE","c2":"#D6C31E"},
{"n":63,"name":"Pigeon","tag":"Delivers messages. Wants bread.","draw":"pigeon with a satchel","move":"head stays level while everything else flaps","era":7,"c1":"#40EE2F","c2":"#8E1ED6"},
{"n":64,"name":"Night Owl","tag":"Wakes up when you lie down.","draw":"owl, two huge camera eyes","move":"head turns all the way round, blinks one eye at a time","era":7,"c1":"#EE2F78","c2":"#1ED658"},
{"n":65,"name":"Satellite Dish","tag":"One bar. But a strong bar.","draw":"roof dish on a tripod","move":"hunts the sky, locks on, does a little fist pump","era":7,"c1":"#2FB0EE","c2":"#D6231E"},
{"n":66,"name":"Elevator Music","tag":"You're on hold. Forever.","draw":"small lift with doors","move":"doors open on a different tiny scene each time","era":7,"c1":"#E7EE2F","c2":"#1E4FD6"},
{"n":67,"name":"Hologram","tag":"You can't hold it. Worth it.","draw":"see-through projection","move":"scan lines, cuts out when someone walks through","era":7,"c1":"#BC2FEE","c2":"#85D61E"},
{"n":68,"name":"Paparazzi","tag":"It takes photos of you. Sorry.","draw":"old flash camera on legs","move":"scurries, crouches, flash, scurries off","era":7,"c1":"#2FEE85","c2":"#D61EBA"},
{"n":69,"name":"Nice","tag":"Nice.","draw":"slab with a small smug smile","move":"nods slowly. that is all","era":7,"c1":"#EE4D2F","c2":"#1ED6BC"},
{"n":70,"name":"Skyline","tag":"Folds out into a small apartment.","draw":"tower block with lit windows","move":"windows light in patterns, a neighbour shouts","era":7,"c1":"#2F48EE","c2":"#D6861E"},
{"n":71,"name":"Submarine","tag":"Finally gets reception at depth.","draw":"yellow-green sub","move":"periscope pops up, looks at you, dives","era":8,"c1":"#80EE2F","c2":"#501ED6"},
{"n":72,"name":"Bubble","tag":"Single use.","draw":"soap bubble with a keypad","move":"wobbles, pops, a new one is blown","era":8,"c1":"#EE2FB8","c2":"#21D61E"},
{"n":73,"name":"Octopus","tag":"Eight cameras. All judging.","draw":"octopus","move":"each arm films something different, curls in sequence","era":8,"c1":"#2FEEEC","c2":"#D61E57"},
{"n":74,"name":"Pufferfish","tag":"Swells when you're annoying.","draw":"round spiky fish","move":"every tap inflates it, exhales with a raspberry","era":8,"c1":"#EEB42F","c2":"#1E8CD6"},
{"n":75,"name":"Treasure Chest","tag":"Contains a smaller phone.","draw":"chest with a gold glow","move":"lid creaks, a smaller chest peeks, slams shut","era":8,"c1":"#7D2FEE","c2":"#C2D61E"},
{"n":76,"name":"Jellyfish","tag":"Charges fast. Charges you.","draw":"see-through dome, long threads","move":"pulses upward, threads follow a beat later, zap","era":8,"c1":"#2FEE45","c2":"#B41ED6"},
{"n":77,"name":"Anchor","tag":"Doesn't leave the house.","draw":"rusty anchor","move":"tries to float, chain pulls it back, clang","era":8,"c1":"#EE2F51","c2":"#1ED67E"},
{"n":78,"name":"Mermaid Cut","tag":"Phone on top. Fish below.","draw":"slab with a tail, long hair","move":"hair floats, tail slaps the stand","era":8,"c1":"#2F88EE","c2":"#D6491E"},
{"n":79,"name":"Message Reef","tag":"Your chats are a habitat now.","draw":"coral with screens in it","move":"fish swim out of one screen into another","era":8,"c1":"#C0EE2F","c2":"#1E29D6"},
{"n":80,"name":"The Kraken","tag":"It unlocks you.","draw":"two tentacles holding a phone","move":"tentacle slides in and pats the nearest broski","era":8,"c1":"#E42FEE","c2":"#5FD61E"},
{"n":81,"name":"Zero G","tag":"Stop dropping it. Start losing it.","draw":"slab on a string","move":"drifts, spins slowly, string pulls it back","era":9,"c1":"#2FEEAC","c2":"#D61E94"},
{"n":82,"name":"Rocket","tag":"Launch a call. Literally.","draw":"phone with fins","move":"shakes, lifts, hits the ceiling, falls, waves it off","era":9,"c1":"#EE742F","c2":"#1ECAD6"},
{"n":83,"name":"Moon Rock","tag":"4.5 billion years of battery.","draw":"grey rock with a crater face","move":"does nothing for 7 beats, small dust puff on the 8th","era":9,"c1":"#3D2FEE","c2":"#D6AC1E"},
{"n":84,"name":"Black Hole","tag":"Storage: yes.","draw":"dark swirl with a rim of paper scraps","move":"coins bend toward it, belches one back","era":9,"c1":"#59EE2F","c2":"#761ED6"},
{"n":85,"name":"UFO","tag":"We don't make this one. It just shows up.","draw":"saucer","move":"hovers, beams up a mug, returns a different mug","era":9,"c1":"#EE2F90","c2":"#1ED641"},
{"n":86,"name":"Comet","tag":"Updates every 76 years.","draw":"ice ball with a long tail","move":"orbits the whole floor, tail always late","era":9,"c1":"#2FC8EE","c2":"#D61E31"},
{"n":87,"name":"Space Snack","tag":"Freeze-dried. Still rings.","draw":"foil pouch","move":"puffs up, crackles, crumbs float","era":9,"c1":"#EEDC2F","c2":"#1E67D6"},
{"n":88,"name":"Satellite","tag":"You're not holding it. It's holding you.","draw":"gold box, solar wings","move":"wings unfold panel by panel, pings","era":9,"c1":"#A42FEE","c2":"#9CD61E"},
{"n":89,"name":"Alien Tech","tag":"The manual is a smell.","draw":"shape that never settles","move":"swaps between three wrong shapes on the beat","era":9,"c1":"#2FEE6C","c2":"#D61ED2"},
{"n":90,"name":"Small Sun","tag":"Do not look at the screen.","draw":"sun with sunglasses","move":"flares, everyone on the floor squints","era":9,"c1":"#EE352F","c2":"#1ED6A4"},
{"n":91,"name":"Nothing","tag":"The box is empty. That's the phone.","draw":"empty stand, neat label","move":"a spotlight searches the stand and finds nothing","era":10,"c1":"#2F61EE","c2":"#D66F1E"},
{"n":92,"name":"The Idea Of A Phone","tag":"Think about calling someone. Done.","draw":"thought bubble","move":"pops, comes back slightly different","era":10,"c1":"#98EE2F","c2":"#391ED6"},
{"n":93,"name":"Upside Down","tag":"It's fine. You're upside down.","draw":"slab on the ceiling","move":"walks on the ceiling, coins fall up","era":10,"c1":"#EE2FD0","c2":"#39D61E"},
{"n":94,"name":"Yesterday","tag":"Already broke. Arrives tomorrow.","draw":"slab with a clock face","move":"every animation plays backwards","era":10,"c1":"#2FEED4","c2":"#D61E6E"},
{"n":95,"name":"Dona Maria","tag":"It's your mum. She knows.","draw":"slab in an apron, hands on hips","move":"taps her foot, sighs, straightens the nearest broski","era":10,"c1":"#EE9C2F","c2":"#1EA4D6"},
{"n":96,"name":"Phone Phone","tag":"A phone for your phone's phone.","draw":"phone holding a phone holding a phone","move":"each one answers the next","era":10,"c1":"#642FEE","c2":"#D6D21E"},
{"n":97,"name":"404","tag":"Phone not found.","draw":"torn paper with a question mark","move":"loads forever, tears, loads again","era":10,"c1":"#31EE2F","c2":"#9C1ED6"},
{"n":98,"name":"Almost","tag":"So close.","draw":"nearly gold, one piece missing","move":"reaches for the missing piece, misses","era":10,"c1":"#EE2F69","c2":"#1ED667"},
{"n":99,"name":"One Left","tag":"There's only one more. Promise.","draw":"sweating gold slab","move":"looks up at the ceiling, gulps","era":10,"c1":"#2FA1EE","c2":"#D6311E"},
{"n":100,"name":"The Last One","tag":"It's a phone. It's one hundred.","draw":"solid gold copy of Phone 1, huge button","move":"does the signature move of a random earlier phone every bar","era":10,"c1":"#D8EE2F","c2":"#1E41D6"}
]
~~~~

~~~~file:data/broskis.json
[
{"id":"gary","tier":"D","name":"Gary Unpaid","perk":"price","look":"grey hoodie, eye bags, pink coffee mug","lines":["oh my Tim Cooked, leave me alone","is this about the hours. i did the hours.","i was asleep. i was working asleep."],"move":"sighs on a slow 4-beat, sips every 8 like it keeps him alive"},
{"id":"duda","tier":"D","name":"Duda Nap","perk":"nap","look":"pyjamas, sleep mask pushed up, pillow under arm","lines":["five more minutes. or hours.","i'm on break. since march.","dream me already sold it"],"move":"falls asleep standing, tips over, catches herself"},
{"id":"beto","tier":"D","name":"Beto Buffering","perk":"speed","look":"loading circles for eyes","lines":["wait wait wait ok go","almost. almost. al","99%"],"move":"freezes for one beat, then does two beats of work at once"},
{"id":"larry","tier":"D","name":"Lag Larry","perk":"speed","look":"faint outline copy trailing him","lines":["i sold it yesterday. you'll see it tomorrow","who said that. oh. me. earlier.","i'm already there. not yet."],"move":"his copy repeats every move half a beat late"},
{"id":"nina","tier":"D","name":"Nina No-Signal","perk":"price","look":"antenna headband, striped dress, phone held high","lines":["hello? hello?? hello???","one bar. ONE BAR. gone.","say that again but slower"],"move":"on tiptoes, sweeps the phone across the room hunting for a bar"},
{"id":"carlos","tier":"D","name":"Crumb Carlos","perk":"price","look":"shirt full of crumbs, coxinha in hand","lines":["touch my coxinha and i quit","that stain is load-bearing","i can sell with my mouth full"],"move":"chews on the beat, crumbs fall, checks if anyone saw"},
{"id":"paula","tier":"D","name":"Password Paula","perk":"cheap","look":"dress covered in sticky notes","lines":["it's 1234. tell no one","forgot it again. it's written on my back.","my password is my personality"],"move":"a note falls off, she slaps it back on somewhere wrong"},
{"id":"wes","tier":"D","name":"Wet Wes","perk":"price","look":"sitting in a bag of rice, one arm out","lines":["it's fine. i'm in rice.","do i feel dry to you","24 more hours they said"],"move":"hops in the bag, sinks, rice shifts late, drips"},
{"id":"manny","tier":"D","name":"Manual Manny","perk":"xp","look":"hugging a booklet bigger than him","lines":["nobody ever reads me","page 94 warned you","step one. no. step ONE."],"move":"turns a page, page is huge, disappears behind it"},
{"id":"sil","tier":"D","name":"Selfie Sil","perk":"price","look":"duck lips, ring light on a hat","lines":["hold on. my good side.","delete that. DELETE that.","we got 11 likes. we're famous."],"move":"pose, flash, pose, flash, checks the photo, disgusted"},
{"id":"caio","tier":"D","name":"Coupon Caio","perk":"cheap","look":"jacket made of coupons","lines":["what if... 2% off","expired? it's vintage.","i got married with a voucher"],"move":"opens the jacket like a watch dealer, coupons flutter"},
{"id":"intern4","tier":"D","name":"Intern #4","perk":"speed","look":"paper bag on head with a drawn smile, tie","lines":["they never learned my name","what happened to interns 1 to 3","the smile is drawn on. just so you know."],"move":"types at nothing extremely fast, the bag is always a bit late"},
{"id":"marta","tier":"D","name":"Monday Marta","perk":"price","look":"personal rain cloud, soggy cardigan","lines":["don't.","it's tuesday. feels like monday.","the cloud is my emotional support"],"move":"cloud rains on the beat, she wrings out a sleeve"},
{"id":"edu","tier":"D","name":"Elevator Edu","perk":"duo","look":"red bellhop uniform, tiny hat","lines":["going up. emotionally, no.","this is me getting off","doors closing. on my dreams."],"move":"whole body slides up two steps, ding, slides down"},
{"id":"livia","tier":"C","name":"Livia Loud","perk":"price","look":"neon tracksuit, megaphone","lines":["HELLO BBG","THIS IS MY INSIDE VOICE","I HEARD YOU THE FIRST TIME"],"move":"leans back, blasts, megaphone recoil spins her"},
{"id":"kai","tier":"C","name":"Cable Kai","perk":"speed","look":"wrapped in tangled cables","lines":["i've been in here since tuesday","don't pull that one. DON'T PULL THAT","untangled one. got four more."],"move":"wriggles, one arm gets free, another gets caught"},
{"id":"gloria","tier":"C","name":"Grandma Gloria","perk":"price","look":"white bun, big shades, gold chain, corded phone","lines":["in my day phones had cords. so did we.","i was viral in 1974","sit up straight, bbg"],"move":"hits every beat with the head, chain follows, phone never leaves the ear"},
{"id":"wanda","tier":"C","name":"Wi-Fi Wanda","perk":"tower","look":"router for a hat, blinking lights","lines":["come closer, your signal is weak","password is a compliment","you're breaking up. with me?"],"move":"hat lights chase, signal arcs pulse out of her"},
{"id":"cris","tier":"C","name":"Crypto Cris","perk":"price","look":"laser glasses, empty pockets pulled out","lines":["it's not a loss if you don't look","we're so early. still.","i used to have a sofa"],"move":"checks phone, joy, checks phone, despair, repeat"},
{"id":"bruno","tier":"C","name":"Gym Bruno","perk":"tap","look":"tiny lime tank top, enormous arms","lines":["i benched the stockroom","do you even lift the receiver","leg day is a rumour"],"move":"flexes left, flexes right, tiny legs do the real work"},
{"id":"renata","tier":"C","name":"Receipt Renata","perk":"price","look":"three-metre receipt as a scarf","lines":["want your receipt? you're getting it","sign here. and here. and here.","no refunds, only memories"],"move":"receipt keeps printing, she wraps it round again"},
{"id":"dj","tier":"C","name":"DJ Dropped Call","perk":"speed","look":"headphones, cracked record","lines":["b-b-b-bad connection","this next one is a dial tone","drop's coming. any minute."],"move":"scratches the record, head nods, whole floor nods with him"},
{"id":"sergio","tier":"C","name":"Sunburn Sergio","perk":"nap","look":"lobster red, beach shorts, white hand print","lines":["worth it","factor what","don't hug me. DON'T hug me."],"move":"tries to sit, hisses, stands, fans himself"},
{"id":"kika","tier":"C","name":"Karaoke Kika","perk":"price","look":"sequin jacket, microphone","lines":["this one's for my manager","i don't know the words. watch.","encore? nobody asked. ENCORE."],"move":"big arm sweep, mic flip, misses the catch, recovers"},
{"id":"tony","tier":"C","name":"Two-Phone Tony","perk":"duo","look":"a phone on each ear, loud shirt","lines":["one for work. one for also work.","can you hold? both of you?","i'm on with myself. he's rude."],"move":"argues left, argues right, bangs them together"},
{"id":"pri","tier":"C","name":"Plant Mom Pri","perk":"xp","look":"vines growing up her arms, pot for a hat","lines":["his name is Fern and he's thriving","don't yell near the basil","i photosynthesise on lunch"],"move":"a leaf unrolls every bar, she whispers to it"},
{"id":"zeca","tier":"C","name":"Zoom Zeca","perk":"price","look":"suit on top, boxers below","lines":["you're on mute","can everyone see my screen. don't.","let's take this offline. forever."],"move":"stands up, remembers, sits down fast"},
{"id":"quinn","tier":"C","name":"Queue Quinn","perk":"clock","look":"camping chair, blanket, flask","lines":["day 9. still first in line.","no cutting. i have a whistle.","we've become a family out here"],"move":"sips, nods off, someone moves, wide awake"},
{"id":"valentina","tier":"B","name":"Valentina Volt","perk":"speed","look":"yellow jumpsuit, static hair","lines":["careful babe, i charge fast","touch me. actually don't.","i'm a lot. of volts."],"move":"sparks jump between fingertips, hair lifts on the beat"},
{"id":"upsell","tier":"B","name":"Sir Upsell","perk":"price","look":"top hat, monocle, cane, coat full of cases","lines":["and for a mere pittance more...","have you considered two","the case for the case, sir?"],"move":"monocle pops out, drops, catches it on the cane"},
{"id":"bia","tier":"B","name":"Bia Bubblewrap","perk":"price","look":"bubble-wrap ballgown","lines":["pop me and we fight","i'm fragile. this way up.","one pop. ONE."],"move":"every step pops, she flinches at her own dress"},
{"id":"rex","tier":"B","name":"Refund Rex","perk":"price","look":"teal dinosaur onesie, pink tie","lines":["no.","also no.","extinct. like your warranty."],"move":"one slow shake of the head per bar, tail follows late"},
{"id":"noah","tier":"B","name":"Night Shift Noah","perk":"nap","look":"ghost pale, coffee on a drip stand","lines":["what's a sun","good morning. evening. whatever.","the moon signs my timesheet"],"move":"drip drops, one eye opens per drop"},
{"id":"samara","tier":"B","name":"Samba Samara","perk":"tower","look":"full feathered carnival outfit, tambourine","lines":["sell it with your hips, bbg","the parade is wherever i stand","rest is for february. march, sorry."],"move":"samba feet, hips lead, feathers arrive last"},
{"id":"sven","tier":"B","name":"Spreadsheet Sven","perk":"cheap","look":"shirt with grid cells, very straight fringe","lines":["i feel nothing. cell B7 does.","you are a rounding error","sorted. by disappointment."],"move":"moves only in right angles, one step per beat"},
{"id":"lucas","tier":"B","name":"Lucky Lucas","perk":"luck","look":"clover-print suit, horseshoe belt","lines":["trust me bro","50/50. it either happens or it doesn't.","i've lost nine in a row. i'm DUE."],"move":"flips a coin, catches it, hides the result"},
{"id":"dial","tier":"B","name":"Detective Dial","perk":"price","look":"trench coat, rotary phone, collar up","lines":["someone here is slacking. it's me.","the call came from inside the stockroom","i never sleep. i nap undercover."],"move":"steps out of a shadow, squints, steps back in"},
{"id":"icaro","tier":"B","name":"Ice Cream Icaro","perk":"speed","look":"melting cone hat, white uniform","lines":["sell faster, i'm dripping","two scoops or a lawyer","i peak at minus 18"],"move":"drips down, licks it back into shape, repeat"},
{"id":"gabi","tier":"B","name":"Goalie Gabi","perk":"duo","look":"keeper kit, huge gloves","lines":["no customer gets past me","clean sheet. dirty floor.","penalty? i eat penalties."],"move":"bounces on her toes, claps gloves, one fake dive"},
{"id":"kleber","tier":"B","name":"Cape Kleber","perk":"price","look":"hero cape, foam clogs, pants over trousers","lines":["with great power comes low battery","i fly. economy.","the cape is dry clean only"],"move":"cape billows with no wind, he keeps pointing at it"},
{"id":"margin","tier":"A","name":"Madame Margin","perk":"price","look":"fur coat, folding calculator fan","lines":["darling, that's all profit","cute. now double it.","i smell a discount. remove it."],"move":"snaps the fan open, digits spill out, snaps it shut"},
{"id":"tati","tier":"A","name":"Turbo Tati","perk":"speed","look":"racing suit, helmet under arm","lines":["blink and it's sold","first is the first loser. wait.","brakes are a suggestion"],"move":"leaves skid marks doing laps of her own spot"},
{"id":"boto","tier":"A","name":"Boto Rosa","perk":"price","look":"pink river dolphin, white suit, hat","lines":["don't ask about the hat","i only come out for parties","the river sends regards"],"move":"tips the hat, blowhole puffs, puts it back quickly"},
{"id":"pixel","tier":"A","name":"Professor Pixel","perk":"speed","look":"drawn entirely in chunky blocks","lines":["i peaked in 1987","your graphics are very tiring","insert coin to continue the lecture"],"move":"animates in two frames only, on purpose"},
{"id":"yara","tier":"A","name":"Yara Wave","perk":"tower","look":"green hair, dress of moving water","lines":["stay. one more phone.","the tide knows your pin","careful. floor's wet. that's me."],"move":"dress rolls in waves, hair moves against it"},
{"id":"judge","tier":"A","name":"Judge Discount","perk":"cheap","look":"robe, powdered wig, gavel","lines":["guilty. of being affordable.","overruled. and overpriced.","the court finds you broke"],"move":"gavel bangs on beat 4, wig jumps, lands crooked"},
{"id":"otavio","tier":"A","name":"Opera Otavio","perk":"price","look":"tuxedo, red-lined cape","lines":["SOOOOOOLD","i sing the terms and conditions","the fat commission has sung"],"move":"chest fills for three beats, one huge note shakes the floor"},
{"id":"tina","tier":"A","name":"Tina and Tina","perk":"duo","look":"twins sharing one desk and one chair","lines":["we agree. no we don't.","she did it. i did it.","we have one brain cell and i have it today"],"move":"high five, miss, blame each other"},
{"id":"backup","tier":"A","name":"Captain Backup","perk":"nap","look":"pirate with a USB hook","lines":["always keep a copy, matey","x marks the cloud","i buried the files. forgot where."],"move":"parrot copies every move one beat later"},
{"id":"ale","tier":"A","name":"Astro Ale","perk":"speed","look":"spacesuit, floats a little","lines":["zero gravity, zero returns","houston, we have a customer","i left my lunch in orbit"],"move":"drifts, bumps the ceiling, pushes off, spins"},
{"id":"rafa","tier":"S","name":"Rainha Rafa","perk":"price","look":"gold carnival queen, seven feathers, crown","lines":["hello bbg. you may applaud.","bow. lower. perfect.","i don't chase sales. they audition."],"move":"hips lead, crown follows, every feather later than the last"},
{"id":"capy","tier":"S","name":"Capybara CEO","perk":"tower","look":"capybara in a blue suit, orange on head","lines":["...","......","."],"move":"does absolutely nothing. the orange is doing its best"},
{"id":"glitch","tier":"S","name":"Glitch","perk":"speed","look":"body split into three colour plates","lines":["sold. sold. s0ld.","i am the update","have you tried turning me"],"move":"plates slide apart and snap together off the beat"},
{"id":"toucan","tier":"S","name":"Toucan Tycoon","perk":"price","look":"pinstriped toucan, gold cane","lines":["big bill energy","i don't tip. i topple.","buy low. fly away."],"move":"taps the cane, beak swings round like a crane"},
{"id":"vovo","tier":"S","name":"Vovo Viral","perk":"price","look":"grandma, ring light, ten phones on a rig","lines":["smash that like, meu amor","chat, is this cake","sponsored by my own soup"],"move":"juggles the phones, films it, waves to chat"},
{"id":"maya","tier":"S","name":"Midnight Maya","perk":"duo","look":"black suit with stars moving across it","lines":["the stars say you're buying two","mercury is in the stockroom","i saw this sale coming"],"move":"stars drift through the suit, one shoots across"},
{"id":"steve","tier":"SSS","name":"Steve Jobless","perk":"tower","look":"round, huge moustache, guava-pink turtleneck","lines":["one more thing... rent is due","i invented the chair. sit.","people don't know what they want. it's this."],"move":"paces, turns, one finger up, long pause, walks off"},
{"id":"algo","tier":"SSS","name":"The Algorithm","perk":"price","look":"mask made of notification bubbles, long cloak","lines":["you were always going to buy it","because you watched one capybara","i know what you did at 3 a.m. you scrolled."],"move":"bubbles pop and refill, mask re-forms with your avatar's face"},
{"id":"gambiarra","tier":"SSS","name":"Golden Gambiarra","perk":"speed","look":"gold robot held together with tape","lines":["it works. do not touch it.","certified by nobody","the tape is structural"],"move":"an arm falls off, keeps working, hops back on"},
{"id":"infinity","tier":"SSS","name":"Dona Infinity","perk":"price","look":"mirror gown showing smaller copies of herself","lines":["hello bbg. every version of you upgraded.","we all agreed. all of me.","see you before"],"move":"every move echoes through five smaller reflections"}
]
~~~~

~~~~file:data/walkins.json
[
{"id":"pigeon","name":"Pigeon courier","weight":30,"income_s":10,"note":"flies across, drops a parcel"},
{"id":"tourist","name":"Lost tourist","weight":25,"income_s":12,"note":"walks in, map upside down, pays for directions"},
{"id":"influencer","name":"Influencer","weight":15,"income_s":0,"note":"the floor she passes earns x2 for 20 s"},
{"id":"cart","name":"Coxinha cart","weight":15,"income_s":0,"note":"adds 25 to the fuse"},
{"id":"thief","name":"Shoplifter","weight":10,"income_s":25,"note":"three taps to catch. if he escapes nothing is lost, he leaves a note: 'bro the door was open'"},
{"id":"goldcapy","name":"Golden capybara","weight":5,"income_s":60,"note":"walks very slowly. also gives one common_1h crate"}
]
~~~~

~~~~file:data/events.json
[
{"id":"power_cut","title":"Power cut","rule":"Room goes dark, only eyes visible. Tap the fuse box 10 times.","pays":"45 s","fallback":"if ignored: 15 s"},
{"id":"steve_call","title":"Steve Jobless is calling","rule":"'Make it thinner?' [YES] newest floor x2 for 45 s. [NO] 40 s now.","pays":"40 s","fallback":"auto: NO"},
{"id":"group_order","title":"Group order","rule":"Tap the marked floor 20 times in 10 s.","pays":"75 s","fallback":"partial pays in proportion"},
{"id":"spill","title":"Coffee incident","rule":"Gary spilled it. Tap 3 puddles.","pays":"50 s","fallback":"if ignored: 15 s"},
{"id":"mystery_box","title":"Mystery box","rule":"[OPEN] random 20 to 120 s. [SHAKE IT] a sure 60 s.","pays":"60 s","fallback":"auto: SHAKE IT"},
{"id":"parade","title":"Parade outside","rule":"12 s of free hype. The fuse is not used up.","pays":"hype","fallback":"plays by itself"},
{"id":"rival","title":"Rival shop opened","rule":"[PRANK] 60% 100 s, 40% 20 s. [SEND COXINHA] a sure 55 s.","pays":"60 s","fallback":"auto: SEND COXINHA"},
{"id":"capy_nap","title":"Capybara nap","rule":"One is asleep on a floor. Don't tap that floor for 10 s: 90 s. Wake it: 30 s and it looks at you.","pays":"90 s","fallback":"works by itself"},
{"id":"viral","title":"Someone is filming","rule":"Pick 1 of 3 broskis on duty. Their floor earns x3 for 30 s.","pays":"x3 floor","fallback":"auto: random"},
{"id":"inspector","title":"Shoe inspection","rule":"One of three broskis has no shoes. Tap the right one: 70 s. Wrong one: 25 s and a gasp.","pays":"70 s","fallback":"auto: 25 s"},
{"id":"coconuts","title":"Wrong delivery","rule":"300 coconuts arrived. [SELL] 60 s. [KEEP] next crate has 1 extra card.","pays":"60 s","fallback":"auto: SELL"},
{"id":"resign","title":"Someone resigns","rule":"A broski walks to the door. Tap 5 times to talk them out of it.","pays":"60 s","fallback":"if ignored they forget why they left and come back: 15 s"}
]
~~~~

~~~~file:data/goals.json
[
{"id":"upgrade_to","text":"Get phone {n} to level {next milestone}"},
{"id":"buy_levels","text":"Buy {10 to 30} upgrades"},
{"id":"sell","text":"Sell {what it sells in 45 s} of phone {n}"},
{"id":"tap","text":"Tap floors 40 times"},
{"id":"hype","text":"Light the fuse"},
{"id":"unlock","text":"Unlock phone {next}"},
{"id":"poke","text":"Annoy {broski on duty} 3 times"},
{"id":"catch","text":"Catch {1 or 2} walk-ins"},
{"id":"crate","text":"Open a crate"},
{"id":"staff","text":"Fill an empty slot"},
{"id":"jackpot","text":"Hit a jackpot sale"},
{"id":"earn","text":"Earn {60 s of income}"}
]
~~~~

~~~~file:data/headlines.json
[
"Area man refreshes page. Nothing happened. He'll be back.",
"Phone 8 is so thin it was posted by accident.",
"Capybara promoted again. Still hasn't spoken.",
"Study finds 9 in 10 broskis are on break.",
"Gary asks for raise. Gary receives a mug.",
"Brazil now 40% coxinha by weight.",
"Steve Jobless reveals chair. Crowd sits.",
"Pigeon union demands crumbs in writing.",
"Local sloth finally opens message from 2019.",
"Refund Rex says no. Experts agree.",
"Intern #4 spotted without bag. Reports differ.",
"Rice sales up after Wes gets a second phone.",
"Grandma Gloria reaches 1 million. Of what, unclear.",
"Phone 69 released. Nice.",
"Stock market sees building, tries tapping it.",
"Nina finds signal. Loses it. Film rights sold.",
"Judge fines man for full price.",
"The Algorithm denies everything you're thinking.",
"Man buys Phone 91. Loves it. Can't find it.",
"Weather: sunny with a chance of upgrades.",
"Tina blames Tina.",
"Scientists confirm number went up.",
"Board still can't find Brazil on a map. Pleased with results.",
"Phone 95 called. She wants to know if you ate."
]
~~~~

~~~~file:data/eras.json
[
{"era":1,"name":"Garage in Sao Paulo","props":"oil-stained concrete, tool wall, one bulb on a wire"},
{"era":2,"name":"Shopping mall kiosk","props":"escalators, fake palm, closed food court"},
{"era":3,"name":"Beach shop in Rio","props":"sea window, parasols, sand on everything"},
{"era":4,"name":"Football stadium","props":"crowd, floodlights, scoreboard"},
{"era":5,"name":"Amazon treehouse","props":"giant leaves, river window, vines"},
{"era":6,"name":"Carnival float","props":"bunting, drums, giant papier-mache heads"},
{"era":7,"name":"Neon rooftop","props":"water tanks, neon, rain"},
{"era":8,"name":"Under the sea","props":"kelp, bubbles, a bored dolphin at the window"},
{"era":9,"name":"Low orbit","props":"Earth in the window, everything tied down"},
{"era":10,"name":"Reality has stopped","props":"upside-down furniture, holes in the wall showing blank paper"}
]
~~~~

~~~~file:data/seasons.json
[
"New Phone Who Dis",
"Carnaval Overclock",
"Low Battery Mode",
"Factory Reset",
"Thin Is In",
"Festa Junina Drop",
"Cracked Screen Season",
"Beta Testers",
"Keynote Fever",
"Dark Mode",
"Black Fridge",
"Unboxing December"
]
~~~~

~~~~file:art/build.sh
#!/usr/bin/env bash
# Carves every drawing into the reference project, then takes one picture of it.
set -e; cd "$(dirname "$0")"; P=$(command -v python3 || command -v python); R=../art_reference
$P broskis.py $R/art/broskis; $P phones.py $R/art/phones; $P rooms_ui.py $R/art/ui; rm -f $R/art/*/*_flat.svg
cd ..; . tools/env.sh; "$GODOT" --headless --path art_reference --import 2>&1 | grep -E "SCRIPT ERROR|Parse Error" || true
mkdir -p shots; touch shots/.gdignore; t=$(mktemp -d); run=(); command -v xvfb-run >/dev/null && run=(xvfb-run -a -s "-screen 0 1080x2400x24")
"${run[@]}" "$GODOT" --path art_reference --write-movie "$t/f.png" --fixed-fps 10 --quit-after 22 2>&1 | grep -E "SCRIPT ERROR" || true
mv "$(ls "$t"/f*.png | tail -1)" shots/reference.png; rm -rf "$t"; echo shots/reference.png
~~~~

~~~~file:art/cut.py
"""cut.py - the woodcut knife. Turns rough point lists into cordel-print SVG parts.
Every drawing in the game goes through this file, so 60 broskis and 100 phones look like one artist cut them.
  shape(pts, fill)  closed shape: paper base, colour plate printed slightly off, uneven carved ink line, gouge marks
  line(pts, w0, w1) tapered ink stroke          dot(x, y, r) ink or colour dot
Points are (x, y) for smooth or (x, y, 1) for a sharp corner."""
import math, random, os, json
INK="#1D1420"; PAPER="#FFF1D6"
C=dict(ink=INK,paper=PAPER,guava="#FF4F6D",leaf="#1E8A4C",mango="#FFB21A",cobalt="#2447C9",sky="#7CCBE8",brick="#C9432B",clay="#A65A33",
       lime="#B7DB3B",lilac="#B48AE0",stone="#8E93A8",cocoa="#6B3A2A",peach="#F6B48F",brown="#9A5B3C",deep="#5B3324",tan="#D9935F",white="#FFFFFF",gold="#F5C518",teal="#1B9C9A")
PLATE=(5,4)
def _dense(pts,closed=True,step=5):
    n=len(pts);out=[]
    seg=range(n if closed else n-1)
    for i in seg:
        a=pts[i];b=pts[(i+1)%n];p=pts[(i-1)%n] if closed or i>0 else a;q=pts[(i+2)%n] if closed or i+2<n else b
        d=(b[0]-a[0],b[1]-a[1]);L=math.hypot(*d) or 1
        m1=d if len(a)>2 else ((b[0]-p[0])/2,(b[1]-p[1])/2)
        m2=d if len(b)>2 else ((q[0]-a[0])/2,(q[1]-a[1])/2)
        k=max(2,int(L/step))
        for j in range(k):
            t=j/k;t2=t*t;t3=t2*t
            out.append(tuple((2*t3-3*t2+1)*a[c]+(t3-2*t2+t)*m1[c]+(-2*t3+3*t2)*b[c]+(t3-t2)*m2[c] for c in(0,1)))
    if not closed:out.append(tuple(pts[-1][:2]))
    return out
def ell(cx,cy,rx,ry,n=12,rot=0):
    r=math.radians(rot);o=[]
    for i in range(n):
        a=2*math.pi*i/n;x=rx*math.cos(a);y=ry*math.sin(a)
        o.append((cx+x*math.cos(r)-y*math.sin(r),cy+x*math.sin(r)+y*math.cos(r)))
    return o
def box(x,y,w,h,s=0):  # s = skew wobble so nothing is ever a perfect rectangle
    return[(x+s,y,1),(x+w,y+s*.7,1),(x+w-s,y+h,1),(x-s*.4,y+h-s*.6,1)]
def _p(pts,cl=True):return"M"+"L".join(f"{x:.1f} {y:.1f}"for x,y in pts)+("Z"if cl else"")
class Part:
    def __init__(s,seed=0):s.o=[];s.bb=[1e9,1e9,-1e9,-1e9];s.r=random.Random(seed)
    def _b(s,pts,m=0):
        for x,y in pts:s.bb=[min(s.bb[0],x-m),min(s.bb[1],y-m),max(s.bb[2],x+m),max(s.bb[3],y+m)]
    def _col(s,c):return C.get(c,c)
    def _noise(s):
        a=[(s.r.uniform(.02,.07),s.r.uniform(0,6.3),s.r.uniform(.4,1))for _ in range(4)]
        return lambda d:sum(k*math.sin(d*f+p)for f,p,k in a)/2.2
    def shape(s,pts,fill,ink=7,cuts=.6,flecks=2,plate=True,line="ink"):
        d=_dense(pts);n=len(d)
        area=sum(d[i][0]*d[(i+1)%n][1]-d[(i+1)%n][0]*d[i][1]for i in range(n))/2
        if area<0:d=d[::-1]
        f=s._col(fill);px,py=PLATE if plate else(0,0)
        s.o.append(f'<path d="{_p(d)}" fill="{PAPER}"/>');dp=[(x+px,y+py)for x,y in d]
        s.o.append(f'<path d="{_p(dp)}" fill="{f}"/>');s._b(dp,2)
        N=[]
        for i in range(n):
            a=d[i-2];b=d[(i+2)%n];tx,ty=b[0]-a[0],b[1]-a[1];L=math.hypot(tx,ty)or 1;N.append((ty/L,-tx/L))
        n1,n2=s._noise(),s._noise();out=[];inn=[];acc=0;nextc=s.r.uniform(6,20)
        xs=[q[0]for q in d];ys=[q[1]for q in d];size=min(max(xs)-min(xs),max(ys)-min(ys));gou=[]
        for i,(x,y)in enumerate(d):
            nx,ny=N[i];sh=nx*.55+ny*.83;w=ink*(.85+.55*max(0,sh)-.25*max(0,-sh))
            o=w*(.5+.22*n1(acc));k=w*(.55+.3*n2(acc));out.append((x+nx*o,y+ny*o));inn.append((x-nx*k,y-ny*k))
            acc+=math.hypot(d[(i+1)%n][0]-x,d[(i+1)%n][1]-y)
            if cuts and sh>.25 and acc>nextc:
                nextc=acc+s.r.uniform(9,17)/max(.2,cuts);le=min(size*.30,s.r.uniform(10,30))*(.5+sh*.6)
                an=math.atan2(-ny,-nx)+s.r.uniform(-.25,.25)+.35;hw=s.r.uniform(2.2,4)
                bx,by=x-nx*k*.6,y-ny*k*.6;tx,ty=-ny,nx
                gou.append([(bx+tx*hw,by+ty*hw),(bx+math.cos(an)*le,by+math.sin(an)*le),(bx-tx*hw,by-ty*hw)])
        if ink:
            s.o.append(f'<path fill-rule="evenodd" d="{_p(out)}{_p(inn[::-1])}" fill="{s._col(line)}"/>');s._b(out,2)
            for g in gou:s.o.append(f'<path d="{_p(g)}" fill="{s._col(line)}"/>')
        for _ in range(flecks):
            q=s.r.choice(d);cx,cy=sum(xs)/n,sum(ys)/n;t=s.r.uniform(.25,.6);x=q[0]+(cx-q[0])*t;y=q[1]+(cy-q[1])*t
            a=s.r.uniform(-.5,.3);l=s.r.uniform(6,14);h=s.r.uniform(1,1.8)
            s.o.append(f'<path d="{_p([(x-l*math.cos(a),y-l*math.sin(a)),(x+h*math.sin(a),y-h),(x+l*math.cos(a),y+l*math.sin(a)),(x-h*math.sin(a),y+h)])}" fill="{PAPER}" opacity=".8"/>')
        return s
    def line(s,pts,w0=7,w1=2,col="ink"):
        d=_dense(pts,False);n=len(d);A=[];B=[];nz=s._noise()
        for i,(x,y)in enumerate(d):
            a=d[max(0,i-1)];b=d[min(n-1,i+1)];tx,ty=b[0]-a[0],b[1]-a[1];L=math.hypot(tx,ty)or 1
            t=i/max(1,n-1);w=(w0+(w1-w0)*t)*(1+.18*nz(i*5))/2;A.append((x+ty/L*w,y-tx/L*w));B.append((x-ty/L*w,y+tx/L*w))
        s.o.append(f'<path d="{_p(A+B[::-1])}" fill="{s._col(col)}"/>');s._b(A+B,1);return s
    def dot(s,x,y,r,col="ink",ry=None):
        d=_dense(ell(x,y,r,ry or r,8),True,3);s.o.append(f'<path d="{_p(d)}" fill="{s._col(col)}"/>');s._b(d,1);return s
    def poly(s,pts,col="ink"):
        d=[p[:2]for p in pts];s.o.append(f'<path d="{_p(d)}" fill="{s._col(col)}"/>');s._b(d,1);return s
    def svg(s,bb=None):
        x0,y0,x1,y1=bb or[math.floor(s.bb[0])-2,math.floor(s.bb[1])-2,math.ceil(s.bb[2])+2,math.ceil(s.bb[3])+2]
        return(x0,y0,x1-x0,y1-y0),f'<svg xmlns="http://www.w3.org/2000/svg" width="{x1-x0}" height="{y1-y0}" viewBox="{x0} {y0} {x1-x0} {y1-y0}">'+"".join(s.o)+"</svg>"
def save_rig(folder,name,parts,meta=None):
    """parts: list of (id, Part, (pivot_x,pivot_y), parent_id or None), drawn back to front."""
    os.makedirs(f"{folder}/{name}",exist_ok=True);M=dict(name=name,parts=[],**(meta or{}))
    for pid,p,pv,par in parts:
        (x,y,w,h),t=p.svg();open(f"{folder}/{name}/{pid}.svg","w").write(t)
        M["parts"].append(dict(id=pid,x=x,y=y,w=w,h=h,px=pv[0],py=pv[1],parent=par))
    json.dump(M,open(f"{folder}/{name}/rig.json","w"));return M
def flat(parts,bb):  # one flat preview of a whole rig
    x0,y0,x1,y1=bb
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{x1-x0}" height="{y1-y0}" viewBox="{x0} {y0} {x1-x0} {y1-y0}"><rect x="{x0}" y="{y0}" width="100%" height="100%" fill="#F3D9A4"/>'+"".join("".join(p.o)for _,p,_,_ in parts)+"</svg>"
~~~~

~~~~file:art/broskis.py
from cut import *
import sys
P=lambda s:Part(s)
def eyes(seed,xl,xr,y,rx,ry,lid=.0,look=(0,0),pr=6,bag=False):
    p=P(seed)
    for i,x in enumerate((xl,xr)):
        p.shape(ell(x,y,rx,ry*(1+.12*i),9,8-16*i),"white",ink=5,cuts=0,flecks=0,plate=False)
        p.dot(x+look[0],y+look[1],pr)
        p.dot(x+look[0]+pr*.3,y+look[1]-pr*.35,pr*.3,"white")
        if lid:p.shape([(x-rx-3,y-ry-3,1),(x+rx+3,y-ry-3,1),(x+rx+4,y-ry+2*ry*lid,1),(x-rx-4,y-ry+2*ry*lid+3,1)],bag or"stone",ink=5,cuts=0,flecks=0,plate=False)
    return p
def shut(seed,xl,xr,y,r):
    p=P(seed)
    for x in(xl,xr):p.line([(x-r,y-2),(x,y+6),(x+r,y-1)],6,5)
    return p
def leg(seed,x,col,shoe,h=60,y=310):
    p=P(seed);p.shape([(x-15,y,1),(x+16,y,1),(x+13,y+h,1),(x-13,y+h,1)],col,cuts=.5,flecks=0)
    p.shape([(x-17,y+h-8,1),(x+12,y+h-10),(x+34,y+h+8),(x+30,y+h+20,1),(x-19,y+h+20,1)],shoe,cuts=.3,flecks=0);return p
# ---------- 1 Gary Unpaid
def gary():
    L=leg(1,118,"cobalt","paper",54,316);R=leg(2,172,"cobalt","paper",54,316)
    b=P(3).shape([(88,180),(128,158),(176,160),(214,190),(222,270),(212,330,1),(80,328,1),(72,262)],"stone",cuts=.9,flecks=5)
    b.shape([(104,262,1),(190,264,1),(204,318,1),(94,316,1)],"#767B92",ink=5,cuts=.5,flecks=1)
    b.line([(134,176),(128,214)],5,3).line([(162,176),(170,222)],5,3).dot(128,218,4).dot(171,226,4)
    aL=P(4).shape([(92,186),(70,206),(52,270),(58,316),(80,318),(88,270),(110,214)],"stone",cuts=.8,flecks=1).shape(ell(68,322,15,14,8),"tan",ink=6,cuts=0,flecks=0)
    aR=P(5).shape([(206,192),(232,220),(242,262),(214,286),(196,272),(208,250),(192,220)],"stone",cuts=.8,flecks=1).shape(ell(200,280,15,13,8),"tan",ink=6,cuts=0,flecks=0)
    m=P(6).shape([(160,248,1),(204,246,1),(200,294,1),(166,296,1)],"guava",cuts=.6,flecks=1).line([(162,262),(144,266),(148,284),(166,284)],7,6).dot(182,250,18,"deep",5)
    h=P(7).shape([(84,120),(92,58),(146,26),(204,54),(216,122),(196,172),(150,186),(102,170)],"stone",cuts=1,flecks=4)
    h.shape([(108,112),(116,74),(150,60),(186,76),(194,116),(180,156),(152,172),(122,156)],"tan",ink=6,cuts=.7,flecks=1)
    h.line([(120,68),(134,84),(130,96)],7,2).line([(136,60),(146,82)],7,2).line([(156,60),(160,80)],6,2)
    h.shape([(146,104),(138,132),(152,142),(164,134)],"tan",ink=5,cuts=0,flecks=0)
    h.line([(112,130),(124,138),(136,132)],4,2).line([(166,134),(178,140),(190,130)],4,2).line([(116,138),(126,144)],3,1).line([(172,146),(184,140)],3,1)
    e=eyes(8,125,177,114,16,15,.55,(0,6),6,"#C07F4E");s=shut(9,125,177,118,14)
    mo=P(10).line([(136,158),(150,152),(168,160)],7,4)
    sh=P(11).shape([(134,158),(150,146),(170,156),(164,172),(142,172)],"ink",ink=4,cuts=0,flecks=0,plate=False).poly([(142,153),(148,150),(150,158),(143,160)],"white")
    return[("legL",L,(118,318),None),("legR",R,(172,318),None),("armL",aL,(96,196),"body"),("body",b,(148,330),None),("head",h,(150,168),"body"),("eyes",e,(150,114),"head"),("shut",s,(150,114),"head"),("mouth",mo,(150,156),"head"),("shout",sh,(150,156),"head"),("mug",m,(200,284),"armR"),("armR",aR,(208,200),"body")]
# ---------- 12 Intern #4
def intern():
    L=leg(21,122,"ink","brick",50,320);R=leg(22,176,"ink","brick",50,320)
    b=P(23).shape([(100,196),(148,184),(198,196),(206,262),(202,334,1),(94,334,1),(92,262)],"paper",cuts=.8,flecks=0)
    b.poly([(140,190),(158,190),(162,204),(150,212),(138,204)],"cobalt").shape([(144,210,1),(156,210,1),(168,290,1),(149,308,1),(132,290,1)],"cobalt",ink=5,cuts=.5,flecks=1)
    b.shape([(166,238,1),(194,236,1),(195,270,1),(168,272,1)],"mango",ink=5,cuts=0,flecks=0).line([(172,248),(188,247)],4,3).line([(172,258),(186,257)],4,3)
    aL=P(24).shape([(104,204),(82,222),(70,270),(78,304),(98,300),(98,262),(116,226)],"paper",cuts=.6,flecks=0).shape(ell(86,308,14,13,8),"brown",ink=6,cuts=0,flecks=0)
    aR=P(25).shape([(192,204),(214,222),(228,268),(222,302),(202,300),(200,262),(182,226)],"paper",cuts=.6,flecks=0).shape(ell(212,308,14,13,8),"brown",ink=6,cuts=0,flecks=0)
    h=P(27).shape([(78,68,1),(92,52,1),(108,64,1),(126,48,1),(146,62,1),(166,46,1),(186,60,1),(206,48,1),(220,66,1),(226,186),(216,198,1),(84,200,1),(72,180)],"#D7A263",cuts=1,flecks=5)
    h.line([(98,76),(94,130),(98,184)],4,1.5).line([(204,74),(208,120)],4,1.5).line([(110,186),(140,178)],4,1.5)
    e=P(28);e.shape([(112,100,1),(138,98,1),(140,124,1),(114,126,1)],"ink",ink=0,cuts=0,flecks=0,plate=False).shape([(168,98,1),(194,101,1),(192,126,1),(166,124,1)],"ink",ink=0,cuts=0,flecks=0,plate=False).dot(128,112,7,"white").dot(182,113,7,"white").dot(130,113,3.4).dot(184,114,3.4)
    s=P(29).poly([(112,108,1),(138,107,1),(140,117,1),(114,118,1)]).poly([(168,107,1),(194,108,1),(192,118,1),(166,117,1)])
    mo=P(30).line([(112,150),(132,168),(160,170),(190,148)],8,6,"brick");sh=P(31).line([(118,166),(130,150),(144,166),(158,150),(172,166),(186,152)],8,7,"brick")
    return[("legL",L,(122,322),None),("legR",R,(176,322),None),("armL",aL,(106,212),"body"),("body",b,(149,334),None),("head",h,(150,196),"body"),("eyes",e,(152,112),"head"),("shut",s,(152,112),"head"),("mouth",mo,(152,158),"head"),("shout",sh,(152,158),"head"),("armR",aR,(190,212),"body")]
# ---------- 17 Grandma Gloria
def gloria():
    L=leg(41,126,"tan","guava",30,340);R=leg(42,172,"tan","guava",30,340)
    b=P(43).shape([(104,232),(148,218),(192,232),(222,300),(238,350,1),(196,360),(148,352),(100,362),(58,350,1),(76,298)],"leaf",cuts=.8,flecks=0)
    for x,y,c in((100,300,"guava"),(134,326,"mango"),(176,306,"guava"),(204,334,"mango"),(152,284,"mango"),(88,338,"guava")):
        for a in range(5):b.dot(x+8*math.cos(a*1.257),y+8*math.sin(a*1.257),6,c)
        b.dot(x,y,4)
    aL=P(44).shape([(108,240),(80,256),(62,292),(82,310),(102,286),(118,262)],"leaf",cuts=.5,flecks=0).shape(ell(72,306,15,14,8),"tan",ink=6,cuts=0,flecks=0)
    aR=P(45).shape([(188,240),(216,254),(242,232),(250,204),(228,196),(220,216),(200,226)],"leaf",cuts=.5,flecks=0)
    hs=P(46).line([(236,214),(250,240),(232,254),(252,268),(234,282),(254,298),(238,314)],7,5,"guava")
    hs.shape([(212,112),(238,100),(262,116),(254,134),(246,134),(250,178),(262,182),(258,204),(230,212),(216,198),(232,184),(228,136),(214,132)],"guava",cuts=.9,flecks=1)
    hs.shape([(224,160),(250,154),(264,166),(262,184),(240,192),(224,182)],"tan",ink=6,cuts=0,flecks=0).line([(236,166),(258,162)],4,3).line([(236,176),(260,173)],4,3)
    h=P(47).shape([(96,60),(108,26),(148,8),(190,24),(204,58),(150,78)],"paper",cuts=1.1,flecks=0)
    h.shape([(84,168),(68,130),(84,92),(116,66),(150,58),(188,68),(218,94),(232,132),(216,168),(150,180)],"paper",cuts=1,flecks=0)
    for q in([(118,40),(144,26),(170,34)],[(130,56),(152,46),(178,54)],[(92,112),(104,90),(126,78)],[(174,78),(200,92),(212,114)],[(84,140),(90,120)]):h.line(q,5,2)
    h.shape([(94,140),(110,106),(148,96),(190,106),(206,142),(200,180),(176,208),(150,214),(124,208),(100,182)],"tan",cuts=.7,flecks=1)
    h.shape(ell(120,182,13,9,8),"guava",ink=0,cuts=0,flecks=0,plate=False).shape(ell(182,182,13,9,8),"guava",ink=0,cuts=0,flecks=0,plate=False)
    h.shape([(148,150),(140,170),(150,176),(162,169)],"tan",ink=5,cuts=0,flecks=0).line([(104,172),(110,180)],3,1).line([(196,170),(190,180)],3,1).line([(136,116),(150,112),(164,116)],4,1.5).line([(130,107),(150,103),(170,107)],4,1.5)
    h.shape(ell(93,176,9,9,8),"gold",ink=4,cuts=0,flecks=0,plate=False).shape(ell(209,174,9,9,8),"gold",ink=4,cuts=0,flecks=0,plate=False)
    e=P(48).shape([(94,132,1),(146,134,1),(140,162),(118,170),(100,158)],"ink",ink=4,cuts=0,flecks=0,plate=False).shape([(154,134,1),(206,130,1),(202,156),(182,170),(160,160)],"ink",ink=4,cuts=0,flecks=0,plate=False).line([(144,138),(156,138)],7,7).poly([(104,140),(116,140),(108,156),(104,152)],"mango").poly([(166,140),(178,139),(170,158),(165,152)],"mango")
    s=P(49).poly([(118,140),(124,140),(116,160),(112,158)],"white").poly([(180,139),(186,138),(178,160),(174,158)],"white")
    mo=P(50).line([(130,190),(150,199),(174,188)],6,5).line([(126,186),(131,192)],4,2).line([(173,184),(177,190)],4,2)
    sh=P(51).shape([(130,186),(152,190),(174,185),(166,206),(138,207)],"ink",ink=5,cuts=0,flecks=0,plate=False).poly([(138,190),(167,189),(164,197),(140,197)],"white").poly([(150,190),(157,190),(156,197),(151,197)],"gold")
    ch=P(52)
    for i in range(11):
        a=math.pi*(i/10);ch.shape(ell(150-44*math.cos(a),232+44*math.sin(a),8.5,7,8),"gold",ink=4,cuts=0,flecks=0,plate=False)
    ch.shape([(150,272,1),(166,288,1),(150,306,1),(134,288,1)],"gold",ink=5,cuts=.4,flecks=0)
    return[("legL",L,(126,342),None),("legR",R,(172,342),None),("armL",aL,(110,248),"body"),("body",b,(148,356),None),("chain",ch,(150,232),"body"),("head",h,(150,214),"body"),("eyes",e,(150,150),"head"),("shut",s,(150,150),"head"),("mouth",mo,(150,192),"head"),("shout",sh,(150,194),"head"),("armR",aR,(192,238),"body"),("handset",hs,(238,200),"armR")]
# ---------- 52 Capybara CEO
def capy():
    L=leg(61,112,"ink","ink",34,336);R=leg(62,190,"ink","ink",34,336)
    b=P(63).shape([(76,222),(120,196),(190,198),(230,226),(246,290),(236,350,1),(66,350,1),(56,288)],"cobalt",cuts=1,flecks=4)
    b.poly([(128,200),(178,200),(170,270),(152,300),(138,270)],"paper").shape([(146,212,1),(160,212,1),(166,272,1),(153,290,1),(141,272,1)],"guava",ink=5,cuts=.4,flecks=0)
    b.shape([(126,200,1),(148,262,1),(150,304,1),(108,250,1)],"#1B379F",ink=5,cuts=.4,flecks=0).shape([(180,200,1),(158,262,1),(156,304,1),(200,250,1)],"#1B379F",ink=5,cuts=.4,flecks=0).dot(152,324,5,"gold")
    aL=P(64).shape([(80,232),(54,262),(48,312),(66,330),(84,318),(82,284),(98,254)],"cobalt",cuts=.7,flecks=1).shape(ell(64,328,17,13,8),"brown",ink=6,cuts=0,flecks=0)
    aR=P(65).shape([(224,232),(250,262),(256,312),(238,330),(220,318),(222,284),(206,254)],"cobalt",cuts=.7,flecks=1).shape(ell(240,328,17,13,8),"brown",ink=6,cuts=0,flecks=0)
    h=P(67).shape(ell(92,74,17,18,8),"deep",cuts=.4,flecks=0).shape(ell(206,72,17,18,8),"deep",cuts=.4,flecks=0)
    h.shape([(74,130),(84,82),(122,60),(178,60),(216,82),(226,130),(238,176),(222,214),(176,226),(124,226),(78,214),(62,176)],"brown",cuts=1.2,flecks=0)
    for q in([(100,98),(96,122)],[(114,88),(112,108)],[(200,98),(204,122)],[(188,88),(188,106)],[(132,80),(133,96)],[(166,80),(166,96)],[(84,156),(80,176)],[(216,154),(222,174)]):h.line(q,5,1.5)
    h.shape([(110,170),(128,152),(172,152),(190,170),(184,202),(150,212),(116,202)],"deep",ink=6,cuts=.5,flecks=0)
    h.dot(134,174,7,ry=9).dot(166,174,7,ry=9)
    e=P(68)
    for x in(104,196):e.shape(ell(x,134,13,10,8),"white",ink=5,cuts=0,flecks=0,plate=False).dot(x,137,6).shape([(x-17,120,1),(x+17,120,1),(x+17,135,1),(x-17,135,1)],"brown",ink=5,cuts=0,flecks=0,plate=False)
    s=shut(69,104,196,134,13);mo=P(70).line([(150,184),(150,196)],5,5).line([(128,204),(150,196),(172,204)],6,4)
    sh=P(71).line([(150,184),(150,194)],5,5).shape([(136,198),(150,194),(164,198),(162,212),(138,212)],"ink",ink=3,cuts=0,flecks=0,plate=False).poly([(144,197),(156,197),(156,206),(144,206)],"white")
    o=P(72).shape(ell(150,34,29,27,11),"#FF8A1E",cuts=.8,flecks=2).line([(150,10),(153,20)],6,4).shape([(152,10),(172,-6),(190,2),(172,14)],"leaf",ink=5,cuts=.3,flecks=0)
    return[("legL",L,(112,338),None),("legR",R,(190,338),None),("armL",aL,(84,240),"body"),("body",b,(150,352),None),("armR",aR,(220,240),"body"),("head",h,(150,222),"body"),("eyes",e,(150,134),"head"),("shut",s,(150,134),"head"),("mouth",mo,(150,196),"head"),("shout",sh,(150,196),"head"),("orange",o,(150,62),"head")]
# ---------- 51 Rainha Rafa
def rafa():
    fe=[]
    for i,a in enumerate((-72,-48,-24,0,24,48,72)):
        c=("guava","mango","leaf","cobalt","leaf","mango","guava")[i];r=math.radians(a);L=150 if i%2 else 168
        def tr(x,y):return(150+x*math.cos(r)+y*math.sin(r),196+x*math.sin(r)-y*math.cos(r))
        p=P(80+i).shape([tr(-5,20),tr(-19,L*.45),tr(-22,L*.8),tr(0,L),tr(22,L*.8),tr(19,L*.45),tr(5,20)],c,cuts=1.1,flecks=1)
        p.line([tr(0,24),tr(1,L*.66)],6,2)
        p.shape(ell(*tr(0,L*.8),10,10,8),"gold",ink=4,cuts=0,flecks=0,plate=False).dot(*tr(0,L*.8),4);fe.append((f"feather{i}",p,(150,206),"body"))
    L=leg(91,128,"brown","gold",56,314);R=leg(92,170,"brown","gold",56,314)
    b=P(93).shape([(116,206),(148,198),(182,206),(178,246),(170,262),(196,300),(200,330,1),(150,342),(98,330,1),(104,298),(128,262),(120,244)],"gold",cuts=.9,flecks=0)
    b.poly([(132,203),(150,226),(168,203)],"brown").line([(131,203),(150,227),(169,203)],6,6)
    b.shape([(98,296,1),(124,304,1),(148,298,1),(174,305,1),(202,296,1),(212,332,1),(182,326,1),(166,346,1),(148,330,1),(130,346,1),(114,326,1),(86,332,1)],"guava",ink=6,cuts=.8,flecks=0).line([(126,262),(150,268),(172,262)],10,10,"leaf")
    for x,y in((134,240),(150,248),(167,240),(140,284),(162,284)):b.dot(x,y,4.5,"guava")
    aL=P(94).shape([(116,214),(90,222),(66,196),(52,162),(68,154),(84,180),(102,200),(122,206)],"brown",cuts=.4,flecks=0).shape(ell(57,150,14,14,8),"brown",ink=6,cuts=0,flecks=0).line([(56,170),(76,162)],10,10,"gold")
    aR=P(95).shape([(184,214),(208,226),(226,262),(204,296),(188,286),(204,262),(190,240),(178,230)],"brown",cuts=.4,flecks=0).shape(ell(192,294,14,12,8),"brown",ink=6,cuts=0,flecks=0).line([(190,276),(210,286)],10,10,"gold")
    h=P(97).shape([(96,150),(86,110),(104,78),(150,64),(198,78),(214,112),(206,170),(226,204),(196,206),(104,206),(74,204),(94,176)],"ink",ink=4,cuts=0,flecks=0)
    h.shape([(108,140),(114,102),(150,88),(186,102),(194,140),(180,182),(150,200),(120,182)],"brown",cuts=.6,flecks=0).shape([(148,144),(142,160),(150,166),(160,160)],"brown",ink=4,cuts=0,flecks=0)
    h.shape(ell(103,172,8,14,8),"gold",ink=4,cuts=0,flecks=0).shape(ell(198,172,8,14,8),"gold",ink=4,cuts=0,flecks=0).dot(122,160,8,"guava").dot(180,160,8,"guava")
    cr=P(98).shape([(98,102,1),(82,46,1),(116,66,1),(126,22,1),(150,58,1),(176,22,1),(186,66,1),(220,46,1),(202,102,1),(150,92)],"gold",cuts=1,flecks=1)
    for x,y,c in((150,78,"guava"),(120,83,"cobalt"),(182,83,"cobalt"),(126,20,"leaf"),(176,20,"leaf"),(82,46,"guava"),(220,46,"guava")):cr.shape(ell(x,y,8,8,8),c,ink=4,cuts=0,flecks=0,plate=False)
    e=P(99)
    for x,d in((130,-1),(172,1)):
        e.shape([(x-16,136,1),(x-4,122),(x+8,122),(x+17,134,1),(x+4,144),(x-8,144)],"white",ink=5,cuts=0,flecks=0,plate=False).dot(x+2,133,7).dot(x+4,130,2.2,"white").line([(x-15*d,130),(x+4*d,119),(x+24*d,116)],8,2).line([(x-14*d,106),(x+3*d,99),(x+19*d,106)],6,2)
    s=P(100)
    for x,d in((130,-1),(172,1)):s.line([(x-16*d,134),(x,142),(x+20*d,130)],7,3).line([(x-15*d,110),(x+2*d,102),(x+18*d,106)],6,2)
    mo=P(101).shape([(137,179),(146,175),(152,177),(159,174),(171,173),(160,184),(147,185)],"brick",ink=4,cuts=0,flecks=0,plate=False).line([(134,178),(152,180),(176,170)],4,3)
    sh=P(102).shape([(134,174),(152,173),(172,172),(165,191),(142,192)],"ink",ink=5,cuts=0,flecks=0,plate=False).poly([(140,176),(167,175),(164,182),(143,183)],"white")
    return fe+[("legL",L,(128,316),None),("legR",R,(170,316),None),("armL",aL,(116,214),"body"),("body",b,(149,336),None),("head",h,(150,198),"body"),("crown",cr,(150,94),"head"),("eyes",e,(150,134),"head"),("shut",s,(150,134),"head"),("mouth",mo,(150,180),"head"),("shout",sh,(150,180),"head"),("armR",aR,(184,216),"body")]
# ---------- 5 Nina No-Signal
def nina():
    L=leg(121,130,"mango","cobalt",62,308);R=leg(122,170,"mango","cobalt",62,308)
    b=P(123).shape([(118,196),(150,188),(184,196),(192,250),(196,322,1),(104,322,1),(110,250)],"guava",cuts=.8,flecks=2)
    for y in(232,262,292):b.line([(112,y),(150,y+5),(192,y-1)],9,8,"paper")
    aL=P(124).shape([(122,204),(98,224),(92,264),(110,284),(124,276),(112,254),(130,228)],"guava",cuts=.6,flecks=0).shape(ell(118,284,13,12,8),"peach",ink=6,cuts=0,flecks=0)
    aR=P(125).shape([(176,206),(200,196),(214,140),(216,84),(236,84),(236,146),(222,206),(196,228)],"guava",cuts=.6,flecks=1).shape(ell(226,74,15,14,8),"peach",ink=6,cuts=0,flecks=0)
    ph=P(126).shape([(204,16,1),(244,10,1),(250,68,1),(212,74,1)],"ink",ink=4,cuts=0,flecks=0).poly([(210,24),(239,20),(243,58),(215,62)],"sky").line([(220,34),(236,50)],5,5,"guava").line([(236,33),(221,52)],5,5,"guava")
    h=P(127).shape([(92,150),(80,108),(100,72),(150,56),(200,74),(218,112),(206,156),(214,196),(186,186),(114,188),(84,198)],"brick",cuts=1,flecks=0)
    h.shape([(108,138),(112,104),(132,100),(150,92),(170,102),(188,106),(192,140),(178,178),(150,194),(122,178)],"peach",cuts=.5,flecks=0)
    for x,y in((120,158),(127,164),(176,158),(183,163)):h.dot(x,y,2.4,"brick")
    h.line([(148,144),(144,156),(154,158)],5,4)
    an=P(128).line([(98,92),(150,64),(204,92)],15,15,"cobalt").line([(126,74),(108,24)],7,5).line([(176,74),(198,26)],7,5).shape(ell(107,20,11,11,8),"mango",ink=5,cuts=0,flecks=0).shape(ell(200,22,11,11,8),"mango",ink=5,cuts=0,flecks=0)
    e=eyes(129,130,170,130,15,18,0,(5,-7),6);e.line([(114,106),(126,100),(140,104)],6,3).line([(160,102),(174,96),(188,104)],6,3)
    s=shut(130,130,170,132,13);mo=P(131).shape(ell(152,174,9,8,8),"ink",ink=3,cuts=0,flecks=0,plate=False)
    sh=P(132).shape([(132,166),(152,162),(172,166),(166,186),(138,187)],"ink",ink=4,cuts=0,flecks=0,plate=False).dot(152,181,9,"guava",4)
    return[("legL",L,(130,310),None),("legR",R,(170,310),None),("armL",aL,(122,212),"body"),("body",b,(150,322),None),("head",h,(150,188),"body"),("antenna",an,(150,78),"head"),("eyes",e,(150,130),"head"),("shut",s,(150,130),"head"),("mouth",mo,(152,174),"head"),("shout",sh,(152,174),"head"),("phone",ph,(226,70),"armR"),("armR",aR,(188,212),"body")]
# ---------- 20 Gym Bruno
def bruno():
    L=leg(141,134,"brick","paper",40,330);R=leg(142,166,"brick","paper",40,330)
    b=P(143).shape([(82,206),(116,190),(184,190),(220,206),(212,254),(178,300),(180,344,1),(120,344,1),(122,300),(90,254)],"brown",cuts=.9,flecks=1)
    b.shape([(118,192,1),(132,190,1),(140,222),(160,222),(168,190,1),(184,192,1),(188,250),(176,296,1),(124,296,1),(112,250)],"lime",ink=6,cuts=.8,flecks=1).poly([(136,252),(142,252),(142,246),(148,246),(148,254),(156,254),(156,246),(162,246),(162,252),(168,252),(168,262),(162,262),(162,268),(156,268),(156,261),(148,261),(148,268),(142,268),(142,262),(136,262)],"ink")
    aL=P(144).shape([(96,200),(56,196),(22,226),(14,268),(34,304),(66,310),(84,286),(70,262),(92,250),(110,226)],"brown",cuts=1.2,flecks=1).line([(38,232),(30,256),(42,278)],6,2).shape(ell(78,300,18,16,8),"brown",ink=6,cuts=0,flecks=0)
    aR=P(145).shape([(204,200),(244,196),(278,226),(286,268),(266,304),(234,310),(216,286),(230,262),(208,250),(190,226)],"brown",cuts=1.2,flecks=1).line([(262,232),(270,256),(258,278)],6,2).shape(ell(222,300,18,16,8),"brown",ink=6,cuts=0,flecks=0)
    h=P(147).shape([(120,140),(122,104),(150,94),(180,104),(182,142),(176,182),(150,196),(126,182)],"brown",cuts=.6,flecks=0).shape([(116,120,1),(118,102,1),(150,94),(183,102,1),(186,120,1),(150,114)],"guava",ink=5,cuts=.4,flecks=0).shape([(116,152),(122,186),(150,202),(180,186),(186,150),(172,164),(150,160),(130,164)],"ink",ink=3,cuts=0,flecks=0)
    h.shape([(148,136),(142,152),(150,158),(160,152)],"brown",ink=4,cuts=0,flecks=0)
    e=eyes(148,136,166,136,9,9,0,(0,1),4.5);e.line([(124,124),(146,130)],8,6).line([(178,124),(157,130)],8,6)
    s=shut(149,136,166,135,8);mo=P(150).shape([(138,170),(150,168),(164,170),(160,180),(142,180)],"white",ink=4,cuts=0,flecks=0,plate=False)
    sh=P(151).shape([(136,168),(151,166),(168,168),(162,190),(142,190)],"guava",ink=4,cuts=0,flecks=0,plate=False).poly([(142,171),(162,171),(160,177),(144,177)],"white")
    return[("legL",L,(134,332),None),("legR",R,(166,332),None),("armL",aL,(96,214),"body"),("body",b,(150,344),None),("head",h,(150,190),"body"),("eyes",e,(151,136),"head"),("shut",s,(151,136),"head"),("mouth",mo,(151,174),"head"),("shout",sh,(151,176),"head"),("armR",aR,(204,214),"body")]
# ---------- 32 Refund Rex
def rex():
    L=leg(161,122,"teal","mango",26,344);R=leg(162,174,"teal","mango",26,344)
    t=P(163).shape([(196,280),(236,300),(272,286),(290,252),(296,300),(262,340),(206,350),(180,330)],"teal",cuts=1.1,flecks=1).poly([(238,300),(250,282),(258,298)],"mango").poly([(266,288),(284,276),(280,294)],"mango")
    b=P(164).shape([(98,212),(148,198),(200,212),(224,280),(216,352,1),(84,352,1),(76,280)],"teal",cuts=.9,flecks=1).shape([(114,230),(150,220),(186,230),(196,290),(184,346,1),(116,346,1),(104,290)],"paper",ink=6,cuts=0,flecks=0)
    for y in(262,292,322):b.line([(110,y),(150,y+5),(190,y)],4,4,"tan")
    b.shape([(143,212,1),(158,212,1),(168,276,1),(151,296,1),(136,276,1)],"guava",ink=5,cuts=.5,flecks=1)
    aL=P(165).shape([(98,228),(74,240),(66,266),(82,274),(94,262),(110,252)],"teal",cuts=.5,flecks=0).line([(68,266),(60,276)],7,2,"paper").line([(78,272),(76,284)],7,2,"paper")
    aR=P(166).shape([(202,228),(226,240),(234,266),(218,274),(206,262),(190,252)],"teal",cuts=.5,flecks=0).line([(232,266),(240,276)],7,2,"paper").line([(222,272),(224,284)],7,2,"paper")
    sp=P(167)
    for x,y in((86,66),(118,34),(156,22),(194,38),(220,72)):sp.shape([(x-18,y+22,1),(x,y-18,1),(x+20,y+22,1)],"mango",ink=6,cuts=.5,flecks=0)
    h=P(168).shape([(72,140),(80,76),(120,42),(184,42),(222,78),(230,140),(222,192),(186,210),(112,210),(78,192)],"teal",cuts=1.1,flecks=2)
    for x in(94,114,186,206):h.poly([(x-9,176),(x+9,176),(x,194)],"paper")
    h.dot(116,70,11,"white").dot(118,72,5).dot(188,70,11,"white").dot(186,72,5)
    h.shape([(104,142),(116,106),(150,96),(186,106),(198,142),(184,180),(150,194),(116,180)],"peach",ink=6,cuts=.6,flecks=0).shape([(148,142),(140,162),(150,168),(162,161)],"peach",ink=5,cuts=0,flecks=0)
    e=eyes(169,130,172,136,12,10,.35,(0,3),5,"#E59C78");s=shut(170,130,172,138,11)
    mo=P(171).line([(134,180),(168,179)],7,7);sh=P(172).shape([(134,172),(151,170),(170,172),(164,189),(140,189)],"ink",ink=4,cuts=0,flecks=0,plate=False).poly([(140,174),(164,174),(162,179),(142,179)],"white")
    return[("tail",t,(196,320),"body"),("legL",L,(122,346),None),("legR",R,(174,346),None),("armL",aL,(100,236),"body"),("body",b,(150,352),None),("armR",aR,(200,236),"body"),("spikes",sp,(152,70),"head"),("head",h,(150,204),"body"),("eyes",e,(151,136),"head"),("shut",s,(151,136),"head"),("mouth",mo,(151,178),"head"),("shout",sh,(151,178),"head")]
# ---------- 8 Wet Wes
def wes():
    b=P(183).shape([(64,216,1),(92,226,1),(120,214,1),(150,226,1),(180,214,1),(208,226,1),(236,214,1),(248,290),(240,368),(150,378),(60,368),(50,290)],"paper",cuts=1,flecks=0)
    b.shape([(92,262,1),(208,258,1),(212,330,1),(90,334,1)],"cobalt",ink=6,cuts=.6,flecks=2)
    r=random.Random(5)
    for _ in range(15):
        x,y=r.uniform(106,196),r.uniform(276,318);a=r.uniform(0,3);b.line([(x-7*math.cos(a),y-7*math.sin(a)),(x+7*math.cos(a),y+7*math.sin(a))],6,5,"paper")
    rc=P(184)
    for i in range(16):
        x=72+i*10.5;y=222+r.uniform(-9,6);rc.shape(ell(x,y,9,6,7,r.uniform(-60,60)),"white",ink=3,cuts=0,flecks=0,plate=False)
    aR=P(185).shape([(194,232),(214,196),(222,160),(240,164),(238,204),(218,240)],"tan",cuts=.5,flecks=0).shape([(217,156),(222,142),(225,118),(238,118),(239,141),(247,152),(238,168),(224,168)],"tan",ink=6,cuts=0,flecks=0)
    h=P(187).shape([(98,150),(106,102),(150,84),(196,102),(204,150),(194,200),(150,222),(108,200)],"tan",cuts=.7,flecks=0)
    h.shape([(92,140),(96,96),(120,70),(134,84),(150,62),(164,84),(186,68),(206,98),(210,142),(198,122),(186,138),(176,112),(158,130),(146,108),(130,130),(118,110),(106,136)],"ink",ink=4,cuts=0,flecks=0).shape([(148,150),(140,168),(150,175),(162,168)],"tan",ink=5,cuts=0,flecks=0)
    d=P(188)
    for x,y in((112,170),(190,162),(172,204)):d.shape([(x,y-14,1),(x+9,y+3),(x,y+11),(x-9,y+3)],"sky",ink=4,cuts=0,flecks=0,plate=False)
    e=eyes(189,130,172,148,14,13,0,(0,0),5);e.line([(116,130),(128,124),(142,130)],6,3).line([(160,130),(174,124),(188,131)],6,3)
    s=shut(190,130,172,148,12);mo=P(191).line([(128,186),(138,192),(150,187),(162,193),(174,186)],6,5)
    sh=P(192).shape([(132,184),(152,181),(172,184),(166,202),(140,203)],"ink",ink=4,cuts=0,flecks=0,plate=False)
    return[("armR",aR,(206,236),"body"),("head",h,(150,216),"body"),("body",b,(150,374),None),("rice",rc,(150,224),"body"),("drops",d,(150,170),"head"),("eyes",e,(150,148),"head"),("shut",s,(150,148),"head"),("mouth",mo,(150,188),"head"),("shout",sh,(150,190),"head")]
ALL=dict(gary=gary,intern4=intern,gloria=gloria,capy=capy,rafa=rafa,nina=nina,bruno=bruno,rex=rex,wes=wes)
if __name__=="__main__":
    out=sys.argv[1]if len(sys.argv)>1 else"out/broskis"
    for k,fn in ALL.items():
        parts=fn();save_rig(out,k,parts)
        open(f"{out}/{k}_flat.svg","w").write(flat([q for q in parts if q[0]not in("shut","shout")],(0,-20,300,400)))
~~~~

~~~~file:art/phones.py
from cut import *
import sys
P=lambda s:Part(s)
def face(p,x,y,s=1,look=(3,0)):
    for d in(-1,1):p.shape(ell(x+d*20*s,y,13*s,15*s,8),"white",ink=5,cuts=0,flecks=0,plate=False).dot(x+d*20*s+look[0],y+look[1],6*s)
    return p
def lids(x,y,s=1,c="guava"):
    p=P(9)
    for d in(-1,1):p.shape(ell(x+d*20*s,y,14*s,15*s,8),c,ink=5,cuts=0,flecks=0,plate=False).line([(x+d*20*s-11*s,y+2),(x+d*20*s,y+8*s),(x+d*20*s+11*s,y+2)],5,4)
    return p
# canvas 240 x 300, stands on y=290
def ph1():   # The First One: one enormous button
    b=P(1).shape([(62,40),(120,30),(180,42),(186,270),(120,284),(56,272)],"mango",cuts=1,flecks=4).shape([(78,58,1),(164,56,1),(166,138,1),(78,142,1)],"lime",ink=6,cuts=.5,flecks=2)
    b.line([(108,42),(134,41)],6,6);face(b,121,92);b.line([(108,118),(121,126),(136,117)],6,5)
    k=P(2).shape(ell(121,208,44,42,12),"guava",cuts=1.1,flecks=2).line([(121,190),(121,226)],12,10,"paper").line([(108,198),(121,190)],9,9,"paper")
    return[("body",b,(120,284),None),("lids",lids(121,92,1,"lime"),(121,92),"body"),("button",k,(121,212),"body")]
def ph40():  # Penalty: a goalkeeper with a ball
    g=P(10)
    for x in range(20,230,26):g.line([(x,60),(x+2,286)],3,3,"paper")
    for y in range(74,286,26):g.line([(16,y),(226,y+2)],3,3,"paper")
    g.line([(16,290),(18,52),(224,50),(226,290)],13,13,"paper").line([(16,290),(18,52),(224,50),(226,290)],3,3)
    b=P(11).shape([(82,86),(120,78),(162,87),(166,246,1),(78,248,1)],"lime",cuts=1,flecks=2).shape([(92,102,1),(152,101,1),(153,176,1),(92,178,1)],"ink",ink=5,cuts=0,flecks=0)
    face(b,122,134,.95,(0,4));b.line([(108,162),(120,156),(136,163)],6,4,"paper").line([(98,206),(98,234)],9,9,"ink").shape(ell(134,214,16,18,10),"lime",ink=7,cuts=0,flecks=0)
    l=P(12).line([(100,246),(96,284)],12,11).line([(144,246),(150,284)],12,11).shape([(76,276),(102,274),(106,292,1),(72,292,1)],"guava",ink=5,cuts=0,flecks=0).shape([(142,274),(166,276),(172,292,1),(140,292,1)],"guava",ink=5,cuts=0,flecks=0)
    def gl(s,x,y,d):return P(s).line([(x,y),(x+d*28,y-22),(x+d*40,y-54)],13,12).shape([(x+d*24,y-52),(x+d*20,y-80),(x+d*30,y-92),(x+d*40,y-84),(x+d*52,y-92),(x+d*60,y-78),(x+d*58,y-52),(x+d*40,y-42)],"mango",cuts=.8,flecks=1)
    ball=P(15).shape(ell(0,0,25,25,10),"paper",cuts=1,flecks=0).poly([(0,-9),(9,-2),(5,9),(-6,9),(-9,-2)]).line([(0,-9),(-1,-23)],4,3).line([(9,-2),(22,-7)],4,3).line([(5,9),(12,20)],4,3).line([(-6,9),(-13,19)],4,3).line([(-9,-2),(-22,-6)],4,3)
    return[("net",g,(120,290),None),("legs",l,(122,288),None),("armL",gl(13,84,156,-1),(84,156),"body"),("armR",gl(14,160,156,1),(160,156),"body"),("body",b,(122,248),None),("lids",lids(122,134,.95,"lime"),(122,134),"body"),("ball",ball,(0,0),None)]
def ph41():  # Bark Mode: a log with something living in it
    b=P(20).shape([(66,66),(74,120),(64,190),(58,284,1),(96,276,1),(122,288,1),(150,276,1),(186,286,1),(176,190),(170,120),(178,64)],"cocoa",cuts=1.3,flecks=3)
    b.shape(ell(122,64,56,21,12,-2),"peach",ink=7,cuts=0,flecks=0).line([(94,64),(110,54),(136,54),(150,64),(134,74),(110,73),(104,65)],4,3).line([(114,64),(124,61),(130,66)],4,2)
    for q in([(84,110),(88,150),(82,176)],[(160,96),(156,130)],[(92,226),(88,262)],[(152,232),(158,264)],[(122,236),(120,268)]):b.line(q,6,2)
    b.shape([(92,150),(110,122),(140,122),(156,150),(144,206),(120,214),(100,204)],"ink",ink=7,cuts=0,flecks=0)
    e=P(21);face(e,124,162,.85,(0,2))
    ax=P(22).shape([(170,112),(206,98),(228,76),(234,100),(222,122),(178,130)],"leaf",cuts=.8,flecks=1).line([(172,120),(222,98)],5,2)
    m=P(23).shape([(40,222),(52,204),(74,204),(82,222)],"guava",ink=6,cuts=.4,flecks=0).dot(54,214,4,"paper").dot(68,213,4,"paper").shape([(54,224,1),(68,224,1),(70,244,1),(54,244,1)],"paper",ink=5,cuts=.4,flecks=0)
    return[("leaf",ax,(172,122),"body"),("body",b,(122,284),None),("eyes",e,(124,170),"body"),("lids",lids(124,162,.85,"cocoa"),(124,162),"body"),("shroom",m,(66,240),"body")]
def ph42():  # Sloth: hangs, opens apps by thursday
    br=P(30).shape([(2,40),(60,30),(140,38),(238,26),(238,48),(140,60),(60,52),(4,60)],"cocoa",cuts=1.2,flecks=2).shape([(196,30),(212,4),(234,0),(228,22)],"leaf",ink=6,cuts=.6,flecks=0).shape([(24,34),(10,8),(30,0),(42,28)],"leaf",ink=6,cuts=.6,flecks=0)
    aL=P(31).shape([(72,150),(52,110),(56,56),(66,34),(86,38),(84,62),(80,108),(100,136)],"tan",cuts=1,flecks=1).line([(62,38),(58,54)],5,2,"paper").line([(74,36),(72,54)],5,2,"paper")
    aR=P(32).shape([(168,150),(188,110),(184,56),(174,34),(154,38),(156,62),(160,108),(140,136)],"tan",cuts=1,flecks=1).line([(178,38),(182,54)],5,2,"paper").line([(166,36),(168,54)],5,2,"paper")
    b=P(33).shape([(78,160),(120,140),(164,160),(180,216),(160,268),(120,280),(82,268),(62,216)],"tan",cuts=1.2,flecks=2).shape([(90,186,1),(150,184,1),(152,250,1),(90,253,1)],"ink",ink=6,cuts=0,flecks=0).poly([(97,193),(144,191),(146,243),(97,246)],"sky")
    b.line([(108,218),(120,212),(134,218)],5,4).dot(108,206,4).dot(134,205,4)
    for x in(78,94):b.line([(x,268),(x-6,288)],8,4,"ink")
    for x in(146,162):b.line([(x,268),(x+6,288)],8,4,"ink")
    h=P(34).shape([(72,120),(88,80),(122,70),(158,82),(170,122),(154,160),(120,170),(86,160)],"tan",cuts=1,flecks=0).shape([(86,124),(100,98),(122,94),(146,100),(158,126),(144,150),(120,158),(98,150)],"peach",ink=5,cuts=0,flecks=0)
    h.shape([(88,126),(106,106),(116,118),(106,136)],"cocoa",ink=0,cuts=0,flecks=0,plate=False).shape([(156,126),(138,106),(128,118),(138,136)],"cocoa",ink=0,cuts=0,flecks=0,plate=False).shape(ell(122,128,10,7,8),"ink",ink=0,cuts=0,flecks=0,plate=False).line([(102,142),(122,150),(144,141)],5,4).line([(118,72),(112,56)],5,1.5).line([(126,72),(130,54)],5,1.5)
    e=P(35)
    for x in(105,139):e.shape(ell(x,121,8,8,8),"white",ink=0,cuts=0,flecks=0,plate=False).dot(x,123,4.5).shape([(x-10,111,1),(x+10,111,1),(x+10,121,1),(x-10,121,1)],"cocoa",ink=0,cuts=0,flecks=0,plate=False)
    l=P(36)
    for x in(105,139):l.line([(x-9,121),(x,126),(x+9,121)],5,4,"paper")
    return[("branch",br,(120,40),None),("armL",aL,(72,46),None),("armR",aR,(168,46),None),("body",b,(120,50),None),("head",h,(120,160),"body"),("eyes",e,(122,122),"head"),("lids",l,(122,122),"head")]
def ph23():  # Coconut: comes with a straw
    b=P(40).shape([(120,102),(168,112),(200,156),(198,216),(166,264),(120,276),(74,264),(44,216),(42,156),(74,112)],"leaf",cuts=1.4,flecks=3).shape(ell(120,122,58,20,12),"paper",ink=7,cuts=0,flecks=0).shape(ell(120,124,42,12,10),"sky",ink=4,cuts=0,flecks=0,plate=False)
    b.shape([(86,160,1),(156,158,1),(158,236,1),(86,239,1)],"ink",ink=5,cuts=0,flecks=0).poly([(93,167),(150,165),(152,229),(93,232)],"mango");face(b,122,192,.8);b.line([(108,216),(122,224),(138,215)],6,5)
    s=P(41).line([(138,126),(156,60),(196,44)],14,14,"guava").line([(148,92),(158,96)],5,5,"paper").line([(155,66),(168,72)],5,5,"paper").line([(176,48),(182,60)],5,5,"paper")
    u=P(42).shape([(40,72,1),(64,34),(104,26,1),(116,62,1),(98,60,1),(88,72,1),(74,68,1),(60,82,1)],"mango",cuts=.8,flecks=0).line([(80,48),(104,124)],6,5).line([(80,48),(74,68)],4,2).line([(80,48),(98,60)],4,2)
    st=P(43).shape([(66,268,1),(176,268,1),(184,292,1),(58,292,1)],"tan",cuts=.8,flecks=1)
    return[("stand",st,(120,290),None),("straw",s,(140,122),"body"),("umbrella",u,(102,120),"body"),("body",b,(120,270),None),("lids",lids(122,192,.8,"mango"),(122,192),"body")]
def ph63():  # Pigeon: delivers messages, wants bread
    w=P(50).shape([(120,170),(160,150),(212,170),(232,214),(196,226),(150,222),(122,204)],"cobalt",cuts=1.3,flecks=1).line([(150,196),(214,206)],5,2).line([(150,180),(212,190)],5,2)
    t=P(51).shape([(196,206),(236,216),(238,240),(196,244)],"stone",cuts=1,flecks=0)
    b=P(52).shape([(76,116),(104,104),(128,140),(190,170),(212,216),(180,258),(120,264),(80,238),(66,180)],"stone",cuts=1.1,flecks=2).shape([(84,176,1),(136,176,1),(138,248,1),(88,246,1)],"ink",ink=5,cuts=0,flecks=0).poly([(91,183),(129,183),(131,240),(94,239)],"lime").line([(98,200),(122,199)],5,5).line([(98,212),(116,211)],5,5).line([(98,224),(124,223)],5,5)
    h=P(53).shape([(58,86),(72,54),(104,46),(130,66),(128,104),(110,130),(76,126)],"stone",cuts=.9,flecks=0).shape([(64,82,1),(28,96),(62,108,1)],"mango",ink=6,cuts=.4,flecks=0).line([(74,126),(92,134),(112,128)],10,8,"teal").shape(ell(90,82,16,16,9),"white",ink=5,cuts=0,flecks=0,plate=False).dot(86,84,6.5)
    l=P(54).shape(ell(90,82,17,16,9),"stone",ink=5,cuts=0,flecks=0,plate=False).line([(78,84),(90,90),(102,84)],5,4)
    g=P(55).line([(118,260),(114,286)],7,6,"guava").line([(100,290),(114,284),(130,290)],7,5,"guava").line([(156,258),(158,286)],7,6,"guava").line([(144,290),(158,284),(174,290)],7,5,"guava")
    return[("tail",t,(198,226),"body"),("legs",g,(136,288),None),("body",b,(136,262),None),("wing",w,(130,184),"body"),("head",h,(98,130),"body"),("lids",l,(90,82),"head")]
ALL={1:ph1,23:ph23,40:ph40,41:ph41,42:ph42,63:ph63}
if __name__=="__main__":
    out=sys.argv[1]if len(sys.argv)>1 else"out/phones"
    for k,fn in ALL.items():
        q=fn();save_rig(out,f"p{k}",q);v=[x for x in q if x[0]not in("lids","ball")]
        open(f"{out}/p{k}_flat.svg","w").write(flat(v,(0,-10,240,300)))
~~~~

~~~~file:art/rooms_ui.py
from cut import *
import sys
P=lambda s:Part(s)
W,H=1080,420
def amazon(v=0):
    p=P(200+v);dk="#0B4A40";w=["#13806A","#1B8F5E"][v%2];p.poly([(0,0),(W,0),(W,H),(0,H)],w)
    for i in range(9):   # giant leaves, tone on tone
        x=70+i*125+(v*47)%90;y=40+(i*83+v*60)%190;r=math.radians(-60+(i*47+v*33)%120);L=150
        t=lambda a,b:(x+a*math.cos(r)-b*math.sin(r),y+a*math.sin(r)+b*math.cos(r))
        p.shape([(*t(-L*.6,0),1),t(-L*.1,-34),(*t(L*.6,0),1),t(-L*.1,34)],["#1A9478","#0F6E5B"][i%2],ink=5,cuts=.8,flecks=0,line=dk).line([t(-L*.55,0),t(L*.5,0)],5,2,dk)
    cx=[560,470][v%2]
    p.shape(ell(cx,150,150,112,14,3),"mango",ink=9,cuts=0,flecks=0,line=dk).dot(cx+40,140,44,"guava")
    p.poly([(cx-140,186),(cx-60,176),(cx+60,186),(cx+142,176),(cx+118,216),(cx+60,246),(cx-20,256),(cx-90,238),(cx-126,212)],"#2447C9").line([(cx-90,204),(cx-20,200),(cx+20,206)],5,3,"paper").line([(cx+20,226),(cx+80,220)],5,3,"paper")
    p.line([(cx-150,150),(cx+150,146)],11,11,dk).line([(cx,40),(cx+3,262)],11,11,dk)
    for x,l in((300,120),(330,70),(880,150),(845,90)):p.line([(x,0),(x+12,l*.5),(x-4,l)],6,4,dk).shape([(x-4,l-10,1),(x+16,l+4),(x-2,l+26,1),(x-22,l+6)],"lime",ink=4,cuts=.4,flecks=0,line=dk)
    p.poly([(0,362),(W,356),(W,H),(0,H)],"#A65A33")
    for i in range(7):p.line([(i*170-20,362),(i*170-50,H)],6,6,"#6B3A2A")
    p.line([(0,360),(W,357)],10,10,dk);return p
def stadium():
    p=P(300);dk="#1A2358";p.poly([(0,0),(W,0),(W,H),(0,H)],"#3A55C8")
    for i,x in enumerate((130,950)):
        p.line([(x,200),(x,60)],12,12,dk).shape([(x-60,14,1),(x+62,10,1),(x+58,74,1),(x-56,78,1)],"paper",ink=7,cuts=0,flecks=0,line=dk)
        for a in range(3):
            for b in range(2):p.dot(x-36+a*36,32+b*28,10,"mango")
    p.poly([(0,120),(W*.5,150),(W,120),(W,350),(0,350)],"#26389A")
    r=random.Random(4)
    for row in range(5):
        for i in range(27):
            x=20+i*41+(row%2)*20+r.uniform(-5,5);y=158+row*40+r.uniform(-4,4)-abs(x-540)*.05
            c=r.choice(["#3F53C2","#4B5FD0","#3548B0","#6A4FA8","#5C6FC4","#3F72A8"]);p.dot(x,y+20,19,c,16).dot(x,y,11,r.choice(["#7D6C9C","#5F5284","#9A84AC","#54456F"]))
            if r.random()<.22:p.line([(x-12,y+12),(x-20,y-16)],6,5,c).line([(x+12,y+12),(x+20,y-16)],6,5,c)
    p.shape([(300,40,1),(780,34,1),(776,112,1),(306,116,1)],"ink",ink=6,cuts=0,flecks=0,line=dk)
    p.poly([(0,340),(W,336),(W,H),(0,H)],"#2FA35B").line([(0,340),(W,337)],10,10,dk).line([(0,388),(W,384)],7,7,"paper")
    for i in range(6):p.poly([(i*190,346),(i*190+90,346),(i*190+70,H),(i*190-20,H)],"#37B566")
    return p
def wood(w,h,c="tan",seed=1,cuts=1):return P(seed).shape(box(8,8,w,h,3),c,cuts=cuts,flecks=3)
def pin():return P(5).shape([(4,2,1),(22,0,1),(26,34),(20,66,1),(8,67,1),(2,34)],"tan",ink=5,cuts=.6,flecks=0).line([(14,8),(14,62)],4,3).line([(0,30),(28,28)],6,6,"stone")
def ticket(w,h,c,seed):
    p=P(seed).shape(box(8,8,w,h,4),c,cuts=.7,flecks=4);p.line([(22,24),(w-8,22)],4,4).line([(22,h-6),(w-8,h-8)],4,4);return p
def coin():return P(6).shape(ell(34,34,28,28,12),"gold",ink=6,cuts=.9,flecks=0).line([(45,23),(34,19),(24,25),(34,34),(45,42),(35,50),(23,45)],7,6).line([(34,13),(34,56)],5,5)
def icon_crate():
    p=P(7).shape([(14,40,1),(106,34,1),(110,108,1),(12,112,1)],"tan",cuts=1,flecks=1).shape([(6,24,1),(114,18,1),(116,46,1),(8,52,1)],"mango",cuts=.7,flecks=1).line([(38,54),(40,108)],7,7).line([(82,50),(84,106)],7,7)
    return p.shape([(48,40,1),(74,38,1),(76,70,1),(61,80),(47,70,1)],"guava",ink=6,cuts=0,flecks=0).dot(61,58,5)
def icon_pass():return P(8).shape([(20,14,1),(102,10,1),(104,92),(92,84),(80,96),(68,86),(56,98),(44,88),(32,98),(18,90)],"guava",cuts=1,flecks=1).poly([(61,24),(69,43),(90,44),(74,57),(80,77),(61,66),(43,78),(48,57),(32,45),(53,43)],"paper")
def icon_play():
    p=P(9).shape([(22,150,1),(26,40,1),(76,16,1),(126,38,1),(132,150,1)],"mango",cuts=1.2,flecks=2)
    for y in(56,88,120):
        for x in(44,74,104):p.shape(box(x-9,y-9,19,20,1),"cobalt"if(x+y)%4 else"paper",ink=5,cuts=0,flecks=0,plate=False)
    return p.line([(76,16),(76,-12)],6,6).shape([(77,-12,1),(110,-4),(78,6,1)],"guava",ink=5,cuts=0,flecks=0)
def icon_rebirth():
    p=P(10).shape([(18,70),(30,28),(60,8),(92,28),(104,70),(94,104),(61,116),(28,104)],"paper",cuts=1,flecks=0)
    return p.line([(18,66),(34,54),(46,70),(60,52),(74,70),(88,54),(104,66)],8,8).dot(48,86,6).dot(74,86,6).poly([(56,92),(68,92),(62,101)],"mango")
def icon_gear():
    q=[]
    for i in range(8):
        a=i*math.pi/4
        for d,r in((-.22,52),(.0,54),(.22,52),(.34,38),(.44,38)):q.append((60+r*math.cos(a+d),60+r*math.sin(a+d),1))
    return P(11).shape(q,"teal",cuts=.8,flecks=1).shape(ell(60,60,17,17,8),"paper",ink=6,cuts=0,flecks=0)
def boom():
    q=[]
    r=random.Random(3)
    for i in range(18):
        a=i*math.pi/9;R=[210,132][i%2]*r.uniform(.9,1.1);q.append((260+R*1.2*math.cos(a),210+R*.95*math.sin(a),1))
    return P(12).shape(q,"guava",ink=11,cuts=1,flecks=3)
def bubble():return P(13).shape([(30,20),(300,12),(560,22),(574,70),(556,124),(200,128,1),(150,168,1),(148,130,1),(34,124),(18,70)],"paper",ink=8,cuts=0,flecks=0)
def cracker():
    p=P(14)
    for i,c in enumerate(("guava","mango","guava")):
        x=20+i*36;p.shape([(x,36,1),(x+34,34,1),(x+36,130,1),(x+2,132,1)],c,ink=6,cuts=.9,flecks=0)
    return p.line([(14,70),(132,68)],10,10,"paper").line([(14,98),(132,96)],10,10,"paper").line([(74,36),(66,16),(50,14)],6,6)
def confetti(c,s):return P(s).shape([(2,4,1),(30,0,1),(32,11,1),(4,14,1)],c,ink=3,cuts=0,flecks=0,plate=False)
def hand():return P(15).shape([(36,8),(52,10),(56,62),(92,70),(104,96),(94,140),(50,146),(18,110),(8,80),(24,76),(36,88)],"paper",ink=8,cuts=.8,flecks=0)
def badge():
    q=[]
    for i in range(24):
        a=i*math.pi/12;r=[66,55][i%2];q.append((70+r*math.cos(a),70+r*math.sin(a),1))
    return P(16).shape(q,"cobalt",ink=6,cuts=.8,flecks=1)
def write(path,p,bb=None):
    (x,y,w,h),t=p.svg(bb);open(path,"w").write(t);return w,h
if __name__=="__main__":
    o=sys.argv[1]if len(sys.argv)>1 else"out/ui";os.makedirs(o,exist_ok=True)
    write(o+"/room_amazon0.svg",amazon(0),(0,0,W,H));write(o+"/room_amazon1.svg",amazon(1),(0,0,W,H));write(o+"/room_stadium.svg",stadium(),(0,0,W,H))
    for n,p in dict(slab=wood(1100,48,"tan",3,.8),fill=wood(1100,48,"mango",4,.8),top=wood(1016,176,"paper",21,.5),t0=ticket(318,176,"mango",31),t1=ticket(318,176,"sky",32),t2=ticket(318,176,"lime",33),
        panel=wood(196,150,"paper",41,.5),btn=wood(196,120,"lime",42,.9),btn_off=wood(196,120,"stone",43,.6),tab=wood(168,196,"paper",44,.6),tab_play=wood(222,250,"cobalt",45,.8),pin=pin(),coin=coin(),i_crate=icon_crate(),i_pass=icon_pass(),
        i_play=icon_play(),i_rebirth=icon_rebirth(),i_gear=icon_gear(),boom=boom(),bubble=bubble(),cracker=cracker(),hand=hand(),lock=wood(1010,90,"ink",46,0),
        c0=confetti("guava",1),c1=confetti("mango",2),c2=confetti("cobalt",3),c3=confetti("lime",4),c4=confetti("paper",5),badge=badge(),people=wood(150,120,"lilac",47,.8)).items():write(f"{o}/{n}.svg",p)
~~~~

~~~~file:art/beat_music.py
"""Makes every sound from maths. In: event log from the game. Out: one wav. Proof that no audio files are needed."""
import sys,wave,numpy as np
SR=44100;rng=np.random.default_rng(1)
def env(n,d):return np.exp(-np.arange(n)/SR/d)
def tone(f0,f1,l,d,sq=0):
    n=int(l*SR);f=np.linspace(f0,f1,n);p=np.cumsum(f)/SR*2*np.pi;s=np.sin(p);return (np.sign(s)*.5+s*.5 if sq else s)*env(n,d)
def noise(l,d,hp=1):
    n=int(l*SR);x=rng.normal(size=n);x=np.diff(x,prepend=0) if hp else x;return x*env(n,d)*.35
surdo=tone(95,48,.4,.13);surdo2=tone(130,75,.25,.08);shk=noise(.06,.018);tam=noise(.05,.012)+tone(900,760,.05,.012)*.6
def ago(f):return tone(f,f,.16,.045,1)*.5+tone(f*2.4,f*2.4,.16,.02)*.3
bass=[55,55,65.4,49]
S=dict(sale=lambda:np.concatenate([tone(1320,1320,.05,.03,1),tone(1760,1760,.16,.06,1)])*.32,poke=lambda:tone(520,170,.28,.12,1)*.5,tip=lambda:np.concatenate([tone(f,f,.06,.05,1)for f in(880,1108,1318,1760,2217)])*.4,
 up=lambda:tone(420,900,.1,.06,1)*.4,slam=lambda:tone(150,34,.6,.2)*1.3+noise(.6,.12,0)[:int(.6*SR)]*.8,hype=lambda:tone(170,34,.8,.25)*1.4+noise(.8,.2,0)*.7)
L=float(sys.argv[3]);out=np.zeros(int((L+1)*SR))
def put(t,s,g=1):
    i=int(t*SR);j=min(len(out),i+len(s))
    if j>i:out[i:j]+=s[:j-i]*g
for l in open(sys.argv[1]):
    a=l.split()
    if a[:1]==["BT"]:
        t=float(a[1]);k=int(a[2]);h=float(a[3]);q=k%16
        put(t,shk,.5+.3*(k%2==0))
        if q in(0,8):put(t,surdo,1.0)
        if q in(4,12):put(t,surdo2,.75)
        if q in(0,3,6,10,12):put(t,ago(784 if q in(0,6,12)else 1046),.42)
        if h>.3 or q in(2,5,7,9,11,14):put(t,tam,.5+.3*h)
        if h>.3 and q%4==0:put(t,surdo,.8)
        if k%4 in(0,3):
            f=bass[(k//16)%4]*(2 if k%4==3 else 1);put(t,tone(f*2,f*2,.17,.09,1),.34)
    elif a[:1]==["EV"]:put(float(a[1]),S[a[2]](),.9)
out=np.tanh(out*.8)*.85
w=wave.open(sys.argv[2],"wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out[:int(L*SR)]*32767).astype("<i2").tobytes())
~~~~

~~~~file:art_reference/project.godot
config_version=5
[application]
config/name="Broski Art Reference"
run/main_scene="res://demo.tscn"
config/features=PackedStringArray("4.8")
[display]
window/size/viewport_width=1080
window/size/viewport_height=2400
window/stretch/mode="canvas_items"
[rendering]
renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
textures/canvas_textures/default_texture_filter=1
~~~~

~~~~file:art_reference/demo.tscn
[gd_scene load_steps=2 format=3]
[ext_resource type="Script" path="res://demo.gd" id="1"]
[node name="Demo" type="Node2D"]
script = ExtResource("1")
~~~~

~~~~file:art_reference/demo.gd
extends Node2D
## Art and motion reference. 14 seconds: idle on the beat, a poke, a pigeon drop, a milestone, hype mode.
const U := "res://art/ui/"
var disp: FontFile = load("res://fonts/bowlby.woff2")
var hand: FontFile = load("res://fonts/grandstander.woff2")
const INK := Color("#1D1420")
const PAPER := Color("#FFF1D6")
var t := 0.0
var cash := 8.42e15
var shown := 8.42e15
var fuse := 0.55
var hype_until := -1.0
var floors: Array = []
var bits: Array = []       # flying coins and confetti
var tickets: Array = []
var tabs: Array = []
var world := Node2D.new()
var ui := Node2D.new()
var shake := 0.0
var money: Label
var done: Dictionary = {}
var fuse_line: Line2D
var spark := Node2D.new()
var cracker: Sprite2D
var plate: ColorRect

func spr(n: String, at: Vector2, par: Node, center := false, s := 1.0) -> Sprite2D:
	var x := Sprite2D.new()
	x.texture = load(U + n + ".svg")
	x.centered = center
	x.position = at
	x.scale = Vector2.ONE * s
	par.add_child(x)
	return x

func txt(s: String, at: Vector2, size: int, par: Node, f: Font = null, col := INK, w := 0.0, al := HORIZONTAL_ALIGNMENT_CENTER) -> Label:
	var l := Label.new()
	l.text = s
	l.add_theme_font_override("font", f if f else disp)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.horizontal_alignment = al
	l.position = at
	if w > 0.0: l.size.x = w
	par.add_child(l)
	return l

static func short(v: float) -> String:
	var u := ["", "K", "M", "B", "T", "aa", "ab", "ac"]
	var i := 0
	while v >= 1000.0 and i < 7:
		v /= 1000.0
		i += 1
	return "$" + ("%.2f" if v < 10.0 else "%.1f" if v < 100.0 else "%.0f") % v + u[i]

func _ready() -> void:
	seed(7)
	RenderingServer.set_default_clear_color(INK)
	add_child(world)
	var data := [
		[42, "SLOTH", "Opens apps by Thursday.", "room_amazon0", "p42", ["capy", "gloria", "nina"], 48, 5.8],
		[41, "BARK MODE", "Real wood. Real splinters.", "room_amazon1", "p41", ["gary", "rafa", "intern4"], 77, 3.1],
		[40, "PENALTY", "One shot to unlock.", "room_stadium", "p40", ["bruno", "rex", "wes"], 103, 1.4]]
	var y := 560.0
	for d: Array in data:
		var f := Node2D.new()
		f.position = Vector2(0, y)
		world.add_child(f)
		spr(d[3], Vector2.ZERO, f)
		var tag := txt("%d  %s" % [d[0], d[1]], Vector2(26, 10), 34, f, disp, PAPER, 0, HORIZONTAL_ALIGNMENT_LEFT)
		tag.add_theme_constant_override("outline_size", 14)
		tag.add_theme_color_override("font_outline_color", INK)
		if d[0] == 40: txt("GOOOL?", Vector2(306, 42), 46, f, disp, Color("#FFB21A"), 470)
		var ph := Rig.make("res://art/phones/" + d[4]).place(Vector2(8, 104))
		f.add_child(ph)
		var rs: Array = []
		var x := 226.0
		for b: String in d[5]:
			var holder := Node2D.new()
			holder.position = Vector2(x, 46)
			holder.scale = Vector2.ONE * 0.94
			f.add_child(holder)
			var r := Rig.make("res://art/broskis/" + b).place(Vector2(150, 390))
			for ch in r.get_children(): (ch as Node2D).position -= Vector2(150, 390)
			for k: String in r.home:
				if r.parts[k].get_parent() == r: r.home[k] -= Vector2(150, 390)
			holder.add_child(r)
			rs.append(r)
			x += 186.0
		var p := Node2D.new()
		p.position = Vector2(858, 74)
		f.add_child(p)
		spr("panel", Vector2.ZERO, p)
		var lv := txt("LV %d" % d[6], Vector2(8, 20), 38, p, disp, INK, 196)
		var nx := txt("next x2 at %d" % [50 if d[6] < 50 else (100 if d[6] < 100 else 200)], Vector2(8, 74), 23, p, hand, INK, 196)
		txt("+%s" % short(4.1e13 * d[7]), Vector2(8, 106), 23, p, hand, Color("#1E8A4C"), 196)
		var bt := Node2D.new()
		bt.position = Vector2(108, 222)
		p.add_child(bt)
		spr("btn", Vector2(-108, -68), bt)
		txt("UPGRADE", Vector2(-98, -50), 28, bt, disp, INK, 196)
		txt(short(3.3e13 * d[7]), Vector2(-98, -8), 30, bt, hand, INK, 196)
		spr("slab", Vector2(-16, 404), f)
		var clip := Control.new()
		clip.clip_contents = true
		clip.position = Vector2(-16, 404)
		clip.size = Vector2(500, 70)
		f.add_child(clip)
		spr("fill", Vector2.ZERO, clip)
		txt(short(2.6e14 / d[7]) + " a sale", Vector2(0, 413), 27, f, disp, INK, 1080)
		floors.append({n = f, phone = ph, rigs = rs, clip = clip, dur = d[7], pr = 0.3 * d[7], lv = lv, lvn = d[6], nx = nx, btn = bt, panel = p, y = y})
		y += 480.0
	# next phone, still locked, peeking over the top
	var lk := spr("lock", Vector2(32, 470), world)
	lk.z_index = 1
	var lt := txt("43  ???      %s" % short(9.9e15), Vector2(32, 492), 36, world, disp, Color("#FFB21A"), 1010)
	lt.z_index = 1
	_make_ui()
	spr("room_stadium", Vector2(0, 2000), world).modulate = Color("#6A6FA0")
	var bb := BackBufferCopy.new()
	bb.copy_mode = BackBufferCopy.COPY_MODE_VIEWPORT
	add_child(bb)
	plate = ColorRect.new()
	plate.size = Vector2(1080, 2400)
	var sh := Shader.new()
	sh.code = "shader_type canvas_item;uniform sampler2D s:hint_screen_texture,filter_linear;uniform vec2 o=vec2(0.0);void fragment(){vec4 c=texture(s,SCREEN_UV);c.r=texture(s,SCREEN_UV+o).r;c.b=texture(s,SCREEN_UV-o).b;COLOR=vec4(c.rgb,1.0);}"
	var m := ShaderMaterial.new()
	m.shader = sh
	plate.material = m
	add_child(plate)
	add_child(ui)

func _make_ui() -> void:
	ui.draw.connect(_draw_strings)
	var top := ColorRect.new()
	top.color = Color("#FF4F6D")
	top.size = Vector2(1080, 474)
	ui.add_child(top)
	spr("top", Vector2(24, 96), ui)
	money = txt("", Vector2(170, 112), 82, ui, disp, INK, 720)
	txt("$182T a second", Vector2(170, 214), 32, ui, hand, Color("#1E8A4C"), 720)
	var av := spr("badge", Vector2(100, 150), ui, true, 1.12)
	av.rotation = -0.12
	txt("LV", Vector2(30, 96), 24, ui, disp, PAPER, 140)
	txt("36", Vector2(30, 120), 52, ui, disp, PAPER, 140)
	spr("people", Vector2(888, 118), ui)
	txt("9/60", Vector2(892, 144), 36, ui, disp, INK, 150)
	txt("broskis", Vector2(892, 190), 24, ui, hand, INK, 150)
	var cord := Line2D.new()
	cord.width = 7
	cord.default_color = INK
	for i in 21: cord.add_point(Vector2(i * 54.0, 300.0 + 16.0 * sin(i / 20.0 * PI)))
	ui.add_child(cord)
	var g := [["Upgrade 42", "to LV 50", 0.92], ["Sell 25", "sloths", 0.4], ["Annoy Gary", "3 times", 0.66]]
	for i in 3:
		var n := Node2D.new()
		n.position = Vector2(186 + i * 354, 306)
		ui.add_child(n)
		var tk := spr("t%d" % i, Vector2(-167, 6), n)
		tk.scale = Vector2(1, 0.86)
		txt(g[i][0], Vector2(-150, 42), 30, n, disp, INK, 300)
		txt(g[i][1], Vector2(-150, 82), 28, n, hand, INK, 300)
		var bar := Line2D.new()
		bar.width = 16
		bar.default_color = INK
		bar.points = PackedVector2Array([Vector2(-120, 130), Vector2(120, 130)])
		n.add_child(bar)
		var b2 := Line2D.new()
		b2.width = 8
		b2.default_color = Color("#FF4F6D") if i != 0 else PAPER
		b2.points = PackedVector2Array([Vector2(-117, 130), Vector2(-117 + 234 * g[i][2], 130)])
		n.add_child(b2)
		spr("pin", Vector2(-90, -26), n)
		spr("pin", Vector2(66, -26), n)
		tickets.append({n = n, v = 0.0, a = 0.0})
	var base := ColorRect.new()
	base.color = Color("#FFB21A")
	base.position = Vector2(0, 2040)
	base.size = Vector2(1080, 360)
	ui.add_child(base)
	var rope := Line2D.new()
	rope.width = 20
	rope.default_color = INK
	ui.add_child(rope)
	fuse_line = Line2D.new()
	fuse_line.width = 11
	fuse_line.default_color = PAPER
	ui.add_child(fuse_line)
	var pts := PackedVector2Array()
	for i in 41: pts.append(Vector2(24 + i * 21.8, 2068 + 9 * sin(i * 0.8)))
	rope.points = pts
	fuse_line.points = pts
	cracker = spr("cracker", Vector2(974, 2050), ui, true, 1.05)
	ui.add_child(spark)
	for i in 5:
		var n := Node2D.new()
		n.position = Vector2([108, 300, 540, 780, 972][i], 2150 if i != 2 else 2112)
		ui.add_child(n)
		if i == 2:
			spr("tab_play", Vector2(-119, 0), n)
			spr("i_play", Vector2(0, 104), n, true, 1.0)
			txt("PLAY", Vector2(-110, 190), 36, n, disp, PAPER, 220)
		else:
			spr("tab", Vector2(-92, 0), n)
			spr(["i_crate", "i_pass", "", "i_rebirth", "i_gear"][i], Vector2(0, 84), n, true, 0.92)
			txt(["CRATES", "PASS", "", "REBIRTH", "STUFF"][i], Vector2(-90, 150), 25, n, disp, INK, 180)
		spr("pin", Vector2(-15, -28), n)
		tabs.append({n = n, a = 0.0, v = 0.0})
	spark.z_index = 5

func _draw_strings() -> void: pass

func coins(at: Vector2, n: int, pow := 1.0) -> void:
	for i in n:
		var s := spr("coin", at, self, true, randf_range(0.7, 1.05))
		bits.append({s = s, v = Vector2(randf_range(-420, 420), randf_range(-1050, -520)) * pow, t = 0.0, home = randf_range(0.35, 0.6), spin = randf_range(5, 13), coin = true, from = at})

func paper(at: Vector2, n: int) -> void:
	for i in n:
		var s := spr("c%d" % (i % 5), at, self, true, randf_range(0.9, 1.6))
		bits.append({s = s, v = Vector2(randf_range(-900, 900), randf_range(-1500, -300)), t = 0.0, home = 9.0, spin = randf_range(3, 11), coin = false, from = at})

func pop(s: String, at: Vector2, size: int, col := PAPER) -> void:
	var l := txt(s, at - Vector2(300, 40), size, self, disp, col, 600)
	l.add_theme_constant_override("outline_size", 20)
	l.add_theme_color_override("font_outline_color", INK)
	l.pivot_offset = Vector2(300, 40)
	l.scale = Vector2.ONE * 0.2
	var tw := create_tween()
	tw.tween_property(l, "scale", Vector2.ONE * 1.15, 0.09)
	tw.tween_property(l, "scale", Vector2.ONE, 0.07)
	tw.tween_property(l, "position:y", l.position.y - 120, 0.5).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(l, "modulate:a", 0.0, 0.18).set_delay(0.34)
	tw.tween_callback(l.queue_free)

func slam(a: String, b: String, at: Vector2, hold: float) -> void:
	var n := Node2D.new()
	n.position = at
	n.z_index = 8
	add_child(n)
	spr("boom", Vector2.ZERO, n, true).scale = Vector2(1.75, 1.35)
	txt(a, Vector2(-400, -84), 88, n, disp, PAPER, 800).add_theme_constant_override("outline_size", 0)
	txt(b, Vector2(-400, 24), 36, n, disp, INK, 800)
	n.scale = Vector2.ONE * 3.2
	n.rotation = 0.5
	var tw := create_tween()
	tw.tween_property(n, "scale", Vector2(1.12, 0.88), 0.11).set_ease(Tween.EASE_IN)
	tw.parallel().tween_property(n, "rotation", -0.09, 0.11)
	tw.tween_callback(func() -> void: shake = 34.0)
	tw.tween_property(n, "scale", Vector2(0.96, 1.05), 0.08)
	tw.tween_property(n, "scale", Vector2.ONE, 0.08)
	tw.tween_interval(hold)
	tw.tween_property(n, "scale", Vector2(1.3, 0.0), 0.10)
	tw.tween_callback(n.queue_free)

func say(s: String, at: Vector2) -> void:
	var n := Node2D.new()
	n.position = at
	n.z_index = 6
	add_child(n)
	spr("bubble", Vector2(-150, -170), n)
	txt(s, Vector2(-120, -156), 40, n, hand, INK, 540).add_theme_constant_override("line_spacing", -6)
	n.scale = Vector2(0.1, 0.1)
	n.rotation = -0.2
	var tw := create_tween()
	tw.tween_property(n, "scale", Vector2(1.08, 1.12), 0.10)
	tw.parallel().tween_property(n, "rotation", 0.03, 0.10)
	tw.tween_property(n, "scale", Vector2.ONE, 0.08)
	tw.tween_interval(1.5)
	tw.tween_property(n, "scale", Vector2(1.1, 0.0), 0.08)
	tw.tween_callback(n.queue_free)

func press(n: Node2D) -> void:
	var tw := create_tween()
	tw.tween_property(n, "scale", Vector2(1.10, 0.80), 0.04)
	tw.tween_property(n, "scale", Vector2(0.95, 1.10), 0.06)
	tw.tween_property(n, "scale", Vector2.ONE, 0.06)

func finger(at: Vector2) -> void:
	var h := spr("hand", at + Vector2(90, 160), self, false, 1.25)
	h.z_index = 9
	var tw := create_tween()
	tw.tween_property(h, "position", at + Vector2(-50, -10), 0.16).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK)
	tw.tween_property(h, "scale", Vector2(1.1, 1.05), 0.05)
	tw.tween_property(h, "scale", Vector2(1.25, 1.25), 0.06)
	tw.tween_interval(0.25)
	tw.tween_property(h, "position", at + Vector2(160, 420), 0.2)
	tw.tween_callback(h.queue_free)

func _ev(k: String) -> void: print("EV %.3f %s" % [t, k])

func once(at: float, f: Callable) -> void:
	if t >= at and not done.has(at):
		done[at] = true
		f.call()

func _process(dt: float) -> void:
	t += dt
	var hy := t < hype_until
	var b0 := floori(Beat.pos * 4.0)
	Beat.tick(dt, hy)
	if floori(Beat.pos * 4.0) != b0: print("BT %.3f %d %.2f" % [t, floori(Beat.pos * 4.0), Beat.hype])
	_script()
	for f: Dictionary in floors:
		f.pr += dt * (3.0 if hy else 1.0)
		if f.pr >= f.dur:
			f.pr = 0.0
			var amt: float = 2.6e14 / 3.0 * (3.0 if hy else 1.0)
			cash += amt
			_ev("sale")
			var at := Vector2(150, f.y + 230)
			coins(at, 5 if not hy else 9)
			f.phone.poke()
			pop("+" + short(amt), at + Vector2(90, -40), 52, Color("#FFB21A"))
		f.clip.size.x = 1112.0 * f.pr / f.dur
		for r: Rig in f.rigs: r.cheer = Beat.hype
		f.n.scale = Vector2.ONE * (1.0 + 0.012 * Beat.hit() * Beat.hype)
	for i in range(bits.size() - 1, -1, -1):
		var b: Dictionary = bits[i]
		b.t += dt
		var s: Sprite2D = b.s
		s.z_index = 7
		if b.coin and b.t > b.home:       # coins get sucked into the balance
			var to := Vector2(540, 160)
			b.v = b.v.lerp((to - s.position) * 9.0, 0.22)
			if s.position.distance_to(to) < 90.0:
				money.set_meta("k", 1.0)
				s.queue_free()
				bits.remove_at(i)
				continue
		else:
			b.v.y += 2600.0 * dt
			if not b.coin: b.v *= 0.975
		s.position += b.v * dt
		s.rotation += b.spin * dt * 0.4
		s.scale.x = absf(s.scale.y) * cos(b.t * b.spin)
		if s.position.y > 2500.0:
			s.queue_free()
			bits.remove_at(i)
	shown = lerpf(shown, cash, 0.16)
	money.text = short(shown)
	var k: float = maxf(0.0, money.get_meta("k", 0.0) - dt * 7.0)
	money.set_meta("k", k)
	money.pivot_offset = Vector2(360, 50)
	money.scale = Vector2.ONE * (1.0 + 0.10 * k)
	fuse += dt * (0.075 if not hy else -0.19)
	fuse = clampf(fuse, 0.0, 1.0)
	var keep := int(40.0 * fuse)
	var all := (ui.get_child(ui.get_children().find(fuse_line) - 1) as Line2D).points
	fuse_line.points = all.slice(mini(keep, 39), 41)
	spark.position = all[mini(keep, 40)]
	spark.queue_redraw()
	if not spark.draw.is_connected(_spark): spark.draw.connect(_spark)
	cracker.rotation = 0.10 * sin(t * 34.0) * smoothstep(0.75, 1.0, fuse) + 0.04 * Beat.wave(2.0)
	cracker.scale = Vector2.ONE * (1.05 + 0.14 * Beat.hit() * fuse)
	for i in tickets.size() + tabs.size():     # everything on a string swings
		var q: Dictionary = tickets[i] if i < 3 else tabs[i - 3]
		var target := 0.018 * Beat.wave(4.0, i * 0.13) + 0.05 * Beat.hype * Beat.wave(1.0, i * 0.5)
		q.v += ((target - q.a) * 160.0 - q.v * 7.0) * dt
		q.a += q.v * dt
		q.n.rotation = q.a
	shake = maxf(0.0, shake - dt * 130.0)
	world.position = Vector2(randf_range(-1, 1), randf_range(-1, 1)) * shake
	var o := 0.0012 * Beat.hype + 0.0055 * Beat.hit(1.0, 2.0) * Beat.hype + shake * 0.0001
	(plate.material as ShaderMaterial).set_shader_parameter("o", Vector2(o, o * 0.35))

func _spark() -> void:
	for i in 9:
		var a := randf() * TAU
		var r := randf_range(12, 40)
		spark.draw_line(Vector2.ZERO, Vector2(cos(a), sin(a)) * r, Color("#FF4F6D") if i % 2 else INK, 7)
	spark.draw_circle(Vector2.ZERO, 11, PAPER)

func _script() -> void:
	once(1.6, func() -> void: finger(Vector2(380, 1240)))
	once(1.8, func() -> void:
		floors[1].rigs[0].poke()
		_ev("poke")
		tickets[2].v += 2.2
		say("oh my Tim Cooked,\nleave me alone", Vector2(395, 1150)))
	once(3.6, func() -> void:
		var p := Rig.make("res://art/phones/p63").place(Vector2(1080, 700))
		p.z_index = 7
		p.name = "Pigeon"
		add_child(p)
		var tw := create_tween()
		tw.tween_method(func(v: float) -> void:
			p.position.x = lerpf(1120, -320, v)
			p._base.y = 760 + 90 * sin(v * 7.0), 0.0, 1.0, 1.9)
		tw.tween_callback(p.queue_free))
	once(4.3, func() -> void: finger(Vector2(560, 860)))
	once(4.5, func() -> void:
		coins(Vector2(560, 860), 16, 1.1)
		_ev("tip")
		paper(Vector2(560, 860), 14)
		pop("PIGEON TIP!", Vector2(560, 780), 76, Color("#B7DB3B"))
		cash += 6e14)
	once(6.0, func() -> void: finger(Vector2(960, 860)))
	for i in 2:
		once(6.2 + i * 0.22, func() -> void:
			press(floors[0].btn)
			floors[0].lvn += 1
			floors[0].lv.text = "LV %d" % floors[0].lvn
			tickets[0].v += 1.5
			_ev("up")
			if floors[0].lvn == 50:
				_ev("slam")
				floors[0].nx.text = "next x2 at 100"
				slam("x2 SPEED", "SLOTH: LESS LATE", Vector2(540, 800), 0.75)
				paper(Vector2(540, 800), 46)
				for r: Rig in floors[0].rigs: r.poke())
	once(8.6, func() -> void: fuse = 0.985)
	once(8.9, func() -> void:
		hype_until = t + 4.4
		_ev("hype")
		slam("HYPE", "EVERYTHING x3", Vector2(540, 1270), 0.6)
		paper(Vector2(300, 1900), 40)
		paper(Vector2(800, 1900), 40))
	for i in 4:
		once(10.2 + i * 0.8, func() -> void: paper(Vector2(200 + i * 220, 2000), 26))
~~~~

~~~~file:art_reference/rig.gd
class_name Rig
extends Node2D
## Puppet built from cut-out parts. Loads any folder that cut.py's save_rig() wrote.
## Layers: signature idle (per character) + shared poke spring + shared cheer. Never keyframed, never frozen.
var parts: Dictionary = {}
var home: Dictionary = {}
var id := ""
var cheer := 0.0           # 0..1, set by hype mode
var _poke := 99.0          # seconds since poked
var _blink := 0.0
var _next_blink := 1.0
var _shout := 0.0
var _off := randf() * 0.12 # tiny timing offset so a crowd never looks copy-pasted

static func make(folder: String) -> Rig:
	var r := Rig.new()
	var m: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(folder + "/rig.json"))
	r.id = m.name
	var order: Dictionary = {}
	var i := 0
	for p: Dictionary in m.parts:
		order[p.id] = i
		i += 1
		var n := Node2D.new()
		n.name = p.id
		var s := Sprite2D.new()
		s.texture = load("%s/%s.svg" % [folder, p.id])
		s.centered = false
		s.position = Vector2(p.x - p.px, p.y - p.py)
		n.add_child(s)
		r.parts[p.id] = n
	for p: Dictionary in m.parts:
		var n: Node2D = r.parts[p.id]
		var pos := Vector2(p.px, p.py)
		if p.parent == null:
			r.add_child(n)
		else:
			var q: Dictionary = m.parts[order[p.parent]]
			r.parts[p.parent].add_child(n)
			pos -= Vector2(q.px, q.py)
			n.show_behind_parent = order[p.id] < order[p.parent]
		n.position = pos
		r.home[p.id] = pos
	for h in ["shut", "shout", "lids"]:
		if r.parts.has(h): r.parts[h].visible = false
	return r

func poke() -> void:
	_poke = 0.0
	_shout = 0.9

func part(n: String) -> Node2D: return parts.get(n)

func pose(n: String, rot := 0.0, off := Vector2.ZERO, scl := Vector2.ONE, sk := 0.0) -> void:
	var p: Node2D = parts.get(n)
	if p == null: return
	p.rotation = rot
	p.position = home[n] + off
	p.scale = scl
	p.skew = sk

func _process(dt: float) -> void:
	_poke += dt
	_shout = maxf(0.0, _shout - dt)
	_next_blink -= dt
	if _next_blink <= 0.0:
		_blink = 0.55 if id in ["capy", "p42"] else 0.11
		_next_blink = randf_range(1.6, 4.2)
	_blink = maxf(0.0, _blink - dt)
	_signature()
	# poke: fast squash, tall stretch, wobble to rest
	var sq := exp(-7.0 * _poke) * sin(_poke * 26.0) * 0.32
	var hop := -46.0 * exp(-5.0 * _poke) * absf(sin(_poke * 13.0))
	# cheer: a real jump arc with a landing squash, on the beat
	var j := fposmod(Beat.pos + _off, 1.0)
	var arc := 4.0 * j * (1.0 - j)
	var land := maxf(0.0, 1.0 - j * 6.0) + maxf(0.0, (j - 0.86) * 6.0)
	hop -= 62.0 * arc * cheer
	sq += (land * 0.16 - arc * 0.05) * cheer
	scale = Vector2(1.0 + sq, 1.0 - sq)
	position.y = _base.y + hop
	var shut := _blink > 0.0
	var loud := _shout > 0.0 or cheer > 0.6
	if parts.has("shut"):
		parts.shut.visible = shut
		parts.eyes.visible = not shut
	if parts.has("lids"): parts.lids.visible = shut
	if parts.has("shout"):
		parts.shout.visible = loud
		parts.mouth.visible = not loud
	if parts.has("eyes") and _poke < 0.5: parts.eyes.scale = Vector2.ONE * (1.0 + 0.35 * exp(-6.0 * _poke))

var _base := Vector2.ZERO
func place(at: Vector2) -> Rig:
	_base = at
	position = at
	return self

func _signature() -> void:
	var w := Beat.wave(2.0, _off)          # slow sway, one cycle every 2 beats
	var h := Beat.hit(1.0)                 # beat kick
	var c := cheer
	var up := -2.3 * c                     # arms thrown up while cheering
	match id:
		"gary":      # sighs, slumps, sips every 8 beats like it is keeping him alive
			var b := Beat.wave(4.0, _off)
			var sip := smoothstep(0.0, 0.12, fposmod(Beat.pos / 8.0, 1.0)) * (1.0 - smoothstep(0.24, 0.34, fposmod(Beat.pos / 8.0, 1.0))) * (1.0 - c)
			pose("body", 0.02 * b, Vector2.ZERO, Vector2(1.0 - 0.02 * b, 1.0 + 0.03 * b))
			pose("head", 0.10 * Beat.wave(4.0, 0.12) - 0.16 * sip, Vector2(0, 3.0 * Beat.wave(4.0, 0.2)))
			pose("armR", -0.5 * sip + up, Vector2(0, -34.0 * sip))
			pose("mug", -0.35 * sip - up * 0.7 + 0.1 * w)
			pose("armL", 0.06 * b - up)
		"intern4":   # types at nothing, very fast. the bag is always a bit late
			var t := sin(Beat.pos * TAU * 4.0)
			pose("body", 0.02 * w, Vector2.ZERO, Vector2(1.0 + 0.03 * h, 1.0 - 0.04 * h))
			pose("head", 0.05 * Beat.wave(2.0, _off + 0.18) + 0.012 * t, Vector2(0, 5.0 * Beat.hit(1.0, 2.0)))
			pose("armL", (-0.75 - 0.16 * t) * (1.0 - c) - up)
			pose("armR", (0.75 - 0.16 * t) * (1.0 - c) + up)
		"gloria":    # hits every beat with the head, chain follows, phone never leaves the ear
			pose("body", 0.05 * w, Vector2.ZERO, Vector2(1.0 + 0.04 * h, 1.0 - 0.05 * h))
			pose("head", 0.11 * w, Vector2(0, 11.0 * h))
			pose("chain", -0.12 * Beat.wave(2.0, _off + 0.2), Vector2(0, 5.0 * Beat.hit(1.0, 1.5)))
			pose("armR", -0.09 * w, Vector2(0, 8.0 * h))
			pose("handset", 0.08 * w)
			pose("armL", 0.18 * w - up)
		"nina":      # hunts for one bar of signal, on tiptoes
			var s := Beat.wave(6.0, _off)
			var tip := maxf(0.0, Beat.wave(2.0))
			pose("body", 0.10 * s, Vector2(0, -12.0 * tip), Vector2(1.0 - 0.03 * tip, 1.0 + 0.05 * tip))
			pose("legL", 0.05 * s, Vector2.ZERO, Vector2(1, 1.0 + 0.12 * tip))
			pose("legR", 0.05 * s, Vector2.ZERO, Vector2(1, 1.0 + 0.12 * tip))
			pose("head", 0.08 * s, Vector2(3.0 * s, 0))
			pose("armR", 0.38 * s)
			pose("phone", 0.25 * Beat.wave(1.0))
			pose("armL", 0.25 * s - up)
			pose("antenna", -0.10 * Beat.wave(6.0, 0.08) + 0.05 * Beat.wave(0.5))
			pose("eyes", 0.0, Vector2(5.0 * s, 0))
		"capy":      # does nothing. the orange is doing its best
			pose("body", 0.0, Vector2.ZERO, Vector2(1.0 + 0.012 * w, 1.0 - 0.012 * w))
			pose("head", 0.0, Vector2(0, 2.0 * w))
			pose("orange", 0.30 * Beat.wave(1.5) * (0.4 + 0.6 * h), Vector2(7.0 * Beat.wave(1.5), -2.0 * h - 40.0 * c * absf(Beat.wave(2.0))))
			pose("armL", 0.04 * w)
			pose("armR", -0.04 * w)
		"rafa":      # hips lead, crown follows, every feather is later than the last
			pose("body", 0.05 * w, Vector2(9.0 * w, 0), Vector2(1.0 + 0.03 * h, 1.0 - 0.03 * h), 0.10 * w)
			pose("legL", 0.10 * w)
			pose("legR", 0.10 * w)
			pose("head", -0.13 * w, Vector2(0, 4.0 * h))
			pose("crown", 0.07 * Beat.wave(2.0, _off + 0.2), Vector2(0, -4.0 * h))
			pose("armL", 0.35 * Beat.wave(1.0, 0.1) + 0.35 * c)
			pose("armR", 0.10 * w)
			for i in 7:
				var k := float(i - 3)
				pose("feather%d" % i, 0.05 * k * (0.5 + 0.5 * Beat.wave(2.0, absf(k) * 0.09)) + 0.05 * Beat.wave(2.0, 0.1 + absf(k) * 0.07))
		"bruno":     # flexes left, flexes right, kisses neither. tiny legs are doing the real work
			var fx := Beat.wave(4.0, _off)
			var l := maxf(0.0, fx)
			var r2 := maxf(0.0, -fx)
			pose("body", 0.03 * fx, Vector2.ZERO, Vector2(1.0 + 0.05 * h, 1.0 - 0.04 * h))
			pose("head", 0.22 * fx, Vector2(6.0 * fx, 3.0 * h))
			pose("armL", 0.75 * l + 0.5 * c, Vector2.ZERO, Vector2.ONE * (1.0 + 0.12 * l * (0.6 + 0.4 * h)))
			pose("armR", -0.75 * r2 - 0.5 * c, Vector2.ZERO, Vector2.ONE * (1.0 + 0.12 * r2 * (0.6 + 0.4 * h)))
		"rex":       # arms folded in spirit. one slow shake of the head per bar: no.
			var no := sin(Beat.pos * TAU) * (1.0 if fposmod(Beat.pos / 4.0, 1.0) > 0.5 else 0.0) * (1.0 - c)
			pose("body", 0.02 * w, Vector2.ZERO, Vector2(1.0 + 0.03 * h, 1.0 - 0.04 * h))
			pose("head", 0.05 * no, Vector2(9.0 * no, 3.0 * h), Vector2(1.0 - 0.05 * absf(no), 1.0))
			pose("spikes", -0.10 * no + 0.04 * Beat.wave(2.0, 0.2))
			pose("armL", 0.25 * Beat.wave(1.0) - 0.8 * c)
			pose("armR", -0.25 * Beat.wave(1.0) + 0.8 * c)
			pose("tail", 0.22 * Beat.wave(2.0, 0.22))
		"wes":       # stuck in the bag. hops. sinks a bit. the rice shifts late
			var b3 := absf(Beat.wave(4.0, _off))
			pose("body", 0.05 * Beat.wave(4.0, _off), Vector2(0, -16.0 * b3), Vector2(1.0 + 0.05 * (1.0 - b3), 1.0 - 0.06 * (1.0 - b3)))
			pose("head", -0.09 * Beat.wave(4.0, _off + 0.12), Vector2(0, 14.0 * (1.0 - b3)))
			pose("rice", 0.03 * Beat.wave(4.0, _off + 0.2), Vector2(0, 5.0 * (1.0 - b3)))
			pose("armR", 0.18 * Beat.wave(1.0) + 0.1 * c)
			pose("drops", 0.0, Vector2(0, 46.0 * fposmod(Beat.pos / 2.0, 1.0)), Vector2.ONE * (1.0 - 0.8 * maxf(0.0, fposmod(Beat.pos / 2.0, 1.0) * 5.0 - 4.0)))
		"p40":       # keeper: reads the shot, dives, saves, celebrates
			var t := fposmod(Beat.pos / 4.0, 1.0)
			var side := -1.0 if int(floor(Beat.pos / 4.0)) % 2 == 0 else 1.0
			var dive := smoothstep(0.30, 0.46, t) * (1.0 - smoothstep(0.62, 0.80, t))
			var crouch := smoothstep(0.12, 0.26, t) * (1.0 - smoothstep(0.30, 0.38, t))
			pose("body", side * 0.62 * dive, Vector2(side * 22.0 * dive, 10.0 * crouch - 18.0 * dive), Vector2(1.0 + 0.10 * crouch, 1.0 - 0.13 * crouch))
			pose("legs", side * 0.35 * dive, Vector2(side * 10.0 * dive, 0), Vector2(1.0, 1.0 - 0.2 * crouch))
			pose("armL", -0.5 * dive + 0.22 * w * (1.0 - dive))
			pose("armR", 0.5 * dive + 0.22 * w * (1.0 - dive))
			var fly := clampf((t - 0.26) / 0.20, 0.0, 1.0)
			var back := clampf((t - 0.50) / 0.42, 0.0, 1.0)
			var hand := Vector2(122.0 + side * 108.0, 92.0)
			var from := Vector2(122.0, 262.0)
			var bp := from.lerp(hand, fly) if t < 0.5 else hand.lerp(from, back) + Vector2(0, -90.0 * 4.0 * back * (1.0 - back))
			pose("ball", Beat.pos * 5.0, bp, Vector2.ONE * lerpf(1.15, 0.95, fly))
		"p41":       # something in the log checks left, right, then you
			var t2 := fposmod(Beat.pos / 6.0, 1.0)
			var look := -1.0 if t2 < 0.3 else (1.0 if t2 < 0.6 else 0.0)
			_look = lerpf(_look, look, 0.22)
			pose("eyes", 0.0, Vector2(10.0 * _look, -4.0 * h))
			pose("lids", 0.0, Vector2(10.0 * _look, -4.0 * h))
			pose("body", 0.025 * w, Vector2.ZERO, Vector2(1.0 + 0.035 * h, 1.0 - 0.045 * h))
			pose("leaf", 0.32 * Beat.wave(1.0, 0.1))
			pose("shroom", 0.12 * w, Vector2.ZERO, Vector2(1.0 - 0.10 * h, 1.0 + 0.16 * h))
		"p42":       # a pendulum that opens apps by thursday
			var s2 := Beat.wave(8.0)
			pose("body", 0.20 * s2)
			pose("armL", 0.10 * s2, Vector2.ZERO, Vector2(1, 1.0 + 0.03 * s2))
			pose("armR", 0.10 * s2, Vector2.ZERO, Vector2(1, 1.0 - 0.03 * s2))
			pose("head", -0.26 * Beat.wave(8.0, 0.09))
			pose("branch", 0.015 * Beat.wave(8.0, 0.2), Vector2(0, 2.0 * absf(s2)))
		"p63":       # flaps hard, head stays level like a real bird
			var f := Beat.pos * TAU * 2.5
			pose("wing", -0.9 * sin(f) - 0.3, Vector2.ZERO, Vector2(1.0, 1.0 - 0.35 * cos(f)))
			pose("body", 0.05 * sin(f), Vector2(0, 14.0 * cos(f)))
			pose("head", -0.05 * sin(f), Vector2(0, -10.0 * cos(f)))
			pose("tail", 0.2 * cos(f))
			pose("legs", 0.6, Vector2(14, 14.0 * cos(f) - 10.0))
var _look := 0.0
~~~~

~~~~file:art_reference/beat.gd
class_name Beat
## One clock for the whole game. Everything that moves, moves on this beat.
static var bpm := 100.0
static var pos := 0.0          # beats since start
static var hype := 0.0         # 0 calm .. 1 hype, eased
static func tick(dt: float, hype_on: bool) -> void:
	hype = move_toward(hype, 1.0 if hype_on else 0.0, dt * 4.0)
	bpm = lerpf(100.0, 150.0, hype)
	pos += dt * bpm / 60.0
## 1 on the beat, falls to 0 before the next one
static func hit(every := 1.0, power := 3.0) -> float:
	return pow(1.0 - fposmod(pos / every, 1.0), power)
static func wave(beats := 1.0, lag := 0.0) -> float:
	return sin((pos / beats - lag) * TAU)
~~~~
