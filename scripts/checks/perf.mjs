// Speed at peak chaos. What counts depends on who draws: a graphics card, or the CPU pretending to be one.
import { existsSync, readFileSync } from 'node:fs';
import { SourceMap } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { DESKTOP, PHONE, ROOT, injectKit, isSoftware, openGame, sleep } from '../lib.mjs';
import { gpuProbe, padProbe } from './probes.mjs';
import { clip, num } from './report.mjs';

const LIVE_S = 12;
const MIN_FPS = 58;
const MAX_FRAME_P95 = 20;
const MAX_STEP_P95 = 4;
const MAX_DRAWS = 24;
const MAX_PASSES = 3;
/**
 * Garbage at peak chaos, in two parts.
 *
 * 1. One simulation step on its own, in Node, once the engine has optimised it: at most 256 bytes. This is the strict one. One object per
 *    live food would already be 5 KB.
 * 2. A whole frame in the browser, averaged over 10 s: at most 24 KB. Corrected on 2026-12-26, because the first version of this check was
 *    wrong twice. It measured after 900 frames, before V8 had optimised the code, and it called every byte an "allocation": V8 puts
 *    fractions that travel between functions on the heap for a moment (12 bytes each), which no source change fully prevents. After a
 *    proper warm-up about 17 KB of such numbers remain and no objects, arrays or closures. One small object per live food pushes it over
 *    the limit, which `--sabotage=garbage` proves. 24 KB at 120 fps fills a young generation every few seconds with nothing
 *    in it worth keeping, so sweeping it costs well under a millisecond.
 */
const MAX_BYTES = 24 * 1024;
const MAX_STEP_BYTES = 256;

/** Frame rate, step time, draw calls and passes next to the game's own loop, in real time. */
async function live(ctx, dev) {
  const { browser, url, report } = ctx;
  const p = await openGame(browser, url, dev);
  await report.guard('perf', `${dev.name}: live`, async () => {
    await injectKit(p);
    await p.evaluate(() => {
      __KIT__.begin(3);
      __KIT__.liveChaos(3);
    });
    await sleep(3000); // shaders compiled, code warm, quality settled
    await p.evaluate(() => {
      __GAME_DEBUG__.resetFrames();
      const m = (window.__MAX__ = { draws: 0, passes: 0, particles: 0, foods: 0, frames: 0, on: true });
      const look = () => {
        if (!m.on) return;
        const c = __GAME_DEBUG__.counts();
        m.frames++;
        m.draws = Math.max(m.draws, c.gpu.drawCalls);
        m.passes = Math.max(m.passes, c.gpu.passes);
        m.particles = Math.max(m.particles, c.gpu.particles);
        m.foods = Math.max(m.foods, c.foods);
        requestAnimationFrame(look);
      };
      look();
    });
    await sleep(LIVE_S * 1000);
    const r = await p.evaluate(() => {
      __MAX__.on = false;
      const d = __GAME_DEBUG__;
      const f = d.frames(2400);
      const gl = document.createElement('canvas').getContext('webgl2');
      const e = gl?.getExtension('WEBGL_debug_renderer_info');
      const out = { f, max: __MAX__, gpu: d.counts().gpu, driver: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '', rung: d.rung, mode: d.mode };
      __KIT__.stopLiveChaos();
      return out;
    });
    const gpu = r.driver || r.gpu.gpu;
    const soft = isSoftware(gpu) || isSoftware(r.gpu.gpu);
    if (!report.facts.renderer) {
      report.facts.renderer = gpu;
      report.facts.software = soft;
      report.note('perf', 'renderer', gpu + (soft ? '  = SOFTWARE' : ''));
    }
    const fps = `${num(r.f.fps)} fps, p95 ${num(r.f.p95)} ms, worst ${num(r.f.max, 0)} ms`;
    report.facts[`perf_${dev.name}`] = { fps: r.f.fps, p95: r.f.p95, max: r.f.max, software: soft, stepP95: r.f.stepP95, workP95: r.f.workP95, drawCalls: r.max.draws, passes: r.max.passes, particles: r.max.particles, foods: r.max.foods, qualityRung: r.rung, frames: r.f.n };
    if (soft) report.note('perf', `${dev.name}: frame rate (software renderer, does not count)`, fps);
    else {
      report.row('perf', `${dev.name}: average frame rate`, r.f.fps >= MIN_FPS, `${num(r.f.fps)} fps`, `>= ${MIN_FPS}`);
      report.row('perf', `${dev.name}: p95 frame time`, r.f.p95 <= MAX_FRAME_P95, `${num(r.f.p95)} ms (worst ${num(r.f.max, 0)})`, `<= ${MAX_FRAME_P95} ms`);
    }
    report.row('perf', `${dev.name}: simulation step p95`, r.f.stepP95 <= MAX_STEP_P95 && r.f.n > 30, `${num(r.f.stepP95, 3)} ms over ${r.f.n} frames`, `<= ${MAX_STEP_P95} ms`);
    report.row('perf', `${dev.name}: draw calls per frame`, r.max.draws > 0 && r.max.draws <= MAX_DRAWS, r.max.draws ? `${r.max.draws} (${r.max.foods} foods, ${r.max.particles} particles)` : 'the renderer reports none', `<= ${MAX_DRAWS}`);
    report.row('perf', `${dev.name}: full-screen passes per frame`, r.max.passes > 0 && r.max.passes <= MAX_PASSES, r.max.passes || 'the renderer reports none', `<= ${MAX_PASSES}`);
    if (p.problems.length) report.row('perf', `${dev.name}: no page errors`, false, clip([...new Set(p.problems)].join(' | '), 200), '0');
  });
  await p.context().close();
}

/** Turns a place in the minified bundle into file:line, with the source map that verify's own build keeps next to it. */
function locator(dist) {
  const maps = new Map();
  return ({ url, functionName, lineNumber, columnNumber }) => {
    const file = path.join(dist, 'assets', path.basename(new URL(url).pathname) + '.map');
    if (!maps.has(file)) maps.set(file, existsSync(file) ? new SourceMap(JSON.parse(readFileSync(file, 'utf8'))) : null);
    const e = maps.get(file)?.findEntry(lineNumber, columnNumber);
    return e?.originalSource ? `${e.originalSource.replace(/^.*?src\//, '')}:${e.originalLine + 1}` : functionName || '(anonymous)';
  };
}

/** Garbage per frame, attributed by function. The driver is a fake gamepad: it writes two numbers per frame and allocates nothing. */
export async function garbage({ browser, url, report, dist, sabotage = false }) {
  const where = locator(dist);
  const p = await openGame(browser, url, DESKTOP, '?debug=1', { init: [padProbe, gpuProbe] });
  await report.guard('perf', 'garbage per frame', async () => {
    await injectKit(p);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('HeapProfiler.enable');
    await p.evaluate(() => {
      const d = __GAME_DEBUG__;
      d.lockstep(true);
      if (!__KIT__.begin(8)) throw new Error('no run');
      d.quality(3, 0.15); // what is allocated does not depend on the number of pixels, how long the warm-up takes does
      const pad = __PAD__;
      let n = 0;
      window.__FRAMES__ = async (count) => {
        let draws = 0;
        for (let i = 0; i < count; i++, n++) {
          pad.axes[0] = Math.sin(n * 0.071) * 0.9;
          pad.axes[1] = Math.sin(n * 0.113) * 0.8;
          pad.buttons[0].pressed = n % 40 === 0;
          __KIT__.stokeChaos(n);
          const g = __GPU__.draws;
          d.draw(1000 / 60);
          draws = Math.max(draws, __GPU__.draws - g);
          if (n % 15 === 0) await __KIT__.breathe();
        }
        return { draws, told: d.counts().gpu.drawCalls, mode: d.mode };
      };
    });
    // stands for a hot path that makes objects; the name of the script puts it on the game's account
    if (sabotage) await p.evaluate(`{const s=__GAME_DEBUG__.sim,step=s.step;s.step=function(i){window.__TRASH__=s.foods.map((f)=>({x:f.x,y:f.y}));return step.call(this,i)}}\n//# sourceURL=${url}sabotage.js`);
    await p.evaluate(() => __FRAMES__(5000)); // warm: optimised code does not box numbers
    const game = new URL(url).origin;
    const measure = async (frames) => {
      await cdp.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
      const r = await p.evaluate((n) => __FRAMES__(n), frames);
      const { profile } = await cdp.send('HeapProfiler.stopSampling');
      const by = new Map();
      let total = 0;
      const walk = (node, inside, owner) => {
        const mine = inside || node.callFrame.url.startsWith(game);
        // native work is charged to the game function that asked for it
        const who = node.callFrame.url.startsWith(game) ? where(node.callFrame) : owner;
        if (mine) {
          total += node.selfSize;
          by.set(who, (by.get(who) ?? 0) + node.selfSize);
        }
        for (const c of node.children) walk(c, mine, who);
      };
      walk(profile.head, false, '');
      return { ...r, bytes: total / frames, top: [...by].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, Math.round(v / frames)]) };
    };
    const r = await measure(600);
    const step = Number(execFileSync(process.execPath, ['--expose-gc', '--max-semi-space-size=512', '--no-warnings', path.join(ROOT, 'scripts/checks/sim-garbage.mjs')], { encoding: 'utf8' }));
    report.facts.stepBytes = step;
    report.row('perf', 'garbage per simulation step, optimised', step <= MAX_STEP_BYTES, `${step} bytes`, `<= ${MAX_STEP_BYTES}`);
    report.facts.garbage = { bytesPerFrame: r.bytes, top: r.top, frames: 600 };
    report.row('perf', 'garbage per frame at peak chaos, 10 s', r.bytes <= MAX_BYTES, `${num(r.bytes, 0)} bytes${r.top.length ? `; most from ${r.top.slice(0, 4).map(([k, v]) => `${k} ${v}`).join(', ')}` : ''}`, `<= ${MAX_BYTES}`);
    report.row('perf', 'draw calls as counted from outside', r.draws > 0 && r.draws <= MAX_DRAWS, r.draws, `<= ${MAX_DRAWS}`);
    if (p.problems.length) report.row('perf', 'garbage run: no page errors', false, clip([...new Set(p.problems)].join(' | '), 200), '0');
  });
  await p.context().close();
}
export async function perf(ctx) {
  await live(ctx, DESKTOP);
  await live(ctx, PHONE);
}
