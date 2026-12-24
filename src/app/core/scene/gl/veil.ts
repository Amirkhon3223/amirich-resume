import type { SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from './glsl';
import { Mesh } from './mesh';
import { Program } from './program';

const VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec2 aCorner;

void main() {
  gl_Position = vec4(aCorner, 0.0, 1.0);
}`;

const FRAGMENT = `${FRAGMENT_HEAD}
uniform float uPower;

void main() {
  float x = gl_FragCoord.x / uPixelRatio;
  float isBesideText = step(uViewport.x * 0.6, uCenter.x);
  float cover = 1.0 - smoothstep(uCenter.x - uScale * 1.42, uCenter.x - uScale * 0.86, x);
  float alpha = cover * isBesideText * uPower * uPresence * 0.965;
  outColor = vec4(vec3(0.047, 0.055, 0.067) * alpha, alpha);
}`;

export class Veil {
  private readonly program: Program;
  private readonly mesh: Mesh;

  constructor(gl: WebGL2RenderingContext) {
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.mesh = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
  }

  public draw({ uniforms }: SceneFrameInterface, uPower: number): void {
    this.program.use({ ...uniforms, uPower });
    this.mesh.draw();
  }
}
