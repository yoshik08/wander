import { parentPort, workerData } from 'node:worker_threads';
import { Sim } from '../src/sim/sim.ts';
import '../src/sim/content.ts';
import { Bot } from '../tests/bots.ts';
import { STEP } from '../src/sim/types.ts';

const { bot, from, to, host, max, tweak = {} } = workerData;
const out = [];
for (let seed = from; seed < to; seed++) {
  const s = new Sim({ seed: seed * 7919 + 13, host });
  const b = new Bot(bot, seed, tweak);
  const t0 = process.hrtime.bigint();
  while (s.phase !== 'dead' && s.time < max) s.step(b.think(s, STEP));
  const ns = Number(process.hrtime.bigint() - t0);
  out.push({
    seed, time: s.time, score: s.score, cause: s.death ? s.death.cause : 'alive', by: s.death ? s.death.by : '', course: s.course,
    us: ns / 1000 / s.steps, ...s.stats, habits: s.habits,
  });
}
parentPort.postMessage(out);
