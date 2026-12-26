/** Versioned localStorage save. Survives updates, survives storage being blocked, never throws. */
import type { SaveData, Settings } from '../contracts.ts';

export const SAVE_KEY = 'mouthfeel.save';
export const SAVE_VERSION = 1;

export const DEFAULT_SETTINGS: Settings = {
  master: 0.8, music: 0.75, sfx: 0.9, muted: false, calm: 'auto', perf: false, haptics: true, gain: 1,
};

export function blankSave(): SaveData {
  return {
    v: SAVE_VERSION, runs: 0, best: 0, bestTime: 0, bestBy: {}, playSeconds: 0, settings: { ...DEFAULT_SETTINGS }, host: 'dennis', hosts: ['dennis'],
    foods: {}, flavours: {}, recipes: {}, habits: {}, secrets: {}, deaths: {}, totals: {}, daily: {}, carry: {}, seenWarning: false,
  };
}

/** Each entry lifts a save from version n to n+1. Add, never edit. */
const MIGRATIONS: Record<number, (s: any) => any> = {};

const num = (v: unknown, d: number, lo = -Infinity, hi = Infinity): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const counts = (v: unknown): Record<string, number> => {
  const o: Record<string, number> = {};
  if (v && typeof v === 'object') for (const [k, n] of Object.entries(v)) if (typeof n === 'number' && Number.isFinite(n)) o[k] = n;
  return o;
};

/** Take whatever is there and return something valid, keeping every field that makes sense. */
export function repairSave(raw: any): SaveData {
  const b = blankSave();
  if (!raw || typeof raw !== 'object') return b;
  let s = raw;
  let v = num(s.v, 0);
  while (v < SAVE_VERSION && MIGRATIONS[v]) {
    s = MIGRATIONS[v](s);
    v++;
  }
  b.runs = num(s.runs, 0, 0);
  b.best = num(s.best, 0, 0);
  b.bestTime = num(s.bestTime, 0, 0);
  b.playSeconds = num(s.playSeconds, 0, 0);
  b.bestBy = counts(s.bestBy);
  b.foods = counts(s.foods);
  b.flavours = counts(s.flavours);
  b.recipes = counts(s.recipes);
  b.habits = counts(s.habits);
  b.secrets = counts(s.secrets);
  b.deaths = counts(s.deaths);
  b.totals = counts(s.totals);
  b.daily = counts(s.daily);
  if (s.carry && typeof s.carry === 'object') {
    for (const [k, x] of Object.entries(s.carry)) if (typeof x === 'string' || typeof x === 'number') b.carry[k] = x;
  }
  if (Array.isArray(s.hosts)) b.hosts = [...new Set(['dennis', ...s.hosts.filter((h: unknown): h is string => typeof h === 'string')])];
  b.host = typeof s.host === 'string' && b.hosts.includes(s.host) ? s.host : 'dennis';
  b.seenWarning = s.seenWarning === true;
  const t = s.settings ?? {};
  const d = DEFAULT_SETTINGS;
  b.settings = {
    master: num(t.master, d.master, 0, 1), music: num(t.music, d.music, 0, 1), sfx: num(t.sfx, d.sfx, 0, 1), muted: t.muted === true,
    calm: t.calm === 'on' || t.calm === 'off' ? t.calm : 'auto', perf: t.perf === true, haptics: t.haptics !== false, gain: num(t.gain, 1, 0.5, 2),
  };
  return b;
}

let memory: string | null = null;
export function loadSave(): SaveData {
  try {
    memory = localStorage.getItem(SAVE_KEY) ?? memory;
  } catch {
    /* storage blocked: play on, forget later */
  }
  if (!memory) return blankSave();
  try {
    return repairSave(JSON.parse(memory));
  } catch {
    return blankSave();
  }
}
export function persist(s: SaveData): void {
  memory = JSON.stringify(s);
  try {
    localStorage.setItem(SAVE_KEY, memory);
  } catch {
    /* full or blocked */
  }
}

/** The previous game at this address left things behind. */
export function clearOldGame(): void {
  try {
    localStorage.removeItem('meadow_save_data');
  } catch {
    /* blocked */
  }
  try {
    indexedDB.deleteDatabase('meadow_db');
  } catch {
    /* blocked */
  }
}
