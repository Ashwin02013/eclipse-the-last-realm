# Road to version 2.0

Version 2.0 is being built in stages on top of 1.3.0 (git tag `v1.3.0`). A phase is marked done only when it is in the game and tested.

| Phase | State | What is in 1.4.0 | What is left |
|---|---|---|---|
| 1. Visual overhaul | Mostly done | 11 ground materials, 7 edges and 13 kinds of ground cover shared out over all areas. A landmark on the horizon for nearly every place. New blurred foregrounds. Light along the edges of every backdrop. The hero redrawn. Outlines and shading on every figure, weapon and prop. | Redrawn shapes for the twenty later keepers. More varied townsfolk. |
| 2. Combat overhaul | Partly done | A rule of its own for each of the six weapons. Finishing blows. Foes shake under a blow. Blade trails. | Unique attacks for each of the twenty keepers in Chapters 2 to 5, which still share 24 moves. |
| 3. World redesign | Started in 1.3.0 | Fifty rooms, puzzles, champions and secrets. | Different plans for different chapters. A mechanic of its own for each area. Shortcuts. |
| 4. RPG progression | Not started | | Equipment sets, build variety, a deeper New Game Plus. |
| 5. Townsfolk and story | Not started | | Schedules, dialogue that moves on, reactions to events, short scenes. |
| 6. Audio | Not started | | Footsteps by ground, foe voices, a sound for each weapon, layered music. |
| 7. Interface | Not started | | Menu, HUD, inventory, skill tree, map and settings. |
| 8. Performance | Measured each stage | Rooms load faster than in 1.3.0 although they hold more (`node tools/speed.mjs`). | Measuring on real phones. |
| 9. Regression tests | Every stage | See `DEVELOPMENT_STATUS.md`. | |

All art is original and is drawn by the game's own code when it starts. There are no image files, so the whole game stays about 3.4 MB.

## Weapons in 1.4.0
- Ashbrand: block a blow, then strike at once for a riposte.
- Oathcleaver: small blows cannot stop a swing, and hurt a third less during it. A charged blow splits the ground.
- Willowsong: let go just as it glows for a perfect shot. Up and down aim.
- Steeplethorn: the last part of its reach always cuts deep.
- Wick and Tallow: every hit makes the next one faster.
- Sexton's Crook: every third cast brings three wisps.
- Finishing blows: a foe that has been parried or stunned glows gold. Strike it with any blade. Nothing can hurt the player during the blow. Works on keepers, but not twice in seven seconds.
