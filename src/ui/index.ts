/**
 * Everything that is paper: title, bill, pause, menu, settings, slips. Built once in init(); show() only flips attributes
 * and a few texts. The root lets every press through to the canvas, except on real controls.
 */
import type { Mode, RunSummary, SaveData, Ui, UiActions } from '../contracts.ts';
import { today } from '../game/game.ts';
import { hostName } from '../save/progress.ts';
import { SECRETS } from '../sim/secrets.ts';
import { createCodex } from './codex.ts';
import { button, choice, h, num, paper, svg, tear } from './dom.ts';
import { JAW, logo } from './logo.ts';
import { createMouths, createSettings, type Panel } from './panels.ts';

const HOOK = 'You are the tongue in a stranger’s mouth, and he will not stop eating.';
const GO = 'Tap or press anything';
const STEPS = [matchMedia('(pointer: coarse)').matches ? 'Drag a thumb to lick food.' : 'Lick food.', 'Wipe it on teeth.', 'Lime teeth bite. Be elsewhere.'];
const RULES = (): HTMLElement => h('ol', 'steps', ...STEPS.map((s) => h('li', '', s)));

/** Modak advance widths in em, so that a verdict can be set as large as the bill allows without measuring anything. */
const EM: Record<string, number> = {
  A: 0.66, B: 0.6, C: 0.62, D: 0.62, E: 0.55, F: 0.54, G: 0.66, H: 0.63, I: 0.32, J: 0.5, K: 0.63, L: 0.53, M: 0.72, N: 0.61, O: 0.66, P: 0.59, Q: 0.71,
  R: 0.62, S: 0.58, T: 0.59, U: 0.6, V: 0.62, W: 0.88, X: 0.63, Y: 0.62, Z: 0.56, '-': 0.35, '!': 0.32, '?': 0.55, "'": 0.25,
};
const width = (w: string): number => [...w].reduce((n, c) => n + (EM[c] ?? 0.64), 0);

/** presses on the bill's own buttons are ignored this long, so that a panicking thumb cannot open a menu */
const ARM = 350;

export function createUi(): Ui {
  let root: HTMLElement;
  let act: UiActions;
  let save: SaveData;
  let mode: Mode = 'title';
  let panel: Panel | null = null;
  let opener: HTMLElement | null = null;
  let deadAt = 0;
  let grace = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ------------------------------------------------------------------ title
  const best = h('b', 'v');
  const record = paper(h('div', 'record-tag card', h('span', 'k', 'House record'), best), 4, 2, 3);
  const first = paper(h('div', 'first card', h('span', 'k', 'New here?'), RULES()), 6, 3, 4);
  const setNote = h('small', '');
  const mouthNote = h('small', '');
  const bMenu = button('tab', () => open('codex', bMenu), h('span', '', 'Menu'), h('small', '', 'What he ate'));
  const bDaily = button('tab', () => act.startDaily(), h('span', '', 'Set menu'), setNote);
  const bMouths = button('tab', () => open('mouths', bMouths), h('span', '', 'Mouths'), mouthNote);
  const bSet = button('tab', () => open('settings', bSet), h('span', '', 'Settings'), h('small', '', 'House rules'));
  const calm = choice('Calm', [['on', 'On'], ['off', 'Off']] as const, (v) => {
    act.settings({ calm: v });
    act.sound('tap');
  });
  const title = h('section', 'screen title',
    h('div', 'side a', h('div', 'mast', logo()), h('p', 'hook', HOOK), record, first),
    h('div', 'side b',
      paper(h('p', 'go card', h('span', '', GO)), 9, 2, 5),
      paper(h('div', 'mat card', h('nav', 'tabs', bMenu, bDaily, bMouths, bSet),
        h('div', 'warn', h('p', '', h('b', '', 'Photosensitive?'), ' This place flashes and shakes. Calm turns it down.'), h('div', 'warn-set', h('span', 'what', 'Calm'), calm.el))), 9, 3, 4)),
  );

  // ------------------------------------------------------------------ the bill
  const verdict = h('p', 'verdict');
  const because = h('p', 'because');
  const killer = h('canvas', 'killer');
  const jaw = svg(JAW, 'killer jaw');
  const score = h('b', 'score');
  const newBest = h('i', 'gold-star', h('span', '', 'New record'));
  const place = h('span', 'place-name');
  const bill = h('div', 'bill card',
    h('div', 'bill-top', h('span', 'k', 'Guest bill'), place),
    verdict, h('div', 'why', h('span', 'killers', killer, jaw), because),
    h('div', 'total', h('span', 'k', 'Total'), h('i', 'dots'), score, newBest));
  bill.style.setProperty('--cut', tear(3, 24, 9));
  bill.style.setProperty('--cut2', tear(8, 23, 9));
  const finds = h('ul', 'stamps');
  const nearLabel = h('b', 'near-what');
  const nearText = h('span', 'near-text');
  const eaten = h('i', 'eaten');
  const near = paper(h('div', 'near card', h('p', 'near-top', h('span', 'k', 'So close'), nearLabel), h('div', 'loaf', eaten), nearText), 7, 2, 4);
  const nextUp = h('span', 'next-up');
  const armed = (f: () => void) => (): void => {
    if (performance.now() - deadAt > ARM) f();
  };
  const dMouths = button('tab', armed(() => open('mouths', dMouths)), h('span', '', 'Mouths'));
  const dMenu = button('tab', armed(() => open('codex', dMenu)), h('span', '', 'Menu'));
  const dead = h('section', 'screen dead',
    h('div', 'side a', bill, finds),
    h('div', 'side b', near, paper(h('p', 'go card', h('span', '', GO)), 9, 2, 5), nextUp),
    paper(h('nav', 'corner card', button('tab', armed(() => (act.sound('close'), act.quitToTitle())), h('span', '', 'Title')), dMenu, dMouths), 6, 2, 3),
  );
  const news = h('p', 'spoken');
  news.setAttribute('aria-live', 'polite');

  // ------------------------------------------------------------------ pause and play
  const bResume = button('btn major', () => (act.sound('close'), act.resume()), 'Resume');
  const bRules = button('btn', () => open('settings', bRules), 'Settings');
  const pause = h('section', 'screen pause',
    paper(h('div', 'held card', h('h2', 'big', 'Mid chew'), h('p', 'tag', 'He is holding it for you.'), bResume,
      h('div', 'pair', bRules, button('btn', () => (act.sound('close'), act.quitToTitle()), 'Give up')), RULES(),
      h('p', 'note only-thumb', 'Drag to lick. Swipe and lift to flick.'), h('p', 'note only-mouse', 'Point or use the arrows. Click or Space to flick.')), 7, 6, 5));
  const bPause = button('hold', () => (act.sound('tap'), pauseNow()), h('i', 'plate', h('i', ''), h('i', '')));
  bPause.setAttribute('aria-label', 'Pause');
  /** the contract has no pause action; the game listens for the key */
  const pauseNow = (): void => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', key: 'p', bubbles: true, cancelable: true }));
  };

  // ------------------------------------------------------------------ slips and the readout
  const slips = h('div', 'slips');
  /** first runs on a touch screen: where the thumb goes. Fades by itself, never in the way of a finger. */
  const thumb = h('p', 'thumb', 'Drag here');
  const waiting: [string, string][] = [];
  let showing = 0;
  const nextSlip = (): void => {
    if (showing >= 1 || !waiting.length) return;
    const [t, l] = waiting.shift()!;
    const el = paper(h('div', 'slip card', h('b', '', t), h('span', '', l)), 6, 2, 3);
    showing++;
    slips.append(el);
    const out = calmNow() ? 'none' : 'translateY(14px) rotate(3deg)';
    const a = el.animate([{ opacity: 0, transform: out }, { opacity: 1, transform: 'none', offset: 0.06 }, { opacity: 1, transform: 'none', offset: 0.93 }, { opacity: 0, transform: 'none' }], { duration: 2600, easing: 'ease-out', fill: 'both' });
    a.onfinish = () => {
      el.remove();
      showing--;
      nextSlip();
    };
  };
  const readoutText = h('pre', '');
  const copied = h('span', '', 'Copy');
  const readout = h('aside', 'readout', readoutText, button('btn copy', () => void copy(), copied));
  const copy = async (): Promise<void> => {
    const text = `${readoutText.textContent}\n${navigator.userAgent}`;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const t = h('textarea', 'spoken');
      t.value = text;
      root.append(t);
      t.select();
      ok = document.execCommand('copy');
      t.remove();
    }
    copied.textContent = ok ? 'Copied' : 'Refused';
    setTimeout(() => (copied.textContent = 'Copy'), 1400);
  };

  // ------------------------------------------------------------------ panels
  const panels = {} as { codex: Panel; settings: ReturnType<typeof createSettings>; mouths: Panel };
  function open(which: keyof typeof panels, from: HTMLElement | null): void {
    if (panel) panel.el.classList.remove('up');
    panel = panels[which];
    opener = from && from.matches(':focus-visible') ? from : null;
    panel.open(save);
    root.dataset.panel = which;
    panel.el.classList.add('up');
    panel.focus.focus({ preventScroll: true });
    act.sound('open');
  }
  function shut(): void {
    if (!panel) return;
    panel.el.classList.remove('up');
    delete root.dataset.panel;
    panel = null;
    grace = performance.now() + 60;
    letGo();
    opener?.focus({ preventScroll: true });
    opener = null;
  }
  const close = (): void => {
    if (panel) act.sound('close');
    shut();
  };
  const letGo = (): void => {
    if (document.activeElement instanceof HTMLElement && root.contains(document.activeElement)) document.activeElement.blur();
  };
  const calmNow = (): boolean => save.settings.calm === 'on' || (save.settings.calm === 'auto' && still.matches);

  // ------------------------------------------------------------------ keys and pads
  const stops = (): HTMLElement[] =>
    [...(panel ? panel.el : pause).querySelectorAll<HTMLElement>('button, input')].filter((e) => e.offsetParent !== null || e.getClientRects().length > 0);
  function step(dir: 1 | -1): void {
    const all = stops();
    const at = all.indexOf(document.activeElement as HTMLElement);
    all[at < 0 ? (dir > 0 ? 0 : all.length - 1) : (at + dir + all.length) % all.length]?.focus();
  }
  /** returns true when the key was for the paper and not for the game */
  function walk(k: string): boolean {
    const v = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0;
    const across = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0;
    if (!v && !across) return false;
    if (panel === panels.codex) {
      if (v) panel.scroll.scrollTop += v * 72;
      return true;
    }
    const on = document.activeElement;
    if (across && on instanceof HTMLInputElement) return false; // the olive moves
    step((v || across) as 1 | -1);
    return true;
  }
  /** Capture on window comes before the game's own listener, so what stops here never becomes a lick. */
  function onKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.code;
    const press = k === 'Enter' || k === 'Space' || k === 'NumpadEnter';
    const on = document.activeElement;
    if (panel) {
      e.stopPropagation();
      if (k === 'Escape') {
        e.preventDefault();
        if (!e.repeat) close();
      } else if (k === 'Tab') {
        e.preventDefault();
        step(e.shiftKey ? -1 : 1);
      } else if (press && e.repeat && on instanceof HTMLButtonElement) e.preventDefault();
      else if (walk(k)) e.preventDefault();
      return;
    }
    if (press && on instanceof HTMLButtonElement && root.contains(on)) {
      e.stopPropagation(); // the button's own business
      if (e.repeat) e.preventDefault();
    } else if (mode === 'pause' && walk(k)) {
      e.stopPropagation();
      e.preventDefault();
    }
  }
  let bits = 0;
  /** Runs before the game reads the pads, so that a press on a panel is not also a press in the game. */
  function pads(): void {
    requestAnimationFrame(pads);
    if (!padSeen) return;
    const p = navigator.getGamepads().find((x) => x?.connected);
    if (!p) return;
    let now = 0;
    for (let i = 0; i < p.buttons.length && i < 16; i++) if (p.buttons[i].pressed) now |= 1 << i;
    const fresh = now & ~bits;
    bits = now;
    const hit = (i: number): boolean => (fresh & (1 << i)) !== 0;
    if (!panel) {
      if (hit(8) && mode !== 'play') open(mode === 'pause' ? 'settings' : 'codex', null);
      return;
    }
    if (panel === panels.codex) {
      const y = (now & (1 << 13) ? 1 : 0) - (now & (1 << 12) ? 1 : 0) || (Math.abs(p.axes[1] ?? 0) > 0.25 ? p.axes[1] : 0);
      if (y) panel.scroll.scrollTop += y * 14;
    } else if (hit(12)) step(-1);
    else if (hit(13)) step(1);
    const on = document.activeElement;
    if (hit(14) || hit(15)) {
      if (on instanceof HTMLInputElement) {
        if (hit(15)) on.stepUp();
        else on.stepDown();
        on.dispatchEvent(new Event('input'));
      } else if (panel !== panels.codex) step(hit(15) ? 1 : -1);
    }
    if (hit(0) && on instanceof HTMLButtonElement) on.click();
    else if (hit(1) || hit(8)) close();
  }
  let padSeen = false;

  // ------------------------------------------------------------------ the bill, filled in
  function fillBill(s: RunSummary): void {
    const words = s.verdict.toUpperCase().split(' ');
    verdict.replaceChildren(...words.map((w) => h('span', '', w)));
    verdict.style.setProperty('--em', Math.max(...words.map(width)).toFixed(2));
    verdict.style.setProperty('--lines', String(words.length));
    because.textContent = s.because;
    place.textContent = s.daily ? `Set menu, ${s.daily}` : `${hostName(s.host)}, course ${s.course}`;
    score.textContent = num(s.score);
    dead.classList.toggle('is-best', s.newBest);
    dead.classList.toggle('by-jaw', s.icon === 'jaw');
    nearLabel.textContent = s.closest.label;
    nearText.textContent = s.closest.detail;
    eaten.style.transform = `translateX(${(Math.max(0.03, Math.min(1, s.closest.progress)) * 100 - 100).toFixed(1)}%)`;
    const names = [...s.unlocked.map((id) => ['New mouth', hostName(id)]), ...s.found.map((id) => ['Found', SECRETS.find((x) => x.id === id)?.name ?? 'Something'])];
    const shown = names.slice(0, names.length > 4 ? 3 : 4);
    finds.replaceChildren(...shown.map(([k, n]) => h('li', '', h('small', '', k), h('b', '', n))), ...(names.length > shown.length ? [h('li', 'more', h('b', '', `and ${names.length - shown.length} more`))] : []));
    dMouths.hidden = save.hosts.length < 2 || !!s.daily;
    nextUp.textContent = '';
    if (s.icon !== 'jaw') {
      // drawing it takes a few milliseconds, so it lands on the bill a moment after the bill itself
      killer.style.visibility = 'hidden';
      setTimeout(() => {
        killer.width = killer.height = 144;
        act.picture(s.icon, killer, false);
        killer.style.visibility = '';
      }, 34);
    }
    setTimeout(() => {
      if (mode === 'dead') news.textContent = `${s.verdict}. ${s.because} ${num(s.score)} points.${s.newBest ? ' New record.' : ''}`;
    }, 120);
  }

  const ui: Ui = {
    init(el, data, actions) {
      root = el;
      save = data;
      act = actions;
      panels.codex = createCodex(act, close);
      panels.settings = createSettings(act, close);
      panels.mouths = createMouths(act, close, (id) => {
        shut();
        act.setHost(id);
        if (mode === 'dead') nextUp.textContent = `Next up: ${hostName(id)}`;
      });
      const back = h('div', 'back');
      back.addEventListener('click', close);
      root.replaceChildren(title, dead, pause, bPause, slips, back, thumb, panels.codex.el, panels.settings.el, panels.mouths.el, readout, news);
      root.dataset.mode = mode;
      window.addEventListener('keydown', onKey, true);
      window.addEventListener('gamepadconnected', () => (padSeen = true));
      requestAnimationFrame(pads);
      still.addEventListener('change', () => act.settings({}));
      lockPage(root);
      if (new URLSearchParams(location.search).get('perf') === '1' && !save.settings.perf) act.settings({ perf: true });
      ui.refresh(save);
    },
    get blocking() {
      return panel !== null || performance.now() < grace;
    },
    show(m, summary) {
      if (m === 'menu') return open('codex', null);
      if (m === 'play' && panel) shut();
      mode = m;
      if (!panel) letGo();
      if (m === 'dead' && summary) {
        deadAt = performance.now();
        fillBill(summary);
      }
      root.dataset.mode = m;
      thumb.hidden = m !== 'play' || save.runs > 2 || !matchMedia('(pointer: coarse)').matches;
      if (m === 'pause') bResume.focus({ preventScroll: true });
    },
    refresh(data) {
      save = data;
      const s = data.settings;
      root.classList.toggle('calm', calmNow());
      root.classList.toggle('perf-on', s.perf);
      if (panel === panels.settings) panels.settings.sync(s);
      calm.set(calmNow() ? 'on' : 'off');
      title.classList.toggle('new-here', data.runs === 0);
      best.textContent = num(data.best);
      bMouths.hidden = data.hosts.length < 2;
      mouthNote.textContent = hostName(data.host);
      const d = data.daily[today()] ?? 0;
      setNote.textContent = d ? `Today: ${num(d)}` : 'Untouched today';
    },
    toast(t, l) {
      if (waiting.length < 4) waiting.push([t, l]);
      nextSlip();
    },
    perf(text) {
      readoutText.textContent = text;
    },
    back: close,
  };
  return ui;
}

/** No bounce, no zoom, no callout, no selection. Panels may scroll up and down. */
function lockPage(root: HTMLElement): void {
  const no = (e: Event): void => {
    if (e.cancelable) e.preventDefault();
  };
  for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'dragstart']) document.addEventListener(t, no, { passive: false });
  root.addEventListener('contextmenu', no);
  document.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1 || !(e.target instanceof Element && e.target.closest('.scroll'))) no(e);
  }, { passive: false });
}
