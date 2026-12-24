export interface SkillDef { id: string; path: PathId; tier: number; name: string; text: string }
export type PathId = 'warrior' | 'assassin' | 'mage' | 'guardian';
export const PATHS: [PathId, string, string][] = [['warrior', 'Warrior', '#ff8a5a'], ['assassin', 'Assassin', '#d79bff'], ['mage', 'Mage', '#ffc65c'], ['guardian', 'Guardian', '#8fd0e8']];
const s = (id: string, path: PathId, tier: number, name: string, text: string): SkillDef => ({ id, path, tier, name, text });
/** Each path is learned top to bottom, one point a step. */
export const SKILLS: SkillDef[] = [
  s('edge', 'warrior', 1, 'Ember Edge', 'All weapons deal 10% more damage.'),
  s('follow', 'warrior', 2, 'Follow Through', 'The last strike of a chain deals 40% more damage and staggers twice as hard.'),
  s('breath', 'warrior', 3, 'Quick to Anger', 'Attacks charge 35% faster.'),
  s('sunder', 'warrior', 4, 'Sunder', 'Charged melee attacks made on the ground send a wave of fire along it.'),
  s('eye', 'assassin', 1, 'Keen Eye', 'Critical chance rises by 10%.'),
  s('ghost', 'assassin', 2, 'Ghost Step', 'Your first strike within a second of dodging through a blow is always critical.'),
  s('back', 'assassin', 3, 'From Behind', 'Attacks from behind deal 50% more damage.'),
  s('slip', 'assassin', 4, 'Slip Between', 'Dodging through a blow slows everything but you for a moment.'),
  s('kindle', 'mage', 1, 'Kindling', 'Flame costs a third less energy.'),
  s('wild', 'mage', 2, 'Wildfire', 'Burning lasts twice as long and hurts twice as much.'),
  s('twin', 'mage', 3, 'Twin Flame', 'Flame throws a second bolt behind the first.'),
  s('burst', 'mage', 4, 'Funeral Pyre', 'Foes that die burning explode and set fire to those near them.'),
  s('skin', 'guardian', 1, 'Hearth Skin', 'Maximum health rises by 25.'),
  s('patient', 'guardian', 2, 'Patient Guard', 'Blocking costs half the energy, and the parry window is 40% wider.'),
  s('deep', 'guardian', 3, 'Deep Draught', 'Draughts heal half as much again and are drunk faster.'),
  s('last', 'guardian', 4, 'Last Ember', 'Once between shrines, a killing blow leaves you standing with a third of your health.'),
];
