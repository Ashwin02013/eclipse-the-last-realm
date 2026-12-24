# Development status

Version 1.5.2, 24 December 2026. Complete from the first room to all three endings, and tested by scripts.

## Built
- 25 environments, 154 rooms, one continuous road from Whispering Woods to The Last Realm.
- 25 bosses with three phases each. The twenty in Chapters 2 to 5 share one engine: five body types, 24 moves and five weaknesses, combined differently for each boss.
- 13 enemy kinds, and six elemental variants that change damage, colour, death effect and behaviour.
- 12 abilities, six weapons, seven equipment slots, 61 items, four skill paths.
- Burning, chill and poison on the player. Lava, ice, wind, low gravity, vents, icicles, crumbling ledges, portals.
- 60 quests, 28 townsfolk, 52 shrines with travel.
- Crafting, Trial of Keepers, New Game Plus, five optional rules, three endings.
- Composed music for every environment and every keeper. Saves from 0.1.0 onward should still load.

## Not built
- Townsfolk schedules. They stay in one place.
- Chapters 2 to 5 share a six-room plan per environment. Layout, hazards, foes and scenery differ, but they are less individual than Chapter 1.

## New in 1.5.2
- Red arrows turn you round when you walk away from the next goal, seven blocks or more, and go when you turn back. They follow the real road through a room (`src/systems/hints/Steps.ts`), not a straight line. Settings has a switch for them. They rest during boss fights, closed rings and the Trial.
- `npm run trail` replays 617 real routes to prove they stay quiet on the right road. `tools/arrows.mjs` plays them.

## New in 1.5.1
- The map always marks the next goal. Before, the green diamond vanished when you had been in the right room but not yet near the thing itself. `tools/next.mjs` checks all 78 steps of the story.
- "Next" says in words what to do: under the health bar on entering a room, on the map with directions, and on the pause screen.
- The Bramble Brute has a second half: it rages, leaps, throws brambles, bursts thorns at anyone behind it or swinging without pause, and cannot be kept off balance.
- Difficulty can be changed during a game, from Settings on the pause screen.

## New in 1.5.0: medicine and adrenaline
- Every number is in `src/data/survival.ts`: healing, the 75 threshold, the bonus and how it drains, times, limits, drop chances, which foes are strong.
- `src/systems/combat/Health.ts` is the only place that works out the player's health. Normal health is `hp`; what adrenaline lends is `bonus`, and it takes blows first.
- At 100 maximum health the figures are exactly 20, 75, 100 and 150. With more health (levels, vessels, armour) they grow by the same share. Set `scale: false` for the fixed figures.
- Kills pay once: any creature may give medicine, strong ones may give adrenaline, champions and keepers always do.
- An item is spent only when it takes hold. A blow or a dodge breaks the treatment off and the item stays in the bag.
- `src/ui/CloseUp.ts` draws the first-person window. `tools/remedies.mjs` plays every rule with real key presses.

## New in 1.4.1
- Every skill has a short film beside it on the skills screen, played without the skill and then with it. `tools/film.mjs` records them in the real game into `public/skills`; run it again when the art or the fighting changes.
- The climb on the right of Rootway Crossing has wider ledges and one new low step.

## New in 1.4.0
- First stage of version 2.0: new world art, redrawn figures and a combat overhaul. See `docs/V2_ROADMAP.md`.

## New in 1.3.0
- Fifty new rooms, two in every area, with puzzles, traps, secrets and 25 champions. See `docs/PROGRESSION_AUDIT.md`.
- The game says which area this is, how much of it has been found, and when it is finished.
- Old saves load. New rooms behind the player open by themselves.

## New in 1.2.1
- Hollow Soldiers fight harder: a shield that stays up, quick counters, fewer free hits (`node tools/duel.mjs`).

## New in 1.2.0
- Hint button. It lights up when a player keeps trying something that cannot work: sealed ways, cracked walls and floors, bars, spikes, poisoned air, unlit bowls, shades, shields, walls too high to climb, two defeats by the same keeper, or a long time without progress. It explains what to do, says where, and shows the place. G on a keyboard, right stick click on a gamepad.

## New in 1.1.0
- Arrange Controls: move and resize every button, the joystick, health, hints, messages and boss health on a phone. Fixed or floating joystick. Kept in settings.
- The second leap is available from the start. The Second Breath orb now makes it higher.
- The screen stays on while the game is open (1.1.1).
- Down button on phones: steps off bridges, falls faster, plunges with Attack.

## Tested by script
- All 104 rooms open without errors (`node tools/smoke.mjs`).
- 203 routes through Chapters 2 to 5 and every Chapter 1 route can be completed (`npm run reach`).
- All 25 keepers can be fought, beaten and lead on to the next area (`node tools/campaign.mjs`, `node tools/bosses.mjs`).
- Endings, New Game Plus, Trial, crafting, favours, afflictions, new abilities, saves and older saves (`node tools/systems.mjs`).
- Touch controls on two emulated phones and a tablet (`node tools/touch.mjs`).
- Every new room can be finished and no door can be skipped (`npm run wings`). Every mechanism worked in the running game (`node tools/works.mjs`). Champions fought by a scripted player (`node tools/rings.mjs`). The opening, area endings and old saves (`node tools/progress.mjs`).
- Every weapon's rule and finishing blows (`node tools/combat.mjs`). Loading and running speed (`node tools/speed.mjs`).
- Hints at every barrier in the game, early and late (`node tools/hints.mjs`).
- Arranging the controls (`node tools/layout.mjs`).
- The desktop window, including saves after a restart, run on Linux.

## Not tested
- A person playing it. Difficulty is tuned against a scripted player only.
- An Android phone, Mac or Windows PC. Frame rate on real hardware. A physical gamepad. Firefox and Safari.
- The GitHub builds for Android, Windows and Mac have not been run yet. The iPhone build works and the app opens on a real iPhone.
