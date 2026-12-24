import type { SceneActInterface, SceneFrameInterface } from '../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from './gl/glsl';
import { Mesh } from './gl/mesh';
import { Program } from './gl/program';
import { randomValues } from './random-values';

const STAR_COUNT = 420;

const VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec4 aStar;
out float vPower;

void main() {
  vec2 place = fract(aStar.xy + uTurn * vec2(0.05, -0.05) * aStar.z);
  vec2 pixel = place * uViewport;
  float wake = 1.0 - smoothstep(0.0, uScale * 0.7, distance(pixel, uCenter + vec2(uPointer.x, -uPointer.y) * uScale));
  float size = aStar.w * aStar.w * aStar.w;
  vPower = (0.18 + 0.75 * size) * (0.8 + 0.2 * sin(uTime * 1.7 + aStar.x * 60.0)) * (1.0 + wake * 1.6);
  gl_Position = vec4(place.x * 2.0 - 1.0, 1.0 - place.y * 2.0, 0.0, 1.0);
  gl_PointSize = (1.3 + size * 2.2 + wake) * uPixelRatio;
}`;

const FRAGMENT = `${FRAGMENT_HEAD}
in float vPower;

void main() {
  float dot = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
  outColor = vec4(vec3(0.90, 0.93, 0.96) * dot * vPower * uPresence, 0.0);
}`;

export class Starfield implements SceneActInterface {
  private readonly program: Program;
  private readonly mesh: Mesh;

  constructor(gl: WebGL2RenderingContext) {
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.mesh = new Mesh(gl, gl.POINTS, [{ size: 4, data: randomValues(STAR_COUNT * 4) }]);
  }

  public draw({ uniforms }: SceneFrameInterface): void {
    this.program.use(uniforms);
    this.mesh.draw();
  }
}
