import type { SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import type { Mesh } from '../gl/mesh';
import { paintCanvas } from '../gl/paint';
import { Program } from '../gl/program';
import { createSolid, slab } from '../gl/solid';
import { Texture } from '../gl/texture';

const PIXELS = 768;
const RADIUS_SHARE = 0.225;
const DEPTH = 0.07;

const VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
uniform float uSize;
uniform float uKick;
out vec3 vLocal;
out vec3 vLocalNormal;
out vec3 vNormal;

void main() {
  vec2 turn = uTurn * vec2(1.1, 1.6) + vec2(sin(uTime * 0.7) * 0.16 - 0.12, cos(uTime * 0.6) * 0.07 + uKick * 0.14);
  float arrival = 1.0 - exp(-uAge * 4.5);
  vec3 point = turned(aPosition * mix(0.4, 1.0 - uKick * 0.05, arrival), turn + vec2((1.0 - arrival) * 1.6, 0.0));
  point.y += sin(uTime * 1.1) * 0.02;
  vLocal = aPosition;
  vLocalNormal = aNormal;
  vNormal = turned(aNormal, turn);
  gl_Position = project(point);
}`;

const FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vLocal;
in vec3 vLocalNormal;
in vec3 vNormal;
uniform sampler2D uFace;
uniform float uSize;

void main() {
  vec3 normal = normalize(vNormal);
  float isFace = step(0.9, vLocalNormal.z);
  vec2 place = vec2(vLocal.x, -vLocal.y) / uSize + 0.5;
  vec3 paint = texture(uFace, isFace > 0.5 ? place : mix(vec2(0.5), place, 0.96)).rgb;
  float key = max(dot(normal, normalize(vec3(-0.45, 0.65, 0.62))), 0.0);
  float edge = pow(max(dot(normal, normalize(vec3(-0.6, 0.78, 0.1))), 0.0), 3.0);
  float gloss = bell((vLocal.x * 0.8 + vLocal.y - normal.x * 2.2 - 0.32) * 4.2) * isFace;
  vec3 color = paint * (0.34 + key * 0.86) + edge * 0.55 * (1.0 - isFace) + gloss * 0.11;
  outColor = vec4((color * (1.0 + uLight * 0.15) + grain() * 0.01) * uPresence, uPresence);
}`;

export class IconTile {
  private readonly program: Program;
  private readonly mesh: Mesh;
  private readonly face: Texture;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly size: number,
    paint: (context: CanvasRenderingContext2D, pixels: number) => void,
  ) {
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.mesh = createSolid(gl, [{ shape: slab(size, size, size * RADIUS_SHARE, DEPTH), color: [1, 1, 1] }]);
    this.face = new Texture(gl, paintCanvas(PIXELS, PIXELS, (context) => paint(context, PIXELS)));
  }

  public draw({ uniforms }: SceneFrameInterface, uKick = 0): void {
    const { gl } = this;
    this.face.bind();
    gl.enable(gl.DEPTH_TEST);
    this.program.use({ ...uniforms, uKick, uSize: this.size });
    this.mesh.draw();
    gl.disable(gl.DEPTH_TEST);
  }
}
