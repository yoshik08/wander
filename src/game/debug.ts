/** window.__GAME_DEBUG__, only with ?debug=1. Works in production builds. Used by scripts/verify.mjs. */
import type { AudioEngine, Renderer } from '../contracts.ts';
import type { FlavourId } from '../sim/foods.ts';
import { FLAVOURS } from '../sim/rules.ts';
import { STEP } from '../sim/types.ts';
import type { Game } from './game.ts';

export function installDebug(game: Game, renderer: Renderer, audio: AudioEngine): void {
  const poke = (what: string, arg: string): boolean => {
    const s = game.sim;
    switch (what) {
      case 'flavour': s.addFlavour(arg as FlavourId); return true;
      case 'rush': s.startRush(); return true;
      case 'bell': s.appetite = s.quota; return true;
      case 'serve': return !!s.serve(arg);
      case 'gag': (s as any).lodge(arg || 'potato'); return true;
      case 'hurt': s.hurt('bite', '4'); return true;
      case 'die': s.die('bite', '4'); return true;
      case 'habit': s.takeHabit(arg); return true;
      case 'course': (s as any).setupCourse(Number(arg)); return true;
      case 'odd': s.emit('odd', 0, 0, 1, 0, arg); return true;
      case 'chaos': {
        (s as any).setupCourse(9);
        for (const f of (arg || 'hot,metal').split(',')) if (f in FLAVOURS) s.addFlavour(f as FlavourId);
        s.phase = 'course';
        s.startRush();
        return true;
      }
    }
    return false;
  };
  const api = {
    version: 1,
    get sim() {
      return game.sim;
    },
    get save() {
      return game.save;
    },
    get mode() {
      return game.view.mode;
    },
    get summary() {
      return game.summary;
    },
    get calm() {
      return game.view.calm;
    },
    get uiBlocking() {
      return (game as any).ui.blocking as boolean;
    },
    /** the next run uses this seed */
    setSeed(n: number): void {
      game.nextSeed = n >>> 0;
    },
    /** steps the current run has taken */
    get steps() {
      return game.sim.steps;
    },
    restartMs: (): number => game.lastRestartMs,
    trigger(what: string, arg = ''): boolean {
      const ok = poke(what, arg);
      game.flushEvents();
      return ok;
    },
    /** unkillable, for soak tests of the presentation. Never used to reach content. */
    immortal(on: boolean): void {
      const s = game.sim as any;
      if (on) s.die = () => undefined;
      else delete s.die;
    },
    worldToClient(x: number, y: number): { x: number; y: number } {
      const r = document.getElementById('stage')!.getBoundingClientRect();
      return { x: r.left + game.cam.cx + x * game.cam.s, y: r.top + game.cam.cy + y * game.cam.s };
    },
    frames: (n?: number) => game.frameStats(n),
    resetFrames(): void {
      game.frameN = 0;
    },
    counts() {
      const s = game.sim;
      return {
        foods: s.foods.filter((f) => f.alive).length,
        foodPool: s.foods.length,
        props: s.props.filter((p) => p.alive).length,
        propPool: s.props.length,
        eventPool: s.events.length,
        gpu: renderer.stats(),
      };
    },
    audio: () => audio.stats(),
    resetPeak: () => audio.resetPeak(),
    quality(fx: 0 | 1 | 2 | 3, scale: number): void {
      game.frozenQuality = true;
      game.quality = { fx, scale };
      game.applyQuality();
    },
    get rung() {
      return game.governor.rung;
    },
    /** stop the clock; the test then advances it by hand */
    lockstep(on: boolean): void {
      game.lockstep = on;
    },
    /** run n sim steps through the real input layer, without drawing */
    advance(n: number): string {
      for (let i = 0; i < n && game.view.mode === 'play'; i++) {
        game.view.now += STEP;
        game.input.tipX = game.sim.tongue.x;
        game.input.tipY = game.sim.tongue.y;
        game.stepOnce();
      }
      return game.view.mode;
    },
    /** draw one frame at a chosen time step while in lockstep */
    draw(ms = 16.667): void {
      const g = game as any;
      g.last = 0;
      game.frame(ms);
    },
    perfText: () => game.perfText(),
  };
  (window as any).__GAME_DEBUG__ = api;
}
export type DebugApi = ReturnType<() => any>;
