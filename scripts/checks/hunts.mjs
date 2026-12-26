// Hidden things, reached in the shipped build with nothing but input events. IDs and counts only: this output is not a spoiler.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DESKTOP, ROOT, injectModule, openGame, sleep } from '../lib.mjs';
import { clip } from './report.mjs';
import { tool } from './static.mjs';

const FILE = 'tests/secrets/page-hunts.ts';
/** What DESIGN.md promises. A discovery that nobody registered is as broken as one that cannot be reached. */
const PROMISED = 42 + 14 + 8;
/** These two happen outside the simulation, in the pause menu and on the title screen. */
const SHELL = {
  S33: async (p) => {
    for (let i = 0; i < 5; i++) {
      await p.keyboard.press('KeyP');
      await sleep(260);
      await p.keyboard.press('KeyP');
      await sleep(260);
    }
  },
  S34: async (p) => {
    // hands off: no key, no pointer, not even a move
    await p.waitForFunction(() => __GAME_DEBUG__.mode === 'title', null, { timeout: 4000 });
    // 31 s as the game counts them: it never credits a frame with more than 50 ms, so a slow machine needs longer
    await p.evaluate(() => new Promise((ok) => {
      let sum = 0;
      let last = performance.now();
      const tick = (t) => {
        sum += Math.max(0, Math.min(50, t - last));
        last = t;
        if (sum >= 31000) ok();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }));
    await p.mouse.click(640, 400);
    await sleep(1500);
  },
};
const found = (p, id) => p.evaluate((x) => (__GAME_DEBUG__.save.secrets[x] ?? 0) > 0, id);

export async function hunts({ browser, url, report, workers = 3 }) {
  if (!existsSync(path.join(ROOT, FILE))) {
    report.row('hunts', 'every discovery is reachable by input', false, 'content track missing', FILE);
  } else {
    await import(pathToFileURL(path.join(ROOT, 'src/sim/content.ts')).href);
    const { SECRETS } = await import(pathToFileURL(path.join(ROOT, 'src/sim/secrets.ts')).href);
    const ids = SECRETS.map((s) => s.id).filter((id) => !(id in SHELL));
    report.row('hunts', 'discoveries registered', new Set([...ids, ...Object.keys(SHELL)]).size === PROMISED, new Set([...ids, ...Object.keys(SHELL)]).size, PROMISED);
    const bad = [];
    const problems = new Set();
    const queue = ids.slice();
    await Promise.all(Array.from({ length: workers }, async () => {
      while (queue.length) {
        const id = queue.shift();
        let why = '';
        let p;
        try {
          p = await openGame(browser, url, DESKTOP);
          await injectModule(p, FILE, '__HUNTS__');
          // the protocol of page-hunts.ts: fix the page's clock, play the runs that must come first, then hunt
          const need = await p.evaluate((x) => __HUNTS__.needs(x), id);
          await p.clock.setFixedTime(new Date(2026, need.month - 1, 15, need.hour, 30));
          const go = (x) => p.evaluate(async (k) => (await __HUNTS__.hunt(k)).found, x);
          for (const e of need.earlier) if (!why && !(await go(e))) why = 'an earlier run failed';
          if (!why && !(await go(id))) why = 'not reached';
          else if (!why && !(await found(p, id))) why = 'reached, but not saved';
          for (const e of p.problems) problems.add(clip(e, 120));
        } catch (e) {
          why = clip(e?.message ?? e, 90);
        } finally {
          await p?.context().close().catch(() => 0);
        }
        if (why) bad.push(`${id} (${why})`);
      }
    }));
    report.row('hunts', 'every discovery is reached by pointer events alone', ids.length > 0 && !bad.length, bad.length ? `${ids.length - bad.length} of ${ids.length}; failed: ${clip(bad.sort().join(', '), 400)}` : `${ids.length} of ${ids.length}`, 'all');
    report.row('hunts', 'no page errors on the way', !problems.size, problems.size ? clip([...problems].join(' | '), 250) : '0', '0');
    report.facts.discoveries = { registered: ids.length + Object.keys(SHELL).length, failed: bad.map((b) => b.split(' ')[0]) };
  }
}

export async function shell({ browser, url, report }) {
  await Promise.all(Object.entries(SHELL).map(async ([id, act]) => {
    await report.guard('hunts', `${id} in the browser`, async () => {
      const p = await openGame(browser, url, DESKTOP);
      try {
        if (id === 'S33') {
          for (let i = 0; i < 4 && (await p.evaluate(() => __GAME_DEBUG__.mode)) !== 'play'; i++) {
            await p.keyboard.press('Space');
            await sleep(400);
          }
        }
        await act(p);
        report.row('hunts', `${id} in the browser`, await found(p, id), (await found(p, id)) ? 'found' : 'not found', 'found');
        if (p.problems.length) report.row('hunts', `${id}: no page errors`, false, clip(p.problems.join(' | '), 200), '0');
      } finally {
        await p.context().close();
      }
    });
  }));
}

/** Somebody who still has the old game installed gets the new one on the first visit. The UI track's script does the work. */
export async function takeover({ report, dist }) {
  const f = 'tests/sw-takeover.mjs';
  if (!existsSync(path.join(ROOT, f))) return void report.row('sw', 'old service worker is replaced', false, 'UI track missing', f);
  // vite's API leaves NODE_ENV=production behind in this process; npm ci of the old game would then skip its build tools
  const r = await tool([path.join(ROOT, f), dist], { NODE_ENV: '' }, 240000);
  const good = (r.out.match(/^\s*ok\s/gm) ?? []).length;
  const bad = r.out.split('\n').filter((l) => /FAIL|Error/.test(l)).slice(0, 5).join(' | ');
  report.row('sw', 'old service worker is replaced on the first visit', r.code === 0 && good > 0, r.code === 0 ? `${good} checks passed` : clip(bad || r.out.slice(-200), 260), 'exit code 0');
}
