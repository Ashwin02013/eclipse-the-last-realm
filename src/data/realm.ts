import type { Line } from './story';

export type Trait = 'ember' | 'frost' | 'venom' | 'blood' | 'gild' | 'void';
export type Figure = 'human' | 'beast' | 'serpent' | 'wing' | 'mask';
export type Weak = 'wall' | 'flame' | 'bells' | 'back' | 'poise';
export interface BossSpec {
  name: string; title: string; vision: string[]; fig: Figure; scale: number; hover?: boolean; weak: Weak; effect?: 'burn' | 'chill' | 'venom';
  /** dark, mid, light, glow */
  pal: [string, string, string, string]; tint: number; style: string; weapon?: string; pace: number;
  /** Moves for phase one; two and three add to them. */
  moves: [string, string, string];
}
export interface Env {
  id: string; ch: number; name: string; quest: [name: string, text: string]; lore: { title: string; text: string[] };
  /** sky from top to horizon, then haze, soil, moss, lit moss, plant */
  sky: [string, string, string, string]; haze: string; ground: [string, string, string, string]; ambient: number; style: string; weather: string; eclipse?: [number, number, number]; cave?: boolean;
  phys?: { ice?: number; wind?: number; grav?: number }; hazard: 'lava' | 'ice' | 'bog' | 'void'; music: [root: number, mode: number, bpm: number]; item: string; boss: BossSpec;
}
const env = (id: string, ch: number, name: string, o: Omit<Env, 'id' | 'ch' | 'name'>): Env => ({ id, ch, name, ...o });

export const ENVS: Env[] = [
  env('valley', 2, 'Ashen Valley', {
    quest: ['The Road of Cinders', 'The first kingdom burned so long ago that the ash has weather. Two war-beacons still hold its gate shut.'],
    lore: { title: 'Road marker, half melted', text: ['THE KINGDOM OF CAER ASHEN WELCOMES YOU', 'The word WELCOMES has run, and pooled at the bottom of the sign.'] },
    sky: ['#120608', '#4a1a18', '#a8482a', '#ffb060'], haze: '255,150,90', ground: ['#3a2a28', '#5a3a30', '#c87848', '#e88a48'], ambient: 0xb09084, style: 'volcano', weather: 'embers', eclipse: [860, 290, 96], hazard: 'lava', music: [-7, 0, 66], item: 'cinderhelm',
    boss: { name: 'The Ashen Colossus', title: 'Who Carried the Walls', vision: ['It sets down a stone it has been holding for centuries.', 'It shows you the builders asking it to hold the wall up, just until morning.'], fig: 'human', scale: 2.9, weak: 'poise', effect: 'burn', pal: ['#1e1614', '#5a4438', '#c89878', '#ff8030'], tint: 0xff9050, style: 'giant', weapon: 'club', pace: 0.8, moves: ['stomp cut leap', 'rain line', 'fire summon'] },
  }),
  env('caverns', 2, 'Lava Caverns', {
    quest: ['Slow Fire', 'The rock moves down here, a hand’s width a day. Two pressure stones hold back the crucible door.'],
    lore: { title: 'Glassblower’s tally', text: ['One bowl for every child born that year.', 'The shelf below is empty for eleven years, and then there is one very small bowl.'] },
    sky: ['#0a0304', '#2c0c0c', '#6a1c10', '#c84818'], haze: '255,110,50', ground: ['#34201e', '#5a2a20', '#ff7a40', '#ffa040'], ambient: 0x8c6c64, style: 'cave', weather: 'embers', cave: true, hazard: 'lava', music: [-10, 1, 58], item: 'glassring',
    boss: { name: 'The Molten Serpent', title: 'The River’s Temper', vision: ['It cools, and where it cools it is beautiful.', 'It was a river once. The First Flame fell in it and it woke up furious.'], fig: 'serpent', scale: 1.15, hover: true, weak: 'bells', effect: 'burn', pal: ['#280a08', '#8a2814', '#ff8a30', '#ffe080'], tint: 0xff7030, style: 'lava', pace: 1, moves: ['fan dive fire', 'breath spiral', 'tide burst'] },
  }),
  env('roost', 2, "Dragon's Nest", {
    quest: ['Empty Shells', 'Every egg on the shelf is broken from the outside. The eyrie bridge answers to two wind-stones.'],
    lore: { title: 'Claw marks, very careful ones', text: ['Four small scratches in a row, one for each of them.', 'The fifth place has been left smooth.'] },
    sky: ['#0c0a18', '#3a2238', '#8a4a48', '#f0a868'], haze: '240,170,130', ground: ['#3c3034', '#564244', '#c0907a', '#d8a070'], ambient: 0xa89498, style: 'peaks', weather: 'embers', eclipse: [700, 250, 130], phys: { wind: 26 }, hazard: 'lava', music: [-5, 2, 74], item: 'scalemail',
    boss: { name: 'Vharen, the Ancient Dragon', title: 'Mother of No One Now', vision: ['She lays her head down beside the smooth place on the stone.', 'She shows you a king with fire in his hands, who had wanted to know if it could be hatched.'], fig: 'wing', scale: 1.1, hover: true, weak: 'flame', effect: 'burn', pal: ['#1a0c14', '#6a2830', '#d87048', '#ffb050'], tint: 0xff8040, style: 'dragon', pace: 1, moves: ['breath dive fan', 'gust fire', 'rain burst'] },
  }),
  env('fortress', 2, 'Obsidian Fortress', {
    quest: ['Standing Orders', 'The garrison was told to hold until relieved. Two command seals would relieve them.'],
    lore: { title: 'Duty roster', text: ['Every name for nine hundred nights.', 'It is the same forty names. Nobody ever called in sick.'] },
    sky: ['#06060c', '#1c1c2c', '#4c3040', '#c05838'], haze: '200,110,90', ground: ['#2a2a34', '#3c3c4a', '#8a88a0', '#d87a50'], ambient: 0x8c8894, style: 'machine', weather: 'ash', hazard: 'lava', music: [-12, 0, 80], item: 'obsidianplate',
    boss: { name: 'The Obsidian Knight', title: 'Captain of the Forty', vision: ['He takes the relief order from your hand and reads it twice.', 'He salutes. Behind him, all over the fortress, you hear armour being put down.'], fig: 'human', scale: 1.55, weak: 'back', pal: ['#0c0c14', '#34344a', '#9a9cc0', '#ff6040'], tint: 0xc0c0ff, style: 'plate', weapon: 'greatsword', pace: 1.12, moves: ['cut lunge leap', 'charge volley', 'blink cross'] },
  }),
  env('throne', 2, 'Fire Throne', {
    quest: ['The First King', 'Caer Ashen’s king asked for warmth for his people. He is still being given it. Two braziers of state guard his hall.'],
    lore: { title: 'Letter, never sent', text: ['Brothers, sisters. It was cold and there were children. You would have asked for it too.', 'You did ask for it too.'] },
    sky: ['#180406', '#5a1210', '#c8401c', '#ffd070'], haze: '255,170,80', ground: ['#3c2420', '#6a3420', '#ffa050', '#ffc060'], ambient: 0xb88c78, style: 'machine', weather: 'embers', hazard: 'lava', music: [-8, 1, 62], item: 'kingsember',
    boss: { name: 'Aldous, the Fire King', title: 'First of the Five', vision: ['The crown comes off, and he puts both hands to his head as if he had forgotten it had a shape.', 'We were afraid of the dark, he says. So we asked the kindest person we knew to be the sun.', 'We did not ask what it would cost. We asked if you would mind.'], fig: 'human', scale: 1.9, weak: 'flame', effect: 'burn', pal: ['#2a0a08', '#8a2414', '#ffb050', '#ffe890'], tint: 0xffa040, style: 'king', weapon: 'greatsword', pace: 1.05, moves: ['cut fire fan', 'leap line spiral', 'burst rain blink'] },
  }),
  env('lake', 3, 'Frozen Lake', {
    quest: ['What the Ice Kept', 'The second kingdom is under here. Two fishing bells were left ringing when the water stopped.'],
    lore: { title: 'Fisherman’s sign', text: ['THIN ICE', 'and beneath, much later: it is not thin any more.'] },
    sky: ['#04081a', '#14305a', '#4a88a8', '#d0f0f0'], haze: '190,230,240', ground: ['#34465a', '#7a9cb4', '#e8fbff', '#a0d8e8'], ambient: 0x90a4bc, style: 'ice', weather: 'snow', eclipse: [820, 260, 88], phys: { ice: 0.82 }, hazard: 'ice', music: [-3, 2, 56], item: 'icewalkers',
    boss: { name: 'The Drowned Leviathan', title: 'Older Than the Ice', vision: ['It sinks until only one enormous, patient eye is above the water.', 'The whole city is down there with it. It has been keeping them company.'], fig: 'serpent', scale: 1.35, hover: true, weak: 'poise', effect: 'chill', pal: ['#081828', '#2a5a78', '#a8e0e8', '#c0ffff'], tint: 0x90e0ff, style: 'fin', pace: 0.95, moves: ['tide dive fan', 'pull rain', 'spiral line'] },
  }),
  env('icewood', 3, 'Icebound Forest', {
    quest: ['The Pack', 'Something has kept these woods clear of the dark for years, and it does not like visitors. Two scent-stones mark its border.'],
    lore: { title: 'Hunter’s cairn', text: ['I had her in my sights and she looked at me and then she looked at the pups.', 'I have left my bow here. I will not be needing it.'] },
    sky: ['#060c1a', '#203a58', '#6c90a8', '#e8f0e8'], haze: '215,230,235', ground: ['#3c4854', '#8898a4', '#f4fcff', '#b8d4dc'], ambient: 0x9ca8b4, style: 'pines', weather: 'blizzard', eclipse: [760, 280, 92], phys: { ice: 0.35, wind: -30 }, hazard: 'ice', music: [-6, 0, 70], item: 'wolfhood',
    boss: { name: 'The Rime Matriarch', title: 'Who Kept the Border', vision: ['She stops because you stopped.', 'Behind her, in the snow, eleven small pairs of eyes. She was never guarding the forest.'], fig: 'beast', scale: 1.35, weak: 'wall', effect: 'chill', pal: ['#1c2836', '#6a8498', '#f0faff', '#90f0ff'], tint: 0xa0f0ff, style: 'wolf', pace: 1.25, moves: ['charge leap cut', 'summon fan', 'gust blink'] },
  }),
  env('cathedral', 3, 'Lost Cathedral', {
    quest: ['A Service Without End', 'They are still singing in there. They have been on the same hymn for nine hundred years. Two candles would let them stop.'],
    lore: { title: 'Hymn board', text: ['Hymn 41. Hymn 41. Hymn 41.', 'Someone has turned the last number to face the wall.'] },
    sky: ['#080a1c', '#28305c', '#7080b0', '#e0dcf0'], haze: '215,215,245', ground: ['#424658', '#6c7490', '#dce4ff', '#b0b8e8'], ambient: 0x9c9cb8, style: 'gothic', weather: 'snow', eclipse: [640, 260, 118], hazard: 'ice', music: [-9, 2, 50], item: 'choirbell',
    boss: { name: 'The Choirmaster', title: 'Conductor of the Last Hymn', vision: ['The hand comes down. For the first time in nine hundred years, there is a rest.', 'It thought that if the hymn ended, the light would think no one was asking any more.'], fig: 'mask', scale: 1.1, hover: true, weak: 'bells', effect: 'chill', pal: ['#1a1c34', '#5a608c', '#e8e8ff', '#c0d0ff'], tint: 0xc8d0ff, style: 'choir', pace: 1, moves: ['spiral volley roots', 'cross mines', 'burst summon'] },
  }),
  env('citadel', 3, 'Frost Citadel', {
    quest: ['The Second King', 'The Regent stopped time in her halls rather than bury her son. Two hourglasses hold the hour still.'],
    lore: { title: 'Nursery door', text: ['Do not wake him.', 'It is a kind note, in a kind hand, and there is no sound at all from behind the door.'] },
    sky: ['#060818', '#1c2850', '#5470b0', '#c8dcff'], haze: '180,205,255', ground: ['#384060', '#6078a8', '#d0e4ff', '#90b8ff'], ambient: 0x8c98bc, style: 'gothic', weather: 'blizzard', eclipse: [840, 240, 80], phys: { ice: 0.5 }, hazard: 'ice', music: [-2, 0, 64], item: 'regentgloves',
    boss: { name: 'Ysolde, the Frost Regent', title: 'Second of the Five', vision: ['She lets the hourglass fall.', 'You asked me if it would hurt, she says. When we gave you the Flame. You asked, and I said no. I have had a long time to think about that.', 'Somewhere above, very quietly, a clock begins.'], fig: 'human', scale: 1.7, hover: false, weak: 'poise', effect: 'chill', pal: ['#101a38', '#4a64a0', '#e0f0ff', '#a0e0ff'], tint: 0x90c8ff, style: 'queen', weapon: 'spear', pace: 1.12, moves: ['lunge volley roots', 'blink line fan', 'cross rain clones'] },
  }),
  env('glacier', 3, 'Eternal Glacier', {
    quest: ['The Slowest Thing Alive', 'The glacier has a heartbeat, one a year. Two old stones listen to it.'],
    lore: { title: 'Frozen into the wall', text: ['A hand, open, at about your height.', 'If you put yours against the ice, it fits.'] },
    sky: ['#020814', '#0c2c4c', '#2c7ca0', '#b0f4f0'], haze: '140,230,240', ground: ['#2c4a64', '#5c98b8', '#d8ffff', '#70e0f0'], ambient: 0x7c9cac, style: 'cave', weather: 'spores', cave: true, phys: { ice: 0.7 }, hazard: 'ice', music: [-11, 1, 48], item: 'heartofice',
    boss: { name: 'The Glacier Heart', title: 'One Beat a Year', vision: ['It beats once, for you, early.', 'It remembers the world before there was a sun to be afraid of losing. It was dark. It was fine. Things found each other by sound.'], fig: 'mask', scale: 1.35, hover: true, weak: 'poise', effect: 'chill', pal: ['#0c2c48', '#3c8cb0', '#d8ffff', '#80ffff'], tint: 0x80f0ff, style: 'crystal', pace: 0.85, moves: ['roots burst mines', 'beam rain', 'cross spiral'] },
  }),
  env('deadcity', 4, 'Dead City', {
    quest: ['Paupers’ Ground', 'The Empire counted everything except the people under it. Two toll bells still bar the yard.'],
    lore: { title: 'Census wall', text: ['Sheep: 4,112. Carts: 903. Bells: 61.', 'Persons: see over. There is nothing over.'] },
    sky: ['#0a0808', '#2c2424', '#645448', '#b89868'], haze: '190,165,125', ground: ['#38322e', '#504838', '#a09468', '#b8a460'], ambient: 0x9c9084, style: 'town', weather: 'ash', eclipse: [900, 270, 84], hazard: 'bog', music: [-13, 0, 60], item: 'gravecoat',
    boss: { name: 'The Gravemonger', title: 'Who Buried Them Anyway', vision: ['He leans on the shovel. There are forty thousand graves behind him, and each has a name on it.', 'Nobody told him to. Somebody ought to, he thought, and looked around, and there was only him.'], fig: 'human', scale: 1.8, weak: 'back', effect: 'venom', pal: ['#14100e', '#4a3c30', '#b8a078', '#b0e060'], tint: 0xb8e070, style: 'hood', weapon: 'staff', pace: 0.95, moves: ['cut summon roots', 'pull line', 'leap mines'] },
  }),
  env('marsh', 4, 'Blood Marsh', {
    quest: ['The River Runs Back', 'The Empire’s battles drained here. Something drank them. Two weir-stones keep the pool shut.'],
    lore: { title: 'Healer’s satchel, snagged on a root', text: ['Willow bark. Clean linen. A list of names with a line through each.', 'The last name is the healer’s own.'] },
    sky: ['#0c0408', '#38101c', '#803040', '#d88870'], haze: '220,120,120', ground: ['#34242a', '#5a3038', '#c06868', '#e07878'], ambient: 0xa08488, style: 'swamp', weather: 'spores', eclipse: [780, 300, 100], hazard: 'bog', music: [-15, 1, 54], item: 'leechring',
    boss: { name: 'The Bog Mother', title: 'Who Took Them In', vision: ['The water clears, and it is full of hands, and they are holding each other.', 'They came to her from both sides. She never learned to tell the uniforms apart.'], fig: 'beast', scale: 1.5, weak: 'flame', effect: 'venom', pal: ['#1c0a10', '#6a2434', '#d87878', '#ff90a0'], tint: 0xff7090, style: 'crawler', pace: 0.9, moves: ['fan leap mines', 'summon pull', 'rain spiral'] },
  }),
  env('sunken', 4, 'Sunken Kingdom', {
    quest: ['The Third King', 'He was told the sea would rise. He asked it to wait. Two tide-clocks hold the basin closed.'],
    lore: { title: 'Mosaic, underwater', text: ['A king with his palm out, and the sea stopping at his feet.', 'The artist has made the king’s hand shake.'] },
    sky: ['#020c14', '#08303c', '#1c7078', '#80d8c0'], haze: '110,210,200', ground: ['#264048', '#3c7870', '#a0f0d8', '#60e8d0'], ambient: 0x80a4a8, style: 'columns', weather: 'spores', cave: true, phys: { grav: 0.78 }, hazard: 'bog', music: [-10, 2, 52], item: 'pearlcrown',
    boss: { name: 'Merrow, the Tide Oracle', title: 'Third of the Five', vision: ['The bells beneath the skin go dark, one by one, like windows.', 'I saw all of it, he says. Every tide. I saw you put it down. I could have told you it was all right to.', 'I was ashamed that I needed you to keep going.'], fig: 'mask', scale: 1.2, hover: true, weak: 'bells', effect: 'venom', pal: ['#062430', '#1c7480', '#a0fff0', '#60ffe0'], tint: 0x70ffe8, style: 'jelly', pace: 1.05, moves: ['tide spiral volley', 'pull burst', 'beam rain'] },
  }),
  env('tower', 4, 'Black Tower', {
    quest: ['Plans for a Taller Tower', 'The architect was asked to build high enough to touch the sun and apologise. Two keystones lock the last room.'],
    lore: { title: 'Margin of a blueprint', text: ['Floor 900: still not high enough.', 'Floor 901: perhaps it is not a matter of height.'] },
    sky: ['#040408', '#141424', '#3c3458', '#9080a0'], haze: '160,140,190', ground: ['#282838', '#40405c', '#9890c0', '#b8a0e0'], ambient: 0x8c88a0, style: 'gothic', weather: 'storm', eclipse: [700, 220, 124], hazard: 'void', music: [-14, 0, 72], item: 'architectlens',
    boss: { name: 'The Black Architect', title: 'Who Never Finished', vision: ['The compasses fold. The unfinished room is only a room, with a very good view.', 'Four hundred years, says the Architect. You would think one would learn to stop at a window.'], fig: 'human', scale: 1.75, hover: true, weak: 'poise', pal: ['#0c0c18', '#3a3458', '#c0b0e8', '#e0b0ff'], tint: 0xc0a0ff, style: 'hood', weapon: 'staff', pace: 1.05, moves: ['beam roots mines', 'cross blink', 'line spiral'] },
  }),
  env('domain', 4, "Emperor's Domain", {
    quest: ['The Fourth King', 'He gave himself every title there was, and then he gave himself yours. Two seals of office hold the last court.'],
    lore: { title: 'Proclamation', text: ['HIS RADIANCE THE EMPEROR IS THE SUN', 'It is very well printed. Under it, in the dust, a finger has written: then why is it dark?'] },
    sky: ['#0c0806', '#3c2814', '#a07030', '#ffe098'], haze: '240,205,130', ground: ['#403424', '#705428', '#e8c878', '#ffd878'], ambient: 0xb0a080, style: 'columns', weather: 'motes', eclipse: [640, 270, 110], hazard: 'void', music: [-4, 0, 76], item: 'imperialmail',
    boss: { name: 'Cassian, the Hollow Emperor', title: 'Fourth of the Five', vision: ['The gold falls off him in sheets. Underneath is a thin young man in a borrowed coat.', 'I told everyone I was you, he says. I thought if the sun was a person, and the person was me, then nobody would ever have to know that we had used someone up.'], fig: 'human', scale: 2, weak: 'back', pal: ['#2a1c08', '#8a6420', '#ffe8a0', '#fff0c0'], tint: 0xffe080, style: 'king', weapon: 'spear', pace: 1.15, moves: ['lunge cut volley', 'leap cross fan', 'clones burst rain'] },
  }),
  env('voidlands', 5, 'Voidlands', {
    quest: ['Past the Edge of the Map', 'Perrin’s maps stop here. The last one just says: sorry. Two lodestones still point somewhere.'],
    lore: { title: 'A signpost with no board', text: ['There is a post, and there is a nail.', 'You find that you know what it used to say.'] },
    sky: ['#010104', '#100820', '#301450', '#7030a0'], haze: '170,100,230', ground: ['#1e1830', '#38285c', '#b080ff', '#d090ff'], ambient: 0x8478ac, style: 'cosmos', weather: 'motes', eclipse: [760, 260, 110], phys: { grav: 0.6 }, hazard: 'void', music: [-16, 1, 50], item: 'voidboots',
    boss: { name: 'The Mouth of Nothing', title: 'What Was Here Before', vision: ['It closes. It was not hungry. It was yawning.', 'It has been awake since you put the light down, and it is so tired, and it had hoped that somebody would tell it a story.'], fig: 'mask', scale: 1.3, hover: true, weak: 'flame', pal: ['#080414', '#2c1450', '#a060ff', '#ff90ff'], tint: 0xd070ff, style: 'eye', pace: 1.05, moves: ['pull spiral burst', 'beam mines', 'rain cross'] },
  }),
  env('sky', 5, 'Shattered Sky', {
    quest: ['Pieces of Noon', 'When the sun turned, the sky cracked along the join. Two wind-harps hold the storm’s eye open.'],
    lore: { title: 'Kite, caught on nothing', text: ['A child’s kite, with a message on the tail.', 'It says: come back, we are not cross.'] },
    sky: ['#0a1030', '#304888', '#88a8e0', '#fff0d0'], haze: '220,225,250', ground: ['#48506c', '#7888a8', '#f0f4ff', '#c0d0ff'], ambient: 0xa8b0c8, style: 'cosmos', weather: 'storm', eclipse: [640, 240, 150], phys: { wind: 34, grav: 0.8 }, hazard: 'void', music: [-1, 2, 84], item: 'galecloak',
    boss: { name: 'The Sky Render', title: 'The Storm That Stayed', vision: ['It folds its wings and is suddenly only weather, and then only wind, and then only a warm day.', 'It broke the sky trying to get out and look for you.'], fig: 'wing', scale: 1.3, hover: true, weak: 'poise', pal: ['#182040', '#5068a0', '#e8f0ff', '#fff0a0'], tint: 0xe0e8ff, style: 'storm', pace: 1.2, moves: ['dive gust volley', 'cross breath', 'spiral rain'] },
  }),
  env('dimension', 5, 'Forgotten Dimension', {
    quest: ['A House You Grew Up In', 'You know where the stairs are. You do not know how you know. Two childhood keys open the stage.'],
    lore: { title: 'Pencil marks on a door frame', text: ['Heights, with dates. Yours stop at nineteen.', 'Somebody has kept dusting them.'] },
    sky: ['#0c0a10', '#342c3c', '#7c6874', '#e0c0b0'], haze: '225,195,185', ground: ['#3c343c', '#645458', '#d0b4a8', '#f0c8b0'], ambient: 0x9c9098, style: 'columns', weather: 'motes', cave: true, hazard: 'void', music: [-6, 2, 60], item: 'housekey',
    boss: { name: 'The Twice-Born', title: 'Who You Would Have Been', vision: ['They look at you for a long moment, and then they laugh, and it is your laugh.', 'I got old, they say. I had a garden. It was a good life. I am sorry you missed it. I am glad you are here.'], fig: 'human', scale: 1.4, weak: 'back', pal: ['#241c24', '#6c5860', '#f0d8c8', '#ffd0b0'], tint: 0xffd8c0, style: 'plain', weapon: 'twins', pace: 1.35, moves: ['cut lunge blink', 'clones volley', 'dive line'] },
  }),
  env('sanctuary', 5, 'Eclipse Sanctuary', {
    quest: ['The Fifth King', 'Four crowns have come off. The fifth took hers off herself, the first night, and went to find you. Two vigil lamps mark where she stopped.'],
    lore: { title: 'Altar inscription', text: ['HERE WE ASKED', 'The stone is worn into two hollows, where someone has been kneeling.'] },
    sky: ['#08040c', '#341428', '#a03c4c', '#ffd098'], haze: '255,185,150', ground: ['#3c2c38', '#6c4454', '#f0b8a0', '#ffc8a0'], ambient: 0xb09498, style: 'gothic', weather: 'motes', eclipse: [640, 280, 170], hazard: 'void', music: [-9, 1, 58], item: 'vigilmantle',
    boss: { name: 'The Choir of Crowns', title: 'Five Voices, One Request', vision: ['The crowns ring as they fall, five notes, and it is almost a tune.', 'Behind them a woman is asleep on the altar step with a lantern in her lap. Isaveth, fifth of the five. The lantern is still lit.', 'She found the way here. She thought you might come home by it.'], fig: 'mask', scale: 1.2, hover: true, weak: 'bells', pal: ['#2c1420', '#8c4050', '#ffd8a8', '#fff0c0'], tint: 0xffc890, style: 'crowns', pace: 1.15, moves: ['volley burst roots', 'cross spiral line', 'beam rain mines'] },
  }),
  env('realm', 5, 'The Last Realm', {
    quest: ['Noon', 'Past the last kingdom there is a hill, and on the hill there is the sun, with its back to you. Two halves of a sundial point the way.'],
    lore: { title: 'The first thing ever written down', text: ['A circle.', 'Around it, very small, a ring of people holding hands.'] },
    sky: ['#040208', '#24102c', '#b04c50', '#fff0c0'], haze: '255,215,170', ground: ['#342838', '#64485c', '#ffd8b8', '#ffe0a8'], ambient: 0xb8a0a4, style: 'cosmos', weather: 'embers', eclipse: [640, 290, 210], phys: { grav: 0.86 }, hazard: 'void', music: [-3, 0, 54], item: 'noonring',
    boss: { name: 'The Turned Sun', title: 'Which You Were', vision: ['It turns around.', 'It is not angry. It is the part of you that burned, and it has been so lonely, and it was afraid that if it looked at anyone it would be asked to go on for ever.', 'Somewhere far below, a village holds up its lanterns.'], fig: 'human', scale: 2.2, hover: true, weak: 'flame', effect: 'burn', pal: ['#3c1418', '#c85838', '#fff0c0', '#ffffff'], tint: 0xffe0a0, style: 'sun', weapon: 'greatsword', pace: 1.25, moves: ['cut fan beam leap', 'spiral cross clones line', 'burst rain breath mines'] },
  }),
];
export const ENV: Record<string, Env> = Object.fromEntries(ENVS.map((e) => [e.id, e]));
export const CHAPTER_NAMES = ['', 'The Awakening', 'The Burning Kingdom', 'The Frozen Silence', 'The Fallen Empire', 'The Final Eclipse'];
export const glyphs = (id: string) => [`${id}_g1`, `${id}_g2`];
export const bossFlag = (id: string) => `boss_${id}`;
/** Every keeper's flag, in story order. */
export const BOSS_FLAGS = ['boss_stag', 'boss_guardian', 'boss_devourer', 'boss_sentinel', 'boss_warden', ...ENVS.map((e) => bossFlag(e.id))];
/** Arena rooms, in story order, for the Trial of Keepers. */
export const ARENAS = ['clearing', 'chapel', 'maw', 'sanctum', 'gatehouse', ...ENVS.map((e) => `${e.id}_d`)];

export interface Folk {
  name: string; coat: [string, string, string]; hair: string; skin: string; scale?: number; beard?: boolean; first: string[]; later: string[];
  /** Forge: sells tempering and crafting. */
  smith?: boolean;
  /** Witness of a king's regret. Meeting all of them opens the third ending. */
  witness?: boolean;
  /** Side quest: bring a number of one material. */
  want?: { id: string; name: string; text: string; mat: string; n: number; reward: string; thanks: string[] };
}
export const FOLK: Record<string, Folk> = {
  brannoc: { name: 'Brannoc', coat: ['#7a4a34', '#3c241c', '#e8a070'], hair: '#3a2a24', skin: '#8a5a44', beard: true, smith: true, first: ['Mind the anvil. It is the only thing here that has not melted, and I am proud of it.', 'Foes drop things worth keeping: cinder, rime, marrow, starlight. Bring me some and I will make you something.'], later: ['Still standing? Good. Then the work was good.'] },
  sable: { name: 'Sable', coat: ['#4a4458', '#24202e', '#b0a8d0'], hair: '#d0a060', skin: '#c49a80', first: ['Keep low. She does not see well, but she has never once missed.', 'I came up here to steal an egg. You do not want to know how much I regret that sentence.'], later: ['It is quiet without her wings. I thought I would like it more.'], want: { id: 'shells', name: 'Sweeping the Shelf', text: 'Sable wants to bury the eggshells properly, and needs cinder glass to seal the urn.', mat: 'cinder', n: 6, reward: 'emberclaws', thanks: ['There. All five. I left the fifth one empty.', 'I made these from the ones she shed. She would want them used by somebody careful.'] } },
  smith2: { name: 'Corporal Tace', coat: ['#3c3c50', '#1c1c28', '#a0a0c8'], hair: '#8a8a94', skin: '#d8b49c', smith: true, first: ['Forty-first of the forty. I was late, the first night. I have been hiding in the armoury ever since.', 'I know every buckle in this place. Let me see to yours.'], later: ['They are coming out of the barracks. They keep blinking. I made soup.'] },
  witness2: { name: 'The Cupbearer', coat: ['#8a3428', '#3c1410', '#ffc070'], hair: '#2c1c18', skin: '#b08468', witness: true, first: ['I carried the cup, that day. The one with the lots in it. I was told to look straight ahead.', 'I looked. There were six lots and five were blank, and he put the sixth into your hand himself, and closed your fingers over it.', 'I should have dropped the tray. I think about it all the time.'], later: ['Thank you for letting me say it out loud.'] },
  oda: { name: 'Oda', coat: ['#4a7088', '#203844', '#b0e0f0'], hair: '#e8e8e8', skin: '#d8b49c', first: ['Shh. You will frighten the fish.', 'There are no fish. There have not been fish for nine hundred years. But you do not sit by the water because of the fish.'], later: ['Something moved down there this morning. Something small. I am not going to say what I think it was.'], want: { id: 'holes', name: 'Keeping a Hole Open', text: 'Oda’s fishing hole freezes over every night. Rime salt would keep it clear.', mat: 'rime', n: 6, reward: 'patience', thanks: ['Look at that. Black as a pupil.', 'My grandmother’s. It teaches you to wait. You look as if you could use it.'] } },
  hask: { name: 'Hask', coat: ['#6a5a48', '#30281e', '#d0b890'], hair: '#7a4a2a', skin: '#c49a80', beard: true, first: ['No bow. I know. A hunter with no bow. It is a long story and I come out of it well for once.', 'If you meet her, stand still. If you cannot stand still, stand somewhere with a wall behind you, and move at the last moment.'], later: ['The pups got into my stores. All of them. I have never been so happy to be robbed.'] },
  sister: { name: 'Sister Amice', coat: ['#383c58', '#181a2a', '#c8d0ff'], hair: '#1a1c2c', skin: '#e0c0a8', first: ['I know the hymn by heart. I know it by spine, by this point.', 'I crept out during the second verse, some time ago. I keep waiting to feel guilty.'], later: ['Do you hear that? Neither do I. Oh, it is wonderful.'], want: { id: 'candle', name: 'One Quiet Candle', text: 'Sister Amice wants to light a candle for nobody in particular. Rime wax burns without a sound.', mat: 'rime', n: 8, reward: 'silenthood', thanks: ['There. That one is not for anything. It is just a candle.', 'Have my hood. I am going to let my hair get cold.'] } },
  smith3: { name: 'Orrin the Clockmaker', coat: ['#3c5480', '#1a2440', '#a0c0ff'], hair: '#c8c8d0', skin: '#a87858', smith: true, first: ['She asked me to stop every clock in the citadel. I stopped them. I am the only one who knows they are all set to go.', 'While we wait, I can do something about that edge.'], later: ['Tick, says the hall. Tick! Listen to it! Forgive me. It has been so long.'] },
  witness3: { name: 'The Midwife', coat: ['#5c7c94', '#283c4c', '#d0f0ff'], hair: '#e0e0e0', skin: '#8a5a44', witness: true, first: ['I delivered you, you know. You came out quiet, with your eyes open, and took hold of my thumb.', 'When they chose you they said it was because you were kind. As if that were a thing you could use up in place of firewood.', 'You had such a grip.'], later: ['Go on. Give me your hand a moment. There. Still.'] },
  corvin: { name: 'Little Jory', scale: 0.7, coat: ['#6c5c40', '#302818', '#d8c088'], hair: '#5a3a24', skin: '#c49a80', first: ['I do the names. He digs, and I do the names. You have to ask people. Mostly nobody asked them.', 'What is yours? You do not know? I will put a dash for now.'], later: ['I asked him what he wants on his, when it is time. He said: he got them all.'], want: { id: 'stones', name: 'Forty Thousand and Four', text: 'Four graves have come up without markers. Jory carves them from old marrow-stone.', mat: 'marrow', n: 6, reward: 'namestone', thanks: ['Done. You can read them all from here if you stand on the wall.', 'I made one for you too. It is only small. It says: not yet.'] } },
  nettle: { name: 'Nettle', coat: ['#5a3c44', '#2a1a20', '#e09aa0'], hair: '#402028', skin: '#8a5a44', smith: true, first: ['I sew. Wounds, mostly. Boots, when it is quiet. It has not been quiet.', 'Marrow makes good thread, if you are not sentimental about whose.'], later: ['The water is clear enough to see the bottom. I wish it were not. No. I am glad it is.'] },
  marrow: { name: 'The Diver', coat: ['#2c6870', '#12343a', '#90f0e0'], hair: '#1c2c30', skin: '#6e4634', first: ['I go down for the doors. Everybody else goes down for the pearls. But there are such beautiful doors.', 'The king is still in his basin. He knows you are coming. He has always known. It has made him very hard to talk to.'], later: ['He let go of the tide. Did you feel it? The whole sea breathed out.'], want: { id: 'doors', name: 'A Door That Opens', text: 'The Diver has found a door with no handle, and wants marrow-bone to carve one.', mat: 'marrow', n: 8, reward: 'tidering', thanks: ['It opened! There was a room behind it! There was nothing in the room! It was perfect.', 'This was on the handle’s side. It was waiting for you, or somebody.'] } },
  smith4: { name: 'The Apprentice', coat: ['#443c60', '#1e1a2e', '#c0b0f0'], hair: '#b05a34', skin: '#e0c0a8', smith: true, first: ['I am on floor six hundred. I bring the sandwiches up. I am not certain anyone has been eating them.', 'I am allowed to use the good tools when nobody is looking. Nobody has looked for ages.'], later: ['We are putting in windows. It was my idea.'] },
  witness4: { name: 'The Tailor', coat: ['#8a6c30', '#40300e', '#ffe8a0'], hair: '#c0b8a8', skin: '#d8b49c', witness: true, first: ['I made your robe, for the asking. White, with a gold hem. They told me the measurements and I said, but that is a child’s size, and nobody answered.', 'I put pockets in it. I do not know why. I thought you might want somewhere to put your hands.'], later: ['Were they any use? The pockets?'] },
  feather: { name: 'Pim the Kite-maker', scale: 0.72, coat: ['#6080b0', '#2c3c5c', '#e0ecff'], hair: '#d08840', skin: '#e0c0a8', first: ['It was my kite! With the message! Did you get the message?', 'You should always answer letters. That is what my gran says. Even if it is just to say you are still thinking.'], later: ['The wind has gone soft. I am going to make a really big one.'], want: { id: 'kite', name: 'A Really Big One', text: 'Pim is building a kite that can be seen from everywhere. It needs starlight for the tail.', mat: 'starlight', n: 7, reward: 'kitetail', thanks: ['LOOK AT IT. LOOK AT IT GO.', 'You have the spare bit of tail. Then I will be able to find you.'] } },
  echo: { name: 'Someone’s Mother', coat: ['#7c6068', '#3a2c30', '#f8d8c8'], hair: '#8a7068', skin: '#d8b49c', first: ['You are late. Your dinner is in the oven.', 'It has been in the oven for nine hundred years. I expect it is past its best. Sit down anyway.'], later: ['You were always going to be sensible about it in the end. Wear a scarf.'] },
  smith5: { name: 'The Lamplighter', coat: ['#6a3c48', '#301a20', '#ffc8b0'], hair: '#e0d8d0', skin: '#8a5a44', smith: true, first: ['I used to do the whole road from here to the Row. Every evening. People set their clocks by me.', 'Starlight is the best I have ever worked with. It wants to be useful.'], later: ['I have trimmed all the wicks. Just in case.'] },
  witness5: { name: 'The Understudy', coat: ['#8c4c50', '#40201f', '#ffd8b0'], hair: '#2c1c20', skin: '#b08468', witness: true, first: ['There was a second name on the list. Did they ever tell you? It was mine.', 'I practised being brave for a week. And then they came out and said that you had said yes, and I was so glad that I was sick in a hedge.', 'I have wanted to tell you that for nine hundred years. I was glad it was you. I am so sorry.'], later: ['If anyone asks again, you may say no. I will say it with you.'] },
  last5: { name: 'The sixty-second', scale: 0.76, coat: ['#33264e', '#120c1e', '#a890e0'], hair: '#1a1228', skin: '#4a3c68', first: ['I came the short way. Shadows can.', 'When you get up there it will want you to decide something. You are allowed to decide it slowly.', 'If you have listened to the four who were in the room, you may find there is more than one way to carry a thing.'], later: ['Whatever you pick, the children say to come to supper.'] },
};
export const MATS: Record<string, { name: string; text: string }> = {
  cinder: { name: 'Cinder glass', text: 'Dropped in the Burning Kingdom' }, rime: { name: 'Rime salt', text: 'Dropped in the Frozen Silence' }, marrow: { name: 'Marrow-stone', text: 'Dropped in the Fallen Empire' }, starlight: { name: 'Starlight', text: 'Dropped in the Final Eclipse' },
};
export const CHAPTER_MAT = ['', '', 'cinder', 'rime', 'marrow', 'starlight'];
export const RECIPES: { item: string; mats: Record<string, number>; glints: number }[] = [
  { item: 'furnaceheart', mats: { cinder: 8 }, glints: 200 }, { item: 'ashwalkers', mats: { cinder: 10 }, glints: 240 }, { item: 'rimevisor', mats: { rime: 8 }, glints: 280 }, { item: 'glaciermail', mats: { rime: 12, cinder: 3 }, glints: 360 },
  { item: 'marrowfists', mats: { marrow: 9 }, glints: 380 }, { item: 'bloodband', mats: { marrow: 10, rime: 3 }, glints: 420 }, { item: 'starcrown', mats: { starlight: 9 }, glints: 520 }, { item: 'noonmail', mats: { starlight: 12, marrow: 4, rime: 4, cinder: 4 }, glints: 700 },
];
export interface Ending { id: string; name: string; choice: string; needs?: boolean; cards: string[] }
export const ENDINGS: Ending[] = [
  { id: 'carry', name: 'The Long Noon', choice: 'Take the Flame back up', cards: ['You put out your hand, and the sun, which is also your hand, takes it.', 'Down in the village the shutters open, all at once, and somebody starts to cry, and somebody starts to cook.', 'It will be nine hundred years, or nine thousand. You asked for it, this time. That turns out to matter.', 'On the high lantern in the Fallen Village, a child has hung a kite, where you will be able to see it.'] },
  { id: 'rest', name: 'The Kind Dark', choice: 'Let it go out', cards: ['You close your fingers, gently, and the light goes out, and it is not terrible.', 'There are stars. Nobody living has ever seen them. People come out into the road and stand there with their heads back.', 'They will learn to garden by lamplight. The Stag will show them the paths. It was dark once before, and things found each other by sound.', 'You walk down the hill. Somebody has left a door open, and there is supper.'] },
  { id: 'share', name: 'Many Hands', choice: 'Break it, and share it out', needs: true, cards: ['You say no. It is a small word and it takes you nine hundred years to say it. And then you say: not by myself.', 'The Cupbearer takes a spark. The Midwife. The Tailor. The Understudy, laughing, with both hands. Wren takes one for each lantern. Tam takes four.', 'It is not one sun. It is ten thousand small ones, and somebody is always awake to mind them, and nobody minds them for long.', 'At noon they all hold them up together. From the hill it looks like a ring of people holding hands.', 'You keep the smallest one. It fits in a pocket.'] },
];
export const lines = (who: string, t: string[]): Line[] => t.map((text) => ({ who, text }));
