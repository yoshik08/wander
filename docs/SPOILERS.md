# STOP. This file spoils every secret in MOUTHFEEL. Close it unless you are maintaining the game.

Everything hidden is listed here and only here. Everywhere else (commits, PROGRESS.md, DESIGN.md, CLAUDE.md, README, chat) use the IDs.

Tiers: 1 = first few runs, 2 = within a dozen, 3 = a good while, 4 = weeks.
All of it is implemented as plug-ins in `src/sim/content/` through the hooks in `src/sim/oddity.ts`, and every entry has a test that reaches it by playing.

## Secrets

| ID | Tier | Name | Trigger (player input only) | What happens |
|---|---|---|---|---|
| S01 | 1 | Revenge | Choke to death on a food; the next run | Its first serving is that same food with a halo. Crush it: x20, REVENGE |
| S02 | 1 | Punchbag | Touch the uvula (dangles at 0,132) 3 times within 2.5 s | He retches: every lump comes out, all food jumps up. 12 bars cooldown |
| S03 | 1 | It's for him | First time the streak reaches 8 in a run | Phone rings. He talks with his mouth full for 3 bars: front teeth snap on syllables, food shakes |
| S04 | 2 | Hiccups | Swallow 3 things within 1.5 s (drops and crumbs count outside the rush) | Hiccups jolt food and tongue on odd beats until cured: hold the tongue still for 2 bars. Discovered when cured |
| S05 | 2 | Tooth fairy | Flick one of his own teeth out of the lips | In the next calm valley a fairy visits and puts it back in gold. Once per run (more runs away with the score) |
| S06 | 2 | The orchard | Swallow a stone | Next run a cherry tree grows from the throat, a little more each run (3 stages). Its cherries can be licked for points; stage 3 fruit is golden |
| S07 | 2 | Check-up | Lose 4 teeth in one run | A dentist's mirror comes in at the lips. Lick it: all teeth back, and a bill for 25% of the score. Once per run |
| S08 | 2 | Good boy | Flick 4 pieces of good food out in one run | A dog's nose arrives at the lips and eats what you flick out. After 3 treats it stays, and catches the next lump per course before it lodges |
| S09 | 2 | Return to sender | Flick a cherry bomb out with 1.5 beats or less on the fuse | It goes off in his face. Soot, no eyebrows, 500 x multiplier |
| S10 | 3 | Her Majesty | Get 3 wasps chewed in one run | The queen comes. Three bites on teeth. Royal jelly: fully healed, big pay |
| S11 | 1 | Boring | 3 bars in a row with nothing chewed, during a course | He yawns: two bars without a slam, everything loose drifts to the lips |
| S12 | 2 | Hello? | Do not move for the first 8 s of a run | He prods you with a spoon. You get a random habit as an apology |
| S13 | 3 | Mambo | In a calm valley, swing left and right 8 times in time with the beat, low in the mouth, without taking a mint | Lights, x3 crumbs in the next rush, one tip |
| S14 | 3 | Wisdom | From course 4 a wisdom tooth comes through at the back. Bring it 3 pieces of food | It gives a habit and a hint about something undiscovered |
| S15 | 2 | It is written | Crush a fortune cookie (pudding / coffee) | One of six fortunes, and it comes true within two bars |
| S16 | 3 | Pearl | An oyster sometimes holds a pearl. Push it into the gap of a missing tooth | Pearl tooth, pays x5 |
| S17 | 2 | Can you touch your nose | Tongue out, all the way up to the nose, 3 separate touches (bell absent) | SNEEZE. Mouth and throat empty |
| S18 | 3 | Midnight snack | Play between 00:00 and 04:59 | First course is cold pizza by fridge light. Discovered after 5 slices |
| S19 | 3 | Seasonal | Crush the item of the month (Feb heart, Apr chocolate egg, Oct eyeball, Dec sprout, other months ice cube with a fly in it) | Pays x10, brings a small seasonal joke |
| S20 | 3 | Alphabet soup | After 5 runs a course can be soup. Letters land on neighbouring teeth and spell a word left to right when the jaw shuts | The word happens |
| S21 | 4 | The wanderer | Rare calm valley: a tiny traveller with a backpack walks across. Leave it alone and take no mint | It leaves a flower. Food falls slowly for a course. (He is from the game that used to live here) |
| S22 | 2 | Hamster | Push food into gaps left by lost teeth: it is stored in the cheek, up to 6. Discovered at 4 | The next burp eats it all at x3 |
| S23 | 3 | Full house | 8 loaded teeth in one slam | The teeth play a chord. 1000 x multiplier |
| S24 | 3 | Pet | Share the mouth with one wasp for 10 bars without a sting, a bite or a flick | It becomes a bee. Drops honeycomb every course |
| S25 | 4 | The other one | Calm valley, MINT active, hold the tongue out of the lips for 2 beats | Another tongue. Healed, two tips. With GARLIC active: a slap |
| S26 | 3 | Nerves of meat | 5 close shaves within 8 bars | Two bars of slow motion, x3 |
| S27 | 4 | One last mint | Survive to the calm valley after course 9: a wafer-thin mint is offered | Lick it: he bursts. The ending. Score doubled |
| S28 | 4 | Gums | Lose every tooth | He carries on with gums: no more biting pain, x3, food needs one more chew |
| S29 | 4 | Nemesis | The same food has choked him 3 times in total | It comes back enormous. Eight bites, 2000 x multiplier |
| S30 | 4 | Supertaster | 8 different flavours in one run | Every active flavour stays until the end of the run |
| S31 | 1 | Perfect service | Ring the bell within 0.12 s of a slam | One extra tip |
| S32 | 2 | Jackpot | Three cherries on neighbouring teeth when the jaw shuts | JACKPOT: 40 golden-lit crumbs pour in |
| S33 | 2 | What. | Pause 5 times within 20 s | He looks straight at you |
| S34 | 2 | Asleep | Leave the title screen alone for 30 s | He falls asleep and snores; the first press wakes him with a snort |
| S35 | 2 | Spotless | Touch every living tooth (at least 2) with the tip within 6 s. Once per course | Stuck teeth freed; crushes pay double for 3 bars |
| S36 | 3 | Party trick | Carry a cherry and waggle the tongue left-right: 9 reversals within 2.5 s. Once per run | He ties the stem in a knot |
| S37 | 3 | Compliments | Ring the bell while carrying a hazard. Once per run | The waiter apologises: every hazard removed, comped, one heal |
| S38 | 4 | Keepy-uppy | Flick one piece of food and catch it again, 5 times running (seating it resets). Once per run | Halo on the food, big pay |
| S39 | 2 | Gargle | Turn (below): lick the duck | Quack and pay |
| S40 | 3 | Hands off | Turn: slap the fork 3 times | It leaves |
| S41 | 3 | The high note | Turn: have 3 teeth loaded (all of them if fewer) when the final chord slams | Bravo |
| S42 | 4 | One small bite | Turn: crush 3 things while floating | Pay |

### Turns (S39 to S42)

Each is rolled at run start, 12% each, for course 3 or 4; one at a time, never over the bell, ends on burp. S39: up to 8 s, loose food circles the mouth, a duck with it. S40: 8 s, a fork takes food unless slapped. S41: jaw holds for 8 beats, then one full slam. S42: 8 s, almost no gravity.

## Recipes (two flavours active together, order does not matter, fires once per pairing up)

| ID | Pair | Name | What happens |
|---|---|---|---|
| R01 | fizz + mint | Geyser | Foam eruption: throat cleared, loose food blasted out, 24 crumbs rain back |
| R02 | hot + cold | Thermal shock | Everything sitting on a tooth shatters at once at x3 |
| R03 | hot + numb | Mala | Fire breath: a flick now spits a flame that cooks food in its path down to one bite, for 8 bars |
| R04 | sour + sweet | Sweet and sour | The ring breathes in and out with the bar; everything pays x2 |
| R05 | booze + bitter | Wide awake | Food moves at half speed, the jaw does not |
| R06 | funk + booze | Cheese dream | Sheep jump across the mouth, one per beat for 3 bars. Lick them to count them |
| R07 | gum + fizz | Big bubble | A bubble swells from your tip for 2 bars, lifting food, then pops everything loose onto free teeth |
| R08 | garlic + mint | Presentable | The two cancel out. Healed fully |
| R09 | metal + cold | Lamp post | You freeze to any tooth you touch until you flick. Everything pays x3 |
| R10 | metal + hot | Fuse box | Every slam arcs across all loaded teeth, neighbours or not |
| R11 | sweet + bitter | Balanced | Both flavours last until the next burp |
| R12 | sour + fizz | Sherbet storm | Two bars of crumbs, sideways |
| R13 | garlic + hot | 3 a.m. | A kebab: ten bites, enormous, pays enormously |
| R14 | funk + garlic | Social distance | Everything that hurts leaves by the nearest exit |

## Pairings (eaten in the same slam)

| ID | Foods | Name |
|---|---|---|
| P01 | sausage + egg + tomato | Full English |
| P02 | prawn + steak | Surf and turf |
| P03 | sausage + potato | Bangers and mash |
| P04 | cherry + cake | Black Forest |
| P05 | cheese + biscuit | After dinner |
| P06 | steak + carrot + broccoli | Meat and two veg |
| P07 | milk + biscuit | Bedtime |
| P08 | cheese + toast | Ploughman's |

A pairing pays its slam x3 and stamps the name.

## Mouths and how they open

See `HOSTS` in `src/sim/rules.ts` and `UNLOCKS` in `src/save/progress.ts`. Quirks live in `src/sim/content/hosts.ts`:
Nan's dentures jump out on a hurt and rattle for a bar; Craig regrows lost teeth after two bars; The Count burns on garlic and his canines pay x4;
Gerald only ever chews in a roll; every one of The Dentist's teeth is gold; Margaret pecks twice per bar; Snail's teeth ripple all the time.
