// Dying and starting again: how fast it is, and what it leaves behind.
import { DESKTOP, PHONE, injectKit, openGame, sleep, isSoftware } from '../lib.mjs';
import { gpuProbe } from './probes.mjs';
import { clip, num } from './report.mjs';

const RESTARTS = 20;
const HEAP_GROWTH = 0.1;
const FIRST_STEP_MS = 100;

/** From the browser's own timestamp of the pointerdown to the moment the first step of the new run is simulated. */
export async function latency({ browser, url, report }) {
  for (const dev of [DESKTOP, PHONE]) {
    const p = await openGame(browser, url, dev);
    await report.guard('restart', `${dev.name}: press to first simulated step`, async () => {
      await injectKit(p);
      // Without a graphics card the press waits in line behind the CPU painting a phone-sized frame, 100 to 300 ms of it, which says nothing about
      // the game. So the CPU gets fewer pixels to paint. The limit stays the same, and with a real GPU nothing is reduced.
      const soft = await p.evaluate(() => __GAME_DEBUG__.counts().gpu.gpu).then(isSoftware);
      if (soft) await p.evaluate(() => __GAME_DEBUG__.quality(3, 0.25));
      const cdp = await p.context().newCDPSession(p);
      const press = async () => {
        if (dev.hasTouch) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 190, y: 660, id: 0 }] });
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else await p.mouse.click(640, 400);
      };
      for (let i = 0; i < 4 && (await p.evaluate(() => __GAME_DEBUG__.mode)) !== 'play'; i++) {
        await press();
        await sleep(400);
      }
      await p.evaluate(() => {
        window.__LAG__ = [];
        __GAME_DEBUG__.sim.__timed = true; // the run that is already going does not count
        // bubbling, so the game has already swapped the run when this looks at it
        window.addEventListener('pointerdown', (e) => {
          const s = __GAME_DEBUG__.sim;
          if (__GAME_DEBUG__.mode !== 'play' || s.__timed) return;
          s.__timed = true;
          // the game may take the first step inside the press itself: then it has already happened
          if (s.steps > 0) {
            __LAG__.push(performance.now() - e.timeStamp);
            return;
          }
          const step = s.step;
          s.step = function (i) {
            __LAG__.push(performance.now() - e.timeStamp);
            s.step = step;
            return step.call(this, i);
          };
        });
      });
      for (let i = 0; i < 12; i++) {
        await p.evaluate(() => __KIT__.trigger('chaos', 'hot,cold'));
        await sleep(500);
        await p.evaluate(() => __KIT__.trigger('die'));
        await p.waitForFunction(() => __GAME_DEBUG__.mode === 'dead', null, { polling: 30, timeout: 5000 });
        await sleep(500 + i * 37);
        await press();
        await p.waitForFunction(() => __GAME_DEBUG__.mode === 'play' && __GAME_DEBUG__.steps > 2, null, { polling: 30, timeout: 5000 });
      }
      const lag = await p.evaluate(() => __LAG__);
      const worst = Math.max(...lag);
      report.facts[`restartMs_${dev.name}`] = { worst, median: lag.sort((a, b) => a - b)[lag.length >> 1], n: lag.length };
      report.row('restart', `${dev.name}: press to first simulated step${soft ? ' (software, fewer pixels)' : ''}`, lag.length === 12 && worst < FIRST_STEP_MS, `worst ${num(worst)} ms, median ${num(lag[lag.length >> 1])} ms`, `< ${FIRST_STEP_MS} ms, 12 times`);
      if (p.problems.length) report.row('restart', `${dev.name}: no page errors`, false, clip(p.problems.join(' | '), 200), '0');
    });
    await p.context().close();
  }
}

/** sabotage: 'texture' | 'heap' | 'pool' leaks one on purpose per run, to show that the check notices. */
export async function leaks({ browser, url, report, sabotage = '' }) {
  const p = await openGame(browser, url, DESKTOP, '?debug=1', { init: [gpuProbe] });
  await report.guard('leaks', `${RESTARTS} restarts`, async () => {
    await injectKit(p);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('HeapProfiler.enable');
    await cdp.send('Performance.enable');
    /** One run: play for real for a few seconds, die, restart with the same seed, and take stock 0.5 s into the new run. */
    const round = (seed) => p.evaluate(async ([n, bad]) => {
      const d = __GAME_DEBUG__;
      const K = __KIT__;
      d.lockstep(true);
      if (d.mode !== 'play') K.begin(n);
      d.immortal(false);
      const hand = new K.Hand('skilled', n);
      hand.fast(120 * 2);
      K.trigger('chaos', `${K.FLAVOURS[n % 13]},${K.FLAVOURS[(n + 3) % 13]}`);
      for (let i = 0; i < 90 && d.mode === 'play'; i++) hand.frame();
      const played = d.sim.time;
      if (d.mode === 'play') {
        d.immortal(false);
        K.trigger('die');
      }
      for (let i = 0; i < 30; i++) d.draw(16.667);
      const died = d.mode === 'dead';
      if (bad === 'texture') document.getElementById('stage').getContext('webgl2')?.createTexture();
      if (bad === 'heap') (window.__LEAK__ ??= []).push(Array.from({ length: 30000 }, (_, i) => ({ i })));
      if (!K.begin(77)) throw new Error('did not restart');
      if (bad === 'pool') d.sim.foods.push(structuredClone(d.sim.foods[0]));
      for (let i = 0; i < 30; i++) d.draw(16.667);
      const c = d.counts();
      const g = c.gpu;
      await K.breathe();
      return {
        played, died,
        same: {
          foods: c.foods, foodPool: c.foodPool, props: c.props, propPool: c.propPool, eventPool: c.eventPool,
          textures: g.textures, buffers: g.buffers, programs: g.programs, framebuffers: g.framebuffers, particlePool: g.particlesMax,
          ...Object.fromEntries(Object.entries(__GPU__.live).map(([k, v]) => ['live ' + k, v])),
        },
        told: { textures: g.textures, buffers: g.buffers, programs: g.programs, framebuffers: g.framebuffers },
        live: { ...__GPU__.live },
      };
    }, [seed, sabotage]);
    const heap = async () => {
      let low = Infinity;
      for (let i = 0; i < 5; i++) {
        await cdp.send('HeapProfiler.collectGarbage');
        await sleep(120);
        low = Math.min(low, (await cdp.send('Runtime.getHeapUsage')).usedSize);
      }
      const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
      return { used: low, nodes: m.Nodes, listeners: m.JSEventListeners };
    };

    await round(1000); // the first warm run
    const base = await round(1001);
    const h0 = await heap();
    let last = base;
    let played = 0;
    let deaths = 0;
    for (let i = 0; i < RESTARTS; i++) {
      last = await round(1002 + i);
      played += last.played;
      if (last.died) deaths++;
    }
    const h1 = await heap();
    const off = Object.keys(base.same).filter((k) => base.same[k] !== last.same[k]).map((k) => `${k} ${base.same[k]} -> ${last.same[k]}`);
    const growth = h1.used / h0.used - 1;
    report.facts.leaks = { restarts: RESTARTS, heapBefore: h0.used, heapAfter: h1.used, growth, counts: last.same, nodes: [h0.nodes, h1.nodes], listeners: [h0.listeners, h1.listeners] };
    report.row('leaks', `${RESTARTS} runs played and died`, deaths === RESTARTS, `${deaths} deaths, ${num(played, 0)} s played`, `${RESTARTS}`);
    report.row('leaks', 'entities, pools and GPU objects equal the baseline', off.length === 0, off.length ? off.join(', ') : `tex ${last.same.textures} buf ${last.same.buffers} prog ${last.same.programs} fbo ${last.same.framebuffers}`, 'no difference');
    const lie = Object.keys(last.told).filter((k) => last.told[k] !== last.live[k]).map((k) => `${k}: says ${last.told[k]}, counted ${last.live[k]}`);
    report.row('leaks', 'the renderer counts its GPU objects correctly', last.live.programs > 0 && !lie.length, lie.length ? lie.join(', ') : last.live.programs ? 'matches the driver calls' : 'no WebGL objects at all', 'matches');
    report.row('leaks', 'JS heap after forced GC', growth <= HEAP_GROWTH, `${num(h0.used / 1048576, 2)} -> ${num(h1.used / 1048576, 2)} MB (${growth >= 0 ? '+' : ''}${num(growth * 100)} %)`, `<= +${HEAP_GROWTH * 100} %`);
    report.note('leaks', 'DOM nodes and listeners, before and after', `${h0.nodes} -> ${h1.nodes}, ${h0.listeners} -> ${h1.listeners}`);
    if (p.problems.length) report.row('leaks', 'no page errors', false, clip(p.problems.join(' | '), 200), '0');
  });
  await p.context().close();
}
