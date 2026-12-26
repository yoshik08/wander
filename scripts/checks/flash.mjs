// Photosensitivity: every frame of the loudest moments, 1/60 s of game time apart, on both screens, in normal and calm mode.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DESKTOP, PHONE, ROOT, injectKit, openGame } from '../lib.mjs';
import { clip, num } from './report.mjs';

const MAX = 3;

/** Every screen effect that content can ask for by name. Collected from the source, and never printed. */
export function effectNames() {
  const names = new Set();
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) walk(f);
      else if (e.name.endsWith('.ts')) for (const m of readFileSync(f, 'utf8').matchAll(/['"`]fx:([a-z][\w-]*)/gi)) names.add(m[1]);
    }
  };
  walk(path.join(ROOT, 'src'));
  return [...names].sort();
}

/** The meter first: it has to call the bad sequences bad. */
export async function meter({ browser, url, report }) {
  const p = await openGame(browser, url, DESKTOP);
  await report.guard('flash', 'self-test of the meter', async () => {
    await injectKit(p);
    const r = await p.evaluate(() => __KIT__.selfTest());
    const wrong = r.filter((x) => x.got !== x.expect);
    report.row('flash', 'self-test of the meter on synthetic sequences', r.length >= 15 && !wrong.length, wrong.length ? wrong.map((x) => x.name).join(', ') : `${r.length} of ${r.length} judged correctly`, 'all');
  });
  await p.context().close();
}

export const JOBS = [
  { dev: DESKTOP, calm: false }, { dev: DESKTOP, calm: true }, { dev: PHONE, calm: false }, { dev: PHONE, calm: true },
  // one lucky run proves nothing: other runs, and the second and third rush of each (added 2026-12-26, when one seed had hidden a 6.5)
  { dev: DESKTOP, calm: false, seed: 28, late: 2 }, { dev: DESKTOP, calm: false, seed: 19, late: 2 }, { dev: DESKTOP, calm: true, seed: 3, late: 2 }, { dev: PHONE, calm: false, seed: 7, late: 2 },
];
export async function flash({ browser, url, report, dir, sabotage = false }, { dev, calm, seed = 41, late = 0 }) {
  const who = `${dev.name}, ${calm ? 'calm mode' : 'normal'}${late ? `, late rushes, run ${seed}` : ''}`;
  // calm mode is switched on the way a player's system does it
  const p = await openGame(browser, url, dev, '?debug=1', { reducedMotion: calm ? 'reduce' : 'no-preference' });
  await report.guard('flash', who, async () => {
    await injectKit(p);
    if ((await p.evaluate(() => __GAME_DEBUG__.calm)) !== calm) throw new Error('calm mode does not follow prefers-reduced-motion');
    const r = await p.evaluate(([fx, seed, bad, late]) => __KIT__.flashRun(fx, seed, bad, late), [effectNames(), seed, sabotage, late]);
    for (const [k, what] of [['general', 'flashes'], ['red', 'red flashes']]) {
      const w = r[k];
      report.row('flash', `${who}: worst ${what} in any second`, w.flashes <= MAX, w.flashes > 0 ? `${num(w.flashes)} (${w.rule} rule, ${w.scene}, window at ${w.x},${w.y}, ${num(w.t / 1000)} s)` : '0 over 25 % of a window', `<= ${MAX}`);
    }
    report.facts[`flash_${dev.name}${calm ? '_calm' : ''}${late ? `_late${seed}` : ''}`] = { frames: r.frames, motion: r.motion, general: r.general, red: r.red, cellPx: r.cell };
    if (r.sheet) {
      const f = path.join(dir, `flash-${dev.name}${calm ? '-calm' : ''}${late ? `-late${seed}` : ''}.png`);
      writeFileSync(f, Buffer.from(r.sheet, 'base64'));
      report.note('flash', `${who}: contact sheet of the worst second`, path.relative(ROOT, f));
    }
    if (p.problems.length) report.row('flash', `${who}: no page errors`, false, clip([...new Set(p.problems)].join(' | '), 200), '0');
  });
  await p.context().close();
}
