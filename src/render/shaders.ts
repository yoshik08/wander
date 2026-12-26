/**
 * The press. Pictures of the face, the teeth and the type are not stored as colours but as plates:
 *   red = ink, green = how much shade, blue = how much light, alpha = paper is covered at all.
 * The shader prints them with whatever inks are loaded, shading only through halftone screens that are
 * fixed to the paper. That is why a new flavour can flood across everything without baking anything again.
 */

/** ink sets a plate can be printed with. Order matters: it is the index into uPal. */
export const Z = {
  skin: 0, lip: 1, gum: 2, mouth: 3, tooth: 4, gold: 5, tongue: 6, hair: 7, eye: 8, paper: 9, tint: 10, alarm: 11,
} as const;
export const ZONES = 12;

/** what a sprite is */
export const M = { color: 0, plate: 1, eye: 2, flat: 3 } as const;

const PRINT = `
uniform float uPx;
uniform vec3 uInk;
uniform vec3 uPal[${ZONES * 6}];
uniform vec4 uFlood;
uniform float uSharp;
const mat2 RA = mat2(0.819, 0.574, -0.574, 0.819);
const mat2 RB = mat2(0.966, -0.259, 0.259, 0.966);
const float K = 6.2832 / 4.4;
float ht(vec2 p, float a) {
  vec2 q = RA * p * K;
  float v = 0.5 + 0.25 * (cos(q.x) + cos(q.y));
  return clamp((v - 1.0 + a * 1.08 - 0.04) * uSharp + 0.5, 0.0, 1.0) * step(0.015, a);
}
float hl(vec2 p, float a) {
  vec2 q = RB * p * K;
  float v = 0.5 + 0.25 * (cos(q.x) + cos(q.y));
  return clamp((v - 1.0 + a * 1.08 - 0.04) * uSharp + 0.5, 0.0, 1.0) * step(0.015, a);
}
float flooded(vec2 p) {
  if (uFlood.z <= 0.0) return 0.0;
  float d = (uFlood.z - distance(p, uFlood.xy)) / uFlood.w;
  // big fat dots on the wave front
  vec2 q = RA * p * K * 0.36;
  float v = 0.5 + 0.25 * (cos(q.x) + cos(q.y));
  return clamp((v - 1.0 + clamp(d, 0.0, 1.0) * 1.1 - 0.05) * uSharp * 2.6 + 0.5, 0.0, 1.0);
}
vec3 press(int z, vec3 k, vec2 p) {
  int i = z * 3;
  vec3 b = uPal[i], s = uPal[i + 1], l = uPal[i + 2];
  float f = flooded(p);
  if (f > 0.0) {
    i += ${ZONES * 3};
    b = mix(b, uPal[i], f); s = mix(s, uPal[i + 1], f); l = mix(l, uPal[i + 2], f);
  }
  vec3 c = mix(b, s, ht(p, k.g));
  c = mix(c, l, hl(p, k.b));
  return mix(c, uInk, k.r);
}
`;

export const FACE_VS = `#version 300 es
in vec2 aPos;
uniform vec4 uScreen;
uniform vec4 uInv;
uniform vec2 uInvT;
out vec2 vP;
void main() {
  vec2 w = aPos * uScreen.xy + uScreen.zw;
  vP = vec2(dot(uInv.xy, w), dot(uInv.zw, w)) + uInvT;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const FACE_FS = `#version 300 es
precision highp float;
precision highp int;
in vec2 vP;
out vec4 o;
uniform sampler2D uMap;
uniform vec4 uRect;   // world rect of the map: x, y, 1/w, 1/h
uniform vec4 uJaw;    // upper shift, lower shift, squash, top of the screen
uniform vec4 uWave;   // time, amplitude, distance reached, shimmer
uniform vec4 uMis;    // ink plate offset, ghost plate offset
uniform vec4 uFxA;    // sour, funk, metal, bitter
uniform vec4 uFxB;    // numb, booze, rush, hot
uniform vec2 uTime;   // seconds, seconds in steps of 1/12
${PRINT}
const vec2 C = vec2(0.0, -30.0);
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
void main() {
  vec2 paper = gl_FragCoord.xy / uPx;
  vec2 p = vP;
  // the upper half hangs from the jaw above, the lower half from the one below
  p.y -= uJaw.x * smoothstep(uJaw.w - 40.0, -215.0, p.y) * (1.0 - smoothstep(-120.0, 60.0, p.y));
  p.y += uJaw.y * smoothstep(60.0, 200.0, p.y) * (1.0 - smoothstep(250.0, 460.0, p.y));
  p.x *= 1.0 - uJaw.z * 0.5;
  p.y = (p.y + 30.0) * (1.0 + uJaw.z) - 30.0;
  vec2 dir = p - C;
  float dist = length(dir);
  if (uWave.y > 0.01) p += dir / dist * uWave.y * sin((dist - uWave.z) * 0.055) * exp(-abs(dist - uWave.z) * 0.012);
  if (uWave.w > 0.0) p += vec2(sin(p.y * 0.085 + uTime.x * 2.2), cos(p.x * 0.07 + uTime.x * 1.7) * 0.5) * uWave.w;
  vec2 q = (p - uRect.xy) * uRect.zw;
  vec4 m = texture(uMap, q);
  vec2 mis = uMis.xy;
  if (uFxB.x > 0.0) mis += vec2(9.0, -6.0) * uFxB.x * step(p.x, 0.0);
  float ink = texture(uMap, q + mis * uRect.zw).r;
  vec3 k = m.rgb / max(m.a, 0.1);
  float skin = step(0.75, m.a);
  ink /= mix(0.5, 1.0, skin);
  k.r = min(ink, 1.0);
  if (uFxB.y > 0.0) {
    float ghost = texture(uMap, q + uMis.zw * uRect.zw).r;
    k.g = max(k.g, ghost * 0.72 * uFxB.y);
  }
  if (skin > 0.5) {
    if (uFxA.x + uFxB.z > 0.0) {
      float a = atan(dir.x, -dir.y);
      if (uFxA.x > 0.0) {
        float n = a * 11.0;
        float id = floor(n);
        float w = (0.34 - 0.0011 * (dist - 150.0) - hash(id) * 0.16) * uFxA.x;
        float e = abs(fract(n) - 0.5 + 0.12 * sin(dist * 0.045 + id));
        k.g = max(k.g, clamp((w - e) * 9.0, 0.0, 1.0) * step(150.0 + 40.0 * hash(id + 3.0), dist));
      }
      if (uFxB.z > 0.0) {
        // the lines sweep round instead of being redrawn at random: redrawing them twelve times a second is a strobe
        float n = (a / 6.2832 + uTime.x * 0.011) * 82.0;
        float id = mod(floor(n), 82.0);
        float on = step(0.52, hash(id));
        float near = 215.0 + 120.0 * hash(id + 1.0);
        float w = clamp((dist - near) * 0.0024, 0.0, 0.42) * on * uFxB.z;
        float e = abs(fract(n) - 0.5);
        k.b = max(k.b * 0.6, clamp((w - e) * 12.0, 0.0, 1.0));
      }
    }
    if (uFxA.y > 0.0) {
      float t = uTime.x * 0.25;
      float v = sin(p.x * 0.021 + 2.1 * sin(p.y * 0.016 + t) + 0.4) + sin(p.y * 0.024 + 2.3 * sin(p.x * 0.013 - t * 0.7));
      float e = abs(abs(v) - 0.55);
      k.g = max(k.g, smoothstep(0.34 * uFxA.y, 0.0, e));
      k.b *= 1.0 - 0.6 * uFxA.y;
    }
    if (uFxA.z > 0.0) {
      // the hatching stays on the paper while the face moves under it: fine lines that jump by a pixel flicker all over
      float n = (gl_FragCoord.x - gl_FragCoord.y * 0.8) / uPx * 0.08;
      float tone = 0.16 + 0.5 * k.b + 0.06 * sin(p.x * 0.03) ;
      k.b = max(k.b * 0.4, clamp((tone * uFxA.z - abs(fract(n) - 0.5)) * uPx * 6.0 + 0.5, 0.0, 1.0));
    }
    if (uFxA.w > 0.0) {
      float r = floor(p.y / 13.0);
      float y = p.y / 13.0 - r - 0.5 + 0.3 * sin(p.x * 0.11 + r * 2.1 + uTime.x * 2.2) * hash(r);
      float w = (0.05 + 0.13 * k.g) * uFxA.w * smoothstep(0.2, 0.6, hash(r + floor(p.x / 74.0 + r * 0.37)));
      k.g = max(k.g, clamp((w - abs(y)) * uPx * 9.0, 0.0, 1.0));
    }
    if (uFxB.w > 0.0) {
      float h = (p.y - 60.0 + 34.0 * sin(p.x * 0.031 + uTime.x * 1.6) + 15.0 * sin(p.x * 0.083 - uTime.x * 2.7)) / 300.0;
      k.b = max(k.b, clamp(h, 0.0, 0.62) * uFxB.w);
    }
  }
  o = vec4(press(skin > 0.5 ? ${Z.skin} : ${Z.paper}, k, paper), 1.0);
}`;

export const SPRITE_VS = `#version 300 es
in vec2 aPos;
in vec4 iM;
in vec2 iC;
in vec4 iUv;
in vec4 iTint;
in vec4 iPar;
uniform vec4 uView;
uniform vec2 uViewT;
uniform vec4 uScreen;
out vec2 vUv;
out vec2 vQ;
flat out vec4 vX;
flat out vec4 vTint;
flat out vec4 vPar;
void main() {
  vec2 w = iC + iM.xy * aPos.x + iM.zw * aPos.y;
  w = vec2(dot(uView.xy, w), dot(uView.zw, w)) + uViewT;
  vUv = mix(iUv.xy, iUv.zw, aPos * 0.5 + 0.5);
  vQ = aPos;
  vX = iUv;
  vTint = iTint;
  vPar = iPar;
  gl_Position = vec4((w - uScreen.zw) / uScreen.xy, 0.0, 1.0);
}`;

export const SPRITE_FS = `#version 300 es
precision highp float;
precision highp int;
in vec2 vUv;
in vec2 vQ;
flat in vec4 vX;
flat in vec4 vTint;
flat in vec4 vPar;
out vec4 o;
uniform sampler2D uAtlas;
uniform vec2 uTime;
${PRINT}
vec4 eye(vec2 p) {
  // vX: pupil x, pupil y, pupil size, upper lid (1 open .. -1 shut). vTint: lower lid, style, slant, spin
  vec2 q = vQ * 1.22;
  q.y = -q.y;
  float aa = fwidth(q.y) * 0.9;
  float style = floor(vTint.g * 255.0 + 0.5);
  float d = length(q * vec2(1.0, 1.03)) - 1.0;
  float line = 0.105 + 0.055 * (q.x * 0.6 - q.y * 0.8) + 0.02 * sin(q.x * 7.0 + q.y * 4.0);
  float cover = clamp((line - d) / aa + 0.5, 0.0, 1.0);
  if (cover <= 0.0) return vec4(0.0);
  float slant = (vTint.b - 0.5) * 1.6;
  float lid = vX.w - 0.24 * q.x * q.x * sign(vX.w + 0.35) + slant * q.x;
  float low = -1.0 + vTint.r * 1.5 + 0.2 * q.x * q.x;
  vec2 e = q - vX.xy;
  float r = length(e);
  vec3 k = vec3(0.0);
  int z = ${Z.eye};
  float pr = vX.z;
  if (style == 1.0) {
    float a = atan(e.y, e.x) / 6.2832 + vTint.a * 1.0;
    float s = abs(fract(r * 2.4 - a) - 0.5) * 2.0;
    k.r = clamp((s - 0.5) / (aa * 5.0) + 0.5, 0.0, 1.0);
  } else if (style == 3.0) {
    vec2 b = abs(vec2(q.x + q.y, q.x - q.y)) * 0.707;
    float x = min(max(b.x - 0.62, b.y - 0.13), max(b.y - 0.62, b.x - 0.13));
    k.r = clamp(-x / aa + 0.5, 0.0, 1.0);
  } else {
    float iris = pr * 1.62 + 0.02;
    float inner = clamp((iris - r) / aa + 0.5, 0.0, 1.0);
    if (style == 2.0) {
      k.r = clamp((0.93 - length(q)) / aa + 0.5, 0.0, 1.0);
      k.r *= 1.0 - clamp((0.13 - length(q - vec2(0.38, 0.42) - vX.xy * 0.2)) / aa + 0.5, 0.0, 1.0);
    } else {
      k.g = inner;
      k.r = max(clamp((pr - r) / aa + 0.5, 0.0, 1.0), clamp((0.045 - abs(r - iris)) / aa + 0.5, 0.0, 1.0));
      if (style == 4.0) k.r = max(k.r, step(abs(e.y), pr * 0.24) * inner);
      float glint = length(e - vec2(0.36, 0.4) * pr * 1.5) - pr * 0.4;
      k *= 1.0 - clamp(-glint / aa + 0.5, 0.0, 1.0);
      k.g = max(k.g, 0.62 * smoothstep(0.55, -0.1, lid - q.y) * (1.0 - k.r));
      k.g = max(k.g, 0.55 * smoothstep(0.5, 1.05, length(q - vec2(-0.12, 0.14))));
      if (style == 5.0) { // bloodshot
        float a = atan(q.y, q.x);
        float v = abs(fract(a * 2.4 + 0.12 * sin(r * 12.0)) - 0.5);
        k.g = max(k.g, clamp((0.045 - v * (1.1 - r * 0.5)) / 0.03, 0.0, 1.0) * step(iris + 0.08, r));
      }
    }
  }
  float top = q.y - lid, bot = low - q.y;
  float shut = max(top, bot);
  float isLid = clamp(shut / aa + 0.5, 0.0, 1.0);
  if (isLid > 0.0) {
    float crease = abs(q.y - lid - 0.34 + 0.1 * q.x * q.x) - 0.026;
    vec3 kl = vec3(clamp(-crease / aa + 0.5, 0.0, 1.0) * step(0.0, top), top > 0.0 ? 0.35 + 0.4 * smoothstep(0.2, 0.9, top) : 0.18, 0.0);
    k = mix(k, kl, isLid);
    if (isLid > 0.5) z = ${Z.skin};
  }
  k.r = max(k.r, clamp((0.06 + 0.035 * (1.0 - q.x * q.x) - abs(shut)) / aa + 0.5, 0.0, 1.0));
  k.r = max(k.r, clamp((d + line * 0.45) / aa + 0.5, 0.0, 1.0));
  return vec4(press(z, k, p), 1.0) * cover;
}
void main() {
  vec4 t = texture(uAtlas, vUv);
  vec2 paper = gl_FragCoord.xy / uPx;
  int mode = int(vPar.x + 0.5);
  float alpha = vPar.w / 255.0;
  if (mode == ${M.eye}) { o = eye(paper) * alpha; return; }
  if (t.a < 0.004) discard;
  if (mode == ${M.color}) {
    float n = vPar.z / 255.0;
    o = vec4(mix(t.rgb, vTint.rgb * t.a, n), t.a) * alpha;
    return;
  }
  if (mode == ${M.flat}) { o = vec4(vTint.rgb, 1.0) * t.a * alpha; return; }
  vec3 k = t.rgb / t.a;
  int z = int(vPar.y + 0.5);
  vec3 c;
  if (z == ${Z.tint}) {
    c = mix(vTint.rgb, mix(vTint.rgb, uInk, 0.62), ht(paper, k.g));
    c = mix(c, mix(vTint.rgb, uPal[${Z.paper * 3}], 0.72), hl(paper, k.b));
    c = mix(c, uInk, k.r);
  } else {
    c = press(z, k, paper);
    if (vPar.z > 0.5) {
      // the shadow of what is about to land: hatching that closes up
      float n = vPar.z / 255.0;
      float edge = clamp((n * 2.35 - (1.0 - vQ.y)) * 3.0, 0.0, 1.0);
      float h = abs(fract((paper.x + paper.y) * 0.17) - 0.5);
      float w = (0.10 + 0.27 * n) * edge;
      c = mix(c, uInk, clamp((w - h) * uPx * 5.0 + 0.5, 0.0, 1.0) * step(0.01, edge));
    }
  }
  o = vec4(c, 1.0) * t.a * alpha;
}`;

export const MESH_VS = `#version 300 es
in vec2 aPos;
in vec4 aQ;
in vec4 aPar;
uniform vec4 uView;
uniform vec2 uViewT;
uniform vec4 uScreen;
out vec4 vQ;
out vec2 vW;
flat out vec4 vPar;
void main() {
  vec2 w = vec2(dot(uView.xy, aPos), dot(uView.zw, aPos)) + uViewT;
  vQ = aQ;
  vW = aPos;
  vPar = aPar;
  gl_Position = vec4((w - uScreen.zw) / uScreen.xy, 0.0, 1.0);
}`;

/** kinds of soft tissue */
export const K = { flat: 0, band: 1, tongue: 2, floor: 3, lip: 4, string: 5 } as const;

export const MESH_FS = `#version 300 es
precision highp float;
precision highp int;
in vec4 vQ;
in vec2 vW;
flat in vec4 vPar;
out vec4 o;
uniform vec2 uTime;
uniform vec4 uTip;   // tongue: swell, heat, hurt flash, length
${PRINT}
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float hash2(vec2 v) { return fract(sin(dot(v, vec2(12.989, 78.233))) * 43758.5453); }
void main() {
  vec2 paper = gl_FragCoord.xy / uPx;
  int kind = int(vPar.x + 0.5);
  int z = int(vPar.y + 0.5);
  float amt = vPar.z / 255.0;
  float aa = 0.8 / uPx;
  vec3 k = vec3(0.0);
  float a = 1.0;
  if (kind == ${K.tongue}) {
    // x: across, y: past the last joint, z: half width, w: distance from the root
    float d = length(vec2(vQ.x, max(vQ.y, 0.0)));
    float in_ = vQ.z - d;
    a = clamp((in_ + 5.0) / aa + 0.5, 0.0, 1.0);
    if (a <= 0.0) discard;
    float wob = 0.45 * sin(vQ.w * 0.13) + 0.35 * sin(vQ.w * 0.31 + 1.0);
    float side = vQ.x / vQ.z;
    float ink = 2.7 + wob + 0.9 * side;
    // the light rim is for finding it when it rests; swung about, light next to dark would flicker
    if (in_ < -2.0) { o = vec4(mix(uPal[${Z.paper * 3}], uInk, amt), 1.0) * a; return; }
    k.r = clamp((ink - 1.6 - in_) / aa + 0.5, 0.0, 1.0);
    float u = side;
    // underside in dots, a wet edge of light on the other side
    k.g = smoothstep(0.02, 1.0, u + 0.18 * sin(vQ.w * 0.05)) * 0.82;
    k.g = max(k.g, 0.5 * smoothstep(60.0, 0.0, vQ.w));
    k.b = smoothstep(-0.36, -0.66, u) * (1.0 - smoothstep(-0.74, -0.98, u)) * (0.62 + 0.38 * sin(vQ.w * 0.09 + 2.0));
    // groove
    float gx = vQ.x - 1.5 * sin(vQ.w * 0.07);
    float gw = 1.05 * smoothstep(uTip.w - 4.0, uTip.w - 46.0, vQ.w) * smoothstep(8.0, 40.0, vQ.w);
    float gr = clamp((gw - abs(gx)) / aa + 0.5, 0.0, 1.0) * step(0.02, gw);
    // papillae: rows of little bumps, never on the groove
    vec2 cell = vec2(vQ.x / 6.6, vQ.w / 7.6);
    cell.x += 0.5 * mod(floor(cell.y), 2.0);
    vec2 id = floor(cell);
    vec2 f = fract(cell) - 0.5 + (vec2(hash2(id), hash2(id + 7.0)) - 0.5) * 0.4;
    float pr = 0.17 + 0.12 * hash2(id + 3.0);
    float pd = length(f * vec2(1.0, 1.15)) - pr;
    float on = step(0.3, hash2(id + 11.0)) * step(abs(side), 0.74) * step(2.6, abs(gx));
    float pap = clamp(-pd * 6.6 / aa + 0.5, 0.0, 1.0) * on;
    float papS = clamp(-(length((f - vec2(0.09, 0.1)) * vec2(1.0, 1.15)) - pr) * 6.6 / aa + 0.5, 0.0, 1.0) * on;
    vec3 c = press(${Z.tongue}, vec3(0.0, k.g, k.b), paper);
    c = mix(c, uPal[${Z.tongue * 3 + 1}], papS);
    c = mix(c, uPal[${Z.tongue * 3 + 2}], pap);
    c = mix(c, uPal[${Z.tongue * 3 + 1}], gr);
    c = mix(c, uInk, k.r);
    o = vec4(c, 1.0) * a;
    return;
  }
  if (kind == ${K.floor}) {
    // x: distance from the rim, y: tooth phase, z: distance from the throat
    float s = vQ.x - 4.5 * abs(sin(3.14159 * vQ.y));
    k.r = clamp((2.6 + 1.1 * sin(vQ.y * 5.0) - s) / aa + 0.5, 0.0, 1.0);
    if (s < 0.0) { k = vec3(0.0); z = ${Z.gum}; k.g = 0.25; }
    else {
      k.b = 0.85 * (1.0 - smoothstep(0.0, 46.0, s));
      // folds that run to the throat
      float e = vQ.z;
      float r = e * 0.052 + 0.25 * sin(vW.x * 0.045 + 1.0);
      float id = floor(r);
      float w = 0.13 * smoothstep(46.0, 80.0, e) * (1.0 - smoothstep(150.0, 260.0, e));
      k.b = max(k.b, 0.95 * clamp((w * smoothstep(20.0, 52.0, s) - abs(fract(r) - 0.5)) * 14.0, 0.0, 1.0) * step(0.25, hash(id)));
      k.g = 0.9 * smoothstep(130.0, 40.0, e);
    }
    o = vec4(press(z, k, paper), 1.0);
    return;
  }
  if (kind == ${K.string}) {
    float d = vQ.z - abs(vQ.x);
    a = clamp((d + 1.6) / aa + 0.5, 0.0, 1.0);
    if (a <= 0.0) discard;
    k.r = clamp(-d / aa + 0.5, 0.0, 1.0);
    k.b = smoothstep(-0.1, -0.6, vQ.x / max(vQ.z, 0.1));
    o = vec4(press(z, k, paper), 1.0) * a;
    return;
  }
  // bands: x distance from the inner edge, y distance from the outer edge, z tooth phase, w arc length
  float in_ = vQ.x, out_ = vQ.y;
  float ph = vQ.z;
  if (kind == ${K.band}) {
    float sc = 6.5 * (1.0 - abs(sin(3.14159 * ph))) ;
    in_ += sc - 2.0;
    k.g = 0.75 * smoothstep(17.0, 0.0, in_) * 0.8 + 0.25 * smoothstep(0.9, 1.0, abs(cos(3.14159 * ph))) + 0.8 * smoothstep(14.0, 0.0, out_);
    k.b = 0.9 * smoothstep(8.0, 0.0, abs(in_ - 13.0)) * smoothstep(0.35, 0.95, abs(sin(3.14159 * ph)));
    // ridges
    float r = abs(fract(ph * 3.0) - 0.5);
    k.g = max(k.g, clamp((0.12 - r) * 9.0, 0.0, 1.0) * smoothstep(15.0, 22.0, in_));
  } else if (kind == ${K.lip}) {
    float w = in_ + out_;
    float v = in_ / w;
    k.g = 0.85 * smoothstep(0.62, 1.0, v) + 0.5 * smoothstep(0.22, 0.0, v);
    k.b = 0.95 * smoothstep(0.2, 0.0, abs(v - 0.36)) * (0.55 + 0.45 * sin(vQ.w * 0.045));
    float id = floor(vQ.w / 9.0);
    float cx = abs(fract(vQ.w / 9.0) - 0.5 + 0.12 * sin(v * 5.0 + id)) * 9.0;
    float len = 0.35 + 0.5 * hash(id);
    float t = (0.75 + 0.5 * hash(id + 4.0)) * smoothstep(len, 0.0, abs(v - 0.55 - 0.2 * (hash(id + 9.0) - 0.5)) * 2.0);
    k.r = clamp((t - cx) / aa + 0.5, 0.0, 1.0) * step(0.02, t);
  } else {
    k.g = amt;
  }
  float line = 2.3 + 0.9 * sin(vQ.w * 0.06) + 0.4 * sin(vQ.w * 0.17);
  a = clamp((min(in_, out_)) / aa + 0.5, 0.0, 1.0);
  if (a <= 0.0) discard;
  k.r = max(k.r, clamp((line - min(in_, out_ - 0.8)) / aa + 0.5, 0.0, 1.0));
  o = vec4(press(z, k, paper), 1.0) * a;
}`;

/** The paper itself goes on last: fibres, specks where the ink did not take, and the ragged edge of the print. */
export const PAPER_FS = `#version 300 es
precision highp float;
in vec2 vP;
out vec4 o;
uniform sampler2D uGrain;
uniform vec4 uEdge;  // css half size, margin, amount
uniform vec3 uPaper;
uniform float uPx;
void main() {
  vec2 c = abs(vP);
  vec4 n = texture(uGrain, gl_FragCoord.xy / 256.0);
  vec4 n2 = texture(uGrain, vP * 0.0065 + 0.3);
  vec2 e = uEdge.xy - c;
  float d = min(e.x, e.y) - uEdge.z - (n2.r - 0.5) * 5.0;
  float edge = clamp(0.5 - d * uPx, 0.0, 1.0);
  float speck = step(0.93, n.g) * step(0.55, n2.g) * uEdge.w;
  float light = max(edge, max(speck * 0.8, (n.r - 0.5) * 0.16 * uEdge.w));
  float dark = max(0.0, 0.5 - n.r) * 0.20 * uEdge.w * (1.0 - edge);
  o = vec4(uPaper * light, max(light, dark));
}`;
export const PAPER_VS = `#version 300 es
in vec2 aPos;
uniform vec4 uEdge;
out vec2 vP;
void main() {
  vP = aPos * uEdge.xy;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;
