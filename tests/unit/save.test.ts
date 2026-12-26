import { afterEach, describe, expect, it, vi } from 'vitest';
import { blankSave, DEFAULT_SETTINGS, repairSave, SAVE_KEY, SAVE_VERSION } from '../../src/save/save.ts';

/** save.ts remembers the last string it saw, so every storage case needs a fresh copy of the module */
const fresh = async () => (vi.resetModules(), await import('../../src/save/save.ts'));
afterEach(() => vi.unstubAllGlobals());

describe('save repair and migration', () => {
  it('turns junk into a blank save', () => {
    for (const x of [null, undefined, 3, 'x', true]) expect(repairSave(x)).toEqual(blankSave());
  });
  it('keeps what makes sense and clamps the rest', () => {
    const s = repairSave({ runs: 4, best: NaN, playSeconds: -5, foods: { a: 2, b: 'x' }, hosts: ['q', 7], host: 'nobody', settings: { master: 9, calm: 'loud', muted: true } });
    expect([s.runs, s.best, s.playSeconds, s.host]).toEqual([4, 0, 0, 'dennis']);
    expect(s.foods).toEqual({ a: 2 });
    expect(s.hosts).toEqual(['dennis', 'q']);
    expect(s.settings).toEqual({ ...DEFAULT_SETTINGS, master: 1, muted: true });
  });
  it('lifts an unversioned save to the current version', () => {
    const s = repairSave({ best: 120 });
    expect([s.v, s.best]).toEqual([SAVE_VERSION, 120]);
  });
});

describe('storage', () => {
  it('round trips', async () => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) });
    const a = await fresh();
    a.persist({ ...a.blankSave(), best: 7 });
    expect(m.has(SAVE_KEY)).toBe(true);
    expect((await fresh()).loadSave().best).toBe(7);
  });
  it('survives corrupt text', async () => {
    vi.stubGlobal('localStorage', { getItem: () => '{not json', setItem: () => 0 });
    expect((await fresh()).loadSave()).toEqual(blankSave());
  });
  it('plays on when storage is blocked', async () => {
    const no = () => {
      throw new Error('SecurityError');
    };
    vi.stubGlobal('localStorage', { getItem: no, setItem: no, removeItem: no });
    const a = await fresh();
    expect(a.loadSave()).toEqual(a.blankSave());
    expect(() => a.persist({ ...a.blankSave(), runs: 2 })).not.toThrow();
    expect(a.loadSave().runs).toBe(2);
    expect(() => a.clearOldGame()).not.toThrow();
  });
});
