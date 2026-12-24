// The rooms added in 1.3.0: two for every area. `e` stands on the road in, `f` between the heart and the keeper.
// Lines are walked in the order written. See tools/wings.mjs for the letters.
const ring = (name, title, ...waves) => ({ name, title, waves });
/** Chapter 1. Where each stands is written in tools/build-maps.mjs. */
export const FIRST = {
  brook: { title: 'The Drowned Path', shape: 'up', secret: true, gift: 'hoard', lanes: ['8 @thornling 5 @lore @hint:lift m11 6 @hint:spears x6 u2.6 @thornling 6 @hollow', '6 @thornling l7.4 ^key 6 @gloomwing w8 8 @hollow 5', '7 @hint:wall @gloomwing p6 u3.6 @cache 6 @hint:key n5 6 @thornling'] },
  stand: { title: 'The Stag’s Walk', shape: 'down', lanes: ['7 @lore x6 6 @hollow p6 u2.6 @thornling 6 @gloomwing', '7 @hint:ring a20 6 @thornling', '6 @thornling @hint:blade y7 8 @hollow u2.6 @cache 7 @shrine2'], fights: [ring('Old Thorn', 'Who Remembers the Axe', 'thornling,hollow', '!brute')] },
  mill: { title: 'The Stopped Mill', shape: 'hub', secret: true, gift: 'wick', lanes: ['6 @archer l6.4 ^cache x6 8 @hollow 6 @lever', '7 @lore 6 @lamp 8 @hollow y7 7 @shade', '6 @hollow p6 7 @lamp @shade u2.6 @archer 6 @lever:lid'] },
  crypt: { title: 'The Ringers’ Crypt', shape: 'down', tune: '0213', lanes: ['7 @mural x6 8 @mourner l7.4 ^archer 7 @lamp @shade', '7 @hollow a20 6 @archer', '5 @hint:chimes 4 @c2 5 @c0 5 @c3 5 @c1 d5 6 @cache 6 @shrine2'], fights: [ring('Sexton Brandt', 'Who Dug One Too Many', 'thornling,hollow', '!hollow,archer')] },
  seam: { title: 'The Singing Seam', shape: 'up', secret: true, gift: 'hoard', lanes: ['7 @lore k5 u4.7 @spore 6 @burrower m12 6 @lever', '7 @burrower c9 6 @gloomwing u3.6 @cache x6 6 @spore', '7 @lever p6 y7 8 @burrower d5 7 @spore'] },
  gullet: { title: 'The Gullet', shape: 'down', gift: 'wick', lanes: ['7 @lore p6 7 @spore x6 u3.6 @burrower 7 @gloomwing', '6 @gloomwing a20 6 @spore', '7 @burrower m12 6 q8 6 @spore 7 @shrine2'], fights: [ring('The Pale Mother', 'Of the Nest', 'burrower,gloomwing', '!burrower,spore')] },
  weigh: { title: 'The Weighing Hall', shape: 'hub', secret: true, gift: 'wick', lanes: ['7 @knight x6 l7.4 ^archer 7 @watcher 6 @bowl', '7 @lore 8 @watcher y7 y7 6 @knight', '6 @archer m12 7 @knight x6 7 @bowl:lid'] },
  approach: { title: 'The Long Approach', shape: 'down', time: 8, lanes: ['7 @lore 6 @tbell x6 l6.4 ^cache p6 j5 6 @watcher', '7 @archer a20 7 @watcher', '7 @knight x6 y7 x6 6 @watcher 7 @shrine2'], fights: [ring('Ser Odrane', 'Last of the Door Guard', 'archer,archer', '!knight,archer')] },
  moorings: { title: 'The Moorings', shape: 'up', secret: true, gift: 'hoard', lanes: ['7 @lore v10 7 @stalker m12 7 @voidmage', '6 @key m11 6 @gloomwing v10 7 @stalker', '7 @voidmage x6 u3.6 @stalker n5 7 @gloomwing'] },
  nave: { title: 'The Lightless Nave', shape: 'down', tune: '3120', lanes: ['7 @mural 6 @voidmage v10 y7 7 @stalker', '6 @gloomwing a20 7 @stalker', '6 @lore 4 @c3 5 @c1 5 @c0 5 @c2 d5 7 @cache 7 @shrine2'], fights: [ring('Precentor Vael', 'Who Taught the Dark to Kneel', 'stalker,gloomwing', '!voidmage,stalker')] },
};

export const WINGS = {
  // The Burning Kingdom
  valley: {
    e: { title: 'The Bellows Road', shape: 'up', secret: true, gift: 'hoard', lanes: ['8 @lore @hollow+ember x6 u2.6 @bowl 6 p6 8 @archer+ember 5', '8 @bowl g6 l6.4 ^cache 7 @stalker+ember m12 7 @thornling+ember', '7 @archer+ember y7 8 @brute+ember p5 d5 7 @hollow+ember'] },
    f: { title: 'The Toll', shape: 'down', lanes: ['7 @lore x6 7 @hollow+ember c9 u3.6 @archer+ember 6', '6 @archer+ember a20 6 @burrower+ember', '7 @burrower+ember p6 u2.7 @cache m12 7 @shrine2'], fights: [ring('Harrow', 'Who Still Takes the Toll', 'hollow+ember,archer+ember', '!brute+ember,thornling+ember')] },
  },
  caverns: {
    e: { title: 'The Cooling Galleries', shape: 'down', secret: true, gift: 'wick', lanes: ['7 @lore @spore+ember m13 6 @burrower+ember x6 u3.6 @lever', '6 @burrower+ember c13 7 @watcher+ember g6 6 @lever', '7 @spore+ember p7 y7 8 @brute+ember d5 6 @spore+ember'] },
    f: { title: 'The Blowers’ Hall', shape: 'up', tune: '2031', lanes: ['7 @mural p6 7 @burrower+ember x6 c9 6 @watcher+ember', '7 @lore a20 7 @spore+ember', '4 @c1 5 @c3 5 @c2 5 @c0 d5 6 @burrower+ember 6 @cache 7 @shrine2'], fights: [ring('Master Orrin', 'Who Breathed the Fire In', 'burrower+ember,hollow+ember', '!knight+ember,spore+ember')] },
  },
  roost: {
    e: { title: 'The Windfall Steps', shape: 'up', secret: true, gift: 'hoard', lanes: ['8 @lore g6 u5.6 @gloomwing+ember m13 7 @stalker+ember 5', '7 @key c13 6 @archer+ember g6 8 @gloomwing+ember', '7 @stalker+ember p8 g6 u4.6 @cache n5 7 @archer+ember'] },
    f: { title: 'The Broken Clutch', shape: 'down', time: 8, lanes: ['7 @lore 6 @tbell p7 u3.5 c9 j5 6 @gloomwing+ember', '7 @archer+ember a20 6', '7 @stalker+ember m14 6 @gloomwing+ember g6 u4.6 @cache 7 @shrine2'], fights: [ring('Sevrin Half-Wing', 'Who Raided the Nest', 'gloomwing+ember,gloomwing+ember,archer+ember', '!stalker+ember,gloomwing+ember')] },
  },
  fortress: {
    e: { title: 'The Sally Port', shape: 'hub', secret: true, gift: 'wick', lanes: ['7 @archer+ember x6 x6 8 @knight+gild 6 @lever', '7 @lore 7 @knight+gild y7 x6 6 @watcher+gild', '6 @watcher+gild m12 l6.4 ^cache 8 @knight+gild 6 @lever:lid'] },
    f: { title: 'The Parade Ground', shape: 'down', lanes: ['7 @lore y7 7 @knight+gild v10 8 @archer+ember', '7 a22 6 @watcher+gild', '7 @knight+gild x6 u3.6 @cache y7 x6 7 @shrine2'], fights: [ring('Sergeant Voss', 'Who Never Heard the Order', 'knight+gild,archer+ember', 'hollow+gild,hollow+gild', '!knight+gild,archer+ember')] },
  },
  throne: {
    e: { title: 'The Fuel Stores', shape: 'down', secret: true, gift: 'hoard', lanes: ['7 @lore u3.6 @voidmage+ember c13 7 @knight+ember 6 @bowl', '7 @bowl m13 7 @brute+ember x6 u2.6 @archer+ember', '7 @bowl p7 y7 8 @knight+ember d5 6 @voidmage+ember'] },
    f: { title: 'The Kneeling Stair', shape: 'down', tune: '1302', lanes: ['7 @mural x6 u4.6 @voidmage+ember p7 7 @knight+ember 5', '6 @voidmage+ember a20 7', '4 @c0 5 @c1 5 @c2 5 @c3 d5 7 @lore @cache 7 @shrine2'], fights: [ring('Dame Ysolt', 'Cupbearer to the King of Ash', 'knight+ember,voidmage+ember', '!knight+ember,voidmage+ember')] },
  },
  // The Frozen Silence
  lake: {
    e: { title: 'The Lock Gates', shape: 'down', secret: true, gift: 'wick', lanes: ['8 @lore @hollow+frost w9 7 @stalker+frost m13 6 @lever', '7 @lever w8 u3.6 @archer+frost w9 7 @hollow+frost', '7 @shade+frost x6 w8 8 @watcher+frost d5 7 @stalker+frost'] },
    f: { title: 'The Bell Boats', shape: 'up', lanes: ['8 @lore p6 7 @hollow+frost w9 l6.4 ^archer+frost 6', '7 @stalker+frost a22 6', '7 @watcher+frost m14 6 u3.6 @cache x6 7 @shrine2'], fights: [ring('Harbourmaster Elke', 'Who Counted Them Out', 'hollow+frost,archer+frost', '!hollow+frost,stalker+frost')] },
  },
  icewood: {
    e: { title: 'The Snare Line', shape: 'up', secret: true, gift: 'hoard', lanes: ['7 @lore x6 i9 7 @stalker+frost y7 6 @archer+frost', '7 @key p7 x6 8 @stalker+frost i8 6 @gloomwing+frost', '7 @archer+frost x6 u4.6 @stalker+frost i8 n5 7 @gloomwing+frost'] },
    f: { title: 'The Trapper’s Ring', shape: 'down', lanes: ['7 @lore i8 u3.6 @archer+frost p6 7 @stalker+frost', '6 @gloomwing+frost a22 6', '7 @stalker+frost m12 i8 u2.6 @cache y7 7 @shrine2'], fights: [ring('Greycoat', 'The Last Trapper', 'stalker+frost,archer+frost', 'stalker+frost,stalker+frost', '!archer+frost,stalker+frost')] },
  },
  cathedral: {
    e: { title: 'The Candle Walk', shape: 'hub', secret: true, gift: 'wick', lanes: ['7 @mourner+frost v10 l6.4 ^archer+frost 6 @knight+frost 6 @bowl', '7 @lore 7 @knight+frost y7 u2.6 @mourner+frost 5', '6 @archer+frost x6 7 @mourner+frost m12 6 @bowl:lid'] },
    f: { title: 'The Ringing Loft', shape: 'down', tune: '3012', lanes: ['7 @mural l7.4 ^mourner+frost v10 x6 7 @knight+frost', '7 a20 7 @mourner+frost', '4 @c2 5 @c3 5 @c0 5 @c1 d5 6 @lore @cache 7 @shrine2'], fights: [ring('Canon Isbrand', 'Who Lost the Page', 'mourner+frost,archer+frost', '!mourner+frost,knight+frost')] },
  },
  citadel: {
    e: { title: 'The Clock Stair', shape: 'up', secret: true, gift: 'hoard', time: 8, lanes: ['7 @lore y7 y7 7 @knight+frost m12 6 @voidmage+frost', '6 @watcher+frost j5 u2.5 x6 6 @tbell c9 6 @archer+frost', '7 @lever x6 7 @knight+frost v10 d5 7 @watcher+frost'] },
    f: { title: 'The Hall of Portraits', shape: 'down', lanes: ['7 @lore 7 @voidmage+frost c13 u3.6 @watcher+frost 6', '7 @knight+frost a20 6', '7 @watcher+frost y7 x6 u2.6 @cache 6 @voidmage+frost 7 @shrine2'], fights: [ring('The Wet Nurse', 'Who Knew, and Rocked Him Anyway', 'hollow+frost,knight+frost', '!mourner+frost,voidmage+frost')] },
  },
  glacier: {
    e: { title: 'The Melt Shafts', shape: 'down', secret: true, gift: 'wick', lanes: ['7 @lore @burrower+frost i9 m13 6 @watcher+frost', '6 @key w8 c9 7 @brute+frost i8', '7 @burrower+frost p7 i8 7 @watcher+frost n5 6'] },
    f: { title: 'The Warm Room', shape: 'up', gift: 'hoard', lanes: ['7 @lore c13 7 @burrower+frost i8 6 @watcher+frost', '6 @watcher+frost a22 7', '7 @brute+frost m13 7 q8 6 @burrower+frost 7 @shrine2'], fights: [ring('The One Who Stayed', 'Expedition of the Second Year', 'burrower+frost,stalker+frost', '!brute+frost,burrower+frost')] },
  },
  // The Fallen Empire
  deadcity: {
    e: { title: 'The Debtors’ Rows', shape: 'hub', secret: true, gift: 'hoard', lanes: ['7 @archer+venom h9.4 ^cache @hollow+venom x6 7 @hollow+venom 6 @lever', '7 @lore h9.4 ^archer+venom 7 @lamp @shade+blood y7 6', '6 @knight+blood p6 h9.4 ^archer+venom x6 6 @lever:lid'] },
    f: { title: 'The Bone Market', shape: 'down', lanes: ['7 @lore h8.4 ^archer+venom y7 7 @knight+blood p6 5', '6 @hollow+venom a22 6', '7 @lamp @shade+blood m12 h8.4 ^cache x6 7 @shrine2'], fights: [ring('Bailiff Crane', 'Who Collected from the Dead', 'hollow+venom,archer+venom', 'knight+blood,archer+venom', '!knight+blood,hollow+venom')] },
  },
  marsh: {
    e: { title: 'The Sinking Causeway', shape: 'down', secret: true, gift: 'wick', lanes: ['7 @lore @spore+venom c13 k5 u4.6 @burrower+blood 6', '7 @bowl w9 b7 7 @stalker+blood m11 6', '7 @bowl b7 w8 8 @burrower+blood d5 7 @spore+venom'] },
    f: { title: 'The Reed Maze', shape: 'up', lanes: ['7 @lore w9 7 @stalker+blood b7 k5 7 @spore+venom', '6 @spore+venom a20 7', '7 @burrower+blood m13 u3.6 @cache b7 7 @shrine2'], fights: [ring('Mother Sallow', 'Who Feeds Them', 'stalker+blood,burrower+blood', '!spore+blood,burrower+blood,stalker+blood')] },
  },
  sunken: {
    e: { title: 'The Sluice House', shape: 'up', secret: true, gift: 'hoard', lanes: ['7 @lore w10 m14 7 @watcher+venom u3.6 @lever', '6 @lever w9 7 @knight+blood c9 6 @spore+venom', '7 @watcher+venom w8 x6 8 @knight+blood d5 6'] },
    f: { title: 'The Drowned Choir', shape: 'up', tune: '1032', lanes: ['7 @mural w9 7 @shade+blood p6 u3.6 @watcher+venom 5', '6 @spore+venom a20 6', '4 @c3 5 @c0 5 @c1 5 @c2 d5 6 @lore w8 6 @cache 7 @shrine2'], fights: [ring('Admiral Thane', 'Who Went Down with the City', 'hollow+venom,knight+blood', '!knight+venom,spore+venom')] },
  },
  tower: {
    e: { title: 'The Unbuilt Floor', shape: 'down', secret: true, gift: 'wick', lanes: ['7 @lore m13 6 @voidmage+blood c13 6 @lever', '7 @lever v10 7 @knight+gild m12 6 @watcher+blood', '6 @lever x6 y7 7 @voidmage+blood d5 6 @knight+gild'] },
    f: { title: 'The Architect’s Mistake', shape: 'down', time: 8, lanes: ['7 @lore 6 @tbell v10 x6 j5 7 @watcher+blood', '6 @knight+gild a20 6', '7 @voidmage+blood c13 y7 u2.6 @cache 7 @shrine2'], fights: [ring('The Foreman', 'Who Would Not Stop Building', 'knight+gild,archer+blood', '!brute+gild,hollow+blood')] },
  },
  domain: {
    e: { title: 'The Servants’ Passage', shape: 'hub', secret: true, gift: 'hoard', lanes: ['7 @knight+gild x6 x6 7 @archer+gild y7 6 @bowl', '7 @lore 7 @brute+gild l7.4 ^cache 7 @voidmage+blood', '6 @archer+gild v10 7 @knight+blood x6 6 @bowl:lid'] },
    f: { title: 'The Oathbreakers’ Gallery', shape: 'down', tune: '2130', lanes: ['7 @mural y7 7 @knight+gild x6 l6.4 ^archer+gild 6', '6 @voidmage+blood a22 6', '4 @c1 5 @c2 5 @c3 5 @c0 d5 6 @lore @cache 7 @shrine2'], fights: [ring('Lord Chamberlain Hesk', 'Who Announced the Dead', 'knight+blood,archer+gild', 'brute+gild', '!voidmage+blood,knight+gild')] },
  },
  // The Final Eclipse
  voidlands: {
    e: { title: 'The Loose Stones', shape: 'up', secret: true, gift: 'wick', lanes: ['7 @lore m16 7 @stalker+void v12 6 @voidmage+void', '7 @key c13 6 @gloomwing+void m14 7 @stalker+void', '7 @voidmage+void p10 u4.6 @stalker+void n5 7 @cache'] },
    f: { title: 'Where the Road Forgets', shape: 'down', lanes: ['7 @lore v12 7 @stalker+void p10 6 @voidmage+void', '6 @gloomwing+void a22 6', '7 @stalker+void m16 u3.6 @cache c9 7 @shrine2'], fights: [ring('Nobody', 'Who Was Someone', 'stalker+void,voidmage+void', '!stalker+void,voidmage+void')] },
  },
  sky: {
    e: { title: 'The Weathervanes', shape: 'up', secret: true, gift: 'hoard', lanes: ['7 @lore g6 u6.6 @archer+void m14 6 @gloomwing+void', '7 @lever c13 g6 7 @watcher+void p8 5', '7 @lever g6 u5.6 @stalker+void p8 d5 7 @gloomwing+void'] },
    f: { title: 'The Falling Stair', shape: 'down', time: 9, lanes: ['7 @lore 6 @tbell c13 g6 j5 6 @watcher+void', '6 @archer+void a20 6', '7 @gloomwing+void m14 g6 u4.6 @cache 7 @shrine2'], fights: [ring('The Kite-Maker', 'Who Let Go of the String', 'gloomwing+void,archer+void,gloomwing+void', '!stalker+void,gloomwing+void')] },
  },
  dimension: {
    e: { title: 'The Same Corridor', shape: 'down', secret: true, gift: 'wick', tune: '3201', lanes: ['7 @lore @mural y7 7 @shade+void v10 x6 6 @knight+void', '7 @voidmage+void x6 v10 7 @shade+void y7 5', '4 @c0 5 @c3 5 @c2 5 @c1 d5 6 @knight+void 7'] },
    f: { title: 'The Same Corridor, Again', shape: 'up', lanes: ['7 @lore y7 7 @knight+void v10 x6 6 @voidmage+void', '6 @shade+void a20 6', '7 @voidmage+void m12 y7 7 @cache x6 7 @shrine2'], fights: [ring('You, Earlier', 'Not Yet Sorry', 'knight+void,voidmage+void', '!hollow+void,hollow+void')] },
  },
  sanctuary: {
    e: { title: 'The Penitents’ Climb', shape: 'up', secret: true, gift: 'hoard', lanes: ['7 @lore u4.6 @knight+void x6 v10 7 @mourner+void 6 @bowl', '6 @bowl m13 7 @voidmage+void c9 6 @knight+void', '7 @bowl y7 x6 8 @mourner+void d5 7 @voidmage+void'] },
    f: { title: 'The Crown Vault', shape: 'down', tune: '0321', lanes: ['7 @mural v10 7 @knight+void y7 u2.6 @voidmage+void 5', '6 @mourner+void a22 6', '4 @c2 5 @c0 5 @c1 5 @c3 d5 6 @lore @cache 7 @shrine2'], fights: [ring('The Five Empty Crowns', 'Still Waiting for a Head', 'knight+void,mourner+void', 'voidmage+void,voidmage+void', '!knight+void,mourner+void')] },
  },
  realm: {
    e: { title: 'The Long Shadow', shape: 'hub', secret: true, gift: 'wick', lanes: ['7 @voidmage+void v12 u3.6 @watcher+void x6 6 @lever', '7 @lore 7 @brute+void y7 c9 6 @stalker+void', '6 @knight+void m14 7 @voidmage+void x6 6 @lever:lid'] },
    f: { title: 'Noon Without a Sun', shape: 'down', lanes: ['7 @lore p10 7 @knight+void v12 y7 6 @voidmage+void', '6 @watcher+void a22 6', '7 @stalker+void m16 x6 u3.6 @cache y7 7 @shrine2'], fights: [ring('The First Shadow', 'Cast at the First Noon', 'stalker+void,hollow+void', 'knight+void,voidmage+void', '!brute+void,stalker+void')] },
  },
};
