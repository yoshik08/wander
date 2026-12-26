/** Everything that can be in the mouth. Data only. */

export type FlavourId =
  | 'hot' | 'sour' | 'cold' | 'fizz' | 'sweet' | 'bitter' | 'funk'
  | 'mint' | 'booze' | 'garlic' | 'metal' | 'numb' | 'gum';

export type FoodClass = 'food' | 'loud' | 'hazard' | 'crumb' | 'drop' | 'odd';

export interface FoodDef {
  id: string;
  name: string;
  cls: FoodClass;
  /** radius in world units */
  r: number;
  /** slams needed to finish it */
  hp: number;
  pts: number;
  flavour?: FlavourId;
  /** damages the tooth that chews it */
  hard?: number;
  /** what it leaves behind when crushed */
  leaves?: string;
  /** slams the tooth stays stuck shut after chewing it */
  glue?: number;
  /** heals tongue swelling when crushed */
  heal?: number;
  /** takes heat out of the mouth when crushed */
  cool?: number;
  /** pushes one lodged lump down when crushed */
  plunger?: number;
  /** seconds you can hold it before it hurts */
  holdLimit?: number;
  /** how it hurts when held too long */
  outside?: 'sting' | 'prick' | 'burn';
  /** how it hurts when swallowed, instead of lodging */
  inside?: 'sting' | 'burn' | 'blast' | 'prick';
  /** harmless in the throat */
  safe?: boolean;
  /** falls faster / slower than normal */
  weight?: number;
  /** flies about by itself */
  wings?: boolean;
  /** beats until it goes off */
  fuse?: number;
  /** one line for the menu (codex) */
  note: string;
}

const F: FoodDef[] = [
  // ---- quiet food -------------------------------------------------------
  { id: 'toast', name: 'Toast soldier', cls: 'food', r: 15, hp: 1, pts: 10, plunger: 1, note: 'Goes down like a plunger.' },
  { id: 'grape', name: 'Grape', cls: 'food', r: 12, hp: 1, pts: 8, note: 'Pops. That is the whole appeal.' },
  { id: 'tomato', name: 'Cherry tomato', cls: 'food', r: 13, hp: 1, pts: 10, note: 'Always squirts the person opposite.' },
  { id: 'olive', name: 'Olive', cls: 'food', r: 12, hp: 1, pts: 16, leaves: 'stone', note: 'There is a stone in it. There is always a stone in it.' },
  { id: 'cherry', name: 'Cherry', cls: 'food', r: 13, hp: 1, pts: 16, leaves: 'stone', note: 'Olive in a party dress.' },
  { id: 'cheese', name: 'Cheese cube', cls: 'food', r: 13, hp: 1, pts: 12, note: 'Was on a stick. Do not ask about the stick.' },
  { id: 'prawn', name: 'Prawn', cls: 'food', r: 14, hp: 1, pts: 14, note: 'Still judging him.' },
  { id: 'egg', name: 'Boiled egg', cls: 'food', r: 14, hp: 1, pts: 12, weight: 1.1, note: 'He eats these whole at parties.' },
  { id: 'sushi', name: 'Sushi', cls: 'food', r: 14, hp: 1, pts: 18, note: 'One bite. Nobody has told him.' },
  { id: 'carrot', name: 'Carrot', cls: 'food', r: 14, hp: 2, pts: 20, note: 'Loud. Two chews.' },
  { id: 'potato', name: 'Roast potato', cls: 'food', r: 16, hp: 2, pts: 24, weight: 1.15, note: 'The reason he came.' },
  { id: 'sausage', name: 'Sausage', cls: 'food', r: 16, hp: 2, pts: 24, note: 'Origin: undisclosed.' },
  { id: 'meatball', name: 'Meatball', cls: 'food', r: 15, hp: 2, pts: 22, weight: 1.2, note: 'Rolls. Of course it rolls.' },
  { id: 'broccoli', name: 'Broccoli', cls: 'food', r: 15, hp: 2, pts: 20, weight: 0.8, note: 'He thinks one of these cancels the rest.' },
  { id: 'pretzel', name: 'Pretzel', cls: 'food', r: 15, hp: 2, pts: 24, note: 'Knotted before you got here.' },
  { id: 'steak', name: 'Steak', cls: 'food', r: 20, hp: 3, pts: 45, weight: 1.25, note: 'Three chews if he is polite. He is not.' },
  { id: 'dumpling', name: 'Dumpling', cls: 'food', r: 15, hp: 1, pts: 22, note: 'Lava in a napkin.' },
  { id: 'oyster', name: 'Oyster', cls: 'food', r: 14, hp: 1, pts: 26, weight: 1.6, note: 'Already leaving.' },
  { id: 'doughnut', name: 'Doughnut', cls: 'food', r: 17, hp: 2, pts: 28, note: 'The hole is extra.' },
  { id: 'cake', name: 'Cake', cls: 'food', r: 17, hp: 1, pts: 24, note: 'Somebody else’s birthday.' },
  { id: 'biscuit', name: 'Biscuit', cls: 'food', r: 14, hp: 1, pts: 16, note: 'Dunked four seconds too long.' },
  { id: 'toffee', name: 'Toffee', cls: 'food', r: 13, hp: 2, pts: 34, glue: 1, note: 'Glues the tooth shut for a slam.' },
  { id: 'walnut', name: 'Walnut', cls: 'food', r: 14, hp: 3, pts: 50, hard: 1, note: 'Cracks. Sometimes the nut does too.' },
  { id: 'gobstopper', name: 'Gobstopper', cls: 'food', r: 17, hp: 6, pts: 160, hard: 1, weight: 1.3, note: 'Six slams. Pays like it. Teeth hate it.' },
  { id: 'milk', name: 'Milk bubble', cls: 'food', r: 14, hp: 1, pts: 10, heal: 1, cool: 1, note: 'Takes the swelling down.' },
  // ---- loud food: chewing one drops its flavour ---------------------------
  { id: 'chilli', name: 'Chilli', cls: 'loud', r: 14, hp: 1, pts: 26, flavour: 'hot', note: 'HOT. Everything pays double and nothing waits.' },
  { id: 'lemon', name: 'Lemon', cls: 'loud', r: 15, hp: 1, pts: 22, flavour: 'sour', note: 'SOUR. The whole mouth puckers.' },
  { id: 'lolly', name: 'Ice lolly', cls: 'loud', r: 15, hp: 1, pts: 22, flavour: 'cold', note: 'COLD. You skid. So does time.' },
  { id: 'sherbet', name: 'Sherbet bomb', cls: 'loud', r: 14, hp: 1, pts: 22, flavour: 'fizz', note: 'FIZZ. Dinner falls up.' },
  { id: 'honey', name: 'Honeycomb', cls: 'loud', r: 15, hp: 1, pts: 24, flavour: 'sweet', heal: 1, note: 'SWEET. Everything sticks to you. Everything.' },
  { id: 'coffee', name: 'Coffee bean', cls: 'loud', r: 12, hp: 1, pts: 28, flavour: 'bitter', hard: 0, note: 'BITTER. The jaw gets a second idea every bar.' },
  { id: 'bluecheese', name: 'Blue cheese', cls: 'loud', r: 15, hp: 1, pts: 26, flavour: 'funk', note: 'FUNK. Food stops being sure what it is.' },
  { id: 'mintleaf', name: 'Mint', cls: 'loud', r: 13, hp: 1, pts: 18, flavour: 'mint', note: 'MINT. Every slam breathes out.' },
  { id: 'baba', name: 'Rum baba', cls: 'loud', r: 15, hp: 1, pts: 26, flavour: 'booze', note: 'BOOZE. Down is wherever you lean.' },
  { id: 'garlic', name: 'Garlic', cls: 'loud', r: 14, hp: 1, pts: 26, flavour: 'garlic', note: 'GARLIC. Food would rather not touch you.' },
  { id: 'foil', name: 'Tin foil', cls: 'loud', r: 13, hp: 1, pts: 24, flavour: 'metal', note: 'METAL. Loaded neighbours conduct.' },
  { id: 'clove', name: 'Clove', cls: 'loud', r: 12, hp: 1, pts: 20, flavour: 'numb', note: 'NUMB. Bites do not hurt. Nor do you respond much.' },
  { id: 'gumball', name: 'Bubblegum', cls: 'loud', r: 14, hp: 1, pts: 24, flavour: 'gum', note: 'GUM. Every other slam gets stuck. The next one owes you.' },
  // ---- things that hurt ------------------------------------------------------
  { id: 'stone', name: 'Stone', cls: 'hazard', r: 9, hp: 2, pts: 5, hard: 1, note: 'What the olive was hiding.' },
  { id: 'bone', name: 'Fish bone', cls: 'hazard', r: 14, hp: 2, pts: 12, holdLimit: 1.1, weight: 0.8, note: 'Pricks if you hold it. Lodges if you do not.' },
  { id: 'wasp', name: 'Wasp', cls: 'hazard', r: 12, hp: 1, pts: 80, holdLimit: 0.7, wings: true, outside: 'sting', inside: 'sting', note: 'Came with the jam. Teeth work.' },
  { id: 'coal', name: 'Hot coal', cls: 'hazard', r: 13, hp: 1, pts: 30, holdLimit: 0.55, outside: 'burn', inside: 'burn', note: 'From the barbecue. Nobody checked.' },
  { id: 'banger', name: 'Cherry bomb', cls: 'hazard', r: 14, hp: 1, pts: 5, fuse: 9, inside: 'blast', note: 'Not a cherry. Out, out, out.' },
  { id: 'tooth', name: 'His own tooth', cls: 'hazard', r: 12, hp: 2, pts: 5, inside: 'prick', note: 'It is happening.' },
  // ---- small change -----------------------------------------------------------
  { id: 'crumb', name: 'Crumb', cls: 'crumb', r: 5.5, hp: 1, pts: 12, safe: true, weight: 0.5, note: 'Rush money.' },
  { id: 'golden', name: 'Golden crumb', cls: 'crumb', r: 10, hp: 1, pts: 120, safe: true, note: 'Always on the wrong side of the teeth.' },
  { id: 'drop', name: 'Flavour', cls: 'drop', r: 11, hp: 1, pts: 0, safe: true, weight: 0.8, note: '' },
];

/**
 * Every definition gets the same fields in the same order. The hot loops read them thousands of times a frame, and an engine that has to
 * cope with many different object shapes allocates a fresh number for every fraction it reads.
 */
function sameShape(d: FoodDef): FoodDef {
  return {
    id: d.id, name: d.name, cls: d.cls, r: d.r, hp: d.hp, pts: d.pts, flavour: d.flavour, hard: d.hard, leaves: d.leaves, glue: d.glue, heal: d.heal,
    cool: d.cool, plunger: d.plunger, holdLimit: d.holdLimit, outside: d.outside, inside: d.inside, safe: d.safe, weight: d.weight, wings: d.wings,
    fuse: d.fuse, note: d.note,
  };
}
for (let i = 0; i < F.length; i++) F[i] = sameShape(F[i]);
export const FOODS: Record<string, FoodDef> = {};
for (const f of F) FOODS[f.id] = f;
export const FOOD_LIST: readonly FoodDef[] = F;

/** Secret content registers here so that nothing else has to know about it. */
export function registerFood(def: FoodDef): void {
  if (FOODS[def.id]) return;
  const d = sameShape(def);
  FOODS[d.id] = d;
  F.push(d);
}
