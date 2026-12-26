// STUB: plain shapes, to prove the loop. Replaced by the WebGL2 renderer.
import type { Camera, Quality, Renderer, RenderStats, View } from '../contracts.ts';
import type { Sim } from '../sim/sim.ts';
export function createRenderer(): Renderer {
  let c: HTMLCanvasElement; let g: CanvasRenderingContext2D; let q: Quality = { scale: 1, fx: 3 };
  const st: RenderStats = { gpu: '2d stub', drawCalls: 0, passes: 0, textures: 0, buffers: 0, programs: 0, framebuffers: 0, particles: 0, particlesMax: 0, popups: 0, contextLost: false };
  return {
    async init(canvas) { c = canvas; g = canvas.getContext('2d')!; },
    resize(cam: Camera, quality: Quality) { q = quality; c.width = cam.w * q.scale; c.height = cam.h * q.scale; },
    reset() {}, event() {}, dispose() {}, stats: () => st,
    frame(s: Sim, cam: Camera, v: View) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#26153f'; g.fillRect(0, 0, c.width, c.height);
      g.setTransform(cam.s * q.scale, 0, 0, cam.s * q.scale, cam.cx * q.scale, cam.cy * q.scale);
      g.fillStyle = '#000'; g.beginPath(); g.arc(0, 172, 36, 0, 7); g.fill();
      for (const t of s.teeth) {
        if (!t.alive) continue;
        for (const up of [0, 1]) {
          const off = up ? (t.closed > 0 ? 0 : 26 + t.raise * 14) : 0;
          g.save(); g.translate(t.x + t.nx * off, t.y + t.ny * off); g.rotate(Math.atan2(t.ny, t.nx));
          g.fillStyle = up ? '#cfc6a8' : '#fff6df'; g.fillRect(-19, -t.w + 1, 38, t.w * 2 - 2); g.restore();
        }
      }
      const a = v.alpha;
      for (let i = 0; i < s.foodHi; i++) { const f = s.foods[i]; if (!f.alive) continue;
        g.fillStyle = f.def.cls === 'hazard' ? '#fff' : f.def.cls === 'loud' || f.def.cls === 'drop' ? '#7dff5a' : '#ffc21f';
        g.beginPath(); g.arc(f.px + (f.x - f.px) * a, f.py + (f.y - f.py) * a, f.def.r, 0, 7); g.fill();
        g.fillStyle = '#000'; g.font = '8px sans-serif'; g.textAlign = 'center'; g.fillText(f.def.cls === 'crumb' ? '' : f.flavour || f.def.id, f.x, f.y + 3); }
      for (const p of s.props) if (p.alive) { g.fillStyle = '#ffc21f'; g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); g.fillStyle = '#fff'; g.fillText(p.s || p.kind, p.x, p.y + p.r + 9); }
      const T = s.tongue; const x = T.px + (T.x - T.px) * a, y = T.py + (T.y - T.py) * a;
      g.strokeStyle = '#ff3f7d'; g.lineWidth = 30; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 212); g.quadraticCurveTo(0, (y + 212) / 2, x, y); g.stroke();
      g.fillStyle = T.inv > 0 ? '#fff' : '#ff3f7d'; g.beginPath(); g.arc(x, y, 17 + T.swell * 3, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText(`${s.score}  x${s.mult}  c${s.course} ${s.phase} swell ${T.swell} throat ${s.lumps.length}  ${s.active.map((f) => f.id + f.left).join(' ')}`, 0, -320);
    },
  };
}
