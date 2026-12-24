# Progression audit

Made on version 1.2.1, before any change to levels. Lengths are measured with `tools/measure.ts`, which runs the real player movement through every room.

## How the game is put together
The code has no "level" and no "section". It has:

`Chapter -> Area (called environment or region in code) -> Room -> Exit`

- 5 chapters. A chapter is a number and a name (`CHAPTER_NAMES` in `src/data/realm.ts`).
- 25 areas. Chapter 1 has five, made by hand. Chapters 2 to 5 have five each, listed in `ENVS`.
- 104 rooms. One room is loaded at a time. A room is one JSON map in `src/worlds`.
- Exits are zones at the edge of a room. Touching one calls `leave()`, which fades out and starts the next room.

An area ends when its keeper (boss) falls: `victory()` sets `boss_<id>` and opens the arena's far gate. A chapter ends with its fifth area. Before this update nothing on screen said that an area was finished; only the start of Chapters 2 to 5 showed a card.

## The purple tree door
It is `gate_glade`, in the first room, The Waking Glade.

1. `Brazier.takeHit` accepts only Flame. It sets the flag `brazier_glade` and sends `brazier:lit`.
2. `GameplayScene.onBrazier` finds the gate named by the brazier's `opens`, sets the flag `gate_glade`, points the camera at it and calls `gate.open()`.
3. The gate removes its solid tiles. Nothing else happens: no level, checkpoint or chapter change.
4. Eleven tiles further on is the exit `east`, which leads to Rootway Crossing, room 2 of 6 in the same area. Entering any room saves the game. The first checkpoint is the shrine there.

So the door joins two rooms of Whispering Woods, the first area of Chapter One. It is roughly one sixth of the way through area 1 of 25.

## Road through each area
- Whispering Woods: Waking Glade (door) -> Rootway Crossing -> Hollow Burrow and Canopy Heights (two fire bowls) -> Stag's Clearing. Secret: Moonwell.
- Fallen Village: Lantern Row -> Candle Square -> Undercroft and Crooked Roofs (three lanterns) -> Chapel.
- Ancient Caves: Throat -> Crystal Gallery -> Nest (two crystals) -> Maw.
- Forgotten Ruins: Court of Echoes -> Sunken Atrium -> Archive and Cistern (two seals) -> Sanctum.
- Shadow Gate: Dim Causeway -> Threshold -> Leaning Spire (two sigils) -> Shadow Gate.
- Chapters 2 to 5, each area: way in (mark 1) -> heart (shrine, gate) -> side wing (mark 2) -> arena.

## Measured length
"Fastest road" is a perfect run along everything the story requires, with no fights, reading or exploring. It is a floor, not a play time.

| area | rooms | tiles wide | fastest road, s | foes | chests, urns, motes | things to work | shrines |
|---|---|---|---|---|---|---|---|
| Whispering Woods | 6 | 414 | 68 | 23 | 14 | 4 | 2 |
| Fallen Village | 5 | 368 | 52 | 18 | 9 | 5 | 2 |
| Ancient Caves | 4 | 266 | 36 | 16 | 7 | 2 | 1 |
| Forgotten Ruins | 5 | 362 | 52 | 17 | 5 | 5 | 1 |
| Shadow Gate | 4 | 270 | 34 | 13 | 4 | 2 | 1 |
| Ashen Valley | 4 | 278 | 41 | 11 | 2 | 2 | 1 |
| Lava Caverns | 4 | 294 | 36 | 10 | 2 | 2 | 1 |
| Dragon's Nest | 4 | 266 | 37 | 11 | 3 | 2 | 1 |
| Obsidian Fortress | 4 | 264 | 38 | 14 | 2 | 2 | 1 |
| Fire Throne | 4 | 283 | 39 | 10 | 1 | 2 | 1 |
| Frozen Lake | 4 | 292 | 36 | 9 | 2 | 2 | 1 |
| Icebound Forest | 4 | 278 | 44 | 11 | 1 | 2 | 1 |
| Lost Cathedral | 4 | 266 | 38 | 14 | 3 | 2 | 1 |
| Frost Citadel | 4 | 258 | 34 | 11 | 1 | 2 | 1 |
| Eternal Glacier | 4 | 290 | 35 | 8 | 1 | 2 | 1 |
| Dead City | 4 | 267 | 39 | 14 | 3 | 2 | 1 |
| Blood Marsh | 4 | 315 | 39 | 9 | 2 | 2 | 1 |
| Sunken Kingdom | 4 | 300 | 39 | 8 | 1 | 2 | 1 |
| Black Tower | 4 | 265 | 35 | 9 | 1 | 2 | 1 |
| Emperor's Domain | 4 | 264 | 37 | 17 | 2 | 2 | 1 |
| Voidlands | 4 | 305 | 45 | 10 | 1 | 2 | 1 |
| Shattered Sky | 4 | 296 | 37 | 7 | 1 | 2 | 1 |
| Forgotten Dimension | 4 | 284 | 33 | 8 | 1 | 2 | 1 |
| Eclipse Sanctuary | 4 | 274 | 40 | 9 | 2 | 2 | 1 |
| The Last Realm | 4 | 313 | 43 | 10 | 1 | 2 | 1 |

Whole game: 1006 seconds, about 17 minutes.

## What is wrong
1. **Every area is short.** The required road is 33 to 68 seconds at best.
2. **Nothing holds you.** Not one ordinary foe has to be fought. Every room outside the arenas can be run through.
3. **Chapters 2 to 5 share one plan**, and each asks for the same thing: touch two marks, open one gate.
4. **Few kinds of puzzle.** One timed door in the whole game, no keys, no order puzzles, no moving platforms, no traps on a timer, no ordinary mini-boss that must be beaten.
5. **The keeper follows straight after the shrine room**, with nothing that builds up to it.
6. **No sense of place.** The player is never told which area this is, how many rooms it has, or that it is finished.

## Must be kept
All rooms, foes, keepers, abilities, items, quests, endings, New Game Plus, Trial, map, hints, touch layout and saves. Object ids in existing rooms are save data and must not change.

# After the expansion (1.3.0)

Measured again with the same tool.

| area | rooms | fastest road, s | foes placed | chests, urns, motes | things to work |
|---|---|---|---|---|---|
| Whispering Woods | 6 -> 8 | 68 -> 102 | 23 -> 37 | 14 -> 18 | 4 -> 7 |
| Fallen Village | 5 -> 7 | 52 -> 92 | 18 -> 30 | 9 -> 13 | 5 -> 13 |
| Ancient Caves | 4 -> 6 | 36 -> 73 | 16 -> 30 | 7 -> 11 | 2 -> 7 |
| Forgotten Ruins | 5 -> 7 | 52 -> 94 | 17 -> 29 | 5 -> 8 | 5 -> 10 |
| Shadow Gate | 4 -> 6 | 34 -> 71 | 13 -> 24 | 4 -> 7 | 2 -> 9 |
| Ashen Valley | 4 -> 6 | 41 -> 76 | 11 -> 23 | 2 -> 6 | 2 -> 6 |
| Lava Caverns | 4 -> 6 | 36 -> 72 | 10 -> 21 | 2 -> 5 | 2 -> 10 |
| Dragon's Nest | 4 -> 6 | 37 -> 71 | 11 -> 21 | 3 -> 7 | 2 -> 6 |
| Obsidian Fortress | 4 -> 6 | 38 -> 78 | 14 -> 24 | 2 -> 6 | 2 -> 6 |
| Fire Throne | 4 -> 6 | 39 -> 73 | 10 -> 19 | 1 -> 4 | 2 -> 11 |
| Frozen Lake | 4 -> 6 | 36 -> 73 | 9 -> 20 | 2 -> 5 | 2 -> 6 |
| Icebound Forest | 4 -> 6 | 44 -> 84 | 11 -> 22 | 1 -> 4 | 2 -> 5 |
| Lost Cathedral | 4 -> 6 | 38 -> 80 | 14 -> 24 | 3 -> 6 | 2 -> 10 |
| Frost Citadel | 4 -> 6 | 34 -> 69 | 11 -> 22 | 1 -> 4 | 2 -> 6 |
| Eternal Glacier | 4 -> 6 | 35 -> 71 | 8 -> 18 | 1 -> 4 | 2 -> 6 |
| Dead City | 4 -> 6 | 39 -> 79 | 14 -> 25 | 3 -> 7 | 2 -> 6 |
| Blood Marsh | 4 -> 6 | 39 -> 76 | 9 -> 18 | 2 -> 5 | 2 -> 6 |
| Sunken Kingdom | 4 -> 6 | 39 -> 79 | 8 -> 16 | 1 -> 4 | 2 -> 10 |
| Black Tower | 4 -> 6 | 35 -> 68 | 9 -> 17 | 1 -> 4 | 2 -> 8 |
| Emperor's Domain | 4 -> 6 | 37 -> 77 | 17 -> 26 | 2 -> 6 | 2 -> 10 |
| Voidlands | 4 -> 6 | 45 -> 84 | 10 -> 20 | 1 -> 5 | 2 -> 5 |
| Shattered Sky | 4 -> 6 | 37 -> 71 | 7 -> 15 | 1 -> 4 | 2 -> 7 |
| Forgotten Dimension | 4 -> 6 | 33 -> 70 | 8 -> 17 | 1 -> 4 | 2 -> 8 |
| Eclipse Sanctuary | 4 -> 6 | 40 -> 76 | 9 -> 18 | 2 -> 5 | 2 -> 11 |
| The Last Realm | 4 -> 6 | 43 -> 89 | 10 -> 20 | 1 -> 4 | 2 -> 6 |

Whole game: 1006 -> 1948 seconds of perfect running, 104 -> 154 rooms, 297 -> 556 placed foes. The 25 rings add foes that must be fought, which this number leaves out: a scripted player needed 10 to 35 seconds for each. The target of 20 to 30 minutes an area has not been confirmed. Only a person playing can do that, and the game now counts the time spent in each area and shows it when the area ends.

## What was added
Two rooms in every area: one on the way in with something to work out, and one before the keeper held by a champion, with a shrine at its end.
- Doors opened by levers, fire bowls, keys, four bells in an order carved elsewhere in the room, or a bell and a run against time.
- Moving platforms, spears on a beat, swinging blades.
- 25 rings that shut behind the player and send waves, ending in a named champion that calls for help at half health.
- Secret rooms behind cracked walls and floors, with materials or a small permanent gain.
- 49 new story stones.
- Area number on every banner, a page when an area or chapter is finished, and counts on the map.
