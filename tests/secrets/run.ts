import { HOME_X, HOME_Y } from '../../src/sim/ring.ts';
/** Plays a hunt in node: the earlier runs first, each handed on through the same code the game uses to save. */
import '../../src/sim/content.ts';
import { Sim } from '../../src/sim/sim.ts';
import { blankSave } from '../../src/save/save.ts';
import { applyRun, noteDiscovery } from '../../src/save/progress.ts';
import type { SaveData } from '../../src/contracts.ts';
import { driver, earlierSeed, HUNTS, optionsFor } from './hunters.ts';

export interface Result { found: boolean; steps: number; why: string }

function play(name: string, seed: number, save: SaveData, target: string): Result & { sim: Sim } {
  const h = HUNTS[name];
  const sim = new Sim({ ...optionsFor(h, seed), runs: save.runs, carry: save.carry, known: new Set(Object.keys(save.secrets)) });
  sim.step({ tx: HOME_X, ty: HOME_Y, act: false }); // the game does the same the moment a run starts
  const think = driver(name, seed);
  const isGoal = name === target;
  let done = false;
  const found: string[] = [];
  // an earlier run is over only when he is
  const limit = Math.round((h.max + (isGoal ? 0 : 90)) * 120);
  while (sim.phase !== 'dead' && sim.steps < limit && !(isGoal && done)) {
    sim.step(think(sim));
    for (let i = 0; i < sim.eventCount; i++) {
      const e = sim.events[i];
      if (e.type !== 'discover') continue;
      found.push(e.s);
      noteDiscovery(save, e.s);
      if (e.s === target) done = true;
    }
    if (!isGoal && !done && h.goal!(sim)) done = true;
  }
  if (!isGoal) applyRun(save, sim, '', found, sim.habits);
  const ok = isGoal ? done : done && sim.phase === 'dead';
  return { sim, found: ok, steps: sim.steps, why: `${sim.death ? sim.death.cause + ':' + sim.death.by : 'alive'} t=${sim.time | 0} course=${sim.course}` };
}

export function hunt(id: string, seed: number): Result {
  const save = blankSave();
  const earlier = HUNTS[id].earlier ?? [];
  for (let n = 0; n < earlier.length; n++) {
    const r = play(earlier[n], earlierSeed(seed, n), save, id);
    const host = HUNTS[id].host;
    if (n === earlier.length - 1 && host && !save.hosts.includes(host)) return { found: false, steps: r.steps, why: 'mouth still locked' };
    if (!r.found) return { found: false, steps: r.steps, why: `earlier ${earlier[n]} ${r.why}` };
  }
  const r = play(id, seed, save, id);
  return { found: r.found, steps: r.steps, why: r.why };
}
