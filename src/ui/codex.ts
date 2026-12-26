/**
 * The codex, as the menu of a restaurant you would leave. What has not been met is "???" in the page itself too: no name,
 * id or hint of it is ever written to the DOM.
 */
import type { SaveData, UiActions } from '../contracts.ts';
import { FLAVOUR_INKS } from '../art/palette.ts';
import { FOOD_LIST, type FoodClass, type FoodDef } from '../sim/foods.ts';
import { FLAVOUR_IDS, FLAVOURS, HABITS, HOSTS } from '../sim/rules.ts';
import { SECRETS, type SecretDef } from '../sim/secrets.ts';
import { chart } from './chart.ts';
import { button, h, num, paper } from './dom.ts';
import type { Panel } from './panels.ts';

const HUH = '???';
const PIC = 60;

interface Row {
  el: HTMLElement;
  name: HTMLElement;
  count: HTMLElement;
  line: HTMLElement;
}
function row(cls: string, lead: Node | null): Row {
  const name = h('b', 'name', HUH);
  const count = h('span', 'n');
  const line = h('p', 'line');
  return { el: h('li', `row-item ${cls}`, lead, h('div', 'txt', h('div', 'top-line', name, h('i', 'dots'), count), line)), name, count, line };
}
function fill(r: Row, known: boolean, name: string, line: string, count: string): void {
  r.el.classList.toggle('unk', !known);
  r.name.textContent = known ? name : HUH;
  r.line.textContent = known ? line : '';
  r.count.textContent = known ? count : '';
}

interface Dish extends Row {
  def: FoodDef;
  pic: HTMLCanvasElement;
  known: boolean;
  drawn: '' | 'known' | 'shape';
}

interface Section {
  el: HTMLElement;
  total: HTMLElement;
  entry: HTMLElement;
}

export function createCodex(act: UiActions, close: () => void): Panel {
  const index = h('nav', 'index');
  index.setAttribute('aria-label', 'Sections');
  const scroll = h('div', 'scroll');
  scroll.tabIndex = 0;
  const grand = h('p', 'grand');

  const section = (title: string, intro: string, ...body: Node[]): Section => {
    const total = h('span', 'total-n');
    const entry = h('span', 'n');
    const el = h('section', 'sec', h('header', 'sec-head', h('h3', '', title), total), h('p', 'intro', intro), ...body);
    index.append(button('entry', () => {
      act.sound('tap');
      scroll.scrollTop = el.offsetTop - 6;
    }, h('span', 'name', title), h('i', 'dots'), entry));
    return { el, total, entry };
  };

  // ---- dishes, with pictures that are only drawn when somebody looks at them
  const dishes: Dish[] = [];
  const list = (cls: FoodClass): HTMLElement => {
    const ul = h('ul', 'list dishes');
    for (const def of FOOD_LIST) {
      if (def.cls !== cls) continue;
      const pic = h('canvas', 'pic');
      const r = row('dish', pic);
      dishes.push({ ...r, def, pic, known: false, drawn: '' });
      ul.append(r.el);
    }
    return ul;
  };
  const queue: Dish[] = [];
  let busy = false;
  const drawNext = (): void => {
    const d = queue.shift();
    busy = !!d;
    if (!d) return;
    const want = d.known ? 'known' : 'shape';
    if (d.drawn !== want) {
      d.pic.width = d.pic.height = Math.round(PIC * Math.min(2, window.devicePixelRatio || 1));
      act.picture(d.def.id, d.pic, !d.known);
      d.drawn = want;
    }
    requestAnimationFrame(drawNext);
  };
  const eye = new IntersectionObserver((seen) => {
    for (const s of seen) {
      if (!s.isIntersecting) continue;
      eye.unobserve(s.target);
      const d = dishes.find((x) => x.el === s.target);
      if (d) queue.push(d);
    }
    if (queue.length && !busy) {
      busy = true;
      requestAnimationFrame(drawNext);
    }
  }, { root: scroll, rootMargin: '160px 0px' });

  const sDishes = section('Dishes', 'Everything he has chewed so far, and how often.',
    h('h4', '', 'Plain'), list('food'), h('h4', '', 'Loud'), h('p', 'intro', 'Served with a side effect.'), list('loud'), h('h4', '', 'Not food'), list('hazard'));

  // ---- flavours, habits, mouths
  const flavours = FLAVOUR_IDS.map((id) => ({ id, ...row('flavour', paper(h('i', 'swatch'), 3, 3, 5)) }));
  const sFlavours = section('Flavours', 'Chew something loud, swallow the drop, live with it.', h('ul', 'list', ...flavours.map((f) => f.el)));
  const habits = HABITS.map((def) => ({ def, ...row('habit', null) }));
  const sHabits = section('Habits', 'Picked up between courses. Kept until he chokes.', h('ul', 'list', ...habits.map((x) => x.el)));
  const mouths = HOSTS.map((def) => {
    const slot = h('span', 'slot', chart(null));
    return { def, slot, open: false, ...row('mouth', slot) };
  });
  const sMouths = section('Mouths', 'Other establishments.', h('ul', 'list', ...mouths.map((m) => m.el)));

  // ---- things nobody is told about
  const hidden = (group: SecretDef['group'], title: string, intro: string): Section & { group: SecretDef['group']; ul: HTMLElement } => {
    const ul = h('ul', 'list finds');
    return { ...section(title, intro, ul), group, ul };
  };
  const secret = [
    hidden('recipe', 'Reactions', 'Two flavours walk into a mouth.'),
    hidden('pairing', 'Pairings', 'Goes well with. Allegedly.'),
    hidden('secret', 'Oddities', 'Not on the menu. Do not ask the staff.'),
  ];

  scroll.append(
    h('header', 'cover', h('h2', 'big', 'Menu'), h('p', 'tag', 'The kitchen regrets nothing.'), grand), index,
    sDishes.el, sFlavours.el, sHabits.el, sMouths.el, ...secret.map((s) => s.el),
    h('p', 'foot', 'Allergens: yes. Service is included and cannot be stopped.'),
  );
  const shut = button('btn shut', close, 'Close');
  const el = h('section', 'panel codex', paper(h('div', 'sheet card', scroll, h('footer', 'bar', shut)), 9, 11, 5));
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Menu');

  return {
    el,
    focus: scroll,
    scroll,
    open(save: SaveData) {
      let got = 0;
      let all = 0;
      const sum = (s: Section, n: number, of: number): void => {
        got += n;
        all += of;
        s.total.textContent = s.entry.textContent = of ? `${n} of ${of}` : 'none yet';
        s.el.classList.toggle('full', of > 0 && n === of);
      };
      let n = 0;
      for (const d of dishes) {
        const eaten = save.foods[d.def.id] ?? 0;
        d.known = eaten > 0;
        if (d.known) n++;
        fill(d, d.known, d.def.name, d.def.note, `×${num(eaten)}`);
        eye.observe(d.el);
      }
      sum(sDishes, n, dishes.length);
      n = 0;
      for (const f of flavours) {
        const had = save.flavours[f.id] ?? 0;
        if (had) n++;
        fill(f, had > 0, FLAVOURS[f.id].word, FLAVOURS[f.id].rule, `×${num(had)}`);
        (f.el.firstElementChild as HTMLElement).style.setProperty('--dye', had ? FLAVOUR_INKS[f.id].skin : 'transparent');
      }
      sum(sFlavours, n, flavours.length);
      n = 0;
      for (const x of habits) {
        const had = save.habits[x.def.id] ?? 0;
        if (had) n++;
        fill(x, had > 0, x.def.name, x.def.rule, `×${num(had)}`);
      }
      sum(sHabits, n, habits.length);
      n = 0;
      for (const m of mouths) {
        const open = save.hosts.includes(m.def.id);
        if (open) n++;
        const best = save.bestBy[m.def.id] ?? 0;
        fill(m, open, m.def.name, m.def.line, best ? num(best) : '');
        if (!open) m.line.textContent = m.def.hint;
        if (open !== m.open) {
          m.slot.replaceChildren(chart(open ? m.def.id : null));
          m.open = open;
        }
      }
      sum(sMouths, n, mouths.length);
      for (const s of secret) {
        const mine = SECRETS.filter((x) => x.group === s.group);
        const found = mine.filter((x) => save.secrets[x.id]);
        s.ul.replaceChildren(
          ...found.map((x) => {
            const r = row('find', null);
            fill(r, true, x.name, x.line, '');
            return r.el;
          }),
          ...Array.from({ length: mine.length - found.length }, () => h('li', 'blank', HUH)),
        );
        sum(s, found.length, mine.length);
      }
      grand.textContent = `${num(got)} of ${num(all)} things sampled`;
      scroll.scrollTop = 0;
    },
  };
}
