import type { ColorType, PointType } from '../../../interfaces/scene/scene.type';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../../gl/glsl';
import { Mesh } from '../../gl/mesh';
import { Program } from '../../gl/program';
import { CITY_VIEW } from './city-view.shader';
import type { UniformsType } from './model-painter';

export interface HaloInterface {
  readonly at: PointType;
  readonly radius: number;
  readonly color: ColorType;
}

const VERTEX = `${VERTEX_HEAD}${CITY_VIEW}
layout(location = 0) in vec2 aCorner;
uniform vec3 uAt;
uniform float uRadius;
out vec2 vCorner;

void main() {
  vCorner = aCorner;
  gl_Position = facing(uAt, aCorner * uRadius);
}`;

const FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vCorner;
uniform vec3 uColor;

void main() {
  float reach = length(vCorner);
  float power = (exp(-reach * 9.0) * 0.9 + exp(-reach * 3.6) * 0.30) * smoothstep(1.0, 0.45, reach);
  outColor = vec4(uColor * power * uPresence, 0.0);
}`;

export class Halos {
  private readonly program: Program;
  private readonly mesh: Mesh;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.mesh = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
  }

  public draw(halos: readonly HaloInterface[], city: UniformsType): void {
    this.gl.depthMask(false);
    halos.forEach(({ at, radius, color }) => {
      this.program.use({ ...city, uAt: [at[0], at[1], at[2] ?? 0], uRadius: radius, uColor: color });
      this.mesh.draw();
    });
    this.gl.depthMask(true);
  }
}
