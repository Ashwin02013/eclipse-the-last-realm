import { ENVS, FOLK } from './realm';

export interface QuestDef { id: string; name: string; kind: string; text: string; objective: string; goal: number; reward: string; giver?: string }
export const QUESTS: Record<string, QuestDef> = {
  embers: { id: 'embers', name: 'The Dark at Noon', kind: 'Main', goal: 2, objective: 'Light the two ember-braziers beyond Rootway Crossing', text: 'A thorn gate seals the east road. Flame wakes the old braziers: one burns below the roots, one above the canopy.', reward: 'The way east opens' },
  stag: { id: 'stag', name: 'What Keeps the Seal', kind: 'Main', goal: 1, objective: 'Confront the keeper of the Rootseal', text: 'The Stag led lost children home, once. Something wears it now.', reward: 'Grip of the Stag' },
  motes: { id: 'motes', name: "Wren's Lanterns", kind: 'Side', goal: 3, objective: 'Gather three lantern-motes for Wren', text: "Wren's lanterns went dark one by one. Their lights fled into the woods: over the pool, under the roots, and high in the boughs.", reward: '+1 draught, 60 glints' },
  lanterns: { id: 'lanterns', name: 'The Village That Buried Its Light', kind: 'Main', goal: 3, objective: 'Light the three street lanterns', text: 'The chapel is sealed until the village can see it again. One lantern stands on the road in, one in the cellars under the well, one on the crooked roofs.', reward: 'The chapel opens' },
  guardian: { id: 'guardian', name: 'The Bell Nobody Rang', kind: 'Main', goal: 1, objective: 'Face the guardian in the chapel', text: 'He was told to ring the bell if the dark came. Nobody told him what to do if it came from inside.', reward: "Guardian's Weight" },
  names: { id: 'names', name: 'Four Names', kind: 'Side', goal: 4, objective: "Read the four gravestones Tam can't reach", text: 'Tam dug every grave in the village and his knees will not take him to four of them. He wants to hear the names again.', reward: 'Ring of Four Names, 80 glints' },
  crystals: { id: 'crystals', name: 'Listening Stones', kind: 'Main', goal: 2, objective: 'Strike both resonant crystals', text: 'The way down is closed by roots that flinch at sound. Two great crystals can still sing: one high in the gallery, one in the nest beneath it.', reward: 'The way to the Maw opens' },
  devourer: { id: 'devourer', name: 'Something Very Large, Eating', kind: 'Main', goal: 1, objective: 'Face what lives in the Maw', text: 'It was a cave worm, once, the size of an arm. Then the seal cracked above it and it ate what fell out.', reward: 'Ember Ward' },
  seals: { id: 'seals', name: 'The Last Instruction', kind: 'Main', goal: 2, objective: 'Break the two stone seals', text: 'The builders locked their guardian in with two seals, one among the books and one below the water.', reward: 'The Sanctum opens' },
  sentinel: { id: 'sentinel', name: 'Still On Duty', kind: 'Main', goal: 1, objective: 'Relieve the Sentinel', text: 'It was told to let no one pass until they came back. Nobody told it they were not coming back.', reward: 'Shadowstep' },
  tablets: { id: 'tablets', name: 'Marginalia', kind: 'Side', goal: 3, objective: 'Read three stone tablets for Ilse', text: 'Ilse has the book. The footnotes were carved somewhere else, by someone who disagreed with it.', reward: '150 glints and a Heart Vessel' },
  sigils: { id: 'sigils', name: 'Two Shadows', kind: 'Main', goal: 2, objective: 'Unmake both dusk sigils', text: 'The gate is held shut by its own shadow. One sigil hangs over the causeway, one at the top of the spire.', reward: 'The Shadow Gate opens' },
  warden: { id: 'warden', name: 'Your Own Hands', kind: 'Main', goal: 1, objective: 'Face the Shadow Warden', text: 'Whoever broke the first seal left a guard behind. It fights the way you do.', reward: 'Celestial form' },
  oath: { id: 'oath', name: 'The Oath Below', kind: 'Hidden', goal: 1, objective: "Recover the warden's blade", text: 'A warden walled himself in with his sword so the dark could not have it.', reward: 'Oathcleaver' },
};

/** Chapters 2 to 5: one chain and one keeper per environment, plus what people ask for. */
for (const e of ENVS) {
  QUESTS[`${e.id}_road`] = { id: `${e.id}_road`, name: e.quest[0], kind: 'Main', goal: 2, objective: `Wake both marks in ${e.name}`, text: e.quest[1], reward: 'The way to its keeper opens' };
  QUESTS[`${e.id}_keeper`] = { id: `${e.id}_keeper`, name: e.boss.name, kind: 'Main', goal: 1, objective: `Free ${e.boss.name}`, text: `${e.boss.title}. The gate in the heart of ${e.name} is open.`, reward: e.id === 'throne' ? 'Cinderwalk' : e.id === 'glacier' ? 'Stillness' : e.id === 'domain' ? 'Glide' : 'Two skill points and materials' };
}
for (const f of Object.values(FOLK)) if (f.want) QUESTS[f.want.id] = { id: f.want.id, name: f.want.name, kind: 'Side', goal: f.want.n, objective: 'Gather what is needed from fallen foes', text: f.want.text, reward: 'Something of theirs', giver: f.name };
