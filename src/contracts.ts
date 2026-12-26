/**
 * Frozen interfaces between modules. Owners edit only their own folder; everything crosses here.
 * Change this file only from the core track.
 */
import type { Sim } from './sim/sim.ts';
import type { SimEvent } from './sim/types.ts';

/** World units <-> CSS pixels. One camera, shared by input and renderer. */
export interface Camera {
  /** viewport in CSS px */
  w: number;
  h: number;
  /** CSS px per world unit */
  s: number;
  /** CSS px position of world (0,0) */
  cx: number;
  cy: number;
  /** safe-area insets in CSS px */
  top: number;
  right: number;
  bottom: number;
  left: number;
  portrait: boolean;
}

export type Mode = 'title' | 'play' | 'dead' | 'pause' | 'menu';

/** Everything the renderer and the audio need to know that is not in the sim. */
export interface View {
  mode: Mode;
  /** real seconds since boot */
  now: number;
  /** real seconds since the last frame, clamped */
  dt: number;
  /** interpolation factor between the previous and the current sim step */
  alpha: number;
  /** 1 normal, 0 frozen in a hit-stop, in between for slow motion */
  timeScale: number;
  /** reduced effects */
  calm: boolean;
  /** seconds since death, 0 while alive */
  deadFor: number;
  best: number;
}

export interface Quality {
  /** device pixels per CSS pixel, already capped at 2 */
  scale: number;
  /** 3 everything, 2 fewer particles, 1 no post extras, 0 bare */
  fx: 0 | 1 | 2 | 3;
}

export interface RenderStats {
  /** WebGL UNMASKED_RENDERER string */
  gpu: string;
  drawCalls: number;
  /** full-screen passes in the last frame */
  passes: number;
  textures: number;
  buffers: number;
  programs: number;
  framebuffers: number;
  particles: number;
  particlesMax: number;
  popups: number;
  contextLost: boolean;
}

export interface Renderer {
  /** Bake textures, compile shaders. Called once. */
  init(canvas: HTMLCanvasElement, hostId: string): Promise<void>;
  resize(cam: Camera, q: Quality): void;
  /** A new run starts (or the title appears). Must take under 5 ms and must not create GPU resources. */
  reset(sim: Sim): void;
  /** Called once per sim event, in order, before frame(). The event object is reused: copy what you need. */
  event(e: SimEvent, sim: Sim, view: View): void;
  frame(sim: Sim, cam: Camera, view: View): void;
  stats(): RenderStats;
  /** For the flash test: average relative luminance on a coarse grid of the last frame, row by row. */
  dispose(): void;
}

export interface AudioStats {
  state: string;
  /** highest absolute sample seen at the clipper input since resetPeak() */
  peakPreClip: number;
  /** highest absolute sample after the clipper since resetPeak() */
  peakOut: number;
  rms: number;
  finite: boolean;
  voices: number;
  voicesMax: number;
}

export type UiSound = 'tap' | 'open' | 'close' | 'pick' | 'deny' | 'unlock' | 'start';

export interface AudioEngine {
  /** Must be called from inside a user gesture. Safe to call often. */
  unlock(): void;
  event(e: SimEvent, sim: Sim, view: View): void;
  /** Called every rendered frame. Schedules music against the sim's own beat. */
  frame(sim: Sim, view: View): void;
  reset(sim: Sim): void;
  ui(kind: UiSound): void;
  setVolume(master: number, music: number, sfx: number): void;
  setMuted(m: boolean): void;
  stats(): AudioStats;
  resetPeak(): void;
}

export interface Settings {
  master: number;
  music: number;
  sfx: number;
  muted: boolean;
  /** 'auto' follows prefers-reduced-motion */
  calm: 'auto' | 'on' | 'off';
  perf: boolean;
  haptics: boolean;
  /** touch gain, 1 = default */
  gain: number;
}

export interface SaveData {
  v: number;
  runs: number;
  best: number;
  bestTime: number;
  /** best score per mouth */
  bestBy: Record<string, number>;
  playSeconds: number;
  settings: Settings;
  host: string;
  hosts: string[];
  /** codex counters: how often each thing was met. Keys are content ids. */
  foods: Record<string, number>;
  flavours: Record<string, number>;
  recipes: Record<string, number>;
  habits: Record<string, number>;
  secrets: Record<string, number>;
  /** deaths by "cause:by" */
  deaths: Record<string, number>;
  /** lifetime totals used by unlocks and content */
  totals: Record<string, number>;
  /** ISO date -> best score of that day's set menu */
  daily: Record<string, number>;
  /** free-form memory that content carries from one run into the next */
  carry: Record<string, string | number>;
  seenWarning: boolean;
}

/** What the death screen shows. */
export interface RunSummary {
  host: string;
  daily: string;
  seed: number;
  score: number;
  best: number;
  newBest: boolean;
  time: number;
  course: number;
  courseName: string;
  /** big type: BITTEN / CHOKED / STUNG ... */
  verdict: string;
  /** one line that says exactly why */
  because: string;
  /** food id to picture, or 'jaw' */
  icon: string;
  /** the single thing the player was closest to */
  closest: { label: string; progress: number; detail: string };
  /** ids newly discovered in this run, in order */
  found: string[];
  /** mouths unlocked by this run */
  unlocked: string[];
  bestMouthful: number;
}

export interface UiActions {
  start(): void;
  startDaily(): void;
  resume(): void;
  quitToTitle(): void;
  setHost(id: string): void;
  settings(patch: Partial<Settings>): void;
  sound(kind: UiSound): void;
  /** draw a food / prop sprite by id into a 2D canvas (codex pictures) */
  picture(id: string, canvas: HTMLCanvasElement, silhouette: boolean): void;
  wipeSave(): void;
}

export interface Ui {
  init(root: HTMLElement, save: SaveData, act: UiActions): void;
  /** Show the screen that belongs to the mode. Must be cheap: called at the moment of death and restart. */
  show(mode: Mode, summary?: RunSummary): void;
  /** true while a DOM panel (codex, settings) is open and should swallow game input */
  readonly blocking: boolean;
  /** Settings or unlocks changed elsewhere. */
  refresh(save: SaveData): void;
  /** small in-play message, bottom of the screen, e.g. a discovery */
  toast(title: string, line: string): void;
  /** perf readout text, only called while enabled */
  perf(text: string): void;
  back(): void;
}
