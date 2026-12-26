/** Small helpers: elements, scissors, and the two controls the whole menu is made of. */

type Kid = Node | string | null;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k !== null) e.append(k);
  return e;
}
/** Inline drawing from a string that is written in this folder, never from data. */
export function svg(markup: string, cls = ''): SVGSVGElement {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  const s = t.content.firstElementChild as SVGSVGElement;
  if (cls) s.setAttribute('class', cls);
  s.setAttribute('aria-hidden', 'true');
  return s;
}

const rnd = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** An outline cut with blunt scissors: a clip-path polygon that is never quite straight and never the same twice. */
export function cut(seed: number, nx = 7, ny = 3, d = 4): string {
  const p: string[] = [];
  let k = seed * 31.7;
  const j = (): string => (rnd(k++) * d).toFixed(1);
  const along = (i: number, n: number): string => ((i / n) * 100 + (i > 0 && i < n ? (rnd(k++) - 0.5) * (40 / n) : 0)).toFixed(1);
  for (let i = 0; i <= nx; i++) p.push(i === 0 ? `${j()}px ${j()}px` : i === nx ? `calc(100% - ${j()}px) ${j()}px` : `${along(i, nx)}% ${j()}px`);
  for (let i = 1; i <= ny; i++) p.push(`calc(100% - ${j()}px) ${i === ny ? `calc(100% - ${j()}px)` : `${along(i, ny)}%`}`);
  for (let i = nx - 1; i >= 0; i--) p.push(`${i === 0 ? `${j()}px` : `${along(i, nx)}%`} calc(100% - ${j()}px)`);
  for (let i = ny - 1; i >= 1; i--) p.push(`${j()}px ${along(i, ny)}%`);
  return `polygon(${p.join(',')})`;
}
/** A torn or pinked edge along the bottom, like paper off a roll. */
export function tear(seed: number, teeth: number, d: number): string {
  const p = ['0 0', '100% 0'];
  for (let i = teeth * 2; i >= 0; i--) p.push(`${((i / (teeth * 2)) * 100).toFixed(2)}% calc(100% - ${(i % 2 ? 0 : d * (0.6 + rnd(seed + i) * 0.4)).toFixed(1)}px)`);
  return `polygon(${p.join(',')})`;
}

let seeds = 1;
/** Gives an element its own hand-cut outline (--cut) and a second one for the ink underneath (--cut2). */
export function paper<T extends HTMLElement>(e: T, nx = 7, ny = 3, d = 4): T {
  const s = seeds++;
  e.style.setProperty('--cut', cut(s, nx, ny, d));
  e.style.setProperty('--cut2', cut(s + 0.5, nx, ny, d));
  return e;
}

/** A real button. After a click with a pointer it lets go of the focus, so that the next Space still belongs to the game. */
export function button(cls: string, go: (e: MouseEvent) => void, ...kids: Kid[]): HTMLButtonElement {
  const b = h('button', cls, ...kids);
  b.type = 'button';
  b.addEventListener('click', (e) => {
    if (e.detail > 0) b.blur();
    go(e);
  });
  return b;
}

const RING = `<svg viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M20 12C45 1 88 4 95 26c5 18-24 31-52 29C16 54 2 42 5 27 8 12 34 3 62 6c12 1 20 4 26 9" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;

/** "Please circle one." Radio buttons, answered with a pen. */
export function choice<T extends string>(label: string, options: readonly (readonly [T, string])[], pick: (v: T) => void): { el: HTMLElement; set(v: T): void } {
  const items = options.map(([v, text]) => {
    const b = button('opt', () => pick(v), h('span', '', text), svg(RING, 'pen'));
    b.setAttribute('role', 'radio');
    return [v, b] as const;
  });
  const el = h('div', 'choice', ...items.map((i) => i[1]));
  el.setAttribute('role', 'radiogroup');
  el.setAttribute('aria-label', label);
  return {
    el,
    set(v) {
      for (const [k, b] of items) b.setAttribute('aria-checked', String(k === v));
    },
  };
}

/** An olive on a cocktail stick. The native range input keeps keyboards and screen readers happy, the stick takes the thumb. */
export function slider(label: string, min: number, max: number, step: number, change: (v: number, done: boolean) => void): { el: HTMLElement; set(v: number): void } {
  const input = h('input', 'range');
  Object.assign(input, { type: 'range', min: String(min), max: String(max), step: String(step) });
  input.setAttribute('aria-label', label);
  const olive = h('i', 'olive');
  const el = h('div', 'stick', input, h('i', 'wood'), h('i', 'rail', olive));
  const paint = (): void => {
    olive.style.setProperty('--at', String((Number(input.value) - min) / (max - min)));
  };
  const at = (e: PointerEvent): void => {
    const r = el.getBoundingClientRect();
    const pad = 22;
    const f = Math.max(0, Math.min(1, (e.clientX - r.left - pad) / (r.width - pad * 2)));
    input.value = String(min + f * (max - min));
    paint();
  };
  let id = -1;
  el.addEventListener('pointerdown', (e) => {
    id = e.pointerId;
    el.setPointerCapture(id);
    at(e);
    change(Number(input.value), false);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    at(e);
    change(Number(input.value), false);
  });
  const up = (e: PointerEvent): void => {
    if (e.pointerId !== id) return;
    id = -1;
    change(Number(input.value), true);
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  input.addEventListener('input', () => {
    paint();
    change(Number(input.value), true);
  });
  return {
    el,
    set(v) {
      if (id >= 0) return; // a thumb is on it
      input.value = String(v);
      paint();
    },
  };
}

export const num = (n: number): string => Math.round(n).toLocaleString('en-GB');
