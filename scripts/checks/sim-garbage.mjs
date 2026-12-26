// Run with --expose-gc --max-semi-space-size=512. Prints the bytes one simulation step allocates once the engine has optimised it.
import { Sim } from '../../src/sim/sim.ts';
import '../../src/sim/content.ts';

const s = new Sim({ seed: 8 });
s.die = () => {};
const input = { tx: 0, ty: 0, act: false };
const run = (n) => {
  for (let i = 0; i < n; i++) {
    if (s.phase !== 'rush') {
      s.course = 9;
      s.phase = 'course';
      s.startRush();
    }
    input.tx = Math.sin(s.steps * 0.03) * 90;
    input.ty = Math.sin(s.steps * 0.05) * 90;
    s.step(input);
  }
};
run(40000);
globalThis.gc();
const before = process.memoryUsage().heapUsed;
run(6000);
console.log(Math.round((process.memoryUsage().heapUsed - before) / 6000));
