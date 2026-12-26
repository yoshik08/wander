/** WebGL2 renderer: one man, printed. Everything per frame goes through two preallocated buffers. */
import type { Camera, Quality, Renderer, RenderStats, View } from '../contracts.ts';
import type { Sim } from '../sim/sim.ts';
import type { Food, SimEvent, Tooth } from '../sim/types.ts';
import { ART, bake } from '../art/index.ts';
import { FLAVOURS, FLAVOUR_IDS, HABITS, HOSTS } from '../sim/rules.ts';
import { THROAT_Y } from '../sim/ring.ts';
import { Atlas, Batch, FLOATS, SP } from './atlas.ts';
import { Gpu, type Program } from './gl.ts';
import { baseJobs, EM, TOOTH_W, typeJobs, type Face } from './shapes.ts';
import { faceJobs, MAP, paintFace } from './face.ts';
import { C_GOLD, C_INK, C_PAPER, FLAV_TINT, mix, pack, P_INK, Press, rgb, type Wash } from './inks.ts';
import { FACE_FS, FACE_VS, M, MESH_FS, MESH_VS, PAPER_FS, PAPER_VS, SPRITE_FS, SPRITE_VS, Z } from './shaders.ts';
import { flesh, floor, lips, Mesh, MESH_STRIDE, pose, tongue, tip, tx, ty, upperGum } from './mesh.ts';
import { INK, MINT, ALARM, PAPER } from '../art/palette.ts';

const PMAX = 1400;
const LIP_BASE = 56, LIP_K = 0.72;
const T_MINT = pack(rgb(MINT)), T_PAPER = pack(rgb(PAPER)), T_INK = pack(rgb(INK)), T_GOLD = pack(C_GOLD);
const T_ALARM = pack(rgb(ALARM));
const T_GREEN = pack(rgb('#8cc152')), T_AQUA = pack(rgb('#63c7e8')), T_ORANGE = pack(rgb('#f08a24')), T_MEAT = pack(rgb('#a5603c')), T_LILAC = pack(rgb('#b28fe0'));
const T_SPIT = pack(mix(C_PAPER, rgb('#63c7e8'), 0.45)), T_DARK = pack(mix(C_INK, rgb(MINT), 0.2));
const CRUMBS = [T_GOLD, T_ORANGE, T_MEAT, T_GREEN];
const PARTY = [T_MINT, T_GOLD, T_ORANGE, T_GREEN, T_AQUA, T_LILAC];

const UPPER: Record<string, string> = { shark: 'shark', horse: 'horse' };
const NOSE: Record<string, string> = { baby: 'nose_small', count: 'nose_count', horse: 'nose_horse', hen: 'nose_hen', snail: 'nose_small', shark: '' };
const MUS: Record<string, string> = { dennis: 'mus_dennis', count: 'mus_count', nan: 'mus_nan' };

const CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!?.,:;\'’-+×/&()%…';

interface Word { sub: string; text: string; n: number; t: number; tint: number; size: number; prio: number }
interface Pop { x: number; y: number; n: number; t: number; tint: number }

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

export function createRenderer(): Renderer {
  let canvas: HTMLCanvasElement;
  let gpu: Gpu;
  let gl: WebGL2RenderingContext;
  let atlas: Atlas;
  let batch: Batch;
  const mesh = new Mesh(4200, 21000);
  let pFace: Program, pSprite: Program, pMesh: Program, pPaper: Program;
  let vaoQuad: WebGLVertexArrayObject, vaoSprite: WebGLVertexArrayObject, vaoMesh: WebGLVertexArrayObject;
  let bQuad: WebGLBuffer, bInst: WebGLBuffer, bMesh: WebGLBuffer;
  let mapTex: WebGLTexture, grainTex: WebGLTexture;
  let mapCanvas: HTMLCanvasElement | null = null;
  let lost = false, ready = false;
  let host = 'dennis';
  let q: Quality = { scale: 1, fx: 3 };
  let cam: Camera = { w: 1, h: 1, s: 1, cx: 0, cy: 0, top: 0, right: 0, bottom: 0, left: 0, portrait: true };
  const press = new Press();
  const st: RenderStats = { gpu: '', drawCalls: 0, passes: 0, textures: 0, buffers: 0, programs: 0, framebuffers: 0, particles: 0, particlesMax: PMAX, popups: 0, contextLost: false };

  const modak: Face = { frame: new Uint16Array(9000), adv: new Float32Array(9000) };
  const bagel: Face = { frame: new Uint16Array(9000), adv: new Float32Array(9000) };

  // frame numbers, looked up once
  const F: Record<string, number> = {};
  const artFrames = new Map<string, number[]>();
  const dropFrames = new Map<string, number[]>();
  const lowF: number[] = [], upF: number[] = [];
  const crackF = [0, 0, 0], blobF = [0, 0, 0], splatF = [0, 0, 0], chunkF = [0, 0, 0];
  const stampF: Record<string, number> = {};
  const habitName = new Map<string, string>(), habitRule = new Map<string, string>(), habitMore = new Map<string, string>();
  for (const h of HABITS) {
    habitName.set(h.id, h.name); const cut = h.rule.length > 18 ? h.rule.lastIndexOf(' ', Math.ceil(h.rule.length / 2) + 3) : -1;
    habitRule.set(h.id, cut > 0 ? h.rule.slice(0, cut) : h.rule);
    if (cut > 0) habitMore.set(h.id, h.rule.slice(cut + 1));
  }
  const WORD: Record<string, string> = {}, RULE: Record<string, string> = {};
  for (const id of FLAVOUR_IDS) { WORD[id] = id.toUpperCase() + '!'; RULE[id] = FLAVOURS[id].rule; }

  // particles
  const px = new Float32Array(PMAX), py = new Float32Array(PMAX), pvx = new Float32Array(PMAX), pvy = new Float32Array(PMAX);
  const plife = new Float32Array(PMAX), pmax = new Float32Array(PMAX), psize = new Float32Array(PMAX), prot = new Float32Array(PMAX);
  const pspin = new Float32Array(PMAX), pgrav = new Float32Array(PMAX);
  const pframe = new Uint16Array(PMAX), ptint = new Uint32Array(PMAX);
  let pn = 0, rs = 12345, calm = false;
  const rnd = (): number => {
    rs = (Math.imul(rs, 1664525) + 1013904223) | 0;
    return (rs >>> 0) / 4294967296;
  };
  const words: Word[] = [0, 1].map(() => ({ sub: '', text: '', n: -1, t: 9, tint: 0, size: 50, prio: 0 }));
  const pops: Pop[] = Array.from({ length: 14 }, () => ({ x: 0, y: 0, n: 0, t: 9, tint: 0 }));
  let popAt = 0;

  // animation state
  const off = new Float32Array(16).fill(34);
  // The camera is knocked once in a direction and settles without swinging back: rattling the picture ten times a second is a strobe along every dark edge.
  let camX = 0, camY = 0, camVX = 0, camVY = 0, clock = 0, knocked = -9, thumped = -9;
  function knock(dx: number, dy: number, now: number): void {
    // out and back is one flash over the whole picture, so this has to leave room for everything else that moves
    if (now - knocked < 0.9) return;
    knocked = now;
    camVX += dx * 49;
    camVY += dy * 49;
  }
  let swing = 0, zoom = 1, offers = 0;
  let squash = 0, gulp = 0, hurt = 0, wobbleT = 0;
  let cx = 0, cy = 150, ex = 0, ey = 110;
  let lookX = 0, lookY = 0, blink = 0, nextBlink = 2;
  let faceState = '', faceT = 0;
  let fxName = '', fxT = 0, fxAcc = 0;
  let sooty = 0, fridge = 0, frozen = 0;
  let bristle = 0, stare = 0, raised: Sim['teeth'] | null = null;
  const flav = new Float32Array(FLAVOUR_IDS.length);
  let rush = 0, emitAcc = 0, scoreShown = 0;

  function spawn(frame: number, x: number, y: number, vx: number, vy: number, life: number, size: number, grav: number, tint: number, spin = 0, rot = 0): void {
    if (pn >= (q.fx >= 3 ? PMAX : PMAX >> 1) || (calm && rnd() > 0.34)) return;
    const i = pn++;
    pframe[i] = frame; px[i] = x; py[i] = y; pvx[i] = vx; pvy[i] = vy; plife[i] = pmax[i] = life; psize[i] = size; pgrav[i] = grav; ptint[i] = tint; pspin[i] = spin; prot[i] = rot;
  }
  function burst(frame: number, x: number, y: number, n: number, speed: number, life: number, size: number, grav: number, tint: number): void {
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.283, v = speed * (0.35 + rnd() * 0.65);
      spawn(frame, x, y, Math.cos(a) * v, Math.sin(a) * v, life * (0.6 + rnd() * 0.4), size * (0.6 + rnd() * 0.7), grav, tint, (rnd() - 0.5) * 9, rnd() * 6.28);
    }
  }
  /** One banner at a time. A louder one interrupts, an equal one waits its turn, a quieter one is dropped if somebody already waits. */
  function say(text: string, n: number, tint: number, size: number, prio = 2, sub = ''): void {
    const cur = words[0], next = words[1];
    if (cur.t > 0.62 || prio > cur.prio || cur.text === text) set(cur, text, n, tint, size, prio, sub);
    else if (next.t < 0 && prio < next.prio) return;
    else { set(next, text, n, tint, size, prio, sub); next.t = -1; }
  }
  function set(w: Word, text: string, n: number, tint: number, size: number, prio: number, sub: string): void {
    w.sub = sub; w.text = text; w.n = n; w.t = 0; w.tint = tint; w.size = size; w.prio = prio;
  }
  function pop(x: number, y: number, n: number, tint: number): void {
    const p = pops[popAt];
    popAt = (popAt + 1) % pops.length;
    p.x = x; p.y = y; p.n = Math.round(n); p.t = 0; p.tint = tint;
  }

  // ---------------------------------------------------------------- resources

  function paintHost(): void {
    const c = (mapCanvas ??= document.createElement('canvas'));
    c.width = MAP.px;
    c.height = MAP.py;
    const g = c.getContext('2d')!;
    paintFace(g, host);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, mapTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    c.width = c.height = 1;
  }

  function texParams(min: number, wrap: number): void {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  }

  function attrib(p: Program, name: string, size: number, type: number, norm: boolean, stride: number, at: number, div: number): void {
    const l = gl.getAttribLocation(p.p, name);
    if (l < 0) return;
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, size, type, norm, stride, at);
    gl.vertexAttribDivisor(l, div);
  }

  // instanced attribute locations, so a range can be re-pointed without lookups
  let lM = 0, lC = 0, lUv = 0, lTint = 0, lPar = 0;
  function range(from: number): void {
    const b = from * FLOATS * 4, s = FLOATS * 4;
    gl.vertexAttribPointer(lM, 4, gl.FLOAT, false, s, b);
    gl.vertexAttribPointer(lC, 2, gl.FLOAT, false, s, b + 16);
    gl.vertexAttribPointer(lUv, 4, gl.FLOAT, false, s, b + 24);
    gl.vertexAttribPointer(lTint, 4, gl.UNSIGNED_BYTE, true, s, b + 40);
    gl.vertexAttribPointer(lPar, 4, gl.UNSIGNED_BYTE, false, s, b + 44);
  }

  function build(): void {
    gpu.forget();
    pFace = gpu.program(FACE_VS, FACE_FS);
    pSprite = gpu.program(SPRITE_VS, SPRITE_FS);
    pMesh = gpu.program(MESH_VS, MESH_FS);
    pPaper = gpu.program(PAPER_VS, PAPER_FS);

    const wide = gpu.maxTexture >= 4096;
    atlas = new Atlas(wide ? 4096 : 2048, 3072);
    const dens = wide ? 2.2 : 1.3;
    atlas.add(...baseJobs(), ...faceJobs());
    atlas.add(...typeJobs('m', 'Modak', CHARS, 3.2, modak), ...typeJobs('b', 'Bagel Fat One', CHARS, 2.8, bagel));
    artFrames.clear();
    dropFrames.clear();
    for (const id in ART) {
      const p = ART[id];
      if (id.startsWith('head')) continue;
      for (let s = 0; s < p.states; s++) atlas.add({ name: `a:${id}:${s}`, x0: -p.box, y0: -p.box, x1: p.box, y1: p.box, d: dens, canvas: bake(id, s, dens) });
    }
    atlas.build(gpu, 0);
    batch = new Batch(4200, atlas);
    for (const id in ART) {
      const list: number[] = [];
      for (let s = 0; s < ART[id].states; s++) list.push(atlas.id(`a:${id}:${s}`));
      artFrames.set(id, list);
      if (id.startsWith('drop:')) dropFrames.set(id.slice(5), list);
    }
    for (const c of CHARS) {
      modak.frame[c.charCodeAt(0)] = atlas.id('m' + c);
      bagel.frame[c.charCodeAt(0)] = atlas.id('b' + c);
    }
    for (const n of ['maw', 'socket', 'throat0', 'throat1', 'throat2', 'rim', 'uvula', 'plaster', 'brow', 'eyedot', 'eyewince', 'drip', 'puff', 'ring', 'ringfat', 'spark', 'burst', 'star5', 'heart', 'streak', 'bubble', 'fern', 'stink', 'zig', 'flame', 'note', 'zed', 'paperbit', 'disc', 'pip', 'rays', 'wedge', 'impact', 'stamp', 'bellicon', 'nose', 'lens', 'brow_big', 'socketeye', 'fang', 'nose_small', 'nose_count', 'nose_horse', 'nose_hen', 'mus_dennis', 'mus_count', 'mus_nan']) F[n] = atlas.id(n);
    for (let k = 0; k < 4; k++) for (let v = 0; v < 2; v++) lowF[k * 2 + v] = atlas.id(`low${k}${v}`);
    for (let v = 0; v < 3; v++) { crackF[v] = atlas.id(`crack${v}`); blobF[v] = atlas.id(`blob${v}`); splatF[v] = atlas.id(`splat${v}`); chunkF[v] = atlas.id(`chunk${v}`); }
    for (const id of FLAVOUR_IDS) stampF[id] = atlas.id(`a:flavour:${id}:0`);
    hostFrames();

    bQuad = gpu.buffer(gl.ARRAY_BUFFER, 0, gl.STATIC_DRAW, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    vaoQuad = gl.createVertexArray();
    gl.bindVertexArray(vaoQuad);
    attrib(pFace, 'aPos', 2, gl.FLOAT, false, 8, 0, 0);
    vaoSprite = gl.createVertexArray();
    gl.bindVertexArray(vaoSprite);
    gl.bindBuffer(gl.ARRAY_BUFFER, bQuad);
    attrib(pSprite, 'aPos', 2, gl.FLOAT, false, 8, 0, 0);
    bInst = gpu.buffer(gl.ARRAY_BUFFER, batch.data.byteLength, gl.DYNAMIC_DRAW);
    for (const n of ['iM', 'iC', 'iUv', 'iTint', 'iPar']) attrib(pSprite, n, n === 'iC' ? 2 : 4, gl.FLOAT, false, FLOATS * 4, 0, 1);
    lM = gl.getAttribLocation(pSprite.p, 'iM'); lC = gl.getAttribLocation(pSprite.p, 'iC'); lUv = gl.getAttribLocation(pSprite.p, 'iUv');
    lTint = gl.getAttribLocation(pSprite.p, 'iTint'); lPar = gl.getAttribLocation(pSprite.p, 'iPar');
    vaoMesh = gl.createVertexArray();
    gl.bindVertexArray(vaoMesh);
    bMesh = gpu.buffer(gl.ARRAY_BUFFER, mesh.data.byteLength, gl.DYNAMIC_DRAW);
    attrib(pMesh, 'aPos', 2, gl.FLOAT, false, MESH_STRIDE, 0, 0);
    attrib(pMesh, 'aQ', 4, gl.FLOAT, false, MESH_STRIDE, 8, 0);
    attrib(pMesh, 'aPar', 4, gl.UNSIGNED_BYTE, false, MESH_STRIDE, 24, 0);
    gpu.buffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idx.byteLength, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);

    mapTex = gpu.texture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, mapTex);
    gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, MAP.px, MAP.py);
    texParams(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE);
    paintHost();

    grainTex = gpu.texture();
    gl.bindTexture(gl.TEXTURE_2D, grainTex);
    const grain = new Uint8Array(256 * 256 * 4);
    for (let i = 0; i < grain.length; i += 4) {
      // fibres run a little sideways
      grain[i] = i > 12 && rnd() < 0.55 ? grain[i - 4] : (rnd() * 255) | 0;
      grain[i + 1] = (rnd() * 255) | 0;
      grain[i + 3] = 255;
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain);
    texParams(gl.LINEAR, gl.REPEAT);
    ready = true;
  }

  function hostFrames(): void {
    const kind = UPPER[host] ?? 'up';
    for (let k = 0; k < 4; k++) for (let v = 0; v < 2; v++) upF[k * 2 + v] = atlas.id(`${kind}${k}${v}`);
  }
  function useHost(id: string): void {
    if (id === host || !HOSTS.some((h) => h.id === id)) return;
    host = id;
    press.setHost(id);
    press.snap();
    if (ready) {
      hostFrames();
      paintHost();
    }
  }

  // ---------------------------------------------------------------- sprite helpers

  function at(frame: number, x: number, y: number, s: number, rot = 0, zone: number = Z.tint, tint = 0, alpha = 1): void {
    SP[0] = x; SP[1] = y; SP[2] = rot; SP[3] = s; SP[4] = s; SP[5] = 0; SP[6] = alpha;
    batch.go(frame, tint, M.plate, zone);
  }
  function art(frame: number, x: number, y: number, s: number, rot: number, sx = 1, alpha = 1): void {
    SP[0] = x; SP[1] = y; SP[2] = rot; SP[3] = s * sx; SP[4] = s; SP[5] = 0; SP[6] = alpha;
    batch.go(frame, 0, M.color, 0);
  }
  function rect(x: number, y: number, w: number, h: number, tint: number, alpha = 1): void {
    // the wedge plate is a 20 by 20 square
    batch.spin(F.wedge, x + w / 2, y + h / 2, 0, w / 20, h / 20, tint, M.flat, 0, 0, alpha);
  }
  function width(face: Face, s: string, size: number): number {
    let w = 0;
    for (let i = 0; i < s.length; i++) w += face.adv[s.charCodeAt(i)];
    return w * size;
  }
  function glyph(face: Face, code: number, x: number, y: number, size: number, tint: number, alpha: number): number {
    const k = size / EM;
    batch.spin(face.frame[code], x, y, 0, k, k, tint, M.plate, Z.tint, 0, alpha);
    return x + face.adv[code] * size;
  }
  function str(face: Face, s: string, x: number, y: number, size: number, tint: number, alpha = 1): number {
    for (let i = 0; i < s.length; i++) x = glyph(face, s.charCodeAt(i), x, y, size, tint, alpha);
    return x;
  }
  const digits = new Uint8Array(12);
  function numWidth(n: number, size: number): number {
    let w = 0;
    do { w += bagel.adv[48 + (n % 10)] * size; n = Math.floor(n / 10); } while (n > 0);
    return w;
  }
  function num(n: number, x: number, y: number, size: number, tint: number, alpha = 1): number {
    let k = 0;
    do { digits[k++] = n % 10; n = Math.floor(n / 10); } while (n > 0 && k < 12);
    while (k) x = glyph(bagel, 48 + digits[--k], x, y, size, tint, alpha);
    return x;
  }

  // ---------------------------------------------------------------- the frame

  function animate(sim: Sim, view: View, dt: number): void {
    calm = view.calm;
    const real = view.dt;
    squash = Math.max(0, squash - real * 5.5);
    for (let left = Math.min(real, 0.05); left > 0; left -= 0.004) {
      const h = Math.min(left, 0.004);
      camVX += (-324 * camX - 36 * camVX) * h; camVY += (-324 * camY - 36 * camVY) * h;
      camX += camVX * h; camY += camVY * h;
    }
    gulp = Math.max(0, gulp - real * 3);
    hurt = Math.max(0, hurt - real * 2);
    wobbleT = Math.max(0, wobbleT - real * 2);
    bristle = Math.max(0, bristle - real * 2.2); stare = Math.max(0, stare - real);
    faceT -= dt; fxT -= dt; sooty -= dt; fridge -= dt; frozen -= dt;
    if (faceT <= 0) faceState = '';

    for (let i = 0; i < 16 && i < sim.teeth.length; i++) {
      const t = sim.teeth[i];
      const want = t.closed > 0 ? 0 : (sim.phase === 'calm' && view.mode === 'play' ? 46 : 34) + t.raise * 9;
      // down in 60 ms, back up in 200: a whole mouth of teeth letting go in the same instant is a flash
      off[i] = want < off[i] ? Math.max(want, off[i] - real * 850) : Math.min(want, off[i] + real * 250);
    }

    for (let i = 0; i < FLAVOUR_IDS.length; i++) {
      let on = 0;
      for (let k = 0; k < sim.active.length; k++) if (sim.active[k].id === FLAVOUR_IDS[i]) on = 1;
      if (sim.phase === 'dead') on = 0;
      flav[i] += clamp(on - flav[i], -real * 2, real * 2);
    }
    rush += clamp((sim.phase === 'rush' ? 1 : 0) - rush, -real * 2, real * 3);

    // eyes go to the first thing worth eating, unless he is staring at you
    let lx2 = sim.tongue.x, ly2 = sim.tongue.y;
    if (faceState !== 'stare') {
      let best = 1e9;
      for (let i = 0; i < sim.foodHi; i++) {
        const f = sim.foods[i];
        if (!f.alive || f.def.cls === 'crumb' || f.state === 'seated') continue;
        const d = f.y + (f.state === 'enter' ? -500 : 0);
        if (-d < best) { best = -d; lx2 = f.x; ly2 = f.y; }
      }
    }
    lookX += (clamp(lx2 / 170, -1, 1) - lookX) * Math.min(1, real * 9);
    lookY += (clamp((ly2 + 120) / 220, -0.4, 1) - lookY) * Math.min(1, real * 9);
    if (stare > 0) lookX = lookY = 0;
    nextBlink -= real;
    if (nextBlink <= 0) { blink = 0.14; nextBlink = 1.4 + rnd() * 3; }
    blink -= real;

    // particle integration, swap-remove
    for (let i = 0; i < pn; i++) {
      plife[i] -= dt;
      if (plife[i] <= 0) {
        const j = --pn;
        px[i] = px[j]; py[i] = py[j]; pvx[i] = pvx[j]; pvy[i] = pvy[j]; plife[i] = plife[j]; pmax[i] = pmax[j]; psize[i] = psize[j];
        prot[i] = prot[j]; pspin[i] = pspin[j]; pgrav[i] = pgrav[j]; pframe[i] = pframe[j]; ptint[i] = ptint[j];
        i--;
        continue;
      }
      pvy[i] += pgrav[i] * dt;
      px[i] += pvx[i] * dt;
      py[i] += pvy[i] * dt;
      prot[i] += pspin[i] * dt;
    }
    words[0].t += real;
    if (words[0].t > 0.95 && words[1].t < 0) {
      const w = words[1];
      set(words[0], w.text, w.n, w.tint, w.size, w.prio, w.sub);
      w.t = 9;
    }
    for (const p of pops) p.t += real;
    ambient(sim, dt);
  }

  function ambient(sim: Sim, dt: number): void {
    // a wet trail as it snaps home
    if (sim.tongue.home > 0.02 && !calm) spawn(F.drip, sim.tongue.x, sim.tongue.y, 0, 14, 0.3, 0.55, 0, T_SPIT);
    emitAcc += dt * 14;
    fxAcc += dt * 18;
    while (emitAcc >= 1) {
      emitAcc -= 1;
      const i = (rnd() * FLAVOUR_IDS.length) | 0;
      // one in a few ticks per running flavour
      for (let k = 0; k < sim.active.length && sim.phase !== 'calm'; k++) {
        const id = sim.active[k].id;
        const x = (rnd() - 0.5) * (cam.portrait ? 360 : 900), y = -300 + rnd() * 700;
        if (id === 'fizz') spawn(F.bubble, x, y + 200, 0, -90 - rnd() * 90, 1.6, 0.5 + rnd() * 0.6, 0, T_AQUA);
        else if (id === 'cold') spawn(F.fern, x, y, 0, 12, 1.8, 0.4 + rnd() * 0.5, 0, T_MINT, 0, (rnd() - 0.5) * 2);
        else if (id === 'sweet' && i < 6) spawn(F.heart, x, y, 0, -30, 1.5, 0.9, 0, T_LILAC);
        else if (id === 'mint' && i < 6) spawn(F.spark, x, y, 0, 0, 0.5, 0.9, 0, T_MINT, 3);
        else if (id === 'garlic' && i < 6) spawn(F.stink, x, y, (rnd() - 0.5) * 20, -40, 1.8, 1, 0, T_GREEN);
        else if (id === 'gum' && i < 5) spawn(F.disc, x, y, 0, -20, 1.6, 0.8 + rnd(), 0, T_AQUA);
        else if (id === 'booze' && i < 5) spawn(F.bubble, x, y, (rnd() - 0.5) * 60, -30, 1.4, 0.8, 0, T_LILAC);
        else if (id === 'hot' && i < 7) spawn(F.flame, x, 285 + rnd() * 70, 0, -80, 0.8, 0.9, 0, T_ORANGE);
      }
      if (rush > 0.5) for (let k = 0; k < 2; k++) spawn(chunkF[k], (rnd() - 0.5) * 420, -330, (rnd() - 0.5) * 80, 260 + rnd() * 160, 0.8, 0.8, 500, CRUMBS[(rnd() * 4) | 0], 8);
    }
    while (fxAcc >= 1) {
      fxAcc -= 1;
      const x = (rnd() - 0.5) * 340, y = -260 + rnd() * 420;
      if (fxT > 0) {
        if (fxName === 'foam' || fxName === 'bubble') spawn(F.bubble, x, 160 + rnd() * 60, (rnd() - 0.5) * 40, -70, 1.4, 0.7, 0, T_PAPER);
        else if (fxName === 'fire') spawn(F.flame, x, y, 0, -100, 0.6, 1, 0, T_ORANGE);
        else if (fxName === 'sparkle') spawn(F.spark, x, y, 0, 0, 0.5, 1, 0, T_GOLD, 4);
        else if (fxName === 'rain') spawn(F.drip, x * 2, -380, 0, 500, 1.2, 0.8, 0, T_AQUA);
        else if (fxName === 'hearts') spawn(F.heart, x, y, 0, -50, 1.2, 1.2, 0, T_LILAC);
        else if (fxName === 'disco') spawn(F.disc, x * 2.4, y, 0, 0, 0.3, 1.5 + rnd() * 2, 0, PARTY[(rnd() * PARTY.length) | 0]);
        else if (fxName === 'confetti') spawn(F.paperbit, x * 2, -360, (rnd() - 0.5) * 80, 160, 2, 1.2, 40, PARTY[(rnd() * PARTY.length) | 0], 10);
        else if (fxName === 'chord') spawn(F.note, x, y, 0, -60, 1, 1.2, 0, T_MINT);
        else if (fxName === 'stars') spawn(F.star5, sim.tongue.x + x * 0.12, sim.tongue.y - 30 + y * 0.05, 0, 0, 0.35, 0.8, 0, T_GOLD, 5);
      }
      if (faceState === 'sleep' && rnd() < 0.12) spawn(F.zed, 60, -290, 30, -35, 1.6, 1.4, 0, T_MINT);
      else if (faceState === 'sweat' && rnd() < 0.3) spawn(F.drip, (rnd() < 0.5 ? -1 : 1) * (cam.portrait ? 135 : 320), -300, 0, 20, 1, 1.3, 260, T_SPIT);
      else if (faceState === 'kiss' && rnd() < 0.3) spawn(F.heart, x * 0.4, -270, x * 0.2, -50, 1, 1.4, 0, T_LILAC);
    }
  }

  function toothSprite(frame: number, x: number, y: number, nx: number, ny: number, s: number, zone: number, shadeAmt: number): void {
    batch.put(frame, x, y, ny * s, -nx * s, nx, ny, 0, M.plate, zone, shadeAmt, 1);
  }

  function food(f: Food, alpha: number, now: number): void {
    const def = f.def;
    const list = def.cls === 'drop' ? dropFrames.get(f.flavour) : artFrames.get(def.id);
    const x = f.px + (f.x - f.px) * alpha, y = f.py + (f.y - f.py) * alpha;
    // drawn a little larger than it collides, with a bump when it lands on a tooth or on you
    let s = f.data === 2 ? 2 : 1.16;
    if (f.t < 0.16 && (f.state === 'seated' || f.state === 'carried')) s *= 1 + 0.32 * (1 - f.t / 0.16);
    let a = f.pa + (f.a - f.pa) * alpha;
    let jx = 0;
    if (f.state === 'seated' && !calm && raised && f.tooth >= 0 && raised[f.tooth].raise > 0.6) jx = Math.sin(now * 55 + f.uid) * 1.6;
    if (def.cls === 'drop') a = Math.sin(now * 3 + f.uid) * 0.15;
    if (f.data === 1) at(F.rays, x, y, (def.r + 8) / 22, now * 0.7, Z.tint, T_MINT);
    if (!list) { at(F.disc, x, y, def.r / 10, a, Z.tint, def.cls === 'hazard' ? T_PAPER : T_GOLD); return; }
    // a dark plate under dinner that sits on a tooth: gold needs something quiet behind it
    if (f.state === 'seated') at(F.disc, x, y, (def.r + 6) / 10, 0, Z.tint, T_INK);
    const dmg = clamp(def.hp - f.hp, 0, list.length - 1);
    SP[0] = x + jx; SP[1] = y; SP[2] = a; SP[3] = SP[4] = s; SP[5] = 0; SP[6] = 1;
    batch.go(list[dmg], 0, M.color, 0);
  }

  /** what a mint does, on a solid card: this is the one thing in the game that has to be read */
  function offer(id: string, x: number, bottom: number): void {
    const n = habitName.get(id) ?? '', a = habitRule.get(id) ?? '', b = habitMore.get(id) ?? '';
    const h = b ? 62 : 47, top = bottom - h;
    rect(x - 63, top, 126, h, T_INK);
    const wn = width(modak, n, 18), k = wn > 116 ? 18 * 116 / wn : 18;
    str(modak, n, x - width(modak, n, k) / 2, top + 20, k, T_MINT);
    str(bagel, a, x - width(bagel, a, 13) / 2, top + 36, 13, T_PAPER);
    if (b) str(bagel, b, x - width(bagel, b, 13) / 2, top + 51, 13, T_PAPER);
  }

  /** In a ripple the next tooth is always obvious, so each one speaks up late; otherwise half the mouth would be lit at once. */
  function notice(teeth: readonly Tooth[], i: number, sec: number): number {
    const t = teeth[i].next, a = i > 0 ? teeth[i - 1].next : t, b = i < teeth.length - 1 ? teeth[i + 1].next : t;
    const da = t > a ? t - a : a - t, db = t > b ? t - b : b - t;
    return (da > 0.02 && da < 0.6) && (db > 0.02 && db < 0.6) ? sec * 0.45 : sec;
  }

  function world(sim: Sim, view: View): number {
    const now = view.now, alpha = view.alpha, teeth = sim.teeth;
    raised = teeth;
    const throat = 1 + gulp * 0.14 * Math.sin(gulp * 12);
    at(F.throat0, 0, THROAT_Y, throat, 0, Z.gum);
    at(F.throat1, 0, THROAT_Y, 2 - throat, 0, Z.lip);
    at(F.throat2, 0, THROAT_Y, throat, 0, Z.mouth);
    for (let i = 0; i < sim.lumps.length && i < 5; i++) {
      const list = artFrames.get(sim.lumps[i]);
      const x = (i === 0 ? 0 : (i & 1 ? -1 : 1) * 19) , y = THROAT_Y + (i > 2 ? -10 : i ? 6 : -2);
      if (list) art(list[0], x, y, 1.05, i * 1.9 + Math.sin(now * 6 + i) * 0.1);
      else at(F.disc, x, y, 1.4, 0, Z.tint, T_MEAT);
    }
    at(F.uvula, 0, 132, 1.05, Math.sin(now * 2.3) * 0.08 + Math.sin(now * 31) * gulp * 0.4, Z.gum);
    for (let i = 0; i < teeth.length; i++) {
      const t = teeth[i];
      const s = t.w / TOOTH_W[t.kind];
      if (!t.alive) { at(F.socket, t.x, t.y, s, Math.atan2(-t.nx, t.ny), Z.gum); continue; }
      const v = (i ^ (i >> 2)) & 1;
      // the same six tenths of a second of notice at every tempo
      const g = t.closed > 0 ? 0 : 1 - ((t.next - sim.beat) * 60) / (sim.bpm * notice(teeth, i, 0.6));
      // spikes only round an empty tooth: behind dinner they ate its gold edge, and the lime tooth above it already says enough
      // (and not in a rush, where the lime teeth say it alone: that many bright edges at once would flicker)
      if (g > 0.04 && t.food < 0 && sim.phase !== 'rush') {
        const z = 0.62 + g * 0.36;
        batch.put(F.maw, t.x, t.y, t.ny * z * s, -t.nx * z * s, t.nx * z, t.ny * z, T_ALARM, M.plate, Z.tint, 0, 1);
      }
      toothSprite(lowF[t.kind * 2 + v], t.x, t.y, t.nx, t.ny, s, t.gold ? Z.gold : Z.tooth, t.closed > 0 ? 0 : t.raise * 0.12);
      const dmg = sim.host.toothHp - t.hp;
      if (dmg > 0 && sim.host.toothHp < 50) toothSprite(crackF[Math.min(2, Math.ceil((dmg / sim.host.toothHp) * 3) - 1)], t.x, t.y, t.nx, t.ny, s, Z.tooth, 0);
    }
    offers = 0;
    for (let i = 0; i < sim.props.length; i++) {
      const p = sim.props[i];
      if (!p.alive) continue;
      const x = p.px + (p.x - p.px) * alpha, y = p.py + (p.y - p.py) * alpha;
      const list = artFrames.get(p.kind);
      const bob = Math.sin(now * 4 + p.uid) * 2;
      if (list) art(list[0], x, y + bob, 1, Math.sin(now * 3 + p.uid) * 0.06, p.s === 'flip' ? -1 : 1);
      else if (p.kind === 'bell') at(F.bellicon, x, y + bob, 1.8, Math.sin(now * 9) * 0.25, Z.gold);
      else if (p.kind === 'golden') at(F.star5, x, y + bob, 1.6, now * 2, Z.gold);
      else if (p.kind === 'mint') { at(F.ringfat, x, y + bob, 0.55, 0, Z.tint, T_MINT); at(F.disc, x, y + bob, 1, 0, Z.tint, T_PAPER); }
      if (p.kind === 'mint') offers++;
      else if ((p.kind === 'slip' || p.kind === 'bill') && p.s) {
        str(bagel, p.s, clamp(x - width(bagel, p.s, 13) / 2, -170, 40), y - 4, 13, T_PAPER);
      }
    }
    for (let i = 0; i < sim.foodHi; i++) {
      const f = sim.foods[i];
      if (f.alive && f.state !== 'carried') food(f, alpha, now);
    }
    // everything that flies about flies behind the tongue: it is never allowed to hide you
    for (let i = 0; i < pn; i++) {
      const k = plife[i] / pmax[i];
      SP[0] = px[i]; SP[1] = py[i]; SP[2] = prot[i]; SP[3] = SP[4] = psize[i] * (k > 0.3333 ? 1 : k * 3); SP[5] = 0; SP[6] = 1;
      batch.go(pframe[i], ptint[i], M.plate, Z.tint);
    }
    if (offers) for (let i = 0; i < sim.props.length; i++) {
      const p = sim.props[i];
      if (p.alive && p.kind === 'mint') offer(p.s, p.x < 0 ? -65 : 65, p.y - 32);
    }
    return batch.n;
  }

  function overlay(sim: Sim, view: View): void {
    const now = view.now, alpha = view.alpha, T = sim.tongue, teeth = sim.teeth;
    // plasters, then the eyes on the tip
    for (let k = 0; k < T.swell && k < 4; k++) {
      const i = 19 - k * 5;
      at(F.plaster, tx[i] + (k & 1 ? 5 : -5), ty[i], 1, (k & 1 ? 0.7 : -0.6), Z.paper);
    }
    for (let i = 0; i < sim.foodHi; i++) {
      const f = sim.foods[i];
      if (f.alive && f.state === 'carried') food(f, alpha, now);
    }
    let fear = 0;
    for (let i = 0; i < teeth.length; i++) {
      const t = teeth[i];
      if (t.alive && t.raise > 0.3 && t.closed <= 0 && Math.abs(t.x - tip.x) < t.w + 20 && Math.abs(t.y - tip.y) < t.w + 20) fear = 1;
    }
    const nx = -tip.dy, ny = tip.dx;
    const rot = Math.atan2(ny, nx) + (tip.dy > 0 ? Math.PI : 0);
    for (let s = -1; s <= 1; s += 2) {
      const x = tip.x + nx * s * 8 + tip.dx * 3, y = tip.y + ny * s * 8 + tip.dy * 3;
      if (sim.phase === 'dead' || T.stun > 0 || hurt > 0.5) batch.spin(F.eyewince, x, y, rot, -s, 1, 0, M.plate, Z.paper, 0, 1);
      else {
        at(F.eyedot, x + (fear ? Math.sin(now * 60 + s) * 0.8 : 0), y, fear ? 1.35 : 1, 0, Z.paper);
        at(F.brow, x + tip.dx * (fear ? 11 : 8), y + tip.dy * (fear ? 11 : 8), 0.95, rot + s * (fear ? -0.55 : 0.12), Z.paper);
      }
    }
    at(F.rim, 0, 214, 0.9, 0, Z.gum);
    // upper teeth
    for (let i = 0; i < teeth.length && i < 16; i++) {
      const t = teeth[i];
      if (!t.alive) continue;
      const o = off[i];
      let frame = upF[t.kind * 2 + ((i >> 1) & 1)];
      if (host === 'count' && t.kind === 1) frame = F.fang;
      // it comes towards you as it lifts, and trembles just before it drops
      const lift = t.closed > 0 ? 0 : t.raise;
      const jig = lift > 0.7 && !view.calm ? Math.sin(now * 70 + i * 2) * 1.3 : 0;
      // the tooth that is about to bite says so itself, for the last 0.45 s, and is white again the moment it lands
      const doomed = t.closed <= 0 && o > 30 && (t.next - sim.beat) * 60 < sim.bpm * notice(teeth, i, 0.45);
      // the bite is a stretch, not a slide: the root stays put and the crown shoots inwards, so nothing dark is uncovered behind it
      const far = Math.max(o + 19, 53), near = o - 19, mid = (far + near) / 2, long = (far - near) / 38, wide = (t.w / TOOTH_W[t.kind]) * (1 + lift * 0.13);
      batch.put(frame, t.x + t.nx * mid + jig, t.y + t.ny * mid, t.ny * wide, -t.nx * wide, t.nx * long, t.ny * long, 0, M.plate, doomed ? Z.alarm : t.gold ? Z.gold : Z.tooth, 0, 1);
    }
    face(sim, view);
    for (const p of pops) {
      if (p.t > 0.8) continue;
      const size = 20 * Math.min(1.25, 0.5 + p.t * 8);
      let x = clamp(p.x, -150, 150) - numWidth(p.n, size) / 2;
      const y = p.y - 14 - p.t * 40;
      num(p.n, x, y, size, p.tint, p.t > 0.6 ? (0.8 - p.t) * 5 : 1);
    }
    // the banner is printed on the moustache: dark, central, and nobody has to play there
    const w = words[0];
    if (w.t <= 1.05 ) {
      let size = w.size * (w.t < 0.12 ? 1.4 - w.t * 3.3 : w.t > 0.93 ? Math.max(0.05, (1.05 - w.t) * 8.3) : 1);
      const full = width(modak, w.text, size) + (w.n >= 0 ? numWidth(w.n, size * 0.8) : 0);
      // on a phone the second flavour label reaches down to the moustache: the title moves over and makes room
      const beside = cam.portrait && sim.active.length > 1;
      const wide = beside ? 218 : 300;
      if (full > wide) size *= wide / full;
      let x = (beside ? 62 : 0) - Math.min(wide, full) / 2;
      const y = (w.sub ? -270 : -258) + squash * 14;
      const al = 1;
      x = str(modak, w.text, x, y, size, w.tint, al);
      if (w.n >= 0) num(w.n, x, y, size * 0.8, w.tint, al);
      // what it does, in five words, right where the eye already is
      if (w.sub) str(bagel, w.sub, (beside ? 62 : 0) - width(bagel, w.sub, 16) / 2, y + 20, 16, T_MINT);
    }
  }

  function face(sim: Sim, view: View): void {
    const now = view.now, p = cam.portrait;
    const jolt = squash * (view.calm ? 2 : sim.phase === 'rush' ? 5 : 14);
    const talk = faceState === 'talk' ? Math.abs(Math.sin(now * 14)) * 9 : 0;
    const snz = faceState === 'sneeze' || faceState === 'hiccup' ? Math.abs(Math.sin(now * 22)) * 10 : 0;
    const exx = p ? 86 : 262, eyy = p ? -320 : -246, r = p ? 23 : 30;
    const big = faceState === 'shock' ? 1.3 : 1;
    let style = faceState === 'dizzy' ? 1 : sim.phase === 'dead' ? 3 : host === 'snail' ? 2 : host === 'count' ? 4 : host === 'baby' ? 0 : 5;
    if (host === 'shark') style = 2;
    for (let s = -1; s <= 1; s += 2) {
      let ox = s * exx, oy = eyy + jolt * 0.4;
      let er = r * big * (host === 'baby' ? 1.25 : 1);
      if (host === 'snail') { ox = p ? s * 120 : s * 372; oy = p ? -322 : -300; }
      at(F.socketeye, ox, oy, er / 27, 0, Z.skin);
      let lid = 0.62 - squash * 0.5;
      if (blink > 0 && faceState !== 'stare') lid = -1;
      if (faceState === 'sleep' || faceState === 'yawn' || faceState === 'kiss') lid = -1;
      if (faceState === 'slap' && s < 0) lid = -1;
      if (faceState === 'shock' || faceState === 'stare') lid = 1;
      const pr = faceState === 'shock' ? 0.16 : host === 'baby' ? 0.52 : 0.3;
      batch.eye(ox, oy, 0, er, er * 0.95, lookX * 0.4 - s * 0.06, -lookY * 0.36, pr, lid, sim.phase === 'rush' ? 0.3 : 0.08, style, 0, now * 0.6 * s);
      // worried: inner ends up
      if (host !== 'snail' && host !== 'baby') {
        const worry = 0.22 + (sim.lumps.length + sim.tongue.swell) * 0.08;
        batch.spin(F.brow_big, ox, oy - er * 1.35 - (faceState === 'shock' ? 8 : 0) + jolt * 0.5, -s * (host === 'count' ? -0.45 : worry), -s * er / 27, er / 27, 0, M.plate, Z.hair, 0, 1);
      }
    }
    const nk = NOSE[host] ?? 'nose';
    if (host === 'nan') for (let s = -1; s <= 1; s += 2) at(F.lens, s * exx, eyy + jolt * 0.6, r / 27, Math.sin(now) * 0.03, Z.hair);
    if (nk) at(F[nk], 0, (p ? -312 : -306) + jolt * 0.6 + snz * 0.4, p ? 0.78 : 1, 0, Z.skin);
    const m = MUS[host];
    if (m) {
      const k = p ? 0.8 : 1.15;
      batch.spin(F[m], 0, (p ? -275 : -278) + jolt + talk * 0.6 - snz - bristle * bristle * 9, Math.sin(now * 2) * 0.015 + (faceState === 'slap' ? 0.12 : 0), k * (1 + squash * 0.08), k * (1 + Math.sin(now * 3) * 0.03 + bristle * 0.28 * Math.abs(Math.sin(bristle * 16))), 0, M.plate, Z.hair, 0, 1);
    }
  }

  /** printed straight onto the glass, in CSS pixels */
  function hud(sim: Sim, view: View): void {
    if (view.mode !== 'play' && view.mode !== 'pause' && view.mode !== 'dead') return;
    const L = cam.left + 12, T0 = cam.top + 8;
    scoreShown += (sim.score - scoreShown) * Math.min(1, view.dt * 14);
    if (Math.abs(sim.score - scoreShown) < 2) scoreShown = sim.score;
    num(Math.max(0, Math.round(scoreShown)), L, T0 + 26, 30, T_PAPER);
    let x = glyph(modak, 215, L, T0 + 58, 30, T_MINT, 1);
    x = num(sim.mult, x, T0 + 58, 30, T_MINT);
    if (sim.streak > 1) {
      at(F.spark, x + 14, T0 + 50, 0.6, 0, Z.tint, T_MINT);
      num(sim.streak, x + 24, T0 + 57, 18, T_PAPER);
    }
    for (let i = 0; i < sim.active.length && i < 2; i++) {
      const a = sim.active[i];
      const y = T0 + 86 + i * 42;
      at(F.stamp, L + 17, y, 1, 0, Z.tint, FLAV_TINT[a.id]);
      if (stampF[a.id]) art(stampF[a.id], L + 17, y, 1.5, -0.08);
      str(bagel, WORD[a.id] ?? '', L + 40, y + 2, 19, T_PAPER);
      for (let k = 0; k < a.left && k < 14; k++) rect(L + 40 + k * 6, y + 7, 4, 8, T_MINT);
    }
    // the bell fills up at the top, clear of the thumb; heat sits under it
    const bx0 = Math.max(L + 128, cam.w / 2 - 110), by0 = T0 + 8, W = Math.min(220, cam.w - cam.right - 62 - bx0 - 12);
    const course = sim.phase === 'course';
    const bell = sim.phase === 'rush' ? 1 : course ? clamp(sim.appetite / Math.max(1, sim.quota), 0, 1) : 0;
    const full = bell >= 1 && course;
    rect(bx0 - 3, by0 - 3, W + 6, 20, T_INK);
    rect(bx0, by0, W * bell, 14, full ? T_GOLD : T_MINT);
    at(F.bellicon, bx0 - 4, by0 + 7, 1.25, full ? Math.sin(view.now * 9) * 0.25 : 0, Z.tint, full ? T_GOLD : T_PAPER);
    str(bagel, full ? 'RING THE BELL' : course ? 'TO THE RUSH' : sim.phase === 'rush' ? 'RUSH' : '', bx0 + 4, by0 + 31, 13, T_PAPER);
    if (sim.tongue.heat > 0.05) {
      rect(bx0 - 3, by0 + 37, W + 6, 12, T_INK);
      rect(bx0, by0 + 40, W * clamp(sim.tongue.heat, 0, 1), 6, T_ORANGE);
      at(F.flame, bx0 - 4, by0 + 43, 0.7, 0, Z.tint, T_ORANGE);
    }
  }

  function frame(sim: Sim, camera: Camera, view: View): void {
    st.drawCalls = 0;
    st.passes = 0;
    if (lost || !ready) return;
    cam = camera;
    const dt = view.dt * view.timeScale;
    animate(sim, view, dt);

    let newest = -1, oldest = -1;
    const n = sim.active.length;
    if (n) newest = FLAVOUR_IDS.indexOf(sim.active[n - 1].id);
    if (n > 1) oldest = FLAVOUR_IDS.indexOf(sim.active[0].id);
    const dead = view.deadFor > 0.6;
    const wash: Wash = dead ? 2 : sooty > 0 ? 3 : fridge > 0 ? 4 : frozen > 0 ? 5 : sim.phase === 'calm' ? 1 : 0;
    press.set(view.deadFor > 0 ? -1 : newest, view.deadFor > 0 ? -1 : oldest, wash);
    press.frame(view.dt, dead);

    // ---- build both buffers
    const T = sim.tongue, a = view.alpha;
    const gx = T.px + (T.x - T.px) * a, gy = T.py + (T.y - T.py) * a;
    swing += (clamp((Math.sqrt(T.vx * T.vx + T.vy * T.vy) - 160) / 360, 0, 1) - swing) * Math.min(1, view.dt * (T.vx * T.vx + T.vy * T.vy > 160000 ? 30 : 2.2));
    const k1 = Math.min(1, view.dt * 11), k2 = Math.min(1, view.dt * 22);
    cx += (gx * 0.2 - cx) * k1;
    cy += (212 + (gy - 212) * 0.4 - cy) * k1;
    ex += (gx * 0.85 - ex) * k2;
    ey += (gy + 46 - ey) * k2;

    mesh.clear();
    pose(sim.ring, off);
    flesh(mesh, LIP_BASE, LIP_K);
    floor(mesh);
    upperGum(mesh, LIP_BASE, LIP_K);
    lips(mesh, LIP_BASE, LIP_K, 16, squash * 4);
    const flesh1 = mesh.k;
    tongue(mesh, gx, gy, cx, cy, ex, ey, T.swell, Math.max(squash * 0.4, wobbleT * 0.3), 0.3 + wobbleT + rush * 0.5, view.calm ? 0 : view.now, 0, swing);

    batch.n = 0;
    const under = world(sim, view);
    overlay(sim, view);
    const hudFrom = batch.n;
    hud(sim, view);

    // ---- draw
    const dpr = q.scale, s = cam.s;
    const sh = view.calm ? 0 : 1;
    const sq = squash * (view.calm ? 0.15 : sim.phase === 'rush' ? 0.4 : 1); // a rush has enough going on: see the flash limit
    // the rush leans in, the calm sits back
    const near = view.calm || view.mode !== 'play' ? 1 : sim.phase === 'rush' ? 1.045 : sim.phase === 'calm' ? 0.94 : 1;
    zoom += (near - zoom) * Math.min(1, view.dt * (near > zoom ? 5 : 2.2));
    const kx = s * zoom * (1 + sq * 0.03), ky = s * zoom * (1 - sq * 0.04);
    const vx = cam.cx + camX * sh * s, vy = cam.cy + camY * sh * s + (-30 * s + 30 * ky);
    const hw = cam.w / 2, hh = cam.h / 2;
    gl.viewport(0, 0, canvas.width, canvas.height);

    gl.disable(gl.BLEND);
    gl.useProgram(pFace.p);
    let u = pFace.u;
    gl.uniform4f(u.uScreen, hw, -hh, hw, hh);
    gl.uniform4f(u.uInv, 1 / kx, 0, 0, 1 / ky);
    gl.uniform2f(u.uInvT, -vx / kx, -vy / ky);
    gl.uniform1i(u.uMap, 0);
    gl.uniform4f(u.uRect, MAP.x, MAP.y, 1 / MAP.w, 1 / MAP.h);
    gl.uniform4f(u.uJaw, 0, squash * 8, sq * 0.035, cam.portrait ? -390 : -345);
    const still = view.calm || sim.phase === 'calm' || view.deadFor > 0;
    const booze = flav[FLAVOUR_IDS.indexOf('booze')];
    const hot = flav[FLAVOUR_IDS.indexOf('hot')];
    gl.uniform4f(u.uWave, view.now, still ? 0 : squash * 5, (1 - squash) * 700, still ? 0 : booze * 5 + hot * 1.3 + (faceState === 'freeze' || faceState === 'dizzy' ? 3 : 0));
    gl.uniform4f(u.uMis, 1.5, 1, 26, 14);
    gl.uniform4f(u.uFxA, flav[FLAVOUR_IDS.indexOf('sour')], flav[FLAVOUR_IDS.indexOf('funk')], flav[FLAVOUR_IDS.indexOf('metal')], flav[FLAVOUR_IDS.indexOf('bitter')]);
    gl.uniform4f(u.uFxB, flav[FLAVOUR_IDS.indexOf('numb')], Math.max(booze, fxT > 0 && fxName === 'ghost' ? 1 : 0), still ? 0 : rush, hot);
    gl.uniform2f(u.uTime, still ? 0 : view.now, still ? 0 : Math.floor(view.now * 12) / 12);
    common(u, dpr);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, mapTex);
    gl.bindVertexArray(vaoQuad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    st.drawCalls++;
    st.passes++;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.bindVertexArray(vaoMesh);
    gl.bindBuffer(gl.ARRAY_BUFFER, bMesh);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.data, 0, mesh.n * 7);
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, mesh.idx, 0, mesh.k);
    drawMesh(0, flesh1, kx, ky, vx, vy, hw, hh, sim);

    gl.bindTexture(gl.TEXTURE_2D, atlas.tex);
    gl.bindVertexArray(vaoSprite);
    gl.bindBuffer(gl.ARRAY_BUFFER, bInst);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.data, 0, batch.n * FLOATS);
    drawSprites(0, under, kx, ky, vx, vy, hw, hh);
    drawMesh(flesh1, mesh.k - flesh1, kx, ky, vx, vy, hw, hh, sim);
    gl.bindVertexArray(vaoSprite);
    drawSprites(under, hudFrom - under, kx, ky, vx, vy, hw, hh);
    drawSprites(hudFrom, batch.n - hudFrom, 1, 1, 0, 0, hw, hh);

    if (q.fx >= 1) {
      gl.useProgram(pPaper.p);
      u = pPaper.u;
      gl.uniform4f(u.uEdge, hw, hh, 4, 0.55);
      gl.uniform3f(u.uPaper, C_PAPER[0], C_PAPER[1], C_PAPER[2]);
      gl.uniform1f(u.uPx, dpr);
      gl.uniform1i(u.uGrain, 0);
      gl.bindTexture(gl.TEXTURE_2D, grainTex);
      gl.bindVertexArray(vaoQuad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      st.drawCalls++;
      st.passes++;
    }
    gl.bindVertexArray(null);
  }

  function common(u: Program['u'], dpr: number): void {
    gl.uniform1f(u.uPx, dpr);
    gl.uniform1f(u.uSharp, dpr * 2.4);
    gl.uniform3f(u.uInk, C_INK[0], C_INK[1], C_INK[2]);
    gl.uniform3fv(u.uPal, press.pal);
    const ty0 = cam.h - (cam.cy + THROAT_Y * cam.s);
    const reach = Math.sqrt((Math.max(cam.cx, cam.w - cam.cx)) * (Math.max(cam.cx, cam.w - cam.cx)) + (Math.max(ty0, cam.h - ty0)) * (Math.max(ty0, cam.h - ty0))) + 60;
    gl.uniform4f(u.uFlood, cam.cx, ty0, press.wave < 0 ? 0 : press.wave * reach, 46);
  }
  function drawMesh(from: number, count: number, kx: number, ky: number, vx: number, vy: number, hw: number, hh: number, sim: Sim): void {
    if (count <= 0) return;
    gl.useProgram(pMesh.p);
    const u = pMesh.u;
    gl.uniform4f(u.uView, kx, 0, 0, ky);
    gl.uniform2f(u.uViewT, vx, vy);
    gl.uniform4f(u.uScreen, hw, -hh, hw, hh);
    gl.uniform4f(u.uTip, sim.tongue.swell, sim.tongue.heat, hurt, tip.len);
    common(u, q.scale);
    gl.bindVertexArray(vaoMesh);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, from * 2);
    st.drawCalls++;
  }
  function drawSprites(from: number, count: number, kx: number, ky: number, vx: number, vy: number, hw: number, hh: number): void {
    if (count <= 0) return;
    gl.useProgram(pSprite.p);
    const u = pSprite.u;
    gl.uniform4f(u.uView, kx, 0, 0, ky);
    gl.uniform2f(u.uViewT, vx, vy);
    gl.uniform4f(u.uScreen, hw, -hh, hw, hh);
    gl.uniform1i(u.uAtlas, 0);
    common(u, q.scale);
    range(from);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    st.drawCalls++;
  }

  function event(e: SimEvent, sim: Sim, view: View): void {
    calm = view.calm;
    clock = view.now;
    const v = e.x, y = e.y;
    switch (e.type) {
      case 'slam':
        // a ripple of single teeth is not a slam of the whole head, and two slams on top of each other are one
        if (e.a < 5 || view.now - thumped < 0.34) squash = Math.max(squash, 0.16);
        else {
          squash = sim.phase === 'rush' ? 0.5 : 1; // in a rush the bites come so fast that the full squash would be a flicker of its own
          thumped = view.now;
          if (sim.phase !== 'rush') knock(0, e.s === 'full' ? 6 : 4, view.now);
        }
        // sixteen pale marks at once are a flash when the bites come this fast
        if (sim.phase !== 'rush') for (const t of sim.teeth) if (t.alive && t.closed > 0) spawn(F.impact, t.x + t.nx * 28, t.y + t.ny * 28, t.nx * 70, t.ny * 70, 0.16, 0.6, 0, T_PAPER, 0, Math.atan2(t.nx, -t.ny));
        break;
      case 'chew':
        burst(chunkF[e.b % 3], v, y, 7, 210, 0.6, 1, 500, CRUMBS[e.b % 4]);
        break;
      case 'crush':
        burst(splatF[e.b % 3], v, y, 1, 0, 0.45, 1, 0, CRUMBS[(e.b + 1) % 4]);
        burst(blobF[0], v, y, 9, 260, 0.6, 0.8, 600, T_ORANGE);
        pop(v, y, e.a, T_PAPER);
        break;
      case 'mouthful':
        if (e.a >= 4 && !view.calm) bristle = 1;
        say('MOUTHFUL ×', e.a, T_PAPER, 32, 2);
        break;
      case 'shave':
        if (!view.calm) stare = 0.7;
        say('CLOSE SHAVE', -1, T_MINT, 28, 1);
        pop(v, y, e.a, T_MINT);
        break;
      case 'golden':
        burst(F.star5, v, y, 12, 220, 0.6, 0.9, 200, T_GOLD);
        pop(v, y, e.a, T_GOLD);
        break;
      case 'crumb':
        burst(F.pip, v, y, 4, 110, 0.35, 1, 0, T_GOLD);
        break;
      case 'lick':
        wobbleT = Math.max(wobbleT, 0.4);
        burst(F.drip, v, y, 3, 90, 0.35, 0.5, 300, T_SPIT);
        break;
      case 'seat':
        burst(F.puff, v, y, 2, 30, 0.3, 0.5, 0, T_PAPER);
        break;
      case 'toss': case 'spit':
        burst(F.streak, v, y, 4, 260, 0.2, 0.6, 0, T_PAPER);
        break;
      case 'swallow':
        gulp = 1;
        break;
      case 'gag':
        gulp = 1; wobbleT = 1; knock(0, -6, view.now);
        burst(F.drip, 0, THROAT_Y, 8, 200, 0.6, 0.9, 500, T_SPIT);
        break;
      case 'clear':
        burst(F.puff, 0, THROAT_Y, 4, 60, 0.4, 0.8, 0, T_PAPER);
        break;
      case 'hurt':
        hurt = 1; wobbleT = 1; knock(e.x > 0 ? -7 : 7, 3, view.now);
        spawn(F.burst, v, y, 0, 0, 0.28, 1.6, 0, T_PAPER);
        burst(F.star5, v, y, 6, 200, 0.6, 1, 100, T_MINT);
        break;
      case 'heal':
        burst(F.heart, v, y, 4, 80, 0.7, 1, -60, T_MINT);
        break;
      case 'toothHit':
        burst(F.paperbit, v, y, 4, 150, 0.5, 0.8, 600, T_PAPER);
        break;
      case 'toothLost':
        burst(F.paperbit, v, y, 12, 260, 0.9, 1.3, 600, T_PAPER);
        break;
      case 'boom':
        knock(v < 0 ? 8 : -8, y < 0 ? 5 : -5, view.now);
        spawn(F.burst, v, y, 0, 0, 0.3, 1.75, 0, T_ORANGE); // any larger and a string of bangs is a strobe
        burst(F.puff, v, y, 10, 140, 0.7, 1.1, -30, T_DARK);
        break;
      case 'zap':
        for (let k = 0; k < 5; k++) spawn(F.zig, v + (e.a - v) * (k / 5), y + (e.b - y) * (k / 5), 0, 0, 0.2, 0.6, 0, T_MINT, 0, Math.atan2(e.b - y, e.a - v));
        break;
      case 'breath':
        burst(F.puff, 0, 150, 3, 70, 0.6, 1, -80, T_SPIT);
        break;
      case 'flavour':
        say(WORD[e.s] ?? '', -1, T_PAPER, 40, 4, RULE[e.s] ?? '');
        burst(F.spark, v, y, 14, 300, 0.6, 1, 0, FLAV_TINT[e.s]);
        break;
      case 'bell':
        burst(F.note, v, y, 5, 90, 1, 1.1, 0, T_MINT);
        break;
      case 'ring':
        burst(F.note, v, y, 8, 170, 0.8, 1.2, 0, T_GOLD);
        break;
      case 'rush':
        say('RUSH!', -1, T_PAPER, 54, 5);
        break;
      case 'burp':
        say('BURP', -1, T_MINT, 50, 5);
        burst(F.puff, 0, 130, 14, 230, 0.9, 1.3, -40, T_GREEN);
        knock(0, 9, view.now);
        break;
      case 'course':
        say(e.s, -1, T_MINT, 30, 3);
        break;
      case 'habit':
        burst(F.spark, v, y, 10, 160, 0.6, 1, 0, T_MINT);
        break;
      case 'death':
        hurt = 1; knock(0, 9, view.now);
        for (const w of words) w.t = 9;
        burst(F.star5, v, y, 10, 160, 0.9, 1.1, 100, T_MINT);
        break;
      case 'odd':
        odd(e);
        break;
    }
  }
  function odd(e: SimEvent): void {
    const s = e.s;
    if (s.startsWith('caption:')) say(s.slice(8), -1, T_PAPER, 26, 3);
    else if (s.startsWith('face:')) {
      faceState = s.slice(5);
      faceT = e.a || 1;
      if (faceState === 'soot') sooty = faceT;
      else if (faceState === 'freeze') frozen = faceT;
      else if (faceState === 'slap') { knock(9, 0, clock); burst(F.star5, -120, -280, 8, 200, 0.6, 1.2, 0, T_MINT); }
      else if (faceState === 'sneeze') { squash = 1; burst(F.drip, 0, -270, 20, 340, 0.6, 0.8, 500, T_SPIT); }
    } else if (s.startsWith('fx:')) {
      fxName = s.slice(3);
      fxT = e.a || 1;
      if (fxName === 'fridge') fridge = fxT;
    }
  }

  function onLost(ev: Event): void {
    ev.preventDefault();
    lost = true;
    ready = false;
    st.contextLost = true;
  }
  function onRestored(): void {
    lost = false;
    st.contextLost = false;
    build();
  }

  return {
    async init(c: HTMLCanvasElement, hostId: string): Promise<void> {
      canvas = c;
      gpu = new Gpu(c);
      gl = gpu.gl;
      st.gpu = gpu.name;
      host = HOSTS.some((h) => h.id === hostId) ? hostId : 'dennis';
      press.setHost(host);
      press.snap();
      await Promise.all([document.fonts.load("40px Modak"), document.fonts.load("40px 'Bagel Fat One'")]).catch(() => undefined);
      build();
      c.addEventListener('webglcontextlost', onLost);
      c.addEventListener('webglcontextrestored', onRestored);
    },
    resize(camera: Camera, quality: Quality): void {
      cam = camera;
      q = quality;
      const w = Math.round(camera.w * quality.scale), h = Math.round(camera.h * quality.scale);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    },
    reset(sim: Sim): void {
      useHost(sim.host.id);
      pn = 0;
      for (const w of words) w.t = 9;
      for (const p of pops) p.t = 9;
      off.fill(34);
      zoom = 1; squash = camX = camY = camVX = camVY = gulp = hurt = wobbleT = rush = emitAcc = fxAcc = 0;
      faceState = fxName = '';
      faceT = fxT = sooty = fridge = frozen = 0;
      flav.fill(0);
      scoreShown = sim.score;
      cx = 0; cy = 150; ex = 0; ey = 110;
      press.set(-1, -1, 0);
      press.snap();
    },
    event,
    frame,
    stats(): RenderStats {
      if (gpu) Object.assign(st, gpu.n);
      st.particles = pn;
      let n = 0;
      for (const w of words) if (w.t <= 1.05) n++;
      for (const p of pops) if (p.t <= 0.8) n++;
      st.popups = n;
      return st;
    },
    dispose(): void {
      ready = false;
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
