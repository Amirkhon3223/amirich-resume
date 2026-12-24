import type { SceneLayoutInterface, ScenePointerInterface } from '../interfaces/scene/scene.interfaces';
import type { SceneShapeType } from '../interfaces/scene/scene.type';
import { RibbonMesh } from './ribbon-mesh';
import { PORTRAIT_FRAGMENT, PORTRAIT_VERTEX, RIBBON_FRAGMENT, RIBBON_VERTEX } from './scene-shaders';
import { RIBBON_COUNT, RIBBON_POINTS, SceneShapes } from './scene-shapes';

const POINT_COUNT = RIBBON_COUNT * RIBBON_POINTS;
const PORTRAIT_UNITS = 2.3;
const PUSH_RADIUS = 0.75;
const PUSH_FORCE = 0.3;
const YAW_REACH = 0.84;
const PITCH_REACH = 0.2;

const approach = (from: number, to: number, speed: number, seconds: number): number =>
  from + (to - from) * (1 - Math.exp(-speed * seconds));

export class SceneRenderer {
  private readonly mesh = new RibbonMesh();
  private readonly points = SceneShapes.portrait.slice();
  private readonly speeds = new Float32Array(POINT_COUNT * 3);
  private readonly ribbonProgram: WebGLProgram;
  private readonly portraitProgram: WebGLProgram;
  private readonly ribbonArray: WebGLVertexArrayObject | null;
  private readonly portraitArray: WebGLVertexArrayObject | null;
  private readonly vertexBuffer: WebGLBuffer | null;
  private readonly uniforms = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();

  private layout?: SceneLayoutInterface;
  private shape: SceneShapeType = 'portrait';
  private pointer: ScenePointerInterface = { x: -9999, y: -9999 };
  private lightPosition = { x: 0, y: 0 };
  private isLit = false;
  private light = 0;
  private portraitOpacity = 1;
  private turn = { yaw: 0, pitch: 0 };
  private time = 0;

  public static create(canvas: HTMLCanvasElement, portrait: HTMLImageElement): SceneRenderer | null {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
    return gl && new SceneRenderer(gl, portrait);
  }

  private constructor(
    private readonly gl: WebGL2RenderingContext,
    portrait: HTMLImageElement,
  ) {
    this.ribbonProgram = this.createProgram(RIBBON_VERTEX, RIBBON_FRAGMENT);
    this.portraitProgram = this.createProgram(PORTRAIT_VERTEX, PORTRAIT_FRAGMENT);

    this.ribbonArray = gl.createVertexArray();
    gl.bindVertexArray(this.ribbonArray);
    this.vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.mesh.vertices.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.mesh.indices, gl.STATIC_DRAW);

    this.portraitArray = gl.createVertexArray();
    gl.bindVertexArray(this.portraitArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, portrait);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  public setLayout(layout: SceneLayoutInterface): void {
    const { canvas } = this.gl;
    this.layout = layout;
    canvas.width = Math.round(layout.width * layout.pixelRatio);
    canvas.height = Math.round(layout.height * layout.pixelRatio);
  }

  public setShape(shape: SceneShapeType): void {
    this.shape = shape;
  }

  public setPointer(pointer: ScenePointerInterface): void {
    this.pointer = pointer;
  }

  public setLit(isLit: boolean): void {
    this.isLit = isLit;
  }

  public settle(): void {
    this.points.set(SceneShapes[this.shape]);
    this.speeds.fill(0);
    this.portraitOpacity = this.shape === 'portrait' ? 1 : 0;
    this.light = this.isLit ? 1 : 0;
    this.lightPosition = { ...this.pointer };
    this.draw();
  }

  public advance(seconds: number): void {
    this.time += seconds;
    this.light = approach(this.light, this.isLit ? 1 : 0, 3.5, seconds);
    this.portraitOpacity = approach(this.portraitOpacity, this.shape === 'portrait' ? 1 : 0, 6, seconds);
    this.lightPosition = {
      x: approach(this.lightPosition.x, this.pointer.x, 9, seconds),
      y: approach(this.lightPosition.y, this.pointer.y, 9, seconds),
    };
    this.turnToPointer(seconds);
    this.movePoints(seconds);
    this.draw();
  }

  public dispose(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private get scale(): number {
    return (this.layout?.portrait.height ?? 1) / PORTRAIT_UNITS;
  }

  private get center(): ScenePointerInterface {
    const { x = 0, y = 0, width = 0, height = 0 } = this.layout?.portrait ?? {};
    return { x: x + width / 2, y: y + height * 0.52 };
  }

  private turnToPointer(seconds: number): void {
    const { width = 1, height = 1 } = this.layout ?? {};
    const isPointing = this.pointer.x > -width;
    const yaw = isPointing ? ((this.pointer.x - this.center.x) / width) * YAW_REACH : 0;
    const pitch = isPointing ? ((this.pointer.y - this.center.y) / height) * PITCH_REACH : 0;

    this.turn = {
      yaw: approach(this.turn.yaw, yaw + Math.sin(this.time * 0.5) * 0.12, 4, seconds),
      pitch: approach(this.turn.pitch, pitch, 4, seconds),
    };
  }

  private movePoints(seconds: number): void {
    const target = SceneShapes[this.shape];
    const pointerX = (this.pointer.x - this.center.x) / this.scale;
    const pointerY = (this.center.y - this.pointer.y) / this.scale;

    const [yawSin, yawCos] = [Math.sin(this.turn.yaw), Math.cos(this.turn.yaw)];
    const [pitchSin, pitchCos] = [Math.sin(this.turn.pitch), Math.cos(this.turn.pitch)];

    for (let index = 0; index < POINT_COUNT; index++) {
      const at = index * 3;
      const turnedX = target[at] * yawCos + target[at + 2] * yawSin;
      const depth = target[at + 2] * yawCos - target[at] * yawSin;
      const turnedY = target[at + 1] * pitchCos - depth * pitchSin;
      const turnedZ = depth * pitchCos + target[at + 1] * pitchSin;
      const phase = index * 0.045;
      const [x, y] = [this.points[at], this.points[at + 1]];
      const away = Math.hypot(x - pointerX, y - pointerY) || 1;
      const push = Math.max(0, 1 - away / PUSH_RADIUS) ** 2 * PUSH_FORCE;

      const goal = [
        turnedX + Math.sin(this.time * 0.9 + phase) * 0.035 + ((x - pointerX) / away) * push,
        turnedY + Math.sin(this.time * 0.7 + phase * 1.3) * 0.045 + ((y - pointerY) / away) * push,
        turnedZ + Math.sin(this.time * 0.6 + phase) * 0.04,
      ];
      const stiffness = 30 + 30 * Math.sin(((index % RIBBON_POINTS) / (RIBBON_POINTS - 1)) * Math.PI);
      const damping = 1.5 * Math.sqrt(stiffness);

      for (let axis = 0; axis < 3; axis++) {
        const pull = (goal[axis] - this.points[at + axis]) * stiffness - this.speeds[at + axis] * damping;
        this.speeds[at + axis] += pull * seconds;
        this.points[at + axis] += this.speeds[at + axis] * seconds;
      }
    }
  }

  private draw(): void {
    if (!this.layout) {
      return;
    }

    const { gl, layout } = this;
    this.mesh.update(this.points);

    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    this.useProgram(this.ribbonProgram);
    gl.uniform2f(this.uniform(this.ribbonProgram, 'uCenter'), this.center.x, this.center.y);
    gl.uniform1f(this.uniform(this.ribbonProgram, 'uScale'), this.scale);
    gl.bindVertexArray(this.ribbonArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.mesh.vertices);
    gl.drawElements(gl.TRIANGLES, this.mesh.indices.length, gl.UNSIGNED_SHORT, 0);

    if (this.portraitOpacity > 0.01) {
      const { x, y, width, height } = layout.portrait;
      this.useProgram(this.portraitProgram);
      gl.uniform4f(this.uniform(this.portraitProgram, 'uRect'), x, y, width, height);
      gl.uniform1f(this.uniform(this.portraitProgram, 'uOpacity'), this.portraitOpacity);
      gl.enable(gl.BLEND);
      gl.bindVertexArray(this.portraitArray);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
    }
  }

  private useProgram(program: WebGLProgram): void {
    const { gl, layout } = this;

    if (!layout) {
      return;
    }

    gl.useProgram(program);
    gl.uniform2f(this.uniform(program, 'uViewport'), layout.width, layout.height);
    gl.uniform2f(this.uniform(program, 'uPointer'), this.lightPosition.x, this.lightPosition.y);
    gl.uniform1f(this.uniform(program, 'uReach'), this.scale * 1.1);
    gl.uniform1f(this.uniform(program, 'uLight'), this.light);
    gl.uniform1f(this.uniform(program, 'uTime'), this.time);
    gl.uniform1f(this.uniform(program, 'uPixelRatio'), layout.pixelRatio);
    gl.uniform1f(this.uniform(program, 'uHeight'), gl.canvas.height);
  }

  private uniform(program: WebGLProgram, name: string): WebGLUniformLocation | null {
    const locations = this.uniforms.get(program) ?? new Map<string, WebGLUniformLocation | null>();
    this.uniforms.set(program, locations);

    if (!locations.has(name)) {
      locations.set(name, this.gl.getUniformLocation(program, name));
    }

    return locations.get(name) ?? null;
  }

  private createProgram(vertexSource: string, fragmentSource: string): WebGLProgram {
    const { gl } = this;
    const program = gl.createProgram()!;

    [
      [gl.VERTEX_SHADER, vertexSource] as const,
      [gl.FRAGMENT_SHADER, fragmentSource] as const,
    ].forEach(([type, source]) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'Shader program failed to link');
    }

    return program;
  }
}
