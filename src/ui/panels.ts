/** The two smaller sheets of paper: house rules (settings) and other mouths. */
import type { SaveData, Settings, UiActions } from '../contracts.ts';
import { HOSTS } from '../sim/rules.ts';
import { chart } from './chart.ts';
import { button, choice, h, num, paper, slider } from './dom.ts';

export interface Panel {
  el: HTMLElement;
  /** what gets the focus when the panel opens */
  focus: HTMLElement;
  scroll: HTMLElement;
  /** fill it in from the save, just before it shows */
  open(save: SaveData): void;
}

function sheet(cls: string, title: string, tag: string, close: () => void, body: Node[]): { el: HTMLElement; scroll: HTMLElement; shut: HTMLButtonElement } {
  const scroll = h('div', 'scroll', h('header', 'cover small', h('h2', 'big', title), h('p', 'tag', tag)), ...body);
  const shut = button('btn shut', close, 'Close');
  const el = h('section', `panel ${cls}`, paper(h('div', 'sheet card', scroll, h('footer', 'bar', shut)), 7, 8, 5));
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', title);
  return { el, scroll, shut };
}

export function createSettings(act: UiActions, close: () => void): Panel & { sync(s: Settings): void } {
  const line = (label: string, control: HTMLElement, note = ''): HTMLElement => h('div', 'rule', h('span', 'what', label), control, note ? h('p', 'note', note) : null);
  const vol = (label: string, key: 'master' | 'music' | 'sfx'): { el: HTMLElement; set(v: number): void } =>
    slider(label, 0, 1, 0.05, (v, done) => {
      act.settings({ [key]: v });
      if (done) act.sound('tap');
    });
  const master = vol('Volume', 'master');
  const music = vol('Music', 'music');
  const sfx = vol('Effects', 'sfx');
  const reach = slider('Touch reach', 0.6, 1.8, 0.05, (v, done) => {
    act.settings({ gain: v });
    if (done) act.sound('tap');
  });
  const yesNo = (label: string, set: (on: boolean) => Partial<Settings>, words: [string, string] = ['On', 'Off']): { el: HTMLElement; set(on: boolean): void } => {
    const c = choice(label, [['1', words[0]], ['0', words[1]]] as const, (v) => {
      act.settings(set(v === '1'));
      act.sound('tap');
    });
    return { el: c.el, set: (on) => c.set(on ? '1' : '0') };
  };
  const sound = yesNo('Sound', (on) => ({ muted: !on }));
  const calm = choice('Calm', [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']] as const, (v) => {
    act.settings({ calm: v });
    act.sound('tap');
  });
  const buzz = yesNo('Vibration', (on) => ({ haptics: on }));
  const perf = yesNo('Speed readout', (on) => ({ perf: on }));

  // wiping takes two answers, and the second question moves the buttons
  const wipe = h('div', 'wipe');
  const ask = button('btn plain', () => {
    act.sound('deny');
    wipe.replaceChildren(h('p', 'note loud', 'Everything goes: records, mouths, the whole menu. Sure?'), h('div', 'pair', no, yes));
    no.focus({ preventScroll: true });
    if (document.activeElement === no && !no.matches(':focus-visible')) no.blur();
  }, 'Clear the table');
  const no = button('btn', () => {
    act.sound('close');
    wipe.replaceChildren(ask);
  }, 'Leave it');
  const yes = button('btn danger', () => {
    act.wipeSave();
    act.sound('close');
    wipe.replaceChildren(h('p', 'note loud', 'Cleared. Nobody saw a thing.'));
  }, 'Wipe it all');

  const s = sheet('settings', 'House rules', 'Please circle as appropriate.', close, [
    line('Volume', master.el), line('Music', music.el), line('Effects', sfx.el), line('Sound', sound.el),
    line('Calm', calm.el, 'Less flashing, shaking and wobble. Auto does what your device asks for.'),
    line('Touch reach', reach.el, 'How far the tongue goes for a small move of the thumb.'),
    line('Vibration', buzz.el), line('Speed readout', perf.el),
    h('div', 'rule keys', h('span', 'what', 'Cutlery'), h('p', 'note', 'Thumb: drag to lick, swipe and lift to flick. Mouse: point, click to flick. Keys: arrows or WASD, Space to flick, P to pause, M to mute. Pad: left stick, A to flick, Start to pause, Select for the menu.')),
    h('div', 'rule', h('span', 'what', 'Save'), wipe),
  ]);
  const sync = (t: Settings): void => {
    master.set(t.master);
    music.set(t.music);
    sfx.set(t.sfx);
    reach.set(t.gain);
    sound.set(!t.muted);
    calm.set(t.calm);
    buzz.set(t.haptics);
    perf.set(t.perf);
  };
  return {
    el: s.el, scroll: s.scroll, focus: s.shut, sync,
    open(save) {
      wipe.replaceChildren(ask);
      s.scroll.scrollTop = 0;
      sync(save.settings);
    },
  };
}

export function createMouths(act: UiActions, close: () => void, picked: (id: string) => void): Panel {
  const cards = HOSTS.map((def) => {
    const pic = h('span', 'slot', chart(null));
    const name = h('b', 'name', '???');
    const text = h('span', 'line');
    const best = h('span', 'n');
    const b = button('place', () => {
      if (b.getAttribute('aria-disabled') === 'true') return act.sound('deny');
      act.sound('pick');
      picked(def.id);
    }, pic, h('span', 'txt', name, text, best), h('i', 'served', 'Seated'));
    return { def, pic, name, text, best, b, open: false };
  });
  const s = sheet('mouths', 'Mouths', 'Where would you like to sit?', close, [h('div', 'places', ...cards.map((c) => c.b))]);
  return {
    el: s.el, scroll: s.scroll, focus: s.shut,
    open(save) {
      s.scroll.scrollTop = 0;
      for (const c of cards) {
        const open = save.hosts.includes(c.def.id);
        const best = save.bestBy[c.def.id] ?? 0;
        c.name.textContent = open ? c.def.name : '???';
        c.text.textContent = open ? c.def.line : c.def.hint;
        c.best.textContent = !open ? 'Closed' : best ? `Best ${num(best)}` : 'Not tried yet';
        c.b.setAttribute('aria-disabled', String(!open));
        c.b.setAttribute('aria-pressed', String(open && save.host === c.def.id));
        if (open !== c.open) {
          c.pic.replaceChildren(chart(open ? c.def.id : null));
          c.open = open;
        }
      }
    },
  };
}
