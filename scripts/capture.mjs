// npm run capture -- <dir> [--shots] [--skip-build]
// Seeded, lockstep pictures of the production build. --shots also writes four of them to docs/screenshots/.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { DESKTOP, PHONE, ROOT, injectKit, launch, openGame, startServer } from './lib.mjs';
import { bundle } from './checks/static.mjs';
import { Report } from './checks/report.mjs';

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--'));
if (!target) {
  console.error('usage: npm run capture -- <dir> [--shots] [--skip-build]');
  process.exit(2);
}
const out = path.resolve(target);
mkdirSync(out, { recursive: true });
const dist = path.join(ROOT, '.verify', 'capture-dist');
if (!args.includes('--skip-build') || !existsSync(path.join(dist, 'index.html'))) {
  if (!(await bundle({ report: new Report(out), dist }))) throw new Error('the build failed');
}

/** Runs inside the page: n rendered frames, each 1/60 s of game time, a bot playing. */
// Waits for the browser every few frames: a software renderer otherwise piles up work that the screenshot then has to sit out.
const roll = async ({ n }) => {
  const hand = (window.__HAND__ ??= new __KIT__.Hand('skilled', 9));
  for (let i = 0; i < n && __GAME_DEBUG__.mode === 'play'; i++) {
    hand.frame();
    if (i % 4 === 3) await new Promise((ok) => requestAnimationFrame(ok));
  }
};
const SCENES = {
  title: null,
  early: { pre: 4, frames: 300 },
  flavours: { pre: 20, frames: 130, trig: [['flavour', 'sour'], ['flavour', 'hot']] },
  rush: { pre: 24, frames: 270, trig: [['course', '6'], ['flavour', 'fizz'], ['rush', '']] },
  calm: { pre: 24, frames: 90, trig: [['rush', '']], toCalm: true },
  death: { pre: 20, frames: 180, die: true },
};

async function shoot(browser, url, dev, name, scene) {
  const p = await openGame(browser, url, dev);
  const file = (s) => path.join(out, `${dev.name}-${s}.png`);
  if (!scene) await p.waitForTimeout(900);
  else {
    await injectKit(p);
    await p.evaluate((s) => {
      const d = __GAME_DEBUG__;
      d.lockstep(true);
      if (!__KIT__.begin(5)) throw new Error('could not start a run');
      d.immortal(true);
      __KIT__.playFast('skilled', 5, s.pre);
      for (const [w, a] of s.trig ?? []) __KIT__.trigger(w, a);
    }, scene);
    if (scene.toCalm) await p.evaluate(() => __KIT__.playFast('skilled', 5, 40, (d) => d.sim.phase === 'calm'));
    await p.evaluate(roll, { n: scene.frames });
    if (scene.die) {
      await p.evaluate(() => {
        const d = __GAME_DEBUG__;
        d.immortal(false);
        __KIT__.trigger('die');
        for (let i = 0; i < 90; i++) d.draw(16.667);
      });
      await p.waitForTimeout(500); // the death card fades in on the page's own clock
    }
  }
  await p.screenshot({ path: file(name), timeout: 120000 });
  if (name === 'rush') {
    // six consecutive frames with the flavour changing under them
    await p.evaluate(() => __KIT__.trigger('flavour', 'cold'));
    for (let i = 0; i < 6; i++) {
      if (i === 2) await p.evaluate(() => __KIT__.trigger('flavour', 'mint'));
      await p.evaluate(roll, { n: 1 });
      await p.screenshot({ path: file(`burst${i}`), timeout: 120000 });
    }
  }
  const problems = p.problems.slice(0, 3);
  await p.context().close();
  if (problems.length) throw new Error(`${dev.name} ${name}: ${problems.join(' | ')}`);
}

const server = await startServer(dist);
let browser;
try {
  browser = await launch();
  for (const dev of [PHONE, DESKTOP]) for (const [name, scene] of Object.entries(SCENES)) await shoot(browser, server.url, dev, name, scene);
  if (args.includes('--shots')) {
    const docs = path.join(ROOT, 'docs', 'screenshots');
    mkdirSync(docs, { recursive: true });
    for (const s of ['phone-title', 'phone-rush', 'desktop-flavours', 'desktop-rush']) copyFileSync(path.join(out, `${s}.png`), path.join(docs, `${s}.png`));
  }
  console.log(`pictures in ${out}`);
} finally {
  await browser?.close();
  await server.close();
}
