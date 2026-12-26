// STUB
import type { Ui } from '../contracts.ts';
export function createUi(): Ui {
  let el: HTMLElement;
  return { init(r) { el = r; }, blocking: false, refresh() {}, toast(a, b) { console.log(a, b); }, perf() {}, back() {},
    show(m, s) { el.textContent = m === 'play' ? '' : m === 'dead' && s ? `${s.verdict} ${s.because} ${s.score} | ${s.closest.label} ${s.closest.detail}` : m; } };
}
