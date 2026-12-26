/** Thin WebGL2 layer that counts everything it creates, so leaks cannot hide. */
export interface Counters {
  textures: number;
  buffers: number;
  programs: number;
  framebuffers: number;
}

export interface Program {
  p: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
}

export class Gpu {
  readonly gl: WebGL2RenderingContext;
  readonly n: Counters = { textures: 0, buffers: 0, programs: 0, framebuffers: 0 };
  readonly name: string;
  readonly maxTexture: number;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false,
      powerPreference: 'high-performance', desynchronized: false,
    });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    this.name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    this.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  }

  /** After a lost context the old names are gone; start counting again. */
  forget(): void {
    this.n.textures = this.n.buffers = this.n.programs = this.n.framebuffers = 0;
  }

  program(vs: string, fs: string): Program {
    const { gl } = this;
    const sh = (type: number, src: string): WebGLShader => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) + '\n' + number(src));
      return s;
    };
    const p = gl.createProgram();
    const a = sh(gl.VERTEX_SHADER, vs);
    const b = sh(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a);
    gl.attachShader(p, b);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    gl.deleteShader(a);
    gl.deleteShader(b);
    this.n.programs++;
    const u: Program['u'] = {};
    const count = (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number) || 0;
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(p, i)!.name.replace('[0]', '');
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  buffer(target: number, bytes: number, usage: number, data?: ArrayBufferView): WebGLBuffer {
    const { gl } = this;
    const b = gl.createBuffer();
    this.n.buffers++;
    gl.bindBuffer(target, b);
    if (data) gl.bufferData(target, data, usage);
    else gl.bufferData(target, bytes, usage);
    return b;
  }

  texture(): WebGLTexture {
    this.n.textures++;
    return this.gl.createTexture();
  }
  dropTexture(t: WebGLTexture | null): void {
    if (!t) return;
    this.n.textures--;
    this.gl.deleteTexture(t);
  }
}

const number = (src: string): string => src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n');
