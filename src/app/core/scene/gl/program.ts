import type { UniformType } from '../../interfaces/scene/scene.type';

export class Program {
  private readonly program: WebGLProgram;
  private readonly locations = new Map<string, WebGLUniformLocation | null>();

  constructor(
    private readonly gl: WebGL2RenderingContext,
    vertexSource: string,
    fragmentSource: string,
  ) {
    this.program = gl.createProgram()!;
    this.attach(gl.VERTEX_SHADER, vertexSource);
    this.attach(gl.FRAGMENT_SHADER, fragmentSource);
    gl.linkProgram(this.program);

    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(this.program) || 'Shader program failed to link');
    }
  }

  public use(uniforms: Readonly<Record<string, UniformType>>): void {
    this.gl.useProgram(this.program);
    Object.entries(uniforms).forEach(([name, value]) => this.set(name, value));
  }

  private set(name: string, value: UniformType): void {
    const { gl } = this;
    const location = this.locate(name);

    if (typeof value === 'number') {
      gl.uniform1f(location, value);
    } else if (value.length === 2) {
      gl.uniform2fv(location, [...value]);
    } else if (value.length === 3) {
      gl.uniform3fv(location, [...value]);
    } else {
      gl.uniform4fv(location, [...value]);
    }
  }

  private locate(name: string): WebGLUniformLocation | null {
    if (!this.locations.has(name)) {
      this.locations.set(name, this.gl.getUniformLocation(this.program, name));
    }

    return this.locations.get(name) ?? null;
  }

  private attach(type: number, source: string): void {
    const { gl } = this;
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || 'Shader failed to compile');
    }

    gl.attachShader(this.program, shader);
  }
}
