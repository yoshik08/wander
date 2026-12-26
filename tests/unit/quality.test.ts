import { describe, expect, it } from 'vitest';
import { QualityGovernor } from '../../src/game/quality.ts';

describe('quality governor', () => {
  it('gives up effects before resolution', () => {
    const g = new QualityGovernor();
    const seen = [g.current(2)];
    for (let i = 0; i < 4000; i++) if (g.frame(34, 2)) seen.push(g.current(2));
    const firstSmaller = seen.findIndex((q) => q.scale < 2);
    expect(firstSmaller).toBeGreaterThan(0);
    expect(seen[firstSmaller - 1].fx).toBeLessThanOrEqual(1);
    for (let i = 1; i < seen.length; i++) {
      expect(seen[i].fx).toBeLessThanOrEqual(seen[i - 1].fx);
      expect(seen[i].scale).toBeLessThanOrEqual(seen[i - 1].scale);
    }
    expect(seen.at(-1)).toEqual({ fx: 0, scale: 0.8 });
  });
  it('is not moved by one tab-switch frame', () => {
    const g = new QualityGovernor();
    for (let i = 0; i < 600; i++) g.frame(16.7, 2);
    const before = [g.rung, g.target];
    expect(g.frame(5000, 2)).toBe(false);
    expect([g.rung, g.target]).toEqual(before);
    for (let i = 0; i < 60; i++) expect(g.frame(16.7, 2)).toBe(false);
    expect(g.rung).toBe(0);
  });
});
