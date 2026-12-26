// Real play through real inputs, on both screens, plus everything that can interrupt a run.
import { DESKTOP, PHONE, injectKit, openGame, sleep } from '../lib.mjs';
import { gpuProbe, padProbe, visibilityProbe } from './probes.mjs';
import { clip, num } from './report.mjs';

const mode = (p) => p.evaluate(() => __GAME_DEBUG__.mode);
const until = (p, want, ms = 4000) => p.waitForFunction((w) => __GAME_DEBUG__.mode === w, want, { timeout: ms, polling: 30 }).then(() => true, () => false);
const at = (p, x, y) => p.evaluate(([a, b]) => __GAME_DEBUG__.worldToClient(a, b), [x, y]);
const tip = (p) => p.evaluate(() => ({ x: __GAME_DEBUG__.sim.tongue.x, y: __GAME_DEBUG__.sim.tongue.y }));
/** Waits until the game has really simulated n more steps, so a slow machine does not change the outcome. */
const steps = (p, n) => p.evaluate((k) => new Promise((ok) => {
  const s = __GAME_DEBUG__.sim;
  const from = s.steps;
  const t0 = performance.now();
  const look = () => (s.steps - from >= k || performance.now() - t0 > 15000 ? ok(s.steps - from) : requestAnimationFrame(look));
  look();
}), n);
/** Counts flicks as the simulation sees them. */
const watchActs = (p) => p.evaluate(() => {
  const s = __GAME_DEBUG__.sim;
  if (s.__acts !== undefined) return;
  s.__acts = 0;
  const step = s.step;
  s.step = function (i) {
    if (i.act) s.__acts++;
    return step.call(this, i);
  };
});
const acts = (p) => p.evaluate(() => __GAME_DEBUG__.sim.__acts ?? 0);
const calmMouth = (p) => p.evaluate(() => {
  // nothing bites while the controls themselves are being measured
  __GAME_DEBUG__.immortal(true);
  __GAME_DEBUG__.sim.clearSlams();
  __GAME_DEBUG__.sim.phase = 'calm';
  __GAME_DEBUG__.sim.phaseEnd = Infinity;
});

function scorer(report, check, device) {
  return async (name, work) => {
    const r = await report.guard(check, `${device}: ${name}`, work);
    if (r === undefined) return false;
    const [ok, value = '', limit = ''] = Array.isArray(r) ? r : [r];
    return report.row(check, `${device}: ${name}`, ok, value, limit);
  };
}

/** Everything that does not depend on the device. The page is in a run when this starts and when it ends. */
async function meal(p, step, kit) {
  await step('every flavour and every pair of flavours', async () => {
    const r = await p.evaluate(async (k) => {
      const d = __GAME_DEBUG__;
      const K = __KIT__;
      d.lockstep(true);
      if (d.mode !== 'play') K.begin(11);
      d.immortal(true);
      const F = K.FLAVOURS;
      const hand = new K.Hand('skilled', 3);
      const singles = new Set();
      const pairs = new Set();
      const consumed = new Set();
      const run = (n) => {
        // counted in steps, because each flavour freezes the picture for a moment
        const from = d.steps;
        for (let i = 0; i < 40 && d.steps < from + n * 2; i++) {
          hand.frame();
          const a = d.sim.active.map((x) => x.id).sort();
          if (a.length === 1) singles.add(a[0]);
          if (a.length === 2) pairs.add(a.join());
        }
      };
      for (const f of F) {
        K.inside(() => {
          for (const x of d.sim.active.slice()) d.sim.endFlavour(x.id);
          d.trigger('flavour', f);
        });
        run(3);
        await K.breathe();
      }
      for (let a = 0; a < F.length; a++) {
        for (let b = a + 1; b < F.length; b++) {
          K.inside(() => {
            for (const x of d.sim.active.slice()) d.sim.endFlavour(x.id);
            d.trigger('flavour', F[a]);
            d.trigger('flavour', F[b]);
            // some combinations react on contact and are used up there and then: the game's doing, not a pair that failed to happen
            const a2 = d.sim.active.map((x) => x.id);
            if (!(a2.includes(F[a]) && a2.includes(F[b]))) consumed.add([F[a], F[b]].sort().join());
          });
          run(3);
        }
        await K.breathe();
      }
      const missing = [];
      for (let a = 0; a < F.length; a++) for (let b = a + 1; b < F.length; b++) {
        const k = [F[a], F[b]].sort().join();
        if (!pairs.has(k) && !consumed.has(k)) missing.push(`${a + 1}+${b + 1}`);
      }
      return { singles: singles.size, pairs: pairs.size, mode: d.mode, missing, consumed: consumed.size };
    }, kit);
    return [r.singles === 13 && r.pairs >= 70 && !r.missing.length && r.mode === 'play', `${r.singles} flavours, ${r.pairs} pairs held, ${r.consumed} used up on contact${r.missing.length ? ', missing ' + r.missing.join(' ') : ''}`, '13, and all 78 pairs happen'];
  });

  await step('ring the bell, rush, burp, calm, take a mint', async () => {
    const r = await p.evaluate(async () => {
      const d = __GAME_DEBUG__;
      const K = __KIT__;
      d.lockstep(true);
      const s0 = d.sim;
      d.immortal(true);
      K.inside(() => {
        for (const x of s0.active.slice()) s0.endFlavour(x.id);
        for (const q of s0.props) if (q.alive) s0.removeProp(q);
        s0.phase = 'course';
        d.trigger('course', '2');
        d.trigger('bell');
      });
      const seen = new Set();
      const hand = new K.Hand('cautious', 3);
      const rings = s0.stats.rings;
      const habits = s0.habits.length;
      let rung = false;
      for (let i = 0; i < 60 * 60; i++) {
        const s = d.sim;
        const bell = s.findProp('bell');
        const mint = s.findProp('mint');
        seen.add(s.phase);
        const go = s.phase === 'course' ? bell : s.phase === 'calm' ? mint : null;
        if (go) {
          K.aim(go.x, go.y);
          d.draw(1000 / 60);
        } else hand.frame();
        if (s.stats.rings > rings) rung = true;
        if (s.habits.length > habits) break;
        if (i % 40 === 0) await K.breathe();
      }
      return { rung, seen: [...seen].join(' > '), habit: d.sim.habits.length > habits, mode: d.mode };
    });
    return [r.rung && r.habit && /rush/.test(r.seen) && /burp/.test(r.seen) && /calm/.test(r.seen), `${r.seen}${r.rung ? ', rung by hand' : ', NOT rung'}${r.habit ? ', mint taken' : ', NO mint'}`, 'course > rush > burp > calm'];
  });

  await step('a bot plays deep runs through pointer events', async () => {
    const r = await p.evaluate(async () => {
      const d = __GAME_DEBUG__;
      const K = __KIT__;
      let deepest = 0;
      let seconds = 0;
      let bad = 0;
      for (const seed of [5, 21, 34]) {
        d.lockstep(true);
        if (d.mode === 'play') {
          d.immortal(false);
          K.trigger('die');
          d.advance(2);
        }
        K.begin(seed);
        const hand = new K.Hand('skilled', seed);
        // up to 90 s of game per run, drawing one frame in ten: this is about depth, not about looks
        for (let i = 0; i < 540 && d.mode === 'play'; i++) {
          hand.fast(18);
          hand.frame();
          if (i % 12 === 0) await K.breathe();
          if (!Number.isFinite(d.sim.score + d.sim.tongue.x + d.sim.tongue.y)) bad++;
        }
        deepest = Math.max(deepest, d.sim.course);
        seconds += d.sim.time;
      }
      return { deepest, seconds, bad };
    });
    return [r.seconds > 60 && !r.bad, `${num(r.seconds, 0)} s of play, course ${r.deepest}`, '> 60 s, finite'];
  });

  await step('WebGL context lost and restored in mid-run', async () => {
    const r = await p.evaluate(async () => {
      const d = __GAME_DEBUG__;
      const K = __KIT__;
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      if (d.mode !== 'play') K.begin(9);
      d.immortal(true);
      const gl = document.getElementById('stage').getContext('webgl2');
      const ext = gl && gl.getExtension('WEBGL_lose_context');
      if (!ext) return { none: true };
      const before = K.look();
      const had = d.counts().gpu;
      d.lockstep(false);
      ext.loseContext();
      await wait(700);
      const during = { lost: gl.isContextLost(), told: d.counts().gpu.contextLost, mode: d.mode };
      const t0 = d.steps;
      ext.restoreContext();
      await wait(1500);
      d.lockstep(true);
      const after = K.look();
      const has = d.counts().gpu;
      const running = d.mode === 'play' ? d.steps > t0 : d.mode === 'pause';
      return { before, during, after, still: has.contextLost, running, same: had.textures === has.textures && had.programs === has.programs && had.buffers === has.buffers };
    });
    if (r.none) return [false, 'the stage has no WebGL2 context', 'draws again'];
    const drawn = r.after.colours > 8 && r.after.colours > r.before.colours * 0.4 && r.after.flat < 0.97;
    return [r.during.lost && !r.still && drawn && r.running && r.same, `${r.before.colours} colours before, ${r.after.colours} after${r.same ? '' : ', GPU objects differ'}${r.running ? '' : ', game stands still'}`, 'draws again'];
  });
  await p.evaluate(() => {
    if (__GAME_DEBUG__.mode === 'pause') __KIT__.click(0, 40);
  });
}

async function menus(p, step, tap) {
  // title -> panel -> back, by role and name, the way a screen reader or a thumb finds them
  const button = (re) => p.getByRole('button', { name: re }).filter({ visible: true }).first();
  for (const [what, re] of [['codex', /menu|codex|book|tasted|eaten/i], ['settings', /settings|options/i]]) {
    await step(`${what} opens, swallows game input and closes`, async () => {
      const b = button(re);
      if (!(await b.count())) return [false, 'no such button on the title screen', 'a button'];
      await tap(b);
      const open = await p.waitForFunction(() => __GAME_DEBUG__.uiBlocking, null, { timeout: 3000 }).then(() => true, () => false);
      await sleep(350);
      await p.keyboard.press('Space');
      const quiet = (await mode(p)) === 'title';
      const text = (await p.evaluate(() => document.getElementById('ui').innerText.length)) > 20;
      await p.keyboard.press('Escape');
      const shut = await p.waitForFunction(() => !__GAME_DEBUG__.uiBlocking, null, { timeout: 3000 }).then(() => true, () => false);
      // and once more, closing it with its own button
      let byButton = null;
      if (shut) {
        await sleep(300);
        await tap(button(re));
        await p.waitForFunction(() => __GAME_DEBUG__.uiBlocking, null, { timeout: 3000 }).catch(() => 0);
        await sleep(350);
        const x = button(/close|back|done|shut/i);
        byButton = (await x.count()) > 0;
        if (byButton) {
          await tap(x);
          byButton = await p.waitForFunction(() => !__GAME_DEBUG__.uiBlocking, null, { timeout: 3000 }).then(() => true, () => false);
        }
      }
      return [open && quiet && text && shut && byButton, `${open ? 'opened' : 'did NOT open'}, ${quiet ? 'input held back' : 'input LEAKED into the game'}, ${shut ? 'Escape closed it' : 'Escape did NOT close it'}, ${byButton ? 'button closed it' : 'NO working close button'}`, 'all four'];
    });
  }
}

async function finish(p, report, step) {
  await step('no page error, no console.error', () => [p.problems.length === 0, p.problems.length ? clip([...new Set(p.problems)].slice(0, 4).join(' | '), 300) : '0', '0']);
}

/** Gets from the title into a run without caring how many cards are in the way. */
async function pressIn(p, press) {
  for (let i = 0; i < 4; i++) {
    await press();
    if (await until(p, 'play', 900)) return i + 1;
  }
  return 0;
}

export async function desktop({ browser, url, report }) {
  const step = scorer(report, 'play', 'desktop');
  const p = await openGame(browser, url, DESKTOP, '?debug=1', { init: [visibilityProbe, gpuProbe] });
  try {
    await injectKit(p);
    await menus(p, step, (b) => b.click());

    await step('a mouse press on the face starts a run', async () => {
      const c = await at(p, 0, 40);
      const n = await pressIn(p, () => p.mouse.click(c.x, c.y));
      return [n > 0 && n <= 2, n ? `${n} press${n > 1 ? 'es' : ''}` : 'never started', 'at most 2 (first visit has a notice)'];
    });
    await calmMouth(p);
    await step('the tongue follows the mouse', async () => {
      const seen = [];
      for (const [x, y] of [[70, -60], [-80, 20], [10, 90]]) {
        const c = await at(p, x, y);
        await p.mouse.move(c.x, c.y, { steps: 6 });
        await steps(p, 90);
        const g = await tip(p);
        seen.push(Math.hypot(g.x - x, g.y - y));
      }
      return [Math.max(...seen) < 14, `off by at most ${num(Math.max(...seen))} units`, '< 14'];
    });
    await step('a click flicks', async () => {
      await watchActs(p);
      const n = await acts(p);
      await p.mouse.down();
      await p.mouse.up();
      await steps(p, 20);
      return [(await acts(p)) === n + 1, (await acts(p)) - n, '1'];
    });
    await step('arrow keys and WASD steer, Space flicks home', async () => {
      await p.keyboard.down('ArrowLeft');
      await steps(p, 40);
      const a = await tip(p);
      await p.keyboard.up('ArrowLeft');
      await p.keyboard.down('KeyD');
      await p.keyboard.down('KeyW');
      await steps(p, 60);
      const b = await tip(p);
      await p.keyboard.up('KeyD');
      await p.keyboard.up('KeyW');
      const n = await acts(p);
      await p.keyboard.press('Space');
      await steps(p, 110);
      const c = await tip(p);
      const flick = (await acts(p)) - n;
      return [a.x < -30 && b.x > a.x + 40 && b.y < a.y - 40 && flick === 1 && Math.hypot(c.x, c.y - 78) < 16, `left ${num(a.x, 0)}, then ${num(b.x, 0)}/${num(b.y, 0)}, home ${num(c.x, 0)}/${num(c.y, 0)}, ${flick} flick`, 'moves, flicks once, returns to 0/78'];
    });
    await step('Escape and P pause, a press resumes', async () => {
      const seen = [];
      for (const key of ['Escape', 'KeyP']) {
        await p.keyboard.press(key);
        seen.push(await until(p, 'pause', 1500));
        const s0 = await p.evaluate(() => __GAME_DEBUG__.steps);
        await sleep(350);
        seen.push(s0 === (await p.evaluate(() => __GAME_DEBUG__.steps)));
        await p.keyboard.press(key);
        seen.push(await until(p, 'play', 1500));
        seen.push((await steps(p, 5)) >= 5);
      }
      return [seen.every(Boolean), seen.every(Boolean) ? 'paused, stood still, resumed, twice' : seen.join(), 'all'];
    });
    await step('M mutes and unmutes, and is remembered', async () => {
      const read = () => p.evaluate(() => [__GAME_DEBUG__.save.settings.muted, JSON.parse(localStorage.getItem('mouthfeel.save') ?? '{}').settings?.muted]);
      await p.keyboard.press('KeyM');
      const a = await read();
      await p.keyboard.press('KeyM');
      const b = await read();
      return [a[0] && a[1] && !b[0] && !b[1], `${a} then ${b}`, 'true,true then false,false'];
    });
    await step('resize in mid-run', async () => {
      const out = [];
      for (const [w, h] of [[900, 1000], [1600, 600], [420, 500], [1280, 720]]) {
        await p.setViewportSize({ width: w, height: h });
        await steps(p, 12);
        out.push(await fits(p, w, h));
      }
      return [out.every((o) => o.ok), out.every((o) => o.ok) ? '4 sizes, arena inside each' : out.map((o) => o.why).filter(Boolean).join(), 'arena visible, canvas fills'];
    });
    await step('hidden tab pauses, coming back does not jump', async () => {
      await p.evaluate(() => __HIDE__(true));
      const paused = await until(p, 'pause', 1500);
      const s0 = await p.evaluate(() => __GAME_DEBUG__.steps);
      await sleep(1200);
      await p.evaluate(() => __HIDE__(false));
      await sleep(150);
      const kept = s0 === (await p.evaluate(() => __GAME_DEBUG__.steps));
      await p.keyboard.press('Escape');
      const back = await until(p, 'play', 1500);
      return [paused && kept && back, `${paused ? 'paused' : 'NOT paused'}, ${kept ? 'no steps while hidden' : 'steps RAN'}, ${back ? 'resumed' : 'NOT resumed'}`, 'all'];
    });
    await meal(p, step);

    await step('bitten to death by holding the up arrow; the card names the cause', async () => {
      await p.evaluate(() => {
        const d = __GAME_DEBUG__;
        d.lockstep(false);
        d.immortal(false);
        if (d.mode === 'play') __KIT__.trigger('die');
      });
      await until(p, 'dead');
      await sleep(700);
      await p.keyboard.press('Enter');
      await until(p, 'play');
      await p.keyboard.down('ArrowUp');
      // a held key repeats, and none of the repeats may count as a press
      const rep = setInterval(() => p.keyboard.down('ArrowUp').catch(() => 0), 60);
      const died = await until(p, 'dead', 60000);
      await sleep(1800);
      const held = await mode(p);
      clearInterval(rep);
      await sleep(80);
      await p.keyboard.up('ArrowUp');
      await sleep(400);
      const released = await mode(p);
      const card = await p.evaluate(() => {
        const t = document.getElementById('ui').innerText.toLowerCase();
        const s = __GAME_DEBUG__.summary;
        const has = (x) => t.replace(/\s+/g, ' ').includes(String(x).toLowerCase().replace(/\s+/g, ' ').trim());
        return { verdict: has(s.verdict), because: has(s.because), score: has(s.score) || has(s.score.toLocaleString('en')), closest: has(s.closest.label) || has(s.closest.detail) };
      });
      await p.keyboard.press('ArrowLeft');
      const fresh = await until(p, 'play', 1500);
      const all = Object.values(card).every(Boolean);
      return [died && held === 'dead' && released === 'dead' && all && fresh, `held: ${held}, released: ${released}, card: ${all ? 'complete' : JSON.stringify(card)}, fresh key: ${fresh ? 'restarts' : 'does NOTHING'}`, 'dead, dead, complete, restarts'];
    });
    await step('a mouse button held through death does not restart', async () => {
      const c = await at(p, 20, 20);
      await p.mouse.move(c.x, c.y);
      await p.mouse.down();
      await p.evaluate(() => __KIT__.trigger('die'));
      await until(p, 'dead');
      await p.mouse.move(c.x + 30, c.y + 10, { steps: 5 });
      await sleep(1300);
      const held = await mode(p);
      await p.mouse.up();
      await sleep(300);
      const released = await mode(p);
      await p.mouse.down();
      const fresh = await until(p, 'play', 1000);
      await p.mouse.up();
      return [held === 'dead' && released === 'dead' && fresh, `held: ${held}, released: ${released}, fresh press: ${fresh ? 'restarts' : 'does NOTHING'}`, 'dead, dead, restarts'];
    });
    await step('Escape from the death card goes to the title, everything saved', async () => {
      await p.evaluate(() => __KIT__.trigger('die'));
      await until(p, 'dead');
      const runs = await p.evaluate(() => __GAME_DEBUG__.save.runs);
      await sleep(500);
      await p.keyboard.press('Escape');
      const title = await until(p, 'title', 1500);
      await p.reload({ waitUntil: 'load' });
      await p.waitForFunction(() => window.__GAME_DEBUG__ && document.documentElement.classList.contains('ready'));
      const after = await p.evaluate(() => __GAME_DEBUG__.save.runs);
      return [title && after === runs && runs >= 3, `${runs} runs, ${after} after a reload`, 'title, same count'];
    });
    await finish(p, report, step);
  } finally {
    await p.context().close();
  }
}

/** Is the whole arena on screen, and does the canvas fill the window? */
const fits = (p, w, h) => p.evaluate(([W, H]) => {
  const d = __GAME_DEBUG__;
  const a = d.worldToClient(-180, -345);
  const b = d.worldToClient(180, 235);
  const c = document.getElementById('stage').getBoundingClientRect();
  const gpu = d.counts().gpu;
  const why = [];
  if (Math.abs(c.width - W) > 1 || Math.abs(c.height - H) > 1) why.push(`canvas ${c.width}x${c.height}`);
  if (a.x < -1 || a.y < -1 || b.x > W + 1 || b.y > H + 1) why.push(`arena ${a.x | 0},${a.y | 0}..${b.x | 0},${b.y | 0} on ${W}x${H}`);
  if (gpu.contextLost) why.push('context lost');
  if (document.documentElement.scrollWidth > W + 1) why.push('page scrolls sideways');
  return { ok: !why.length, why: why.join(' ') };
}, [w, h]);

export async function phone({ browser, url, report }) {
  const step = scorer(report, 'play', 'phone');
  const p = await openGame(browser, url, PHONE, '?debug=1', { init: [visibilityProbe, gpuProbe] });
  const cdp = await p.context().newCDPSession(p);
  /** the fingers on the glass, sent as the browser process would send them */
  const points = (pts) => pts.map(([x, y, id = 0]) => ({ x, y, id, radiusX: 9, radiusY: 9, force: 1 }));
  const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points(pts) });
  // a tap lasts 60 ms on the events' own clock, however long a slow page takes to answer in between
  const tap = async (x, y) => {
    const now = Date.now() / 1000;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points([[x, y]]), timestamp: now });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: now + 0.06 });
  };
  try {
    await injectKit(p);
    await menus(p, step, (b) => b.tap());
    await step('a tap starts a run', async () => {
      const n = await pressIn(p, () => tap(195, 640));
      return [n > 0 && n <= 2, n ? `${n} tap${n > 1 ? 's' : ''}` : 'never started', 'at most 2 (first visit has a notice)'];
    });
    await calmMouth(p);
    await watchActs(p);
    await step('drag anywhere moves the tongue, relative, with gain', async () => {
      await steps(p, 60);
      const a = await tip(p);
      await touch('touchStart', [200, 720]);
      for (let i = 1; i <= 8; i++) await touch('touchMove', [200 - i * 5, 720 - i * 8]);
      await steps(p, 90);
      const b = await tip(p);
      const s = await p.evaluate(() => (__GAME_DEBUG__.worldToClient(1, 0).x - __GAME_DEBUG__.worldToClient(0, 0).x));
      const gx = ((b.x - a.x) * s) / -40;
      const gy = ((b.y - a.y) * s) / -64;
      return [gx > 1.2 && gx < 2.1 && gy > 1.2 && gy < 2.1, `gain ${num(gx, 2)} / ${num(gy, 2)}`, '1.2 to 2.1'];
    });
    await step('lifting sends the tongue home, without a flick', async () => {
      const n = await acts(p);
      await touch('touchEnd');
      await steps(p, 110);
      const c = await tip(p);
      const f = (await acts(p)) - n;
      return [Math.hypot(c.x, c.y - 78) < 16 && f === 0, `${num(c.x, 0)}/${num(c.y, 0)}, ${f} flicks`, '0/78, 0 flicks'];
    });
    await step('a short tap flicks', async () => {
      const n = await acts(p);
      await tap(180, 700);
      await steps(p, 20);
      return [(await acts(p)) === n + 1, (await acts(p)) - n, '1'];
    });
    await step('a second finger flicks and does not move the tongue', async () => {
      await touch('touchStart', [200, 720, 0]);
      for (let i = 1; i <= 6; i++) await touch('touchMove', [200 + i * 5, 720 - i * 5, 0]);
      await steps(p, 60);
      const n = await acts(p);
      await touch('touchStart', [230, 690, 0], [90, 600, 1]);
      await steps(p, 12);
      const f = (await acts(p)) - n;
      await touch('touchMove', [230, 690, 0]); // the second finger is gone from the list: lifted
      await steps(p, 70);
      const c = await tip(p);
      await touch('touchEnd');
      return [f === 1 && c.x > 15, `${f} flick, tongue still at ${num(c.x, 0)}`, '1, held by the first finger'];
    });
    await step('a swipe that stops throws what the tongue carries', async () => {
      await steps(p, 90); // the step before leaves the tongue out to one side: let it come home first, or it misses the food
      await p.evaluate(() => {
        const s = __GAME_DEBUG__.sim;
        __KIT__.inside(() => {
          for (const f of s.foods) if (f.alive) s.kill(f);
          s.phase = 'calm';
          s.phaseEnd = Infinity;
          const f = s.spawnFood('grape', 0, 66, 0, 0);
          f.t = 1;
        });
      });
      await touch('touchStart', [200, 740]);
      await steps(p, 40);
      const got = await p.evaluate(() => __GAME_DEBUG__.sim.carried.length);
      const n = await p.evaluate(() => __GAME_DEBUG__.sim.stats.tosses);
      // a real swipe covers this in a couple of frames, so the moves are sent together: waiting for each one on a busy machine makes it a slow drag
      await Promise.all([1, 2, 3].map((i) => touch('touchMove', [200, 740 - i * 36])));
      await steps(p, 50);
      await touch('touchEnd');
      const t = (await p.evaluate(() => __GAME_DEBUG__.sim.stats.tosses)) - n;
      const why = await p.evaluate(() => { const d = __GAME_DEBUG__, s = d.sim, g = s.tongue; return `${d.mode} ${s.phase} stun ${g.stun.toFixed(2)} tip ${g.x | 0}/${g.y | 0} flavours ${s.active.map((f) => f.id)} food ${s.foods.filter((f) => f.alive).map((f) => `${f.def.id}:${f.state}@${f.x | 0}/${f.y | 0}`)}`; });
      return [got === 1 && t >= 1, `${got} carried, ${t} thrown${got === 1 && t >= 1 ? '' : ` (${why})`}`, '1 and 1'];
    });
    await step('pause button and resume', async () => {
      const b = p.getByRole('button', { name: /pause/i }).filter({ visible: true }).first();
      if (!(await b.count())) return [false, 'no pause button on screen', 'a button'];
      await b.tap();
      const a = await until(p, 'pause', 1500);
      await sleep(400);
      await tap(195, 700);
      return [a && (await until(p, 'play', 1500)), a ? 'paused' : 'NOT paused', 'pause and back'];
    });
    await step('rotate in mid-run, with a finger down', async () => {
      await touch('touchStart', [200, 720]);
      await p.setViewportSize({ width: 844, height: 390 });
      await steps(p, 15);
      const a = await fits(p, 844, 390);
      await touch('touchEnd');
      await p.setViewportSize({ width: 390, height: 844 });
      await steps(p, 15);
      const b = await fits(p, 390, 844);
      return [a.ok && b.ok, a.ok && b.ok ? 'arena inside both ways' : a.why + b.why, 'arena visible, canvas fills'];
    });
    await meal(p, step);
    await step('a finger held through death does not restart', async () => {
      await p.evaluate(() => {
        const d = __GAME_DEBUG__;
        d.lockstep(false);
        if (d.mode !== 'play') __KIT__.begin(2);
        d.immortal(false);
      });
      await touch('touchStart', [200, 700]);
      await touch('touchMove', [210, 680]);
      await p.evaluate(() => __KIT__.trigger('die'));
      await until(p, 'dead');
      for (let i = 0; i < 12; i++) {
        await touch('touchMove', [210 + (i % 5) * 6, 680 - i * 4]);
        await sleep(110);
      }
      const held = await mode(p);
      await touch('touchEnd');
      await sleep(300);
      const released = await mode(p);
      const shown = await p.evaluate(() => {
        const t = document.getElementById('ui').innerText.toLowerCase().replace(/\s+/g, ' ');
        return t.includes(__GAME_DEBUG__.summary.verdict.toLowerCase()) && t.includes(__GAME_DEBUG__.summary.because.toLowerCase());
      });
      await touch('touchStart', [200, 700]);
      const fresh = await until(p, 'play', 1000);
      await touch('touchEnd');
      return [held === 'dead' && released === 'dead' && shown && fresh, `held: ${held}, released: ${released}, card ${shown ? 'shown' : 'MISSING'}, fresh tap: ${fresh ? 'restarts' : 'does NOTHING'}`, 'dead, dead, shown, restarts'];
    });
    await finish(p, report, step);
  } finally {
    await p.context().close();
  }
}

export async function gamepad({ browser, url, report }) {
  const step = scorer(report, 'play', 'gamepad');
  const p = await openGame(browser, url, DESKTOP, '?debug=1', { init: [padProbe] });
  const press = async (i, ms = 90) => {
    await p.evaluate((k) => (__PAD__.buttons[k].pressed = true), i);
    await sleep(ms);
    await p.evaluate((k) => (__PAD__.buttons[k].pressed = false), i);
  };
  const stick = (x, y) => p.evaluate(([a, b]) => {
    __PAD__.axes[0] = a;
    __PAD__.axes[1] = b;
  }, [x, y]);
  try {
    await injectKit(p);
    await step('A starts a run', async () => [(await pressIn(p, () => press(0))) > 0, await mode(p), 'play']);
    await calmMouth(p);
    await watchActs(p);
    await step('the stick is the tongue: centre is home', async () => {
      const out = [];
      for (const [x, y] of [[-1, 0], [0.7, -0.7], [0, 0]]) {
        await stick(x, y);
        await steps(p, 110);
        out.push(await tip(p));
      }
      return [out[0].x < -110 && out[1].x > 60 && out[1].y < -60 && Math.abs(out[2].x) < 12, out.map((o) => `${num(o.x, 0)}/${num(o.y, 0)}`).join('  '), 'left, up right, home'];
    });
    await step('a trigger flicks once per press', async () => {
      const n = await acts(p);
      await press(7, 260);
      await steps(p, 10);
      return [(await acts(p)) - n === 1, (await acts(p)) - n, '1'];
    });
    await step('Start pauses and resumes', async () => {
      await press(9);
      const a = await until(p, 'pause', 1500);
      await sleep(200);
      await press(9);
      const b = await until(p, 'play', 1500);
      return [a && b, `${a}, ${b}`, 'true, true'];
    });
    await step('a button held through death does not restart, a fresh one does', async () => {
      await p.evaluate(() => {
        __GAME_DEBUG__.immortal(false);
        __PAD__.buttons[0].pressed = true;
      });
      await sleep(120);
      await p.evaluate(() => __KIT__.trigger('die'));
      await until(p, 'dead');
      await sleep(1300);
      const held = await mode(p);
      await p.evaluate(() => (__PAD__.buttons[0].pressed = false));
      await sleep(250);
      const released = await mode(p);
      await press(0);
      const fresh = await until(p, 'play', 1000);
      return [held === 'dead' && released === 'dead' && fresh, `held: ${held}, released: ${released}, fresh: ${fresh ? 'restarts' : 'does NOTHING'}`, 'dead, dead, restarts'];
    });
    await finish(p, report, step);
  } finally {
    await p.context().close();
  }
}
