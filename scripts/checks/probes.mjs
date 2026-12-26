// Observers installed before the game boots (page.addInitScript). They watch the platform from outside, so the checks do not
// have to believe the numbers the game reports about itself. They change nothing the game can see.

/** Counts live WebGL objects and draw calls by wrapping the prototypes. window.__GPU__ */
export function gpuProbe() {
  const live = { textures: 0, buffers: 0, programs: 0, framebuffers: 0, shaders: 0, vertexArrays: 0, renderbuffers: 0 };
  const probe = { live, draws: 0, contexts: 0 };
  const P = WebGL2RenderingContext.prototype;
  const owned = new WeakMap();
  const pair = (make, drop, key) => {
    const a = P[make];
    const b = P[drop];
    P[make] = function (...x) {
      const o = a.apply(this, x);
      if (o) {
        live[key]++;
        owned.set(o, true);
      }
      return o;
    };
    P[drop] = function (o) {
      if (o && owned.get(o)) {
        live[key]--;
        owned.delete(o);
      }
      return b.call(this, o);
    };
  };
  pair('createTexture', 'deleteTexture', 'textures');
  pair('createBuffer', 'deleteBuffer', 'buffers');
  pair('createProgram', 'deleteProgram', 'programs');
  pair('createFramebuffer', 'deleteFramebuffer', 'framebuffers');
  pair('createShader', 'deleteShader', 'shaders');
  pair('createVertexArray', 'deleteVertexArray', 'vertexArrays');
  pair('createRenderbuffer', 'deleteRenderbuffer', 'renderbuffers');
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const f = P[n];
    P[n] = function (...x) {
      probe.draws++;
      return f.apply(this, x);
    };
  }
  window.__GPU__ = probe;
}

/**
 * Listens at the very end of the audio graph: whatever is connected to the speakers is also connected to an analyser per
 * channel. Polled faster than its own window, so no sample is missed. window.__EAR__
 */
export function audioProbe() {
  const ear = { ctx: null, taps: [], peak: 0, sum: 0, n: 0, finite: true, gaps: 0, last: 0, buf: null };
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) {
      const ctx = this.context;
      if (ear.ctx !== ctx) {
        ear.ctx = ctx;
        const split = new ChannelSplitterNode(ctx, { numberOfOutputs: 2, channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'discrete' });
        ear.taps = [0, 1].map((c) => {
          const a = new AnalyserNode(ctx, { fftSize: 32768, smoothingTimeConstant: 0 });
          connect.call(split, a, c);
          return a;
        });
        ear.split = split;
        ear.buf = new Float32Array(32768);
        ear.window = 32768 / ctx.sampleRate;
        ear.at = 0;
        setInterval(ear.poll, 150);
      }
      connect.call(this, ear.split);
    }
    return connect.call(this, to, ...rest);
  };
  ear.reset = () => {
    ear.peak = ear.sum = ear.n = ear.gaps = 0;
    ear.finite = true;
    ear.at = ear.ctx ? ear.ctx.currentTime : 0;
  };
  ear.poll = () => {
    const c = ear.ctx;
    if (!c || !ear.taps.length) return;
    const now = c.currentTime;
    // only the samples that arrived since the last look
    const fresh = Math.min(32768, Math.ceil((now - ear.at) * c.sampleRate));
    if (now - ear.at > ear.window) ear.gaps++;
    ear.at = now;
    if (fresh <= 0) return;
    for (const a of ear.taps) {
      a.getFloatTimeDomainData(ear.buf);
      for (let i = 32768 - fresh; i < 32768; i++) {
        const v = ear.buf[i];
        if (!Number.isFinite(v)) {
          ear.finite = false;
          continue;
        }
        const m = Math.abs(v);
        if (m > ear.peak) ear.peak = m;
        ear.sum += v * v;
        ear.n++;
      }
    }
  };
  ear.read = () => {
    ear.poll();
    return { heard: !!ear.ctx, state: ear.ctx ? ear.ctx.state : 'none', peak: ear.peak, rms: ear.n ? Math.sqrt(ear.sum / ear.n) : 0, seconds: ear.ctx ? ear.n / 2 / ear.ctx.sampleRate : 0, finite: ear.finite, gaps: ear.gaps };
  };
  window.__EAR__ = ear;
}

/** A gamepad nobody has to hold. The test moves window.__PAD__.axes and presses window.__PAD__.buttons. */
export function padProbe() {
  const pad = {
    id: 'verify pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
  };
  const list = [pad, null, null, null];
  Object.defineProperty(navigator, 'getGamepads', { value: () => list, configurable: true });
  window.__PAD__ = pad;
}

/** The headless browser never hides a tab, so the page is told that it is hidden. window.__HIDE__(true) */
export function visibilityProbe() {
  let hidden = false;
  Object.defineProperty(document, 'hidden', { get: () => hidden, configurable: true });
  Object.defineProperty(document, 'visibilityState', { get: () => (hidden ? 'hidden' : 'visible'), configurable: true });
  window.__HIDE__ = (h) => {
    hidden = h;
    document.dispatchEvent(new Event('visibilitychange'));
  };
}
