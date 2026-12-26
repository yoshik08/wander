/** Runs inside the page. Turns bot decisions into real PointerEvents on the canvas, so the whole input layer is exercised. */
import { Bot, type BotName } from './bots.ts';
export { Bot };
import { STEP } from '../src/sim/types.ts';

const dbg = (): any => (window as any).__GAME_DEBUG__;

export function pointer(type: string, x: number, y: number, kind: 'mouse' | 'touch' = 'mouse', id = 1): void {
  const stage = document.getElementById('stage')!;
  const target = type === 'pointerdown' ? stage : window;
  target.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: id, pointerType: kind, isPrimary: true, bubbles: true, cancelable: true, buttons: type === 'pointerup' ? 0 : 1 }));
}
export function aim(wx: number, wy: number): void {
  const p = dbg().worldToClient(wx, wy);
  pointer('pointermove', p.x, p.y);
}
export function click(wx: number, wy: number): void {
  const p = dbg().worldToClient(wx, wy);
  pointer('pointerdown', p.x, p.y);
  pointer('pointerup', p.x, p.y);
}

/** Play in lockstep as fast as the page can, for at most `seconds` of game time or until `until` says stop. */
export function playFast(name: BotName, seed: number, seconds: number, until?: (d: any) => boolean): string {
  const d = dbg();
  const bot = new Bot(name, seed);
  d.lockstep(true);
  if (d.mode !== 'play') click(0, 40);
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) {
    if (d.mode !== 'play') break;
    const inp = bot.think(d.sim, STEP);
    if (inp.act) click(inp.tx, inp.ty);
    else aim(inp.tx, inp.ty);
    d.advance(1);
    if (until && until(d)) break;
  }
  return d.mode;
}

let live = 0;
/** Play in real time alongside the game's own loop. */
export function playLive(name: BotName, seed: number): void {
  const d = dbg();
  const bot = new Bot(name, seed);
  let last = performance.now();
  const token = ++live;
  const tick = (): void => {
    if (token !== live) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (d.mode === 'play') {
      const inp = bot.think(d.sim, dt);
      if (inp.act) click(inp.tx, inp.ty);
      else aim(inp.tx, inp.ty);
    }
    requestAnimationFrame(tick);
  };
  tick();
}
export function stopLive(): void {
  live++;
}
