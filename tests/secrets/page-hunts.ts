/**
 * The same hunts inside the page, through real PointerEvents (injectModule(page, 'tests/secrets/page-hunts.ts', '__HUNTS__')).
 * Start from a fresh save. Fix the page clock to needs(id).month and .hour, play needs(id).earlier in order, then hunt(id).
 */
import { aim, click } from '../page-driver.ts';
import { driver, earlierSeed, HUNTS, optionsFor } from './hunters.ts';
import seeds from './seeds.json' with { type: 'json' };

const SEEDS = seeds as Record<string, number[]>;
const dbg = (): any => (window as any).__GAME_DEBUG__;

/** "S01/0" is the first of the runs that must come before S01. */
function parse(key: string): { id: string; name: string; seed: number; earlier: boolean } {
  const [id, n] = key.split('/');
  const seed = SEEDS[id]?.[0] ?? 1;
  return n === undefined ? { id, name: id, seed, earlier: false } : { id, name: HUNTS[id].earlier![+n], seed: earlierSeed(seed, +n), earlier: true };
}

export function needs(id: string): { host: string; hour: number; month: number; runs: number; earlier: string[] } {
  const h = HUNTS[id];
  const o = optionsFor(h, 0);
  const earlier = (h.earlier ?? []).map((_x, n) => `${id}/${n}`);
  return { host: o.host!, hour: o.hour!, month: o.month!, runs: earlier.length, earlier };
}

export async function hunt(key: string): Promise<{ found: boolean; seed: number; steps: number }> {
  const d = dbg();
  const { id, name, seed, earlier } = parse(key);
  const h = HUNTS[name];
  const think = driver(name, seed);
  const before = d.save.secrets[id] ?? 0;
  d.lockstep(false);
  d.save.host = h.host ?? 'dennis';
  d.setSeed(seed);
  // the death screen and the title both start a run on a press; give a screen a moment to accept it
  for (let i = 0; i < 40 && d.mode !== 'play'; i++) {
    click(0, 40);
    if (d.mode !== 'play') await new Promise((ok) => setTimeout(ok, 100));
  }
  // frames must run for the death screen to open up again; from here on only advance() moves the sim
  d.lockstep(true);
  const limit = (h.max + (earlier ? 90 : 0)) * 120;
  let steps = 0;
  let found = false;
  while (steps < limit && d.mode === 'play' && !found) {
    const inp = think(d.sim);
    if (inp.act) click(inp.tx, inp.ty);
    else aim(inp.tx, inp.ty);
    d.advance(1);
    steps++;
    if (!earlier) found = (d.save.secrets[id] ?? 0) > before;
    // let the page breathe
    if (steps % 6000 === 0) await new Promise((ok) => setTimeout(ok, 0));
  }
  if (earlier) found = d.mode === 'dead';
  d.lockstep(false);
  return { found, seed, steps };
}
