# Road to version 2.0

Version 2.0 is being built in stages on top of 1.3.0 (git tag `v1.3.0`). A phase is marked done only when it is in the game and tested.

| Phase | State | What is in 1.4.0 | What is left |
|---|---|---|---|
| 1. Visual overhaul | Mostly done | 11 ground materials, 7 edges and 13 kinds of ground cover shared out over all areas. A landmark on the horizon for nearly every place. New blurred foregrounds. Light along the edges of every backdrop. The hero redrawn. Outlines and shading on every figure, weapon and prop. | Redrawn shapes for the twenty later keepers. More varied townsfolk. |
| 2. Combat overhaul | Mostly done | A rule of its own for each weapon, finishing blows, blade trails. In 1.6.0: combat flow, and a signature move for each of the twenty later keepers. | Named follow-ups between weapon and ability. The shared ordinary moves could still be told apart more. |
| 3. World redesign | Started in 1.3.0 | Fifty rooms, puzzles, champions and secrets. | Different plans for different chapters. A mechanic of its own for each area. Shortcuts. |
| 4. RPG progression | Not started | | Equipment sets, build variety, a deeper New Game Plus. |
| 5. Townsfolk and story | Not started | | Schedules, dialogue that moves on, reactions to events, short scenes. |
| 6. Audio | Started in 1.6.0 | Footsteps by ground, five keeper voices, sounds for the signatures, ambience that follows the weather. | Foe voices, a sound for each weapon, music in layers. |
| 7. Interface | Not started | | Menu, HUD, inventory, skill tree, map and settings. |
| 8. Performance | Measured each stage | Rooms load faster than in 1.3.0 although they hold more (`node tools/speed.mjs`). | Measuring on real phones. |
| 9. Regression tests | Every stage | See `DEVELOPMENT_STATUS.md`. | |

All art is original and is drawn by the game's own code when it starts. There are no image files, so the whole game stays about 3.4 MB.

## Audit of 25 December 2026
Read against the master development prompt. Ordered by how much a player would notice.

| Finding | Plan |
|---|---|
| Twenty of the 25 keepers drew on the same 24 moves | Stage 1, done in 1.6.0 |
| Nothing rewarded fighting well from blow to blow | Stage 1, done in 1.6.0 |
| Weather never changed inside an area; one footstep for all ground; every keeper roared alike | Stage 1, done in 1.6.0 |
| Chapters 2 to 5 use one six-room plan per area | Stage 2: change layouts and give each area a mechanic of its own, one chapter at a time. Chapter 2 done in 1.7.0 |
| Armour has no sets, weapons do not evolve, New Game Plus only raises numbers | Stage 3 |
| Townsfolk never move and say little after their quest | Stage 4 |
| Keepers' music has two parts, not layers; foes and weapons share sounds | Stage 5 |
| Entrances and defeats of later keepers are short and alike | Stage 5 |
| Menus work but look plain beside the game | Stage 6 |
| Frame rate has never been measured on a real phone | Needs a person: see the playtest checklist |

Already sound, and left alone: the fixed 120-steps-a-second simulation, saves from 0.1.0 on, few dependencies, the shared boss engine.

## The twenty signatures
| Keeper | Signature | Answer |
|---|---|---|
| The Ashen Colossus | The Wall Comes Down | When stones start to fall across the whole hall, look for the one lit gap in the row and stand in it. |
| The Molten Serpent | The River Rises | When the melt rises, get off the floor. Stone rafts surface first, and in the last phase they sink again, so keep moving. |
| Vharen, the Ancient Dragon | A Fire Over the Nest | She flies to one side and burns the whole hall. Get behind a boulder, on the side away from her. |
| The Obsidian Knight | Judgement | He strikes in an uneven rhythm. Do not watch the sword, listen: guard on the ring of the blade. Parry them all and he is yours. |
| Aldous, the Fire King | The Crown Tightens | His crown comes off and closes round you. There is one gap in the ring. Go out through it before it shuts. |
| The Drowned Leviathan | What Swims Below | It goes under and its shadow follows you. When the ice cracks, the shadow has stopped: get off that spot. |
| The Rime Matriarch | White-Out | In the white-out only her eyes show. She leaps from the side where they light up. Stand near a wall and roll through her: she will hit it. |
| The Choirmaster | A Rest in the Hymn | When the hand goes up and the hall goes dark, stand completely still. Whoever moves in the rest is struck. |
| Ysolde, the Frost Regent | The Stopped Hour | She hangs spears in the air while time stands still. Each shows its line. Find a place no line crosses before the clock starts again. |
| The Glacier Heart | The Last Warm Place | The cold takes the whole cave except one warm circle. Stay in it as it wanders. Nothing else is worth doing. |
| The Gravemonger | Unpaid Graves | Coffins come up out of the yard. Break every one before it opens, and he has to stop and bury them again. |
| The Bog Mother | Red Thread | She ties herself to you and drinks. Run: the thread snaps if you pull it far enough, and the snap hurts her. |
| Merrow, the Tide Oracle | Foresight | She shows you where the water will strike, in order, and then it does. Remember the order and be somewhere else. |
| The Black Architect | Moving Plans | His drawings come at you as walls. A low wall wants a jump. A tall one with a doorway wants your feet on the ground. |
| Cassian, the Hollow Emperor | By Decree | He gives orders. KNEEL: hold guard. RISE: be in the air. MARCH: keep running. Obey as the ring closes, or be struck. |
| The Mouth of Nothing | Less and Less | The edges of the hall stop existing. Stay near the middle of what is left, and it moves. |
| The Sky Render | Borrowed Lightning | The lightning is aimed at you, but it does not care who it hits. Stand under the storm itself and step away at the last moment. |
| The Twice-Born | Yesterday | It becomes you, a moment ago, and walks where you walked. Never cross your own path, and keep moving. |
| The Choir of Crowns | Which of Us | Five crowns, and one is speaking. Watch it as they change places, then strike that one. |
| The Turned Sun | Noon | It climbs to the top of the sky and its hands sweep round like a clock. Roll through a hand as it reaches you, never away from it. |

## Weapons in 1.4.0
- Ashbrand: block a blow, then strike at once for a riposte.
- Oathcleaver: small blows cannot stop a swing, and hurt a third less during it. A charged blow splits the ground.
- Willowsong: let go just as it glows for a perfect shot. Up and down aim.
- Steeplethorn: the last part of its reach always cuts deep.
- Wick and Tallow: every hit makes the next one faster.
- Sexton's Crook: every third cast brings three wisps.
- Finishing blows: a foe that has been parried or stunned glows gold. Strike it with any blade. Nothing can hurt the player during the blow. Works on keepers, but not twice in seven seconds.
