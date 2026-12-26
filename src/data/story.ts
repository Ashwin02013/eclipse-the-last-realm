import { run } from '../core/RunState';

export const INTRO = [
  'Five kingdoms kept five seals, and the First Flame kept the sun.',
  'Then, at noon, it went dark. No one remembers which seal broke first.',
  'You remember nothing at all. Only that something in your chest is still burning.',
];
export const LORE: Record<string, { title: string; text: string[] }> = {
  lore_glade: { title: 'Weathered marker', text: ['HERE THE VILLAGE BURIED ITS LANTERNS', 'so that nothing would follow the light home.'] },
  lore_gate: { title: 'Carving on the thorn gate', text: ['Two fires for the keeper: one from the root, one from the crown.', 'Below, in a newer hand: do not wake him. He weeps when he sees us.'] },
  lore_burrow: { title: "Warden's scratch", text: ['The wall behind the shrine rings hollow. I have gone in with the blade.', 'If the dark wants the oath it can dig.'] },
  lore_canopy: { title: 'Bird-keeper’s tablet', text: ['From here we watched the sun go. It did not set.', 'It turned its face away, like someone ashamed.'] },
  lore_moonwell: { title: 'Mural of the First Flame', text: ['Five crowned figures hold up a sixth, who is burning.', 'The sixth has no face. The stone there is still warm, and it is the warmth you carry.'] },
};
Object.assign(LORE, {
  lore_lane: { title: 'Nailed to the gatepost', text: ['Lamps out by dusk. By order.', 'Under it, in chalk: it is always dusk.'] },
  lore_cache: { title: 'Under the floor', text: ['Forty lantern wicks, wrapped in a christening gown.', 'Somebody meant to light them again.'] },
  lore_chapel: { title: 'Chapel door', text: ['THREE LAMPS TO OPEN. ONE BELL TO WARN.', 'The word WARN has been scratched out, and no other word put in.'] },
  lore_cellars: { title: 'Tally on the wall', text: ['We counted sixty-one down here. We counted again and it was sixty-two.', 'Nobody will say who it is. It has been very kind to the children.'] },
  name_1: { title: 'A gravestone on a roof', text: ['ISOLDE FENN', 'She kept watch. Bury her where she can see.'] },
  name_2: { title: 'A gravestone in the cellar', text: ['CORWIN ASH', 'Held the door.'] },
  name_3: { title: 'A gravestone by the high lantern', text: ['BETH ASH', 'Went back up for the light.'] },
  name_4: { title: 'A small gravestone', text: ['WICK', 'A good dog.'] },
});
Object.assign(LORE, {
  lore_throat: { title: 'Scratched on the way down', text: ['Do not hum.', 'Do not hum. Do not hum. It thinks you are food that is happy.'] },
  lore_gallery: { title: 'Miner’s slate', text: ['The big crystals ring if you strike them. The roots pull back when they ring.', 'So does something under the floor.'] },
  lore_nest: { title: 'Small bones, neatly sorted', text: ['By size, and then by colour.', 'It has had a great deal of time.'] },
  lore_court: { title: 'Dedication stone', text: ['TO THE ONE WHO WILL CARRY IT', 'The name beneath has been chiselled out so carefully that the shape of it is still legible. It is not one you know. It is one you recognise.'] },
  lore_atrium: { title: 'Mosaic floor', text: ['Five crowned figures draw lots.', 'All five lots are marked. The sixth figure is not drawing. The sixth is holding the cup.'] },
  lore_causeway: { title: 'Milestone', text: ['ONE MILE TO THE GATE', 'Someone has added: and none back.'] },
  lore_threshold: { title: 'Prayer strip', text: ['Let the light we took be put back.', 'Let it not ask who took it.'] },
  lore_spire: { title: 'Observatory log', text: ['Day 1. The sun has turned its back.', 'Day 40. We have worked out what it is looking at instead.', 'Day 41.'] },
  tablet_1: { title: 'First tablet', text: ['The book says the Flame was found.', 'Note: nobody finds a heart lying on the ground.'] },
  tablet_2: { title: 'Second tablet', text: ['The book says the kings kept the seals out of love.', 'Note: ask what the seals were keeping in.'] },
  tablet_3: { title: 'Third tablet', text: ['The book says the sixth went willingly.', 'Note: the sixth was asked. The sixth said yes. The sixth was nineteen.'] },
});
/** Stones in the rooms added in 1.3.0. */
Object.assign(LORE, {
  lore_brook: { title: 'Ferryman’s post', text: ['ONE LANTERN TO CROSS.', 'The hook where the lanterns hung is worn bright on one side. Everybody was right-handed, or everybody was in a hurry.'] },
  lore_stand: { title: 'Antler, laid on a stone', text: ['Shed, not cut. Somebody has kept the moss off it.', 'He walked this way every evening. The trees still lean back to let him by.'] },
  lore_mill: { title: 'Miller’s ledger', text: ['Wind from the east. Wind from the east. No wind.', 'No wind. No wind. The sails turned today. There was no wind.'] },
  lore_seam: { title: 'Pick, left standing in the rock', text: ['We stopped when it started answering.', 'It only ever sang what we had been singing. That was the part we did not like.'] },
  lore_gullet: { title: 'Boots, one pair, neatly together', text: ['The laces are tied to each other so they would not be separated.', 'There is no sign of a struggle. There is a sign of someone taking off their boots.'] },
  lore_weigh: { title: 'Inscription over the scales', text: ['A HEART AGAINST A CROWN', 'Both pans are empty. The scale is not level.'] },
  lore_approach: { title: 'Standing orders, in stone', text: ['LET NO ONE THROUGH UNTIL WE COME BACK.', 'Under it, scratched by a gauntlet: how will I know it is you?'] },
  lore_moorings: { title: 'Tide table', text: ['High water: never. Low water: never.', 'Boats are moored here all the same. The ropes are pulled tight, as if by a current, all toward the gate.'] },
  lore_nave: { title: 'Order of service', text: ['The congregation will face away from the light.', 'The congregation will not ask what it is facing.'] },
  lore_valley_e: { title: 'Bellows-boy’s wall', text: ['Forty strokes and rest. Forty strokes and rest.', 'The last mark is the four hundred and first. He did not rest.'] },
  lore_valley_f: { title: 'Toll board', text: ['ONE COIN A HEAD. CHILDREN FREE.', 'In ash, later: there are no heads. He charges me anyway.'] },
  lore_caverns_e: { title: 'Apprentice piece', text: ['A glass bird, cooled too fast. It has one crack in it, straight through the heart.', 'The label says: keep this one.'] },
  lore_caverns_f: { title: 'Rule of the blowing floor', text: ['BREATHE OUT. NEVER IN.', 'Somebody wanted to know why.'] },
  lore_roost_e: { title: 'Climber’s chalk', text: ['Wait for the wind. It is going up anyway.', 'Further along, in the same hand: do not look in the nests.'] },
  lore_roost_f: { title: 'Broken shell, large as a door', text: ['Broken inward. There is a boot print in it.', 'She has walked round this spot so often that the stone has a groove.'] },
  lore_fortress_e: { title: 'Quartermaster’s chalk', text: ['Rations for forty: all present. Rations eaten: none.', 'He has gone on counting them.'] },
  lore_fortress_f: { title: 'Drill square, painted numbers', text: ['Each man had a number to stand on.', 'Every number is worn away except the captain’s. He never stood still.'] },
  lore_throne_e: { title: 'Fuel record', text: ['Timber. Then furniture. Then doors.', 'The last page is a list of names, and they are all volunteers.'] },
  lore_throne_f: { title: 'Step, worn by knees', text: ['They knelt because it was cold and he was warm.', 'Then they knelt because he was the king. The hollow in the stone is the same.'] },
  lore_lake_e: { title: 'Lock-keeper’s slate', text: ['Water level: rising. Water level: rising. Water level:', 'The chalk stops at about head height.'] },
  lore_lake_f: { title: 'Passenger list', text: ['Sixty names. Beside each one, a tick.', 'She went back and ticked them again, and again, until the paper gave way.'] },
  lore_icewood_e: { title: 'Snare, sprung, empty', text: ['There is a tuft of white fur in it, and a cut cord.', 'Someone let it go. The knife is still here.'] },
  lore_icewood_f: { title: 'Trapper’s tally', text: ['Eleven winters. Eleven pelts I did not take.', 'If you meet her, say that Greycoat never told anyone where.'] },
  lore_cathedral_e: { title: 'Box of candle ends', text: ['ONE EACH, PLEASE.', 'There is one left. It has been one left for a very long time.'] },
  lore_cathedral_f: { title: 'Torn page of music', text: ['It is only the last bar.', 'Without it nobody knew how the hymn ended, so nobody could stop.'] },
  lore_citadel_e: { title: 'Clockmaker’s note', text: ['I have stopped them all, as you asked.', 'I kept one going in my pocket. Forgive me. I wanted to know how long.'] },
  lore_citadel_f: { title: 'Portrait, turned to the wall', text: ['A boy with a wooden horse. The paint is still wet.', 'It has been wet for nine hundred years.'] },
  lore_glacier_e: { title: 'Survey stake', text: ['MOVED 0.', 'Someone has lain down beside it to be sure.'] },
  lore_glacier_f: { title: 'Bed-roll, a stove, two cups', text: ['One cup has been used. The other is clean, and full, and frozen.', 'He was expecting it to wake.'] },
  lore_deadcity_e: { title: 'Notice of debt', text: ['OWED BY THE LATE J. MARL: ONE FUNERAL.', 'PAYABLE BY THE LATE J. MARL.'] },
  lore_deadcity_f: { title: 'Market scale', text: ['Teeth by weight, rings by size.', 'There is a corner where nothing was ever for sale. It has small toys in it.'] },
  lore_marsh_e: { title: 'Causeway stone', text: ['LAID BY THE WIDOWS OF THE THIRD YEAR.', 'LAID BY THE WIDOWS OF THE FOURTH YEAR, on the stone beside it. It goes on for some way.'] },
  lore_marsh_f: { title: 'Woven reed doll', text: ['There are dozens, tied where the paths divide.', 'They all point the wrong way. She did not want you to find her children.'] },
  lore_sunken_e: { title: 'Sluice order', text: ['OPEN THE GATES. SAVE THE UPPER CITY.', 'It is signed. The signature is very steady.'] },
  lore_sunken_f: { title: 'Drowned hymnal', text: ['The ink has run and settled again as something else.', 'If you hold it to the light, it is a list of who could swim.'] },
  lore_tower_e: { title: 'Foreman’s drawing', text: ['Floor 60: as drawn. Floor 61: as drawn.', 'Floor 62 is a drawing of a man, drawing.'] },
  lore_tower_f: { title: 'Correction, in red', text: ['This wall is not where I put it.', 'And below: yes it is. The hand is the same.'] },
  lore_domain_e: { title: 'Servants’ bell board', text: ['Thirty bells, each with a room beneath it.', 'One has no name. It is the only one that is polished.'] },
  lore_domain_f: { title: 'Gallery plaque', text: ['THEY SWORE BY THE FLAME, AND WERE FORGIVEN.', 'The word FORGIVEN is on a separate piece of brass, screwed on afterwards.'] },
  lore_voidlands_e: { title: 'Half a milestone', text: ['TO THE GATE:', 'The other half is still falling. You can see it, a long way down.'] },
  lore_voidlands_f: { title: 'Footprints in dust', text: ['They walk to the edge, and turn, and walk back, and turn.', 'They are your size.'] },
  lore_sky_e: { title: 'Weathervane', text: ['Every arrow on it points up.', 'Somebody has labelled them: home, home, home, home.'] },
  lore_sky_f: { title: 'Kite string', text: ['It is tied to the rail with a very good knot.', 'The other end is out there somewhere, and there is still a pull on it.'] },
  lore_dimension_e: { title: 'A stone you have read before', text: ['A stone you have read before.', 'A stone you have read before.'] },
  lore_dimension_f: { title: 'A stone you will read later', text: ['You did not stop it last time either.', 'Go on. I will be the one who remembers.'] },
  lore_sanctuary_e: { title: 'Penitent’s knot-cord', text: ['A knot for each thing asked of the Flame.', 'It is long enough to climb.'] },
  lore_sanctuary_f: { title: 'Five velvet cushions', text: ['Each has the dent of a crown in it.', 'A sixth is folded away under the others, and has never been used.'] },
  lore_realm_e: { title: 'The shadow of a hand', text: ['It lies on the ground with nothing to cast it.', 'It is held out, palm up, the way you hold one out to a child.'] },
  lore_realm_f: { title: 'Bare stone', text: ['There was going to be something written here.', 'They could not agree on what to call you.'] },
});
export const HINTS: Record<string, (k: (a: string) => string) => string> = {
  lava: () => (run.data.abilities.cinder ? 'Cinderwalk: the fire here will not touch you' : 'Molten rock burns long after you leave it. Stay above it'),
  vent: () => 'Vents breathe out every few seconds. Stand in the breath and it will lift you',
  crumble: () => 'Cracked ledges fall a moment after you land, and grow back',
  rocks: () => 'Stones fall here in waves. The ground lights up first. Any roof will keep them off you',
  surge: () => 'This melt rises and sinks. Stand above the dashed line when the ground shakes',
  draft: () => 'Hot air rises here and carries you up. Steer out at the top, or hold down to drop through',
  flip: () => 'Strike a lever: red grilles open and blue ones shut, or the other way round',
  gong: () => 'Strike a gong and every fire goes out for a few breaths. Then run',
  ice: () => 'Ice does not let you stop when you want to. Start slowing down early',
  icicle: () => 'Icicles fall when you pass beneath. Step under, then step back',
  portal: () => 'Doors in pairs. Step into one and out of the other',
  venom: () => 'Venom keeps working after the wound. Finish fights quickly',
  tide: () => 'You weigh less down here. Jumps carry further',
  lowgrav: () => (run.data.abilities.glide ? 'Hold jump while falling to glide' : 'There is hardly any down here. Jump late'),
  ember: () => 'A glowing ember rests on this stone. Take it',
  move: (k) => `${k('left')} ${k('right')} to walk`,
  jump: (k) => `${k('jump')} to jump, and again in the air to leap twice`,
  attack: (k) => `${k('attack')} to strike, ${k('attack')} three times to chain, hold to charge`,
  flame: (k) => `${k('ability')} casts Flame. Old braziers remember it`,
  block: (k) => `Hold ${k('guard')} to block. Raise it just in time to parry, then ${k('attack')} to finish a stunned foe. ${k('dodge')} slips through blows`,
  shade: (k) => `Shades cannot be cut in the dark. Light a lamp with ${k('ability')} and fight beside it`,
  well: () => 'The well is dry. Jump in',
  crack: (k) => (run.data.abilities.slam ? `${k('down')} + ${k('ability')} in the air breaks cracked ground` : 'The ground here sounds hollow'),
  climb: (k) => `Hold toward the wall and press ${k('up')} to climb`,
  cap: () => 'Wide caps throw you upward. Land on one',
  crystal: () => 'Great crystals open old ways when struck',
  blight: (k) => (run.data.abilities.ward ? `${k('up')} + ${k('ability')} raises the Ember Ward against the blight` : 'The air down there would strip the skin off you'),
  timed: () => 'The bell opens the door for a few breaths. Be quick',
  bars: (k) => (run.data.abilities.step ? `${k('up')} + ${k('dodge')} steps through bars as a shadow` : 'Bars. Something thinner than you could pass'),
  lift: () => 'This one travels. Step on when it is close, and wait',
  spears: (k) => `Spears rise on a beat. Go when they fall, or ${k('dodge')} through`,
  blade: () => 'Wait for the blade to pass, then go',
  key: () => 'A locked door. Its key is somewhere in this place',
  chimes: () => 'Four bells, four signs. The order is carved somewhere near',
  ring: () => 'The ground ahead is red. Something will close behind you',
  wall: (k) => `Cracked stone. ${k('attack')} will break it`,
  veil: () => 'Some bridges are only here half the time',
  drop: (k) => (k('jump').includes('>Jump<') ? `${k('down')} drops through boughs` : `${k('down')} + ${k('jump')} drops through boughs`),
};
export interface Line { who: string; text: string }
export const WREN: Record<string, Line[]> = {
  first: [
    { who: 'Wren', text: 'Oh. You have a light in you. Careful who sees that.' },
    { who: 'Wren', text: 'I keep the lanterns at this crossing. Kept. Three of them ran off when the sun did.' },
    { who: 'Wren', text: 'If you find my motes, bring them back? The road east is shut anyway, until both braziers burn.' },
  ],
  waiting: [{ who: 'Wren', text: 'One hides over the pool in the glade, one under the roots, one up where the storm lives.' }],
  reward: [
    { who: 'Wren', text: 'All three! Look, they remember me.' },
    { who: 'Wren', text: 'Take this draught. My mother brewed it the last summer there was one.' },
  ],
  after: [{ who: 'Wren', text: 'It is almost a proper crossing again. Listen, you can hear the Stag from here. He sounds tired.' }],
  freed: [
    { who: 'Wren', text: 'The woods went quiet, and then the birds started. You did that.' },
    { who: 'Wren', text: 'He gave you his footing, didn’t he? There is a cliff in the glade where you woke. I always wondered what was up there.' },
  ],
};
export const STAG_VISION = [
  'The Stag lowers its head. Beneath the rot, its eyes are brown.',
  'It shows you a crowned figure kneeling at the seal, pressing something burning into the earth, and weeping.',
  'The figure has your hands.',
];
export const GUARDIAN_VISION = [
  'The guardian sets down the hammer as if it were asleep.',
  'He shows you the night it happened. The dark did not come up the road. It walked out of the chapel, wearing a crown, and asked him to leave the bell alone.',
  'He knew the voice. He has been standing here ever since, deciding what he should have done.',
];
export const ORLA: Record<string, Line[]> = {
  first: [{ who: 'Orla', text: 'You are lit up like a festival. Stand closer, my forge went out in the spring.' }, { who: 'Orla', text: 'There. That will hold. I have steel, if you have glints.' }],
  after: [{ who: 'Orla', text: 'Hear that? Hammering that is not mine. People are fixing their roofs.' }],
};
export const TAM: Record<string, Line[]> = {
  first: [
    { who: 'Tam', text: 'Mind the third stone. No, the other third.' },
    { who: 'Tam', text: 'I dug for this whole village. There are four I cannot get to any more: a roof, a cellar, the high lamp, and a little one.' },
    { who: 'Tam', text: 'If you pass them, read them to me? A name goes quiet if nobody says it.' },
  ],
  waiting: [{ who: 'Tam', text: 'One on a roof as you come in. One down the well. Two up among the chimneys.' }],
  reward: [{ who: 'Tam', text: 'Isolde. Corwin. Beth.' }, { who: 'Tam', text: 'And Wick. He was a good dog.' }, { who: 'Tam', text: 'I put them on the inside, so they stay warm. Wear it, would you?' }],
  after: [{ who: 'Tam', text: 'The bell rang. Did you hear? Late is not the same as never.' }],
  idle: [{ who: 'Tam', text: 'The big fellow in the chapel used to help me with the heavy ones. Ring a bell near him. He always did hate being startled.' }],
};
export const VILLAGERS = [
  'We were in the cellars. We thought the light was a trick, and then we heard the bell.',
  'My window faces the chapel. I bricked it up in the first week. I am going to need a chisel.',
  'Were you always on fire, or is that recent?',
];
export const DEVOURER_VISION = [
  'It curls around its own wounds like a much smaller animal.',
  'It shows you the first night: a crack of light in the roof, and something bright falling through it, and hunger where there had never been hunger.',
  'It did not know it was eating a piece of the sun. It only knew that for a moment it was warm.',
];
export const SENTINEL_VISION = [
  'The light behind the stone face steadies. It has been waiting to be asked a question.',
  'It shows you six young people in this room, laughing. One of them pats its great stone hand and says: let no one through until we come back.',
  'Five came back, crowned. It has never been sure whether that counted.',
];
export const WARDEN_VISION = [
  'It takes off the mask, and it is your face, a little younger, and not at all angry.',
  'You were the sixth. They asked you to hold the Flame, and you said yes, and it burned, and you held it for nine hundred years.',
  'Then one noon, tired beyond telling, you put it down.',
];
export const PERRIN: Record<string, Line[]> = {
  first: [{ who: 'Perrin', text: 'Keep your voice down. Lower. There.' }, { who: 'Perrin', text: 'I draw maps of places nobody should go. Business is wonderful. Care to look?' }],
  after: [{ who: 'Perrin', text: 'It is quiet down there. I sang a whole verse this morning. Nothing ate me.' }],
};
export const ILSE: Record<string, Line[]> = {
  first: [{ who: 'Ilse', text: 'Do you read? Good. Do you argue? Better.' }, { who: 'Ilse', text: 'This book is the official history. Somebody carved corrections all over the ruins. Three, I think. I want to know what they were so cross about.' }],
  waiting: [{ who: 'Ilse', text: 'One out in the court, one up among the shelves, one by the water. Bring me an argument.' }],
  reward: [{ who: 'Ilse', text: 'Nineteen. The book leaves that out. The book leaves out that there was anyone to ask.' }, { who: 'Ilse', text: 'You have gone very quiet. Here. I was saving this for whoever carved them.' }],
  after: [{ who: 'Ilse', text: 'I am writing a new one. It starts with the sixth.' }],
};
export const LAST: Record<string, Line[]> = {
  first: [{ who: 'The sixty-second', text: 'You counted right. There was one more of us in the cellars than there should have been.' }, { who: 'The sixty-second', text: 'I am what was left on the floor when you put it down. A bit of shadow with nowhere to be. The children taught me cat’s cradle.' }, { who: 'The sixty-second', text: 'Past that gate is the part of you that stayed angry. Take my name with you. I have not got one yet, so it is very light.' }],
  after: [{ who: 'The sixty-second', text: 'You are allowed to have been tired, you know.' }],
};
export const END_CARD = [
  'The gate swings open on heat, and a red sky, and a road made of cinders. The first of the five kingdoms is still burning.',
  'You know who put out the sun. You do not yet know who asked you to hold it.',
];
