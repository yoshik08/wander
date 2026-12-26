/** The loop and the feel. Fixed 120 Hz simulation, interpolated drawing, hit-stop, instant restart. */
import type { AudioEngine, Quality, Renderer, RunSummary, SaveData, Settings, Ui, UiActions, View } from '../contracts.ts';
import '../sim/content.ts';
import { Sim, type SimOptions } from '../sim/sim.ts';
import { STEP, type SimEvent } from '../sim/types.ts';
import { hashSeed } from '../sim/rng.ts';
import { FLAVOURS, HABIT_BY_ID } from '../sim/rules.ts';
import { SECRETS } from '../sim/secrets.ts';
import { Input } from '../input/input.ts';
import { fitCamera, makeCamera } from './camera.ts';
import { QualityGovernor } from './quality.ts';
import { applyRun, hostName, noteDiscovery } from '../save/progress.ts';
import { blankSave, persist } from '../save/save.ts';

/** Ignore presses for this long after dying, so a tap already on its way does not skip the verdict. */
const DEATH_LOCK = 0.28;

export class Game {
  readonly cam = makeCamera();
  readonly view: View = { mode: 'title', now: 0, dt: 0, alpha: 0, timeScale: 1, calm: false, deadFor: 0, best: 0 };
  readonly input: Input;
  readonly governor = new QualityGovernor();
  sim: Sim;
  save: SaveData;
  quality: Quality = { scale: 1, fx: 3 };
  summary: RunSummary | undefined;
  daily = '';
  nextSeed: number | null = null;
  /** debug only: the test drives time itself */
  lockstep = false;
  frozenQuality = false;
  runCount = 0;
  lastRestartMs = 0;

  // frame statistics, preallocated
  readonly frameMs = new Float32Array(2400);
  readonly stepMs = new Float32Array(2400);
  readonly workMs = new Float32Array(2400);
  frameN = 0;

  private readonly stage: HTMLCanvasElement;
  private readonly renderer: Renderer;
  private readonly audio: AudioEngine;
  private readonly ui: Ui;
  private acc = 0;
  private last = 0;
  private freeze = 0;
  private slow = 1;
  private ramp = 1;
  private found: string[] = [];
  private newHabits: string[] = [];
  private raf = 0;
  private perfT = 0;
  private known = new Set<string>();
  private readonly pauses: number[] = [];
  private titleIdle = 0;
  private asleep = false;

  constructor(stage: HTMLCanvasElement, save: SaveData, parts: { renderer: Renderer; audio: AudioEngine; ui: Ui; uiRoot: HTMLElement; picture: UiActions['picture'] }) {
    this.stage = stage;
    this.save = save;
    this.renderer = parts.renderer;
    this.audio = parts.audio;
    this.ui = parts.ui;
    this.input = new Input(stage, this.cam, {
      press: () => this.onPress(),
      pause: () => this.togglePause(),
      mute: () => this.applySettings({ muted: !this.save.settings.muted }),
      gesture: () => this.audio.unlock(),
    });
    this.sim = this.makeSim(true);
    const act: UiActions = {
      start: () => this.start(''),
      startDaily: () => this.start(today()),
      resume: () => this.resume(),
      quitToTitle: () => this.toTitle(),
      setHost: (id) => {
        if (!this.save.hosts.includes(id)) return;
        this.save.host = id;
        persist(this.save);
        if (this.view.mode === 'title') this.toTitle();
      },
      settings: (p) => this.applySettings(p),
      sound: (k) => {
        this.audio.unlock();
        this.audio.ui(k);
      },
      picture: parts.picture,
      wipeSave: () => {
        const keep = this.save.settings;
        Object.assign(this.save, blankSave());
        this.save.settings = keep;
        this.save.seenWarning = true;
        persist(this.save);
        this.toTitle();
      },
    };
    this.ui.init(parts.uiRoot, save, act);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    document.addEventListener('visibilitychange', this.onVisible);
    this.applySettings({});
    this.onResize();
    this.toTitle();
  }

  run(): void {
    this.last = performance.now();
    const tick = (t: number): void => {
      this.raf = requestAnimationFrame(tick);
      if (!this.lockstep) this.frame(t);
    };
    this.raf = requestAnimationFrame(tick);
  }

  // ------------------------------------------------------------------ states

  private makeSim(attract: boolean): Sim {
    const d = new Date();
    this.known = new Set(Object.keys(this.save.secrets));
    const o: SimOptions = {
      seed: this.nextSeed ?? (this.daily ? hashSeed('mouthfeel ' + this.daily) : (Math.random() * 0xffffffff) >>> 0),
      host: this.daily ? 'dennis' : this.save.host,
      attract,
      known: this.known,
      month: d.getMonth() + 1,
      hour: d.getHours(),
      runs: this.save.runs,
      carry: this.daily ? {} : this.save.carry,
    };
    this.nextSeed = null;
    return new Sim(o);
  }
  private begin(sim: Sim): void {
    this.sim = sim;
    this.acc = 0;
    this.freeze = 0;
    this.slow = 1;
    this.found = [];
    this.later.length = 0;
    this.newHabits = [];
    this.view.deadFor = 0;
    this.view.best = this.daily ? (this.save.daily[this.daily] ?? 0) : (this.save.bestBy[sim.host.id] ?? 0);
    this.input.reset();
    this.renderer.reset(sim);
    this.audio.reset(sim);
  }
  start(daily: string): void {
    const t0 = performance.now();
    this.daily = daily;
    this.runCount++;
    this.view.mode = 'play';
    this.ramp = 1;
    this.begin(this.makeSim(false));
    this.ui.show('play');
    this.audio.ui('start');
    this.lastRestartMs = performance.now() - t0;
  }
  toTitle(): void {
    this.daily = '';
    this.asleep = false;
    this.titleIdle = 0;
    this.view.mode = 'title';
    this.ramp = 1;
    this.begin(this.makeSim(true));
    this.ui.refresh(this.save);
    this.ui.show('title');
  }
  private die(): void {
    this.view.mode = 'dead';
    this.view.deadFor = 0;
    this.freeze = 0.2;
    this.slow = 0.18;
    this.summary = applyRun(this.save, this.sim, this.daily, this.found, this.newHabits);
    persist(this.save);
    this.ui.refresh(this.save);
    this.ui.show('dead', this.summary);
    if (this.summary.unlocked.length || this.summary.found.length) this.audio.ui('unlock');
    this.buzz(60);
  }
  togglePause(): void {
    if (this.ui.blocking) return this.ui.back();
    if (this.view.mode === 'play') this.pause();
    else if (this.view.mode === 'pause') this.resume();
    else if (this.view.mode === 'dead') this.toTitle();
  }
  pause(): void {
    if (this.view.mode !== 'play') return;
    this.view.mode = 'pause';
    this.input.release();
    this.ui.show('pause');
    this.pauses.push(this.view.now);
    if (this.pauses.length > 5) this.pauses.shift();
    if (this.pauses.length === 5 && this.view.now - this.pauses[0] < 20) {
      this.pauses.length = 0;
      this.act('face:stare', 6);
      this.found1('S33');
    }
  }
  /** A presentation-only event that does not come from the sim. */
  private act(s: string, sec: number): void {
    this.uiEvent.s = s;
    this.uiEvent.a = sec;
    this.renderer.event(this.uiEvent, this.sim, this.view);
    this.audio.event(this.uiEvent, this.sim, this.view);
  }
  private readonly uiEvent: SimEvent = { type: 'odd', x: 0, y: 0, a: 0, b: 0, s: '' };
  resume(): void {
    if (this.view.mode !== 'pause') return;
    this.view.mode = 'play';
    this.ramp = 0.15; // ease back in rather than dropping the player under a tooth
    this.ui.show('play');
  }

  /** Any fresh press. True when it was used to change state, so it must not also flick. */
  private onPress(): boolean {
    if (this.ui.blocking) return true;
    switch (this.view.mode) {
      case 'title':
        if (this.asleep) {
          this.asleep = false;
          this.titleIdle = 0;
          this.start('');
          this.act('face:sneeze', 0.6);
          this.found1('S34');
          return true;
        }
        this.start('');
        return true;
      case 'pause':
        this.resume();
        return true;
      case 'dead':
        if (this.view.deadFor < DEATH_LOCK) return true;
        this.start(this.daily);
        return true;
      default:
        return false;
    }
  }

  applySettings(p: Partial<Settings>): void {
    const s = Object.assign(this.save.settings, p);
    this.view.calm = s.calm === 'on' || (s.calm === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.input.gain = s.gain;
    this.audio.setVolume(s.master, s.music, s.sfx);
    this.audio.setMuted(s.muted);
    persist(this.save);
    this.ui.refresh(this.save);
  }

  private onVisible = (): void => {
    if (document.hidden) this.pause();
    else this.last = performance.now();
  };
  private onResize = (): void => {
    const cs = getComputedStyle(document.documentElement);
    const px = (n: string): number => parseFloat(cs.getPropertyValue(n)) || 0;
    const w = Math.max(1, this.stage.clientWidth);
    const h = Math.max(1, this.stage.clientHeight);
    fitCamera(this.cam, w, h, { top: px('--sat'), right: px('--sar'), bottom: px('--sab'), left: px('--sal') });
    this.applyQuality();
  };
  applyQuality(): void {
    if (!this.frozenQuality) this.quality = this.governor.current(window.devicePixelRatio || 1);
    this.renderer.resize(this.cam, this.quality);
  }

  // ------------------------------------------------------------------ the loop

  frame(t: number): void {
    const raw = Math.max(0, t - this.last);
    this.last = t;
    const i = this.frameN % this.frameMs.length;
    this.frameMs[i] = raw;
    const w0 = performance.now();
    if (!this.frozenQuality && this.view.mode === 'play' && this.governor.frame(raw, window.devicePixelRatio || 1)) this.applyQuality();
    // after a tab switch or a hitch, lose the time instead of replaying it
    const dt = raw > 250 ? 1 / 60 : Math.min(raw, 50) / 1000;
    const v = this.view;
    v.now += dt;
    v.dt = dt;
    this.input.poll();
    this.input.tipX = this.sim.tongue.x;
    this.input.tipY = this.sim.tongue.y;
    let steps = 0;
    if (v.mode === 'dead') v.deadFor += dt;
    if (v.mode === 'title') this.idleTitle(dt);
    if (v.mode === 'pause') v.timeScale = 0;
    else {
      let scale = this.slow;
      if (this.freeze > 0) {
        this.freeze -= dt;
        scale = 0;
      }
      if (this.ramp < 1) {
        this.ramp = Math.min(1, this.ramp + dt * 1.7);
        scale *= this.ramp;
      }
      if (v.mode === 'play') this.slow += (1 - this.slow) * Math.min(1, dt * 7);
      v.timeScale = scale;
      this.acc += dt * scale;
      const s0 = performance.now();
      while (this.acc >= STEP && steps < 12) {
        this.acc -= STEP;
        steps++;
        this.stepOnce();
        if (this.freeze > 0) {
          this.acc = 0;
          break;
        }
      }
      if (steps === 12) this.acc = 0;
      this.stepMs[i] = steps ? (performance.now() - s0) / steps : 0;
    }
    v.alpha = Math.min(1, this.acc / STEP);
    this.audio.frame(this.sim, v);
    this.renderer.frame(this.sim, this.cam, v);
    this.workMs[i] = performance.now() - w0;
    this.frameN++;
    if (this.save.settings.perf && (this.perfT -= dt) <= 0) {
      this.perfT = 0.5;
      this.ui.perf(this.perfText());
    }
  }
  private idleTitle(dt: number): void {
    const o = this.input.out;
    if (Math.hypot(o.tx - this.idleX, o.ty - this.idleY) > 4 || this.ui.blocking) this.titleIdle = 0;
    this.idleX = o.tx;
    this.idleY = o.ty;
    this.titleIdle += dt;
    if (this.titleIdle > 30 && !this.asleep) this.asleep = true;
    if (this.asleep && (this.snore -= dt) <= 0) {
      this.snore = 3.2;
      this.act('face:sleep', 3.6);
    }
  }
  private idleX = 0;
  private idleY = 0;
  private snore = 0;
  /** One simulation step plus everything that listens to it. */
  stepOnce(): void {
    if (this.view.mode === 'dead') return;
    const s = this.sim;
    s.step(this.input.sample(STEP));
    this.flushEvents();
  }
  /** Hand everything the sim has just said to whoever listens. */
  flushEvents(): void {
    const s = this.sim;
    for (let e = 0; e < s.eventCount; e++) this.onEvent(s.events[e]);
    s.eventCount = 0;
  }

  private onEvent(e: SimEvent): void {
    const s = this.sim;
    this.renderer.event(e, s, this.view);
    this.audio.event(e, s, this.view);
    if (this.view.mode !== 'play') {
      if (e.type === 'discover') this.found1(e.s);
      return;
    }
    switch (e.type) {
      case 'hurt':
        if (!e.b) {
          this.hold(0.085);
          this.buzz(45);
        }
        break;
      case 'crush':
        if (e.b >= 3) this.hold(Math.min(0.05, 0.012 * e.b));
        this.buzz(8);
        break;
      case 'boom':
        this.hold(0.07);
        this.buzz(70);
        break;
      case 'toothLost':
        this.hold(0.05);
        break;
      case 'gag':
        this.hold(0.05);
        this.buzz(30);
        break;
      case 'shave':
        this.slow = Math.min(this.slow, 0.55);
        break;
      case 'ring':
        if (e.b) this.hold(0.06);
        break;
      case 'calm':
        this.tellLater();
        break;
      case 'flavour':
        this.hold(0.05);
        this.save.flavours[e.s] = (this.save.flavours[e.s] ?? 0) + 1;
        break;
      case 'recipe':
        this.hold(0.09);
        this.save.recipes[e.s] = (this.save.recipes[e.s] ?? 0) + 1;
        break;
      case 'habit':
        if (HABIT_BY_ID[e.s]) this.newHabits.push(e.s);
        break;
      case 'discover':
        this.found1(e.s);
        break;
      case 'death':
        this.die();
        break;
    }
  }
  private readonly later: string[] = [];
  private tellLater(): void {
    for (const id of this.later) {
      const d = SECRETS.find((x) => x.id === id);
      if (d) this.ui.toast(d.name, d.line);
    }
    this.later.length = 0;
  }
  private found1(id: string): void {
    if (!noteDiscovery(this.save, id)) return;
    this.found.push(id);
    persist(this.save);
    const d = SECRETS.find((x) => x.id === id);
    // nobody can read and dodge: what turns up during dinner is told in the calm after it, or on the bill. The sound comes at once.
    if (this.view.mode === 'play' && this.sim.phase !== 'calm') this.later.push(id);
    else this.ui.toast(d ? d.name : id, d ? d.line : 'He has never done that before.');
    this.audio.ui('unlock');
  }
  private hold(sec: number): void {
    this.freeze = Math.max(this.freeze, this.view.calm ? sec * 0.5 : sec);
  }
  private buzz(ms: number): void {
    if (this.save.settings.haptics && this.input.device === 'touch' && navigator.vibrate) navigator.vibrate(ms);
  }

  // ------------------------------------------------------------------ numbers

  /** avg fps, p95 and worst over the last n frames */
  frameStats(n = 600): { fps: number; p95: number; max: number; n: number; stepP95: number; workP95: number } {
    const have = Math.min(n, this.frameN, this.frameMs.length);
    if (!have) return { fps: 0, p95: 0, max: 0, n: 0, stepP95: 0, workP95: 0 };
    const pick = (src: Float32Array): number[] => {
      const o: number[] = [];
      for (let k = 1; k <= have; k++) o.push(src[(this.frameN - k) % src.length]);
      return o.sort((a, b) => a - b);
    };
    const f = pick(this.frameMs);
    const st = pick(this.stepMs);
    const w = pick(this.workMs);
    const at = (a: number[], p: number): number => a[Math.min(a.length - 1, Math.floor(a.length * p))];
    const sum = f.reduce((a, b) => a + b, 0);
    return { fps: sum ? (1000 * have) / sum : 0, p95: at(f, 0.95), max: f[f.length - 1], n: have, stepP95: at(st, 0.95), workP95: at(w, 0.95) };
  }
  perfText(): string {
    const f = this.frameStats(240);
    const r = this.renderer.stats();
    const a = this.audio.stats();
    return [
      `${f.fps.toFixed(0)} fps  p95 ${f.p95.toFixed(1)} ms  max ${f.max.toFixed(0)} ms`,
      `work p95 ${f.workP95.toFixed(1)} ms  sim step p95 ${f.stepP95.toFixed(3)} ms`,
      `draws ${r.drawCalls}  passes ${r.passes}  particles ${r.particles}/${r.particlesMax}`,
      `quality fx${this.quality.fx} x${this.quality.scale.toFixed(2)}  ${this.cam.w}x${this.cam.h} @${(window.devicePixelRatio || 1).toFixed(2)}`,
      `audio ${a.state}  peak ${a.peakPreClip.toFixed(2)}  voices ${a.voices}/${a.voicesMax}`,
      `restart ${this.lastRestartMs.toFixed(1)} ms  course ${this.sim.course}  ${r.gpu}`,
    ].join('\n');
  }
  label(): string {
    return `${hostName(this.sim.host.id)} ${this.sim.active.map((f) => FLAVOURS[f.id].word).join('+')}`;
  }
}

export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
