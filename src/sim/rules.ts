/** Flavours (rule flips), habits (run-long perks), courses and mouths. Data plus the one function that turns it into numbers. */
import type { FlavourId } from './foods.ts';

export interface FlavourDef {
  id: FlavourId;
  word: string;
  rule: string;
}

export const FLAVOURS: Record<FlavourId, FlavourDef> = {
  hot: { id: 'hot', word: 'HOT', rule: 'double pay, no patience' },
  sour: { id: 'sour', word: 'SOUR', rule: 'the walls pucker in' },
  cold: { id: 'cold', word: 'COLD', rule: 'you skid' },
  fizz: { id: 'fizz', word: 'FIZZ', rule: 'dinner falls up' },
  sweet: { id: 'sweet', word: 'SWEET', rule: 'everything sticks' },
  bitter: { id: 'bitter', word: 'BITTER', rule: 'twice as many bites' },
  funk: { id: 'funk', word: 'FUNK', rule: 'food changes its mind' },
  mint: { id: 'mint', word: 'MINT', rule: 'every bite breathes out' },
  booze: { id: 'booze', word: 'BOOZE', rule: 'down is where you lean' },
  garlic: { id: 'garlic', word: 'GARLIC', rule: 'food runs from you' },
  metal: { id: 'metal', word: 'METAL', rule: 'loaded teeth conduct' },
  numb: { id: 'numb', word: 'NUMB', rule: 'no pain, no brakes' },
  gum: { id: 'gum', word: 'GUM', rule: 'every other bite sticks' },
};
export const FLAVOUR_IDS = Object.keys(FLAVOURS) as FlavourId[];

export interface HabitDef {
  id: string;
  name: string;
  rule: string;
}
export const HABITS: HabitDef[] = [
  { id: 'gold', name: 'Gold tooth', rule: 'one molar pays x5' },
  { id: 'long', name: 'Long tongue', rule: 'you move faster' },
  { id: 'syrup', name: 'Syrup spit', rule: 'carry two more' },
  { id: 'grinder', name: 'Night grinder', rule: 'each bite chews twice' },
  { id: 'lisp', name: 'Lisp', rule: 'no front teeth, safe way out' },
  { id: 'dribble', name: 'Dribbler', rule: 'food falls slower' },
  { id: 'gullet', name: 'Wide gullet', rule: 'throat holds one more' },
  { id: 'iron', name: 'Iron fillings', rule: 'teeth never crack' },
  { id: 'lip', name: 'Stiff upper lip', rule: 'survive one last bite' },
  { id: 'messy', name: 'Messy eater', rule: 'twice the golden crumbs' },
  { id: 'arm', name: 'Cricket arm', rule: 'thrown food pays triple' },
  { id: 'bigmouth', name: 'Big mouth', rule: 'mouthfuls start at two' },
  { id: 'nerve', name: 'Bad nerve', rule: 'close shaves pay x4' },
  { id: 'palate', name: 'Loud palate', rule: 'flavours last longer, pay more' },
  { id: 'slow', name: 'Slow chewer', rule: 'the jaw relaxes a little' },
  { id: 'ptoo', name: 'Marksman', rule: 'spitting danger out pays x10' },
];
export const HABIT_BY_ID: Record<string, HabitDef> = {};
for (const h of HABITS) HABIT_BY_ID[h.id] = h;

export interface CourseDef {
  id: string;
  name: string;
  food: string[];
  loud: string[];
  hazard: string[];
}
/** The first course is always the first. The rest are dealt in a new order every run. */
export const FIRST_COURSE: CourseDef = {
  id: 'nibbles', name: 'NIBBLES', food: ['toast', 'grape', 'tomato', 'cheese'], loud: ['lemon', 'chilli', 'lolly', 'sherbet'], hazard: [],
};
export const COURSES: CourseDef[] = [
  { id: 'fish', name: 'SOMETHING FISHY', food: ['prawn', 'sushi', 'egg', 'oyster', 'toast'], loud: ['lemon', 'mintleaf', 'lolly', 'garlic'], hazard: ['bone'] },
  { id: 'bbq', name: 'THE BARBECUE', food: ['sausage', 'potato', 'meatball', 'tomato', 'carrot'], loud: ['chilli', 'garlic', 'baba', 'foil'], hazard: ['coal', 'wasp'] },
  { id: 'mains', name: 'MAINS', food: ['steak', 'potato', 'broccoli', 'carrot', 'dumpling'], loud: ['coffee', 'chilli', 'foil', 'clove'], hazard: ['banger', 'bone'] },
  { id: 'board', name: 'THE CHEESEBOARD', food: ['cheese', 'grape', 'walnut', 'pretzel', 'olive'], loud: ['bluecheese', 'baba', 'bluecheese', 'honey'], hazard: ['wasp'] },
  { id: 'pudding', name: 'PUDDING', food: ['doughnut', 'cake', 'cherry', 'toffee', 'gobstopper'], loud: ['honey', 'sherbet', 'gumball', 'lolly'], hazard: ['banger', 'wasp'] },
  { id: 'coffee', name: 'COFFEE & REGRET', food: ['biscuit', 'toffee', 'cake', 'milk', 'walnut'], loud: ['coffee', 'mintleaf', 'clove', 'gumball'], hazard: ['coal', 'banger'] },
];

export interface HostDef {
  id: string;
  name: string;
  line: string;
  /** what the codex says while it is still locked */
  hint: string;
  bpm: number;
  /** teeth that are missing from the start (ring index 0..15) */
  gone: number[];
  /** teeth start with this much health */
  toothHp: number;
  extra?: string[];
  mods?: Partial<Mods>;
}

const only = (...keep: number[]): number[] => Array.from({ length: 16 }, (_, i) => i).filter((i) => !keep.includes(i));

export const HOSTS: HostDef[] = [
  { id: 'dennis', name: 'Dennis', line: 'Has never once chewed thirty times.', hint: '', bpm: 122, gone: [], toothHp: 3 },
  { id: 'nan', name: 'Nan', line: 'Those are not her teeth.', hint: 'Lose some. Lose some more.', bpm: 108, gone: [3, 6, 9, 12], toothHp: 2, mods: { grav: 0.88, score: 1.3 } },
  { id: 'baby', name: 'The Baby', line: 'Four teeth and a plan.', hint: 'Drink up.', bpm: 100, gone: only(6, 7, 8, 9), toothHp: 9, mods: { grav: 0.62, spawn: 0.72, score: 2.2 } },
  { id: 'shark', name: 'Craig', line: 'A shark. He grows them back.', hint: 'Stay for the fifth course.', bpm: 138, gone: [], toothHp: 1, mods: { score: 1.5 } },
  { id: 'count', name: 'The Count', line: 'Two good teeth and an allergy.', hint: 'Breath nobody would sit next to.', bpm: 118, gone: [], toothHp: 3, mods: { score: 1.2 } },
  { id: 'horse', name: 'Gerald', line: 'A horse. Chews sideways, like all of them.', hint: 'Good for the eyes. Good for him.', bpm: 104, gone: [], toothHp: 5, mods: { score: 1.3 } },
  { id: 'dentist', name: 'The Dentist', line: 'All gold. All his own work.', hint: 'Money. A lot of it.', bpm: 128, gone: [], toothHp: 1, mods: { score: 0.55 } },
  { id: 'hen', name: 'Margaret', line: 'Rarer than you were told.', hint: 'Which came first?', bpm: 132, gone: only(7, 8), toothHp: 99, mods: { score: 3.2, spawn: 0.7, grav: 0.72 } },
  { id: 'snail', name: 'Snail', line: 'Fourteen thousand teeth. No hurry.', hint: 'Know everything. Nearly.', bpm: 92, gone: [], toothHp: 6, mods: { grav: 0.55, speed: 0.8, score: 1.8 } },
];
export function hostById(id: string): HostDef {
  return HOSTS.find((h) => h.id === id) ?? HOSTS[0];
}

/** Every number the rules may bend. Recomputed only when something changes. */
export interface Mods {
  tempo: number;
  score: number;
  grav: number; // multiplier
  gravUp: number; // 0 down, 1 up
  lean: number; // 1: gravity follows the tongue
  ring: number; // ring scale
  spawn: number;
  speed: number;
  damp: number;
  carry: number;
  repel: number; // 1: food avoids the tongue
  double: number; // 1: extra slam per bar
  chew: number; // chews per slam
  funk: number;
  breath: number;
  chain: number;
  numb: number;
  gum: number;
  heat: number; // heat gained per slam
  lumps: number; // throat capacity
  hardTeeth: number;
  mouthful: number; // starting mouthful
  toss: number;
  shave: number;
  crumbs: number;
  spit: number;
  flavourLen: number;
  flavourPay: number;
  frontGone: number;
}

const BASE: Mods = {
  tempo: 1, score: 1, grav: 1, gravUp: 0, lean: 0, ring: 1, spawn: 1, speed: 1, damp: 0.92, carry: 3, repel: 0, double: 0,
  chew: 1, funk: 0, breath: 0, chain: 0, numb: 0, gum: 0, heat: 0, lumps: 3, hardTeeth: 0, mouthful: 0, toss: 1.5, shave: 1,
  crumbs: 1, spit: 1, flavourLen: 1, flavourPay: 1, frontGone: 0,
};
export function newMods(): Mods {
  return { ...BASE };
}

export function computeMods(out: Mods, host: HostDef, habits: readonly string[], active: readonly { id: FlavourId; level: number }[]): void {
  Object.assign(out, BASE, host.mods);
  for (const h of habits) {
    switch (h) {
      case 'long': out.speed *= 1.3; break;
      case 'syrup': out.carry += 2; break;
      case 'grinder': out.chew += 1; break;
      case 'lisp': out.frontGone = 1; break;
      case 'dribble': out.grav *= 0.7; break;
      case 'gullet': out.lumps += 1; break;
      case 'iron': out.hardTeeth = 1; break;
      case 'messy': out.crumbs *= 2; break;
      case 'arm': out.toss = 3; break;
      case 'bigmouth': out.mouthful += 1; break;
      case 'nerve': out.shave *= 4; break;
      case 'palate': out.flavourLen *= 1.5; out.flavourPay *= 1.5; break;
      case 'slow': out.tempo *= 0.88; break;
      case 'ptoo': out.spit *= 10; break;
    }
  }
  for (const f of active) {
    switch (f.id) {
      case 'hot': out.tempo *= 1.16; out.score *= 1 + f.level; out.heat += 0.085 * f.level; out.speed *= 1.1; break;
      case 'sour': out.ring *= 0.82; out.score *= 1.4; break;
      case 'cold': out.damp *= 0.28; out.speed *= 0.62; out.grav *= 0.72; out.tempo *= 0.9; break;
      case 'fizz': out.gravUp = out.gravUp ? 0 : 1; break;
      case 'sweet': out.carry += 4; out.score *= 1.2; break;
      case 'bitter': out.double = 1; out.spawn *= 1.25; out.score *= 1.5; break;
      case 'funk': out.funk = 1; out.score *= 1.3; break;
      case 'mint': out.breath = 1; break;
      case 'booze': out.lean = 1; out.score *= 1.4; break;
      case 'garlic': out.repel = 1; out.grav *= 0.5; out.score *= 1.6; break;
      case 'metal': out.chain = 1; break;
      case 'numb': out.numb = 1; out.speed *= 0.6; break;
      case 'gum': out.gum = 1; break;
    }
    if (out.flavourPay > 1) out.score *= out.flavourPay;
  }
}
