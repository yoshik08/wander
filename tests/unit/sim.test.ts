import { describe, expect, it } from 'vitest';
import '../../src/sim/content.ts';
import { MAX_EVENTS, MAX_FOOD, MAX_PROPS, Sim } from '../../src/sim/sim.ts';
import { STEP } from '../../src/sim/types.ts';
import { Bot } from '../bots.ts';

function play(seed: number, steps: number): string {
  const s = new Sim({ seed });
  const bot = new Bot('skilled', seed);
  for (let i = 0; i < steps && s.phase !== 'dead'; i++) s.step(bot.think(s, STEP));
  return JSON.stringify([s.steps, s.score, s.phase, s.tongue, s.foods.filter((f) => f.alive).map((f) => [f.def.id, f.x, f.y, f.state]), s.stats]);
}

describe('sim', () => {
  it('is deterministic for a seed', () => {
    const a = play(7, 6000);
    expect(play(7, 6000)).toBe(a);
    expect(play(8, 6000)).not.toBe(a);
  });
  it('never grows its pools', () => {
    const s = new Sim({ seed: 1 });
    const made = Array.from({ length: MAX_FOOD + 40 }, () => s.spawnFood('grape', 0, 0, 0, 0));
    expect(made.filter(Boolean).length).toBeLessThanOrEqual(MAX_FOOD);
    expect(made.at(-1)).toBeNull();
    for (let i = 0; i < MAX_PROPS + 10; i++) s.addProp('x', 0, 0, 1, 1);
    for (let i = 0; i < MAX_EVENTS + 40; i++) s.emit('bar');
    expect([s.foods.length, s.props.length, s.events.length]).toEqual([MAX_FOOD, MAX_PROPS, MAX_EVENTS]);
    expect(s.eventCount).toBeLessThanOrEqual(MAX_EVENTS);
  });
});
