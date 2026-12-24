# Technical architecture

Phaser 3.90 (WebGL), TypeScript, Vite, Howler. `npm install`, then `npm run dev` or `npm run build`. The build is a single `dist/index.html` that also opens by double-click.

| Folder | Holds |
|---|---|
| `src/core` | Config, difficulty rules, event bus, run state, the `World` contract entities use |
| `src/scenes` | Boot, title, gameplay |
| `src/entities` | Player (motor, view, scarf), enemies, bosses, props, jointed character rig |
| `src/systems` | Physics, combat, input, audio, saves, quests, world building |
| `src/effects` | Lighting and particles |
| `src/data` | Weapons, enemies, items, quests, story text |
| `src/worlds` | Tiled JSON maps, one folder per chapter |
| `src/ui` | HUD, menus, map |
| `tools` | Map builder, reachability check, browser test harness |

## Decisions
- **Fixed 120 Hz simulation**, separate from drawing, so feel never depends on frame rate.
- **Own tile physics** instead of Arcade Physics. `PlayerMotor` has no Phaser code, so the reachability check runs the real movement.
- **One room in memory.** Entering builds its textures, leaving destroys them.
- **Terrain is painted from the collision layer**, so a map only needs collision and objects.
- **Events drive quests.** Counts come from world flags, so finding things early still counts.
- **Saves** carry a version and checksum, and the last good save is kept as a backup.

## Adding a room
1. Make a Tiled map (48 px tiles: 1 solid, 2 one-way, 3 thorns, 4 water) with an object layer, or add it to `tools/build-maps.mjs` and run `npm run maps`.
2. Set map properties `id`, `title`, `theme`, `music`, `mapX`, `mapY`.
3. Import it in `src/systems/world/Rooms.ts`. Add cases to `tools/check-reach.ts` and run `npm run reach`.

`npm run maps` overwrites every room's JSON file, so do not hand-edit those in Tiled and then re-run it.

## Chapters 2 to 5
- `src/data/realm.ts`: environments, bosses, people, recipes and endings. Themes, music, quests, stages and map goals are derived from it.
- `tools/build-chapters.mjs`: writes the 80 room files. `tools/room.mjs` holds the shared room builder.
- `src/entities/bosses/Titan.ts`: the shared boss engine and its moves. `Figures.ts` draws the five body types.
- `src/entities/props/Realm.ts`: vent, crumbling ledge, icicle, portal, sundial.
- Enemy types in map files may be written `kind+trait`, for example `knight+frost`.

## Platforms
One build in `dist/` serves every platform.
- `public/`: icons, web app manifest and offline worker for the installable web version.
- `src/ui/Touch.ts`: thumb controls. They appear on the first touch and leave when a key, mouse or gamepad is used.
- `src/systems/world/Ground.ts`: what each place is made of. `LOOKS` gives every theme a rock, an edge and a ground cover.
- `src/systems/world/Landmarks.ts`: one shape on the horizon per place, and the light along edges.
- `src/utils/canvas.ts`: `refine()` outlines and lights every figure once, when its picture is first made.
- `Backdrop` keeps the pictures of the last place, so rooms of the same area share them.
- `src/entities/props/Works.ts`: platforms, traps, chimes, keys, rings. A platform joins `grid.movers`, and `Body` carries whoever stands on it.
- `src/systems/world/Areas.ts`: area order, progress and what a door still waits for.
- `tools/wings.mjs`, `tools/wing-data.mjs`: the larger rooms, written as lines of segments. An object with `opens` and `main` belongs to the door `<room>_door`.
- `src/systems/hints/Guide.ts`: watches for a stuck player and writes the hint. New gates need an entry in `NEEDS`.
- `src/ui/TouchLayout.ts`: the arranging screen. Positions are saved as fractions of the screen.
- `apps/mobile`: Capacitor. `prepare.mjs` creates the iPhone or Android project around `dist/`. `sideload.keystore` is a fixed key so updates install over the old app. Use a private key for Google Play.
- `apps/desktop`: Electron window for Windows and Mac.
- `.github/workflows/build-apps.yml`: builds all of them on GitHub.
- Phone apps keep a second copy of saves in the app's own storage.
