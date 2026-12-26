import type { FoodDef, FlavourId } from './foods.ts';

export const STEP = 1 / 120;

export interface SimInput {
  /** where the player wants the tip of the tongue, world units */
  tx: number;
  ty: number;
  /** flick: true for exactly one step */
  act: boolean;
}

export type FoodState = 'enter' | 'free' | 'carried' | 'seated' | 'flying';

export interface Food {
  alive: boolean;
  uid: number;
  def: FoodDef;
  flavour: FlavourId | '';
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  a: number;
  pa: number;
  va: number;
  hp: number;
  state: FoodState;
  /** seconds in this state */
  t: number;
  tooth: number;
  hold: number;
  tossed: boolean;
  returned: boolean;
  /** beat at which it goes off (0 = no fuse) */
  fuseAt: number;
  /** free slot for content */
  data: number;
}

export interface Tooth {
  i: number;
  /** rest geometry */
  bx: number;
  by: number;
  /** current geometry (pucker moves teeth) */
  x: number;
  y: number;
  nx: number;
  ny: number;
  w: number;
  kind: number;
  alive: boolean;
  hp: number;
  food: number; // index into foods, -1 empty
  gold: boolean;
  stuck: number; // bars it stays shut
  /** beat of the next slam that includes this tooth, Infinity if none */
  next: number;
  /** seconds left shut */
  closed: number;
  /** 0 rest .. 1 fully raised, for drawing */
  raise: number;
}

export interface Prop {
  alive: boolean;
  uid: number;
  kind: string;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  r: number;
  /** bars left, or Infinity */
  bars: number;
  data: number;
  s: string;
  t: number;
}

export type Phase = 'course' | 'rush' | 'burp' | 'calm' | 'dead';

/** What killed him. `by` is a food id, or '' for the teeth. */
export interface Death {
  cause: 'bite' | 'choke' | 'sting' | 'prick' | 'burn' | 'blast' | 'odd';
  by: string;
}

export type EventType =
  | 'spawn' | 'lick' | 'drop' | 'seat' | 'toss' | 'spit' | 'return'
  | 'slam' | 'chew' | 'crush' | 'mouthful' | 'streak' | 'streakBreak'
  | 'swallow' | 'gag' | 'clear' | 'hurt' | 'heal' | 'shave'
  | 'toothHit' | 'toothLost' | 'boom' | 'zap' | 'breath'
  | 'flavour' | 'flavourEnd' | 'recipe' | 'crumb' | 'golden'
  | 'bell' | 'ring' | 'rush' | 'burp' | 'calm' | 'habit' | 'course' | 'bar'
  | 'propIn' | 'propOut' | 'death' | 'discover' | 'odd';

export interface SimEvent {
  type: EventType;
  x: number;
  y: number;
  a: number;
  b: number;
  s: string;
}
