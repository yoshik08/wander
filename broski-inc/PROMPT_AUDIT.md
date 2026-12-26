# Prompt audit, 2026-12-26

Verdict: the prompt is buildable as written. No number needs to change. Two things need Yoshik before release (A), and a dozen rules
could be read two ways (B); each has the reading Phase 1 uses. All of B is a line or two of code to change.

## A. Needs Yoshik, not now but before Phase 5
1. **The paid Ethereal crate is a legal problem in Brazil.** Lei 15.211/2025 ("ECA Digital", in force since 17 March 2026) bans loot boxes in
   games aimed at minors or likely to be used by them, judged by age rating. It defines a loot box as random items bought "mediante pagamento".
   A cartoon game set in Brazil and shipped in Portuguese is squarely in view. Ways out: sell a fixed bundle instead of a random crate, hide the
   product in Brazil, or rate the game 18+. Free, ad and game-cash crates look outside "mediante pagamento", but that is a reading, not legal
   advice. The statute was read through search extracts (planalto.gov.br is blocked from the cloud), and a Supreme Court challenge (ADI 7999) is
   reported as open. The battle pass contents are visible, so they look fine, except that its rewards are mostly random crates.
2. **"No Apple names" against the data.** "Steve Jobless" (turtleneck, keynote) and Gary's "oh my Tim Cooked" play on two real Apple people. Both are
   locked text, so they stay. They are the likeliest cause of a store complaint. Decide before the icon and store page exist.

Checked and right: target API 36 (required for new apps since 31 August 2026), 12 testers for 14 days (personal accounts made after
13 November 2023), Godot 4.8 stable exists and downloads, fonts are OFL. Not confirmed by any source: that the two plugins in 2.2 work on 4.8.

## B. Rules that clash or have a hole, and the reading used
| # | Where | Problem | Reading |
|---|---|---|---|
| 1 | 8, quiet rule | Before Phone 2 there are no broskis, walk-ins or goals, so nothing can fill 8 s or offer a tap | Headlines fill the 8 s. A pointing hand (section 11 has one) at a floor or button counts as the extra tap |
| 2 | 8, walk-ins | "Every 25 to 45 s" cannot meet "never 25 s without an extra tap" | 25 to 45 s is the plan, the quiet rule pulls it forward for the first 30 minutes |
| 3 | 8, stage rule | Hype and events last 12 s. If they hold the stage, x2 slams queue up and arrive stale | Hype holds the stage for its 1.2 s opening only. An event holds it until settled. A newer slam replaces an older waiting one |
| 4 | 5 and 8, fuse | +3 per upgrade press, with hold-to-buy at 30 a second, is permanent hype | One press is one finger down. A hold pays +3 once |
| 5 | 8, fuse | Does the fuse fill during hype? | No |
| 6 | 8, "current income" | Rewards paid during hype would be x3 | Rewards use normal income, without hype and timed boosts |
| 7 | 7 and 9 | "Bonuses add up" against "sells B faster", which multiplies | Speed shortens the sale, the sale value is corrected so floor income is exactly 1 + the sum |
| 8 | 9, stars | +25% of what, for tap, xp, clock, luck and cheap? | Of the perk's own number: cheap D 3% becomes 6% at five stars |
| 9 | 9, duo | Phone 1 has no floor below | That part is lost, AUTO knows |
| 10 | 10, level | The badge arrives at Phone 10. Does XP count before it? | No. Counting from the start paid 22 minutes of income before Phone 10 and broke the pace |
| 11 | 10, pass | Tiers match two rules at once (15, 30) | Tier 30, then 15, then every 5th, then odd or even |
| 12 | 10, pass | Missions are never defined | Three goal types a day at larger counts, picked by the date |
| 13 | 10, rebirth | Not listed: open tabs, best-ever income, floor staffing | Tabs and best-ever stay. Staffing is wiped with the floors, broskis stay owned |
| 14 | 8, goals | Each pays the same, from a 5 s job to a 60 s one. The economy counts on one per 75 s | Longer jobs come up more often |

## Found by playing it: the real game is faster than the economy test
`tests/test_economy.gd` models hype, goals, walk-ins, events and taps as one "x2.5". Played for real, those layers pay more than that.
One bot run (2 taps a second, 3 ads a day, plays 3.5 h, then 10 minutes four times a day):

| Phone | Economy target | Real systems |
|---|---|---|
| 10 | 4 min | 2 min |
| 30 | 17 min | 7 min |
| 50 | 108 min | 59 min |
| 60 | 450 min | 118 min |
| 80 | 3310 min | 1930 min |
| 100 | 10800 min (7.5 days) | 7600 min (5.3 days) |

Phone 10 passes its check (2 to 7 minutes), near the fast end. The numbers are locked, so nothing was retuned. If this feels too fast on the
phone, the gentlest knob is the goal reward (30 s of income).

AUTO puts broskis on the best earners, as asked. Those are often 5 to 15 floors below the newest, so the floors on screen can look empty.
Worth a look in 2.4, before the art makes it obvious.

## C. Small things in the files
- `tools/check.sh` now runs the tests four at a time and fails a test that prints no PASS. The rules are the same.
- `tools/check.sh` hides the ten pacing lines that task 1.1 asks to see. Run `tests/test_economy.gd` directly to see them.
- The economy bot opens three Mythical crates every day, so the pacing assumes a player who watches three ads daily.
- "Commit and push to main": this copy lives in a folder of the `wander` repo, whose `main` deploys another game. Work goes to the session branch.
