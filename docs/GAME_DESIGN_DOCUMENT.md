# Game design

**Premise.** The sun went dark at noon. Five corrupted seals, a First Flame nobody can explain, and a warrior who woke with a piece of it in their chest.

**Pillars.** Movement that answers at once. Fights about reading, not mashing. Every ability opens a place as well as a fight. The world says more than the characters do.

## Chapter 1 slice
Glade (wake, take the ember, light a brazier) > Rootway Crossing (hub, Wren, first shrine) > Hollow Burrow (double jump, first fire) > Canopy Heights (second fire) > the Stag's Clearing (boss, wall climb) > back to the Glade's cliff > the Moonwell (secret).

## Fallen Village
Lantern Row > Candle Square (hub, Orla, Tam, shrine) > the Undercroft (down the well) and Crooked Roofs (up the chapel wall) > Chapel of the Unrung Bell. Three street lanterns open the chapel. **Shades cannot be cut in the dark**: light a lamp, burn them, or parry. After the boss, windows light and villagers return.

## Ancient Caves
The Throat > Crystal Gallery (hub, Perrin) > the Nest > the Maw. Strike two crystals to open the way. Bounce caps throw you upward, blight burns without the Ember Ward.

## Forgotten Ruins
Court of Echoes (timed doors) > Sunken Atrium (hub, Ilse) > the Archive and the Cistern > the Sanctum. Break two seals. Bars need Shadowstep, so one chest is for coming back.

## Shadow Gate
Dim Causeway (blinking bridges) > the Threshold (hub, a hidden character) > the Leaning Spire > the Shadow Gate. Unmake two sigils. The Warden reveals who the player was.

## Combat rules
| Tool | Purpose |
|---|---|
| Light chain | Safe damage, restores energy |
| Hold attack | Slow, breaks guards |
| Down + attack in air | Bounces, ignores shields, refreshes double jump and dash |
| Block | Costs energy, only covers the front |
| Parry | Block raised just before the hit. Opens a critical window |
| Roll / dash | Passes through blows |
| Flame | Costs energy, burns, lights braziers |

Poise decides stagger. Foes regain it over time. Only a parry, or a giant's broken poise, gives critical hits.

## Enemies
- **Thornling**: coils, leaps, backs off. Teaches the tell.
- **Hollow Soldier**: guards after being struck, counters the second hit into its shield, searches when it loses you.
- **Gloomwing**: keeps distance, spits (can be parried back), dives, dodges shots.
- **Bramble Brute**: armoured until poise breaks. Its slam cannot be parried.

## The Hollow Stag
Bait the charge into the wall to stun it. Phase 2 adds roots and a leap. Phase 3 adds spectral echoes and falling shards.

- **Lantern Shade**: untouchable outside lamplight, steps behind you.
- **Hollow Archer**: shows its aim as a line, hops away, arrows can be parried back.
- **Mourner**: fans of tears, heals others, vanishes when you get close.

## The Fallen Guardian
His shield stops everything from the front. Get behind him (he turns slowly), break the guard, parry the bash, or ring a chapel bell while he is near. Phase 2 adds a thrown shield and falling shards. Phase 3 adds fire along the floor. Reward: ground slam, which breaks cracked ground.

## Later keepers
- **Cave Devourer**: erupts, leaps between holes, and drags you in. Flame down its throat stuns it. Reward: Ember Ward.
- **Ruin Sentinel**: break both hands and the head falls within reach. Reward: Shadowstep.
- **Shadow Warden**: fights with your own moves and calls reflections. Parry it. Reward: celestial form.

## Difficulty
| | Damage taken | Enemy health | Parry window | Draughts | Extra |
|---|---|---|---|---|---|
| Story | 0.5x | 0.8x | 0.26 s | 4 | One revival per shrine |
| Normal | 1x | 1x | 0.18 s | 3 | |
| Hard | 1.5x | 1.3x | 0.13 s | 2 | Bolder foes, death costs half your glints |

## Chapters 2 to 5
Each environment has four rooms: the way in (first mark), the heart (shrine, sealed gate), a side wing (second mark, chest) and the keeper's arena. All text, palettes, music seeds, physics and boss move lists live in `src/data/realm.ts`.

| Chapter | Environments | Element | Physics |
|---|---|---|---|
| 2 The Burning Kingdom | Ashen Valley, Lava Caverns, Dragon's Nest, Obsidian Fortress, Fire Throne | burning | lava, vents, crumbling ledges, wind, falling stones, rising melt, hot air, paired grilles, fires and gongs |
| 3 The Frozen Silence | Frozen Lake, Icebound Forest, Lost Cathedral, Frost Citadel, Eternal Glacier | chill | ice, icicles, headwind |
| 4 The Fallen Empire | Dead City, Blood Marsh, Sunken Kingdom, Black Tower, Emperor's Domain | poison | bog, light water, blinking bridges |
| 5 The Final Eclipse | Voidlands, Shattered Sky, Forgotten Dimension, Eclipse Sanctuary, The Last Realm | void | low gravity, portals, gusts |

- Keeper weaknesses: driven into walls, four Flame hits, bells, blows from behind, or steady heavy hits. A parry always opens one.
- Late abilities: Cinderwalk (Fire King), Stillness (Glacier Heart), Glide (Hollow Emperor).
- Crafting: four materials, one per chapter. Smiths temper weapons to six and make eight pieces of equipment.
- Endings: take the light back, let it go out, or share it. Sharing needs all four witnesses.
- Trial of Keepers: 25 keepers on one life with fixed equipment. Separate from saves; keeps a best result per difficulty.
- New Game Plus keeps level, skills, abilities and equipment. Foes hit harder and take longer to fall each time.
- Extra rules: Glass Sun, Fury, Narrow Guard, Dry Road, One Candle.
