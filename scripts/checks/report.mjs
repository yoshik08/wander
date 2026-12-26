// One table for people, one JSON file for machines. No raw browser output ends up in either.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export class Report {
  rows = [];
  facts = {};
  timing = {};
  constructor(dir) {
    this.dir = dir;
    mkdirSync(dir, { recursive: true });
  }
  /** check: id of the check. ok: true / false. value and limit are shown as they are. */
  row(check, name, ok, value = '', limit = '') {
    this.rows.push({ check, name, ok: !!ok, value: String(value), limit: String(limit) });
    return !!ok;
  }
  note(check, name, value) {
    this.rows.push({ check, name, ok: null, value: String(value), limit: 'info' });
  }
  /** Turns an exception into a failed row, so one broken check does not hide the others. */
  async guard(check, name, work) {
    try {
      return await work();
    } catch (e) {
      this.row(check, name, false, clip(e?.message ?? e, 220));
      return undefined;
    }
  }
  get failed() {
    return this.rows.filter((r) => r.ok === false);
  }
  save(extra) {
    writeFileSync(path.join(this.dir, 'report.json'), JSON.stringify({ ...extra, facts: this.facts, seconds: this.timing, failed: this.failed.length, rows: this.rows }, null, 2));
  }
  print() {
    const wide = (k, max) => Math.min(max, Math.max(...this.rows.map((r) => r[k].length), 4));
    const w = [wide('check', 10), wide('name', 58), 34];
    let last = '';
    for (const r of this.rows) {
      const mark = r.ok === null ? '    ' : r.ok ? 'ok  ' : 'FAIL';
      const long = r.value.length > w[2];
      console.log(`${mark} ${(r.check === last ? '' : r.check).padEnd(w[0])}  ${clip(r.name, w[1]).padEnd(w[1])}  ${(long ? '' : r.value).padEnd(w[2])}  ${r.limit}`);
      if (long) console.log(`${' '.repeat(7 + w[0])}${r.value}`);
      last = r.check;
    }
  }
}
export const clip = (s, n) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};
export const num = (v, d = 1) => Number(v).toFixed(d);
