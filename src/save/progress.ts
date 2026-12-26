/** What a run means: codex counters, unlocks, and the one thing the player was closest to. */
import type { RunSummary, SaveData } from '../contracts.ts';
import type { Sim } from '../sim/sim.ts';
import { FOODS } from '../sim/foods.ts';
import { HOSTS } from '../sim/rules.ts';
import { SECRETS } from '../sim/secrets.ts';
import { verdictFor } from '../game/verdict.ts';

interface Unlock {
  host: string;
  need: number;
  have(s: SaveData): number;
  unit: string;
}
const food = (s: SaveData, id: string): number => s.foods[id] ?? 0;
export const UNLOCKS: Unlock[] = [
  { host: 'nan', need: 6, have: (s) => s.totals.teethLost ?? 0, unit: 'teeth lost' },
  { host: 'baby', need: 10, have: (s) => food(s, 'milk'), unit: 'milk bubbles' },
  { host: 'shark', need: 5, have: (s) => s.totals.bestCourse ?? 0, unit: 'courses in one sitting' },
  { host: 'count', need: 8, have: (s) => food(s, 'garlic'), unit: 'cloves of garlic' },
  { host: 'horse', need: 40, have: (s) => food(s, 'carrot'), unit: 'carrots' },
  { host: 'dentist', need: 500000, have: (s) => s.best, unit: 'points in one run' },
  { host: 'hen', need: 30, have: (s) => food(s, 'egg'), unit: 'eggs' },
  { host: 'snail', need: 20, have: (s) => Object.keys(s.secrets).length, unit: 'discoveries' },
];

export function applyUnlocks(s: SaveData): string[] {
  const got: string[] = [];
  for (const u of UNLOCKS) {
    if (!s.hosts.includes(u.host) && u.have(s) >= u.need) {
      s.hosts.push(u.host);
      got.push(u.host);
    }
  }
  return got;
}

const add = (o: Record<string, number>, k: string, n: number): void => {
  o[k] = (o[k] ?? 0) + n;
};

/** Events the save cares about while a run is going on. Returns true the first time a secret is found. */
export function noteDiscovery(s: SaveData, id: string): boolean {
  const first = !s.secrets[id];
  add(s.secrets, id, 1);
  return first;
}

export function applyRun(s: SaveData, sim: Sim, daily: string, found: string[], newHabits: readonly string[]): RunSummary {
  const st = sim.stats;
  const before = s.best;
  s.runs++;
  s.playSeconds += sim.time;
  for (const [id, n] of Object.entries(sim.eaten)) add(s.foods, id, n);
  for (const id of newHabits) add(s.habits, id, 1);
  add(s.totals, 'crushed', st.crushed);
  add(s.totals, 'teethLost', sim.teeth.filter((t) => !t.alive && !sim.host.gone.includes(t.i)).length);
  add(s.totals, 'spits', st.spits);
  add(s.totals, 'shaves', st.shaves);
  add(s.totals, 'golden', st.golden);
  add(s.totals, 'rings', st.rings);
  s.totals.bestCourse = Math.max(s.totals.bestCourse ?? 0, sim.course);
  s.totals.bestMouthful = Math.max(s.totals.bestMouthful ?? 0, st.bestMouthful);
  s.totals.bestStreak = Math.max(s.totals.bestStreak ?? 0, st.bestStreak);
  const d = sim.death ?? { cause: 'odd' as const, by: '' };
  add(s.deaths, d.cause + ':' + d.by, 1);
  s.best = Math.max(s.best, sim.score);
  s.bestTime = Math.max(s.bestTime, sim.time);
  s.bestBy[sim.host.id] = Math.max(s.bestBy[sim.host.id] ?? 0, sim.score);
  if (daily) s.daily[daily] = Math.max(s.daily[daily] ?? 0, sim.score);
  // the food that keeps doing this to him
  let nemesis = '';
  let worst = 2;
  for (const [k, n] of Object.entries(s.deaths)) {
    const id = k.startsWith('choke:') ? k.slice(6) : '';
    if (id && FOODS[id]?.cls === 'food' && n > worst) {
      worst = n;
      nemesis = id;
    }
  }
  s.carry = { ...(nemesis && !s.secrets.S29 ? { nemesis } : {}), lastCause: d.cause, lastBy: d.by, lastScore: sim.score, ...sim.carryOut };
  const unlocked = applyUnlocks(s);
  const v = verdictFor(sim);
  return {
    host: sim.host.id, daily, seed: sim.seed, score: sim.score, best: s.best, newBest: sim.score > before && s.runs > 1, time: sim.time, course: sim.course,
    courseName: sim.courseDef.name, verdict: v.verdict, because: v.because, icon: v.icon, closest: closestThing(s, sim, before, unlocked.length > 0), found, unlocked,
    bestMouthful: st.bestMouthful,
  };
}

/** One thing only: whatever the player nearly had. */
export function closestThing(s: SaveData, sim: Sim, before: number, justOpened = false): RunSummary['closest'] {
  const list: { label: string; progress: number; detail: string; w: number }[] = [];
  if (before > 0 && sim.score < before) {
    const gap = before - sim.score;
    list.push({ label: 'Your record', progress: sim.score / before, detail: `${gap.toLocaleString('en')} short of ${before.toLocaleString('en')}`, w: 1.04 });
  }
  for (const u of UNLOCKS) {
    if (s.hosts.includes(u.host)) continue;
    const have = Math.min(u.have(s), u.need);
    if (!have) continue;
    list.push({ label: justOpened ? 'And another mouth' : 'A new mouth', progress: have / u.need, detail: `${have.toLocaleString('en')} of ${u.need.toLocaleString('en')} ${u.unit}`, w: 1 });
  }
  if (sim.phase === 'dead' && sim.course < 10 && sim.quota > 0) {
    const p = Math.min(1, sim.appetite / sim.quota);
    if (p < 1) list.push({ label: `The bell for course ${sim.course + 1}`, progress: p, detail: `${sim.quota - sim.appetite} more bites`, w: 0.8 });
  }
  const known = Object.keys(s.secrets).length;
  if (known && known < SECRETS.length) list.push({ label: 'Discoveries', progress: known / SECRETS.length, detail: `${known} of ${SECRETS.length} found`, w: 0.55 });
  const untasted = Object.values(FOODS).filter((f) => f.cls === 'loud' && !s.foods[f.id]).length;
  if (untasted) list.push({ label: 'Flavours', progress: 1 - untasted / 13, detail: `${untasted} he has not tried`, w: 0.6 });
  list.sort((a, b) => b.progress * b.w - a.progress * a.w);
  const top = list[0] ?? { label: 'A first record', progress: 1, detail: 'That was it. Beat it.' };
  return { label: top.label, progress: Math.min(1, top.progress), detail: top.detail };
}
export const hostName = (id: string): string => HOSTS.find((h) => h.id === id)?.name ?? id;
