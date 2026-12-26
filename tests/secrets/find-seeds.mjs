// node tests/secrets/find-seeds.mjs [ids=S01,S02] [tries=200] [keep=2] [workers=all]   -> writes seeds.json
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';

if (!isMainThread) {
  const { hunt } = await import('./run.ts');
  parentPort.on('message', ({ id, seed }) => parentPort.postMessage({ id, seed, ...hunt(id, seed) }));
} else {
  const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
  const file = new URL('./seeds.json', import.meta.url);
  const seeds = existsSync(file) ? JSON.parse(readFileSync(file)) : {};
  const { HUNTS } = await import('./hunters.ts').then(async (m) => (await import('../../src/sim/content.ts'), m));
  const ids = arg.ids ? arg.ids.split(',') : Object.keys(HUNTS).filter((k) => /^[SRP]\d\d$/.test(k));
  const tries = Number(arg.tries ?? 200);
  const keep = Number(arg.keep ?? 2);
  const workers = Math.max(1, Math.min(os.cpus().length, Number(arg.workers ?? os.cpus().length)));
  const jobs = ids.map((id) => ({ id, next: 1, got: [], why: {} }));
  const take = () => {
    const open = jobs.filter((j) => j.got.length < keep && j.next <= tries);
    if (!open.length) return null;
    const j = open.sort((a, b) => a.next - b.next)[0];
    return { id: j.id, seed: j.next++ };
  };
  await Promise.all(Array.from({ length: workers }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url));
    const feed = () => {
      const job = take();
      if (job) w.postMessage(job);
      else w.terminate().then(ok);
    };
    w.on('error', no);
    w.on('message', (r) => {
      const j = jobs.find((x) => x.id === r.id);
      if (r.found) j.got.push({ seed: r.seed, steps: r.steps });
      else j.why[r.why.split(' t=')[0]] = (j.why[r.why.split(' t=')[0]] ?? 0) + 1;
      feed();
    });
    feed();
  })));
  for (const j of jobs) {
    // cheapest first
    j.got.sort((a, b) => a.steps - b.steps);
    if (j.got.length) seeds[j.id] = j.got.map((g) => g.seed);
    else delete seeds[j.id];
    const tried = j.next - 1;
    console.log(j.id, j.got.length ? `seeds ${j.got.map((g) => g.seed + '@' + Math.round(g.steps / 120) + 's').join(' ')} (${tried} tried)` : `NOT FOUND in ${tried} ${JSON.stringify(Object.entries(j.why).sort((a, b) => b[1] - a[1]).slice(0, 4))}`);
  }
  writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(seeds).sort()), null, 1) + '\n');
}
