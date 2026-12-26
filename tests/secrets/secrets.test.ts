import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../../src/sim/content.ts';
import { SECRETS } from '../../src/sim/secrets.ts';
import { HUNTS } from './hunters.ts';
import { hunt } from './run.ts';

const seeds: Record<string, number[]> = JSON.parse(readFileSync(new URL('./seeds.json', import.meta.url), 'utf8'));
/** these two need a browser: they are about the screens, not the sim */
const BROWSER = ['S33', 'S34'];
const FALLBACK = 120;

describe('secrets', () => {
  const ids = SECRETS.map((s) => s.id).filter((id) => !BROWSER.includes(id));
  it('has the whole list registered, each with a hunter', () => {
    expect(SECRETS.length).toBe(34 + 14 + 8);
    expect(ids.filter((id) => !HUNTS[id])).toEqual([]);
  });
  for (const id of ids) {
    it(`${id} is reached by playing`, () => {
      const tried = [...(seeds[id] ?? []), ...Array.from({ length: FALLBACK }, (_, i) => i + 1)];
      const deadline = Date.now() + 60_000;
      const found = tried.some((seed) => Date.now() < deadline && hunt(id, seed).found);
      expect(found, `${id}: no seed reached it`).toBe(true);
    }, 90_000);
  }
  it('plays the same way twice with content loaded', () => {
    for (const id of ['S01', 'S03', 'R02']) expect(hunt(id, seeds[id][0])).toEqual(hunt(id, seeds[id][0]));
  }, 60_000);
});
