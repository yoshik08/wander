// Same hands, different ideas: does any single strategy win on both score and survival?
import { Worker } from 'node:worker_threads';
const runs = Number(process.argv[2] ?? 120);
const V = {
  baseline: {}, 'never rings': { bell: false }, 'no golden': { golden: false }, 'no bell, no golden': { bell: false, golden: false },
  'refuses flavours': { refuse: true }, 'loads late': { stuff: 1, margin: 0.05 }, 'loads early': { stuff: 0, margin: 0.4 }, 'one at a time': { carry: 1 }, hoarder: { carry: 5 },
};
const med = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
const jobs = Object.entries(V);
const out = {};
const next = async () => {
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const [name, tweak] = j;
    out[name] = await new Promise((ok, no) => {
      const w = new Worker(new URL('./bot-worker.mjs', import.meta.url), { workerData: { bot: 'skilled', from: 0, to: runs, max: 1200, tweak } });
      w.on('message', ok); w.on('error', no);
    });
  }
};
await Promise.all([next(), next(), next(), next()]);
for (const name of Object.keys(V)) console.log(name.padEnd(20), 'time p50', med(out[name].map((r) => r.time)).toFixed(0).padStart(4), ' score p50', String(med(out[name].map((r) => r.score))).padStart(8));
