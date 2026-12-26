import { describe, expect, it } from 'vitest';
import '../../src/sim/content.ts';
import { HOSTS } from '../../src/sim/rules.ts';
import { Sim } from '../../src/sim/sim.ts';
import { STEP, type Phase } from '../../src/sim/types.ts';
import { Bot } from '../bots.ts';

/** longest a phase may last, seconds */
const LIMIT: Record<Phase, number> = { course: 300, rush: 30, burp: 8, calm: 40, dead: Infinity };

describe('every mouth', () => {
  for (const host of HOSTS) {
    it(`${host.id}: 40 seeds, every phase ends`, () => {
      const stuck: string[] = [];
      for (let seed = 1; seed <= 40; seed++) {
        const s = new Sim({ seed, host: host.id, runs: 9 });
        const bot = new Bot('skilled', seed);
        let phase = s.phase;
        let since = 0;
        while (s.phase !== 'dead' && s.time < 240) {
          s.step(bot.think(s, STEP));
          if (s.phase !== phase) {
            phase = s.phase;
            since = s.time;
          } else if (s.time - since > LIMIT[phase]) {
            stuck.push(`${seed}:${phase}`);
            break;
          }
        }
        expect(Number.isFinite(s.score + s.tongue.x + s.tongue.y)).toBe(true);
      }
      expect(stuck).toEqual([]);
    }, 120_000);
  }
});
