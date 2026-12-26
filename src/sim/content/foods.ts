/** Things that are not on the menu. Class 'odd' means: no flavour of the day changes it, and once flicked out it stays out. */
import { FOODS, registerFood, type FoodDef } from '../foods.ts';

const extra: FoodDef[] = [
  { id: 'pizza', name: 'Cold pizza', cls: 'food', r: 16, hp: 1, pts: 16, note: 'Better at this hour than it ever was hot.' },
  { id: 'cookie', name: 'Fortune cookie', cls: 'odd', r: 14, hp: 1, pts: 24, weight: 0.8, note: 'It knows. It will not say how.' },
  { id: 'pearl', name: 'Pearl', cls: 'odd', r: 10, hp: 3, pts: 90, hard: 1, weight: 0.5, safe: true, note: 'An oyster’s only hobby.' },
  { id: 'heart', name: 'Sweetheart', cls: 'odd', r: 14, hp: 1, pts: 60, weight: 0.7, note: 'It says BE MINE. He says crunch.' },
  { id: 'choccyegg', name: 'Chocolate egg', cls: 'odd', r: 15, hp: 1, pts: 60, weight: 0.8, note: 'Laid by nobody he will name.' },
  { id: 'eyeball', name: 'Eyeball', cls: 'odd', r: 14, hp: 1, pts: 60, weight: 0.8, note: 'Jelly. It was on the packet: jelly.' },
  { id: 'sprout', name: 'The one sprout', cls: 'odd', r: 13, hp: 1, pts: 60, weight: 0.8, note: 'He has to. His mother is watching.' },
  { id: 'flycube', name: 'Ice cube, occupied', cls: 'odd', r: 14, hp: 1, pts: 60, cool: 1, weight: 0.8, note: 'Waiter.' },
  { id: 'kebab', name: 'A kebab', cls: 'odd', r: 29, hp: 10, pts: 700, weight: 0.35, note: 'It has been turning since Tuesday.' },
  { id: 'queen', name: 'Her Majesty', cls: 'hazard', r: 19, hp: 3, pts: 500, holdLimit: 0.9, wings: true, outside: 'sting', inside: 'sting', note: 'She would like a word about the staff.' },
  // the name is printed after the full stop of a life
  { id: 'wafer', name: 'It was only wafer-thin.', cls: 'odd', r: 13, hp: 1, pts: 0, note: 'Just the one.' },
];
for (const f of extra) registerFood(f);

export const LETTERS = 'ABCEGHILMNOPRTD'.split('');
for (const l of LETTERS) {
  registerFood({ id: 'letter:' + l, name: 'The letter ' + l, cls: 'odd', r: 14, hp: 3, pts: 8, weight: 0.8, note: 'Al dente.' });
}

/** The same food, enormous. Not on any list: it is made for the one food that keeps doing this to him. */
const giants: Record<string, FoodDef> = {};
export function giant(id: string): FoodDef {
  return (giants[id] ??= {
    ...FOODS[id], cls: 'odd', r: 34, hp: 8, pts: 40, hard: 0, glue: 0, heal: 0, leaves: undefined, flavour: undefined, weight: 0.45,
  });
}
