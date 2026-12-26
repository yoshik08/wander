// Types, production build, unit tests.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

/** Runs a local tool and keeps its output to itself: only the tail of a failure is worth reading. */
export function tool(args, env = {}, limitMs = 600000) {
  return new Promise((ok) => {
    const p = spawn(process.execPath, args, { cwd: ROOT, env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', ...env }, windowsHide: true });
    let out = '';
    const keep = (d) => (out = (out + d).slice(-20000));
    p.stdout.on('data', keep);
    p.stderr.on('data', keep);
    const t = setTimeout(() => p.kill('SIGKILL'), limitMs);
    p.on('close', (code) => {
      clearTimeout(t);
      ok({ code, out });
    });
  });
}
const bin = (pkg, file) => path.join(ROOT, 'node_modules', pkg, file);
const errors = (out) => out.split('\n').filter((l) => /error|FAIL|✗|×/i.test(l)).slice(0, 6).join(' | ') || out.slice(-400);

export async function types({ report }) {
  const r = await tool([bin('typescript', 'bin/tsc'), '--noEmit']);
  report.row('types', 'tsc --noEmit', r.code === 0, r.code === 0 ? 'clean' : errors(r.out), 'no errors');
}

export async function bundle({ report, dist }) {
  // hidden source maps change nothing in the shipped files; the performance check uses them to say where garbage comes from
  const r = await tool([bin('vite', 'bin/vite.js'), 'build', '--outDir', dist, '--emptyOutDir', '--sourcemap', 'hidden', '--logLevel', 'warn']);
  const good = r.code === 0 && existsSync(path.join(dist, 'index.html'));
  let size = 0;
  if (good) for (const f of readdirSync(path.join(dist, 'assets'))) if (!f.endsWith('.map')) size += statSync(path.join(dist, 'assets', f)).size;
  report.row('build', 'vite build', good, good ? `${(size / 1024).toFixed(0)} KB of assets` : errors(r.out), 'succeeds');
  return good;
}

export async function unit({ report, dir }) {
  const file = path.join(dir, 'unit.json');
  const r = await tool([bin('vitest', 'vitest.mjs'), 'run', '--reporter=json', `--outputFile=${file}`]);
  let n = null;
  try {
    n = JSON.parse(await (await import('node:fs/promises')).readFile(file, 'utf8'));
  } catch {
    /* it crashed before writing anything */
  }
  const total = n?.numTotalTests ?? 0;
  const bad = [];
  for (const f of n?.testResults ?? []) {
    if (f.status === 'failed' && !f.assertionResults.length) bad.push(path.basename(f.name) + ' did not load');
    for (const a of f.assertionResults) if (a.status === 'failed') bad.push(a.title);
  }
  report.row('unit', 'vitest', r.code === 0 && total > 0, r.code === 0 ? `${n.numPassedTests} of ${total} passed` : bad.slice(0, 8).join(' | ') || errors(r.out), 'all pass');
  const skipped = (n?.numPendingTests ?? 0) + (n?.numTodoTests ?? 0);
  report.row('unit', 'nothing skipped', skipped === 0, skipped, '0');
}
