// npm run verify: the production build, through vite preview, in a real browser. Exit code 0 only if everything passed.
//   --only=play,flash   some checks (never a pass)      --skip-build   reuse .verify/dist (never a pass)
//   --sabotage=<kind>   break something on purpose, to show that the check can fail (texture, heap, pool, flash, garbage)
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, launch, startServer } from './lib.mjs';
import { Report } from './checks/report.mjs';
import { bundle, types, unit } from './checks/static.mjs';
import { desktop, gamepad, phone } from './checks/play.mjs';
import { latency, leaks } from './checks/restart.mjs';
import { audio } from './checks/audio.mjs';
import { flash, JOBS, meter } from './checks/flash.mjs';
import { garbage, perf } from './checks/perf.mjs';
import { hunts, shell, takeover } from './checks/hunts.mjs';

const CHECKS = ['static', 'perf', 'audio', 'restart', 'play', 'leaks', 'flash', 'hunts', 'sw'];
const argv = process.argv.slice(2);
const opt = (n) => argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? '';
const only = opt('only') ? opt('only').split(',') : null;
const skipBuild = argv.includes('--skip-build');
const sabotage = opt('sabotage');
const unknown = [...(only ?? []).filter((o) => !CHECKS.includes(o)), ...argv.filter((a) => !/^--(only=|sabotage=|skip-build$)/.test(a))];
if (unknown.length) {
  console.error(`Do not know ${unknown.join(', ')}. Checks: ${CHECKS.join(', ')}`);
  process.exit(2);
}
const wants = (c) => !only || only.includes(c);

const dir = path.resolve(ROOT, process.env.VERIFY_DIR ?? '.verify');
const dist = path.join(dir, 'dist');
const report = new Report(dir);
const t0 = Date.now();
let server = null;
const browsers = new Set();

/** Each job gets a browser of its own, so that a crash or a leak in one says nothing about another. */
async function withBrowser(work) {
  const browser = await launch();
  browsers.add(browser);
  try {
    return await work({ browser, url: server.url, report, dir, dist, sabotage });
  } finally {
    browsers.delete(browser);
    await browser.close().catch(() => 0);
  }
}
async function timed(name, work) {
  const t = Date.now();
  process.stderr.write(`  ${name} ...\n`);
  await report.guard(name.split(' ')[0], name, work);
  report.timing[name] = Math.round((Date.now() - t) / 100) / 10;
}
/** Runs jobs side by side, at most n at a time. */
async function pool(n, jobs) {
  const queue = jobs.slice();
  await Promise.all(Array.from({ length: n }, async () => {
    while (queue.length) await timed(...queue.shift());
  }));
}

const stop = async () => {
  await Promise.all([...browsers].map((b) => b.close().catch(() => 0)));
  await server?.close().catch(() => 0);
  server = null;
};
for (const s of ['SIGINT', 'SIGTERM']) process.once(s, () => void stop().then(() => process.exit(130)));

try {
  let built = true;
  if (!skipBuild) {
    await timed('types', () => types({ report }));
    await timed('build', async () => {
      built = await bundle({ report, dist });
    });
  }
  if (!existsSync(path.join(dist, 'index.html'))) throw new Error('there is no build to test');
  if (wants('static')) await timed('unit tests', () => unit({ report, dir }));

  if (built) {
    server = await startServer(dist);
    // Measurements that need the machine to themselves, one after the other.
    if (wants('perf')) {
      await timed('perf live', () => withBrowser(perf));
      await timed('perf garbage', () => withBrowser((c) => garbage({ ...c, sabotage: sabotage === 'garbage' })));
    }
    if (wants('audio')) await timed('audio', () => withBrowser(audio));
    if (wants('restart')) await timed('restart latency', () => withBrowser(latency));

    // alone too: the browser only swaps service workers once the page has gone quiet, which a busy machine delays
    if (wants('sw')) await timed('sw takeover', () => takeover({ report, dist }));

    // The rest does not care how fast it runs. The longest jobs go first.
    const jobs = [];
    if (wants('flash')) for (const j of JOBS) jobs.push([`flash ${j.dev.name}${j.calm ? ' calm' : ''}${j.late ? ` late ${j.seed}` : ''}`, () => withBrowser((c) => flash({ ...c, sabotage: sabotage === 'flash' }, j))]);
    if (wants('play')) jobs.push(['play desktop', () => withBrowser(desktop)], ['play phone', () => withBrowser(phone)]);
    if (wants('leaks')) jobs.push(['leaks', () => withBrowser(leaks)]);
    if (wants('hunts')) jobs.push(['hunts', () => withBrowser(hunts)], ['hunts shell', () => withBrowser(shell)]);
    if (wants('play')) jobs.push(['play gamepad', () => withBrowser(gamepad)]);
    if (wants('flash')) jobs.push(['flash meter', () => withBrowser(meter)]);
    await pool(4, jobs);
  }
} catch (e) {
  report.row('verify', 'the run itself', false, e?.message ?? e);
} finally {
  await stop();
}

const partial = !!only || skipBuild || !!sabotage;
const order = ['types', 'build', 'unit', 'perf', 'audio', 'restart', 'play', 'leaks', 'flash', 'hunts', 'sw', 'verify'];
report.rows.sort((a, b) => order.indexOf(a.check) - order.indexOf(b.check));
const seconds = Math.round((Date.now() - t0) / 1000);
const bad = report.failed.length;
const passed = !bad && !partial && report.rows.some((r) => r.ok);
report.save({ passed, partial, when: new Date().toISOString(), node: process.version, platform: process.platform, total: seconds });
console.log('');
report.print();
console.log(`\n${report.rows.filter((r) => r.ok).length} passed, ${bad} failed, ${seconds} s.  Details: ${path.relative(ROOT, path.join(dir, 'report.json'))}`);
if (partial) console.log(`NOT A FULL PASS: ${[only && 'only ' + only.join(','), skipBuild && 'build skipped', sabotage && 'sabotaged with ' + sabotage].filter(Boolean).join(', ')}.`);
else console.log(passed ? 'VERIFIED.' : 'NOT VERIFIED.');
process.exit(passed ? 0 : 1);
