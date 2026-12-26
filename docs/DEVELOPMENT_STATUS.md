# Development status

Version 1.7.1, 26 December 2026. Complete from the first room to all three endings, and tested by scripts.

## Built
- 25 environments, 154 rooms, one continuous road from Whispering Woods to The Last Realm.
- 25 bosses with three phases each. The twenty in Chapters 2 to 5 share one engine (five body types, 24 moves, five weaknesses), and each has one signature move that no other boss has.
- 13 enemy kinds, and six elemental variants that change damage, colour, death effect and behaviour.
- 12 abilities, six weapons, seven equipment slots, 61 items, four skill paths.
- Burning, chill and poison on the player. Lava, ice, wind, low gravity, vents, icicles, crumbling ledges, portals.
- 60 quests, 28 townsfolk, 52 shrines with travel.
- Crafting, Trial of Keepers, New Game Plus, five optional rules, three endings.
- Composed music for every environment and every keeper. Saves from 0.1.0 onward should still load.

## Not built
- Townsfolk schedules. They stay in one place.
- Chapters 2 to 5 share a six-room plan per environment. Layout, hazards, foes and scenery differ, but they are less individual than Chapter 1.

## New in 1.7.1
- Every keeper moves. Crowd one for too long and it throws you off and crosses the arena, each body type in its own way.
- One stagger can only take so much health before the keeper shakes it off, and it stands firm for nine seconds after. No keeper can be staggered over and over.
- The Hollow Stag stalks, gallops in bounds, leaps over you when cornered and kicks at anyone underneath. The kick is lit first and breaks through greatsword armour. Blows from directly beneath do half damage. If the kick misses, it is open for longer.
- The Fallen Guardian strikes the ground at its own feet and leaps clear. The Shadow Warden circles, and blinks away when crowded. The Ruin Sentinel's head sways.
- Health changed to match: Stag 1450 to 1500, Guardian 2700 to 2450, Sentinel 3400 to 2900, Warden 3700 to 3200.
- New tests: `tools/masher.mjs` stands under each keeper and only attacks; it must lose. `tools/stag.mjs` plays the Stag as a slow newcomer.

## New in 1.7.0
- **The Burning Kingdom is redrawn.** The way in, the heart and the side wing of all five areas in Chapter 2 have new layouts (`tools/chapter2.mjs`), 15 rooms in all. The puzzle rooms, champions and keepers are as they were. Glyphs, chests, gates and shrines kept their names, so saves carry over. A save that stood where there is rock now wakes at the shrine or the way in.
- **Each area has a machine of its own** (`src/entities/props/Kingdom.ts`):
  - Ashen Valley: stones that fall in waves. The ground lights first, and any roof is a shelter.
  - Lava Caverns: melt that rises and sinks. A dashed line shows how high it will come.
  - Dragon's Nest: columns of hot air that carry you up and hold you there.
  - Obsidian Fortress: red and blue grilles. A lever opens one colour and shuts the other.
  - Fire Throne: walls of fire that go out for six breaths when a gong is struck.
- The hint button explains the grilles, the fire and the melt, and points at the nearest lever or gong. The red arrows know about rising air.
- Six new hidden urns, two of them behind cracked walls.
- `npm run kingdom` proves with the hero's own physics that everything is reachable by quick taps, that nobody can be shut in, that there is time to climb out of the melt, and that one gong is enough for each fire. `tools/kingdom.mjs` tries every machine in the real game.

## New in 1.6.2
- **The Cave Devourer is fairer.** Its bite used to follow its eruption with no warning, and in the third phase an eruption gave a quarter of a second. Now the place it will strike is fixed and lit for at least 0.56 seconds, in every phase. Its blows take 15 to 25% less, its pull is weaker, its health is 2650 instead of 3000, and falling stones are no longer followed at once by an eruption.
- The hint after two losses explains the lit ground, and says so when unspent glints could make your weapon stronger.
- `tools/devourer.mjs` plays the fight with a reaction time of 0.3 seconds, at level 9 with a plain sword.

## New in 1.6.1
- **The way out of the Burrow.** On a phone people tap jump, and two quick taps rise a little over four blocks. The only ledge out of the bottom cave was five blocks up. There are now steps of two and three blocks. The pit under Candle Square had the same flaw and has a ledge too.
- **The second leap always goes its full height**, however short the tap. Its greatest height is unchanged.
- **A hint for jumping under a ledge.** Five leaps in the same place without getting higher now offers advice about leaping twice, and the camera shows the ledge.
- `npm run taps` checks every room using quick taps only. `tools/leap.mjs` plays the climb out of the Burrow in the real game.

## New in 1.6.0
- **Twenty signature moves**, one for each keeper of Chapters 2 to 5 (`src/entities/bosses/Signatures.ts`). Each has its own rules, its own answer, and a real opening for a player who finds it. A signature comes about nine seconds into the fight, at the start of phases two and three, and then every 16 to 24 seconds. After two losses the hint explains the answer.
- **Combat flow.** Landing blows without being hit fills three steps under the health bar: 5% more damage and a little more energy for each. A parry counts for three blows. A hit empties it. Numbers are in `FLOW`, `src/data/survival.ts`. It is not saved.
- **Weather that turns.** Outdoor areas change every four minutes of play: the woods go from clear to rain to storm, the snow from fall to blizzard, the ash from embers to ashfall. Rain now breaks on the ground. Caves, keepers' halls and the Trial keep their own weather. See `TURNS` in `Atmosphere.ts`.
- **Footsteps** for stone, wood, snow, ice, mud, ash and shallow water, and **a voice** for each of the five kinds of keeper.
- Tests: `tools/signatures.mjs` plays every signature in every phase twice, standing still and answering it. `tools/feel.mjs` checks flow, weather, footsteps and every sound. `tools/answers.mjs` holds the answers, and the boss bot now uses them.
- `docs/PLAYTEST_CHECKLIST.md` is for a person with a phone, for everything scripts cannot judge.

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
