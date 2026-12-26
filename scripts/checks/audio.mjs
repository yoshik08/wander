// Sound: it starts on a real press, it is there, it is clean, and M really silences it.
import { DESKTOP, injectKit, openGame, sleep } from '../lib.mjs';
import { audioProbe } from './probes.mjs';
import { clip, num } from './report.mjs';

const STRETCH_S = 14;
const FLOOR_RMS = 0.01;
const FLOOR_PEAK = 0.05;
const MAX_PRE = 1;
const MAX_OUT = 0.89;
const SILENT = 0.0005;

/** sabotage: 'loud' adds a screaming oscillator straight into the speakers, 'dead' keeps the context from ever starting. */
export async function audio({ browser, url, report, sabotage = '' }) {
  const p = await openGame(browser, url, DESKTOP, '?debug=1', { init: [audioProbe, ...(sabotage === 'dead' ? [() => (AudioContext.prototype.resume = () => new Promise(() => 0))] : [])] });
  await report.guard('audio', 'audio', async () => {
    await injectKit(p);
    const own = () => p.evaluate(() => __GAME_DEBUG__.audio());
    const ear = () => p.evaluate(() => __EAR__.read());
    const before = (await own()).state;
    for (let i = 0; i < 4 && (await p.evaluate(() => __GAME_DEBUG__.mode)) !== 'play'; i++) {
      await p.mouse.click(640, 400);
      await sleep(500);
    }
    const s = await own();
    const e = await ear();
    report.row('audio', 'context runs after the first real press', s.state === 'running' && e.state === 'running', `${before} -> ${s.state}, at the speakers: ${e.state}`, 'running');
    if (sabotage === 'loud') {
      await p.evaluate(() => {
        const c = __EAR__.ctx ?? new AudioContext();
        const o = new OscillatorNode(c, { frequency: 440 });
        const g = new GainNode(c, { gain: 1.3 });
        o.connect(g).connect(c.destination);
        o.start();
      });
    }

    // a whole stretch of peak chaos, sampled all the way through
    await p.evaluate(() => __KIT__.liveChaos(12));
    await sleep(1500);
    await p.evaluate(() => {
      __GAME_DEBUG__.resetPeak();
      __EAR__.reset();
    });
    const rms = [];
    let pre = 0;
    let out = 0;
    let finite = true;
    let voices = 0;
    let voicesMax = 0;
    const t0 = Date.now();
    while (Date.now() - t0 < STRETCH_S * 1000) {
      await sleep(250);
      const a = await own();
      rms.push(a.rms);
      pre = Math.max(pre, a.peakPreClip);
      out = Math.max(out, a.peakOut);
      finite &&= a.finite && Number.isFinite(a.rms + a.peakOut + a.peakPreClip);
      voices = Math.max(voices, a.voices);
      voicesMax = a.voicesMax;
    }
    const h = await ear();
    const phase = await p.evaluate(() => __GAME_DEBUG__.sim.phase);
    const loud = rms.slice().sort((a, b) => a - b)[rms.length >> 1];
    report.facts.audio = { seconds: STRETCH_S, peakPreClip: pre, peakOut: out, rmsMedian: loud, heardPeak: h.peak, heardRms: h.rms, heardSeconds: h.seconds, gaps: h.gaps, voices, voicesMax };
    report.row('audio', `not silent over ${STRETCH_S} s of peak chaos`, loud > FLOOR_RMS && out > FLOOR_PEAK && h.rms > FLOOR_RMS && h.peak > FLOOR_PEAK, `rms ${num(loud, 3)}, heard rms ${num(h.rms, 3)}, peak ${num(h.peak, 3)}`, `rms > ${FLOOR_RMS}, peak > ${FLOOR_PEAK}`);
    report.row('audio', 'every sample finite', finite && h.finite, finite && h.finite ? 'yes' : 'NO', 'yes');
    report.row('audio', 'peak before the clipper', pre < MAX_PRE && pre > 0, num(pre, 3), `< ${MAX_PRE.toFixed(1)}`);
    report.row('audio', 'peak after the clipper, own meter', out <= MAX_OUT && out > 0, num(out, 3), `<= ${MAX_OUT}`);
    report.row('audio', 'peak at the speakers, measured from outside', h.peak <= MAX_OUT && h.heard, h.heard ? `${num(h.peak, 3)} over ${num(h.seconds)} s` : 'nothing is connected', `<= ${MAX_OUT}, >= 12 s`);
    report.row('audio', 'the measurement covers the stretch', h.seconds >= 12 && h.gaps === 0, `${num(h.seconds)} s, ${h.gaps} gaps`, '>= 12 s, 0 gaps');
    report.row('audio', 'voices stay inside the pool', voicesMax > 0 && voices <= voicesMax, `${voices} of ${voicesMax}`, '<= pool');
    if (phase !== 'rush') report.note('audio', 'phase at the end of the stretch', phase);

    // and M
    await p.keyboard.press('KeyM');
    await sleep(1500); // the fade, then the game's own 0.7 s meter window has to empty
    await p.evaluate(() => {
      __GAME_DEBUG__.resetPeak();
      __EAR__.reset();
    });
    await sleep(2000);
    const q = await ear();
    const qs = await own();
    report.row('audio', 'M silences it completely, in the middle of the noise', q.heard && q.seconds > 1 && q.peak < SILENT && qs.peakOut < SILENT, `peak ${num(q.peak, 5)} heard, ${num(qs.peakOut, 5)} own`, `< ${SILENT}`);
    await p.keyboard.press('KeyM');
    await sleep(900);
    await p.evaluate(() => __EAR__.reset());
    await sleep(1200);
    const r = await ear();
    report.row('audio', 'M again brings it back', r.peak > FLOOR_PEAK, num(r.peak, 3), `> ${FLOOR_PEAK}`);
    await p.evaluate(() => __KIT__.stopLiveChaos());
    if (p.problems.length) report.row('audio', 'no page errors', false, clip(p.problems.join(' | '), 200), '0');
  });
  await p.context().close();
}
