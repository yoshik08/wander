import { expect, test } from 'vitest';
import '../../src/sim/content.ts';
import { Sim } from '../../src/sim/sim.ts';
import { STEP } from '../../src/sim/types.ts';
import { Bot } from '../bots.ts';

// 30, 39, 71 and 88 once hung about for ever: food that would neither be eaten nor fall, and no room for more
test.each([30, 39, 71, 88, 1, 2, 3, 4, 5, 6])('a good player still loses in the end (seed %i)', (seed) => {
  const s = new Sim({ seed: seed * 7919 + 13 });
  const b = new Bot('skilled', seed);
  let course = 1;
  let since = 0;
  while (s.phase !== 'dead' && s.time < 1500) {
    s.step(b.think(s, STEP));
    if (s.course !== course) {
      course = s.course;
      since = s.time;
    }
    // no course may take more than three minutes
    if (s.time - since > 180) break;
  }
  expect(s.time - since).toBeLessThan(180);
});
