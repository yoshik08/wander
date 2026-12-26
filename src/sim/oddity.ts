/** Plug-in points for content. The sim calls hooks; it never knows what is behind them. */
import type { Sim, Slam } from './sim.ts';
import type { FlavourId } from './foods.ts';
import type { Mods } from './rules.ts';
import type { Death, Food, Prop, Tooth } from './types.ts';

export interface Oddity {
  id: string;
  init?(s: Sim): void;
  mods?(s: Sim, m: Mods): void;
  step?(s: Sim, dt: number): void;
  bar?(s: Sim): void;
  /** the bar that starts at beat b has just been planned */
  plan?(s: Sim, b: number): void;
  /** return true to replace the next serving */
  serve?(s: Sim): boolean;
  act?(s: Sim, dx: number, dy: number): void;
  lick?(s: Sim, f: Food): void;
  crumb?(s: Sim, f: Food): void;
  golden?(s: Sim, p: Prop): void;
  seat?(s: Sim, f: Food, t: Tooth): void;
  slam?(s: Sim, slam: Slam, loaded: number): void;
  crush?(s: Sim, f: Food, t: Tooth, mouthful: number): void;
  /** food was pushed into the gap where a tooth is missing; return true if it was dealt with */
  gap?(s: Sim, f: Food, t: Tooth): boolean;
  /** return true if the food was dealt with */
  swallow?(s: Sim, f: Food): boolean;
  /** return true if it is not coming back */
  spit?(s: Sim, f: Food): boolean | void;
  gag?(s: Sim, id: string): void;
  hurt?(s: Sim, cause: Death['cause'], by: string): void;
  shave?(s: Sim): void;
  boom?(s: Sim, x: number, y: number): void;
  toothLost?(s: Sim, t: Tooth): void;
  flavour?(s: Sim, id: FlavourId): void;
  ring?(s: Sim, byPlayer: boolean): void;
  burp?(s: Sim): void;
  calm?(s: Sim): void;
  /** the tongue touched a prop the sim does not know; return true if handled */
  prop?(s: Sim, p: Prop): boolean;
  /** return true to cancel the death */
  dying?(s: Sim, cause: Death['cause'], by: string): boolean;
}
export type HookName = Exclude<keyof Oddity, 'id' | 'init'>;
const NAMES: HookName[] = [
  'mods', 'step', 'bar', 'plan', 'serve', 'act', 'lick', 'crumb', 'golden', 'seat', 'slam', 'crush', 'gap', 'swallow', 'spit', 'gag', 'hurt',
  'shave', 'boom', 'toothLost', 'flavour', 'ring', 'burp', 'calm', 'prop', 'dying',
];

const REGISTRY: Oddity[] = [];
export function registerOddity(o: Oddity): void {
  if (!REGISTRY.some((x) => x.id === o.id)) REGISTRY.push(o);
}
export function buildHooks(s: Sim): Record<HookName, Oddity[]> {
  const h = {} as Record<HookName, Oddity[]>;
  for (const n of NAMES) h[n] = REGISTRY.filter((o) => typeof o[n] === 'function');
  for (const o of REGISTRY) o.init?.(s);
  return h;
}
