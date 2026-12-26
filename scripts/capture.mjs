// npm run capture -- <dir> [--shots] [--skip-build]
// Seeded, lockstep pictures of the production build. --shots also writes the three README pictures to docs/screenshots/.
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
/** On to the thick of it: crumbs everywhere, teeth about to shut, dinner in play. Falls back to wherever half a rush leads. */
const toPeak = async () => {
  const d = __GAME_DEBUG__;
  const hand = window.__HAND__;
  for (let i = 0; i < 260 && d.mode === 'play' && d.sim.phase === 'rush'; i++) {
    if (i % 25 === 0 && d.sim.looseCount() < 6) __KIT__.trigger('serve', ['steak', 'cherry', 'toast', 'sausage'][(i / 25) % 4]);
    hand.frame();
    const s = d.sim;
    const crumbs = s.foods.filter((f) => f.alive && f.def.cls === 'crumb').length;
    if (i > 90 && crumbs >= 14 && s.teeth.filter((t) => t.raise > 0.7 && t.closed <= 0).length >= 3) return;
    if (i % 4 === 3) await new Promise((ok) => requestAnimationFrame(ok));
  }
};
const SCENES = {
  title: null,
  early: { pre: 4, frames: 300 },
  flavours: { pre: 20, frames: 130, trig: [['flavour', 'sour'], ['flavour', 'hot']] },
  // 'chaos' always starts a fresh rush; plain 'rush' does nothing when one is already ending, and the picture then showed the lull after it
  rush: { pre: 24, frames: 60, trig: [['chaos', 'hot,sour']], peak: true },
  calm: { pre: 24, frames: 90, trig: [['rush', '']], toCalm: true },
  death: { pre: 20, frames: 180, die: true },
};

async function shoot(browser, url, dev, name, scene) {
  const p = await openGame(browser, url, dev);
  // the slips name what was discovered, and the pictures in the README must not
  if (process.argv.includes('--shots')) await p.addStyleTag({ content: '.slips { display: none !important }' });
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
    if (scene.peak) await p.evaluate(toPeak);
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
    // six frames, 80 ms of game time apart, with the flavour changing under them
    await p.evaluate(() => __KIT__.trigger('flavour', 'cold'));
    for (let i = 0; i < 6; i++) {
      if (i === 2) await p.evaluate(() => __KIT__.trigger('flavour', 'mint'));
      await p.evaluate(roll, { n: 5 });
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
    for (const [from, to] of [['desktop-title', 'title'], ['desktop-rush', 'rush'], ['phone-rush', 'phone']]) copyFileSync(path.join(out, `${from}.png`), path.join(docs, `${to}.png`));
  }
  console.log(`pictures in ${out}`);
} finally {
  await browser?.close();
  await server.close();
}
