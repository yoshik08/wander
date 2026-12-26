// npm run bots -- [runs=1000] [host=dennis] [only=skilled]
import { Worker } from 'node:worker_threads';
import os from 'node:os';
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const runs = Number(arg.runs ?? 1000);
const host = arg.host ?? 'dennis';
const max = Number(arg.max ?? 1200);
const names = arg.only ? arg.only.split(',') : ['random', 'novice', 'cautious', 'greedy', 'skilled'];
const cores = Math.max(1, os.cpus().length);
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
const pct = (n, d) => ((100 * n) / d).toFixed(0) + '%';
const report = {};
const all = {};
let totalRuns = 0;
for (const bot of names) {
  const size = Math.ceil(runs / cores);
  const parts = await Promise.all(
    Array.from({ length: cores }, (_, i) => new Promise((ok, no) => {
      const w = new Worker(new URL('./bot-worker.mjs', import.meta.url), { workerData: { bot, host, max, from: i * size, to: Math.min(runs, (i + 1) * size) } });
      w.on('message', ok);
      w.on('error', no);
    })),
  );
  const res = parts.flat();
  const t = res.map((r) => r.time).sort((a, b) => a - b);
  const sc = res.map((r) => r.score).sort((a, b) => a - b);
  const causes = {};
  for (const r of res) {
    causes[r.cause] = (causes[r.cause] ?? 0) + 1;
    all[r.cause] = (all[r.cause] ?? 0) + 1;
  }
  totalRuns += res.length;
  const avg = (k) => res.reduce((a, r) => a + r[k], 0) / res.length;
  report[bot] = { median: q(t, 0.5), score: q(sc, 0.5), perMin: avg('score') / (avg('time') / 60) };
  console.log(`\n${bot}  (${res.length} runs, ${avg('us').toFixed(1)} us/step)`);
  console.log(`  time   p10 ${q(t, 0.1).toFixed(0)}s  p50 ${q(t, 0.5).toFixed(0)}s  p90 ${q(t, 0.9).toFixed(0)}s   score p50 ${q(sc, 0.5)}  p90 ${q(sc, 0.9)}   course ${avg('course').toFixed(1)}`);
  console.log('  deaths ' + Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, res.length)}`).join('  '));
  console.log(`  crushed ${avg('crushed').toFixed(0)}  bestMouthful ${avg('bestMouthful').toFixed(1)}  streak ${avg('bestStreak').toFixed(0)}  shaves ${avg('shaves').toFixed(1)}  hurts ${avg('hurts').toFixed(1)}  gags ${avg('gags').toFixed(1)}  rings ${avg('rings').toFixed(1)}  flavours ${avg('flavours').toFixed(1)}  golden ${avg('golden').toFixed(1)}  spits ${avg('spits').toFixed(1)}`);
}
console.log('\nall deaths  ' + Object.entries(all).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, totalRuns)}`).join('  '));
