/**
 * One verb, four devices. Produces the sim input: where the tip should be, and flicks.
 *  touch    relative drag with gain; lifting sends the tongue home
 *  mouse    the tongue follows the pointer; click flicks
 *  keyboard arrows / WASD steer; Space flicks home
 *  gamepad  the stick IS the tongue; A / triggers flick
 */
import type { Camera } from '../contracts.ts';
import type { SimInput } from '../sim/types.ts';
import { HOME_X, HOME_Y, REACH } from '../sim/ring.ts';
import { toWorldX, toWorldY } from '../game/camera.ts';

export type Device = 'mouse' | 'touch' | 'keys' | 'pad';
const TOUCH_GAIN = 1.62;
const KEY_SPEED = 600;
const BUFFER = 0.1;

export interface InputHooks {
  /** a fresh press of any kind; return true if it was used up (start, restart) */
  press(device: Device): boolean;
  pause(): void;
  mute(): void;
  /** first real gesture and every one after it, for the audio unlock */
  gesture(): void;
}

export class Input {
  readonly out: SimInput = { tx: HOME_X, ty: HOME_Y, act: false };
  device: Device = 'mouse';
  gain = 1;
  private readonly cam: Camera;
  private readonly hooks: InputHooks;
  private readonly keys = new Set<string>();
  private touchId = -1;
  private baseX = 0;
  private baseY = 0;
  private fromX = 0;
  private fromY = 0;
  private downAt = 0;
  private moved = 0;
  private actT = 0;
  private kvx = 0;
  private kvy = 0;
  private padBits = 0;
  private padLive = false;
  /** where the tongue really is, so a new touch continues from there */
  tipX = HOME_X;
  tipY = HOME_Y;

  constructor(el: HTMLElement, cam: Camera, hooks: InputHooks) {
    this.cam = cam;
    this.hooks = hooks;
    const opt = { passive: false } as const;
    el.addEventListener('pointerdown', this.onDown, opt);
    window.addEventListener('pointermove', this.onMove, opt);
    window.addEventListener('pointerup', this.onUp, opt);
    window.addEventListener('pointercancel', this.onUp, opt);
    window.addEventListener('keydown', this.onKey, opt);
    window.addEventListener('keyup', this.onKeyUp, opt);
    window.addEventListener('blur', this.release);
    for (const t of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart', 'dragstart']) el.addEventListener(t, stop, opt);
    // iOS still zooms on a second finger unless touchmove itself is refused
    el.addEventListener('touchmove', stop, opt);
    el.addEventListener('touchstart', stop, opt);
  }

  /** A new run: keep steering state, forget flicks. */
  reset(): void {
    this.actT = 0;
    this.kvx = this.kvy = 0;
    this.tipX = HOME_X;
    this.tipY = HOME_Y;
    if (this.device !== 'mouse') {
      this.out.tx = HOME_X;
      this.out.ty = HOME_Y;
    }
    if (this.touchId >= 0) this.rebase(this.fromX, this.fromY);
  }
  release = (): void => {
    this.keys.clear();
    this.kvx = this.kvy = 0;
    if (this.touchId >= 0) this.goHome();
    this.touchId = -1;
  };
  private goHome(): void {
    this.kvx = this.kvy = 0;
    this.out.tx = HOME_X;
    this.out.ty = HOME_Y;
  }
  private rebase(x: number, y: number): void {
    this.fromX = x;
    this.fromY = y;
    this.baseX = this.tipX;
    this.baseY = this.tipY;
    this.out.tx = this.baseX;
    this.out.ty = this.baseY;
  }

  private onDown = (e: PointerEvent): void => {
    e.preventDefault();
    this.hooks.gesture();
    if (e.pointerType === 'mouse') {
      this.device = 'mouse';
      this.aim(e);
      if (this.hooks.press('mouse')) return;
      this.actT = BUFFER;
      return;
    }
    this.device = 'touch';
    if (this.touchId >= 0 && this.touchId !== e.pointerId) {
      this.actT = BUFFER; // a second finger flicks
      return;
    }
    this.touchId = e.pointerId;
    this.downAt = e.timeStamp;
    this.moved = 0;
    this.hooks.press('touch');
    this.rebase(e.clientX, e.clientY);
  };
  private aim(e: PointerEvent): void {
    this.out.tx = clampX(toWorldX(this.cam, e.clientX));
    this.out.ty = clampY(toWorldY(this.cam, e.clientY));
  }
  private onMove = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') {
      this.device = 'mouse';
      this.aim(e);
      return;
    }
    if (e.pointerId !== this.touchId) return;
    e.preventDefault();
    const k = (TOUCH_GAIN * this.gain) / this.cam.s;
    const dx = (e.clientX - this.fromX) * k;
    const dy = (e.clientY - this.fromY) * k;
    this.moved = Math.max(this.moved, Math.hypot(e.clientX - this.fromX, e.clientY - this.fromY));
    const x = this.baseX + dx;
    const y = this.baseY + dy;
    this.out.tx = clampX(x);
    this.out.ty = clampY(y);
    // overshooting the edge must not build up slack the thumb has to unwind
    if (x !== this.out.tx) {
      this.baseX = this.out.tx;
      this.fromX = e.clientX;
    }
    if (y !== this.out.ty) {
      this.baseY = this.out.ty;
      this.fromY = e.clientY;
    }
  };
  private onUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.touchId) return;
    e.preventDefault();
    this.touchId = -1;
    if (this.moved < 9 && e.timeStamp - this.downAt < 190) this.actT = BUFFER;
    this.goHome();
  };

  private onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.code;
    if (GAME_KEYS.has(k)) e.preventDefault();
    if (e.repeat) return;
    this.hooks.gesture();
    if (k === 'KeyM') return this.hooks.mute();
    if (k === 'Escape' || k === 'KeyP') return this.hooks.pause();
    if (MODIFIERS.has(k)) return;
    this.keys.add(k);
    if (this.hooks.press('keys')) {
      this.device = 'keys';
      return;
    }
    if (ARROWS.has(k)) this.device = 'keys';
    if (k === 'Space' || k === 'Enter' || k === 'KeyX') {
      this.actT = BUFFER;
      if (this.device === 'keys') this.goHome();
    }
  };
  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  /** Once per rendered frame: gamepads have no events. */
  poll(): void {
    const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : null;
    if (!pads) return;
    for (const p of pads) {
      if (!p || !p.connected) continue;
      let bits = 0;
      for (let i = 0; i < p.buttons.length && i < 16; i++) if (p.buttons[i].pressed) bits |= 1 << i;
      const fresh = bits & ~this.padBits;
      this.padBits = bits;
      let x = p.axes[0] ?? 0;
      let y = p.axes[1] ?? 0;
      if (bits & (1 << 14)) x = -1;
      if (bits & (1 << 15)) x = 1;
      if (bits & (1 << 12)) y = -1;
      if (bits & (1 << 13)) y = 1;
      const m = Math.hypot(x, y);
      const dead = 0.14;
      if (m > dead) {
        this.device = 'pad';
        this.padLive = true;
      }
      if (this.device === 'pad' || fresh) {
        const f = m > dead ? Math.min(1, (m - dead) / (0.94 - dead)) / m : 0;
        x *= f;
        y *= f;
        if (this.padLive) {
          this.out.tx = clampX(x * 176);
          this.out.ty = clampY(28 + (y < 0 ? y * 290 : y * 118));
        }
      }
      if (fresh) {
        this.hooks.gesture();
        if (fresh & (1 << 9)) this.hooks.pause();
        else if (!this.hooks.press('pad') && fresh & 0b11111111) {
          this.device = 'pad';
          this.actT = BUFFER;
        }
      }
      return;
    }
  }

  /** Once per sim step. */
  sample(dt: number): SimInput {
    const o = this.out;
    if (this.device === 'keys') {
      const h = this.keys;
      const x = (h.has('ArrowRight') || h.has('KeyD') ? 1 : 0) - (h.has('ArrowLeft') || h.has('KeyA') ? 1 : 0);
      const y = (h.has('ArrowDown') || h.has('KeyS') ? 1 : 0) - (h.has('ArrowUp') || h.has('KeyW') ? 1 : 0);
      const n = x && y ? 0.7071 : 1;
      const f = Math.min(1, dt * 26);
      this.kvx += (x * n * KEY_SPEED - this.kvx) * f;
      this.kvy += (y * n * KEY_SPEED - this.kvy) * f;
      o.tx = clampX(o.tx + this.kvx * dt);
      o.ty = clampY(o.ty + this.kvy * dt);
    }
    o.act = false;
    if (this.actT > 0) {
      o.act = true;
      this.actT = 0;
    }
    return o;
  }
}

const stop = (e: Event): void => {
  if (e.cancelable) e.preventDefault();
};
const clampX = (x: number): number => Math.max(REACH.x0, Math.min(REACH.x1, x));
const clampY = (y: number): number => Math.max(REACH.y0, Math.min(REACH.y1, y));
const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);
const GAME_KEYS = new Set([...ARROWS, 'Space', 'Enter']);
const MODIFIERS = new Set(['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'CapsLock', 'Tab']);
