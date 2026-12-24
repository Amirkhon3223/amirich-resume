import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { Program } from '../gl/program';

const TRAIL_STEPS = 150;
const NOSE = [0.34, 0, 0];
const KEEL = [-0.2, -0.1, 0];
const wing = (side: number): number[] => [-0.26, 0.045, 0.23 * side];
const fold = (side: number): number[] => [-0.24, 0.015, 0.035 * side];

const FACETS: readonly number[][][] = [
  [NOSE, wing(-1), fold(-1)],
  [NOSE, fold(-1), KEEL],
  [NOSE, fold(1), KEEL],
  [NOSE, wing(1), fold(1)],
];

const FLIGHT = `
vec3 flight(float time) {
  float turn = time * 0.75;
  vec3 path = vec3(sin(turn) * 1.02, sin(turn * 2.0) * 0.40 + 0.06, cos(turn) * 0.62);
  vec2 pull = clamp(uPointer, vec2(-1.4, -1.2), vec2(1.4, 1.2)) * 0.32 * step(length(uPointer), 30.0);
  return path + vec3(pull, 0.0);
}
`;

const PLANE_VERTEX = `${VERTEX_HEAD}${FLIGHT}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aShare;
out vec3 vNormal;
out vec3 vShare;

void main() {
  vec3 ahead = normalize(flight(uTime + 0.05) - flight(uTime));
  vec3 later = normalize(flight(uTime + 0.30) - flight(uTime + 0.25));
  vec3 side = normalize(cross(ahead, vec3(0.0, 1.0, 0.0)));
  float bank = clamp(dot(later - ahead, side) * 5.0, -0.9, 0.9);
  vec3 up = cross(side, ahead);
  vec3 bankedUp = normalize(up + side * bank);
  vec3 bankedSide = cross(ahead, bankedUp);
  mat3 pose = mat3(ahead, bankedUp, bankedSide);
  vec3 point = pose * aPosition * 1.7 + flight(uTime);
  vNormal = pose * aNormal;
  vShare = aShare;
  gl_Position = project(turned(point, vec2(0.0, 0.34)));
}`;

const PLANE_FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vNormal;
in vec3 vShare;

void main() {
  vec3 normal = normalize(vNormal);
  float key = abs(dot(normal, normalize(vec3(-0.35, 0.85, 0.40))));
  float edge = min(vShare.x, min(vShare.y, vShare.z));
  float line = 1.0 - smoothstep(0.0, fwidth(edge) * 1.6, edge);
  vec3 color = mix(vec3(0.16, 0.30, 0.46), vec3(0.90, 0.97, 1.0), key) + line * 0.25;
  outColor = vec4((color + grain() * 0.03) * uPresence, uPresence);
}`;

const TRAIL_VERTEX = `${VERTEX_HEAD}${FLIGHT}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in float aStep;
out float vAcross;
out float vAge;

vec4 at(float back) {
  return project(turned(flight(uTime - 0.18 - back * 4.6), vec2(0.0, 0.34)));
}

void main() {
  float step = 1.0 / ${TRAIL_STEPS.toFixed(1)};
  vAge = aStep + (aCorner.x * 0.5 + 0.5) * step;
  vec4 here = at(vAge);
  vec4 next = at(vAge + step);
  vec2 direction = normalize((next.xy / next.w - here.xy / here.w) * uViewport + 0.0001);
  float width = uScale * mix(0.030, 0.085, vAge);
  here.xy += vec2(-direction.y, direction.x) * aCorner.y * width / uViewport * here.w;
  vAcross = aCorner.y;
  gl_Position = here;
}`;

const TRAIL_FRAGMENT = `${FRAGMENT_HEAD}
in float vAcross;
in float vAge;

void main() {
  float wire = exp(-vAcross * vAcross * 26.0) + exp(-vAcross * vAcross * 3.5) * 0.28;
  float fade = pow(1.0 - vAge, 1.5) * smoothstep(0.0, 1.0, uAge * 1.2 - vAge * 1.6);
  vec3 color = mix(vec3(0.36, 0.76, 1.0), vec3(0.38, 0.94, 0.73), vAge);
  outColor = vec4(color * wire * fade * uPresence * (1.0 + uLight * 0.6), 0.0);
}`;

const normalOf = ([a, b, c]: readonly number[][]): number[] => {
  const [u, v] = [b, c].map((point) => point.map((value, axis) => value - a[axis]));
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};

export class PlaneAct implements SceneActInterface {
  private readonly planeProgram: Program;
  private readonly trailProgram: Program;
  private readonly plane: Mesh;
  private readonly trail: Mesh;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.planeProgram = new Program(gl, PLANE_VERTEX, PLANE_FRAGMENT);
    this.trailProgram = new Program(gl, TRAIL_VERTEX, TRAIL_FRAGMENT);
    this.plane = new Mesh(gl, gl.TRIANGLES, [
      { size: 3, data: new Float32Array(FACETS.flat(2)) },
      { size: 3, data: new Float32Array(FACETS.flatMap((facet) => facet.flatMap(() => normalOf(facet)))) },
      { size: 3, data: new Float32Array(FACETS.flatMap(() => [1, 0, 0, 0, 1, 0, 0, 0, 1])) },
    ]);
    this.trail = new Mesh(gl, gl.TRIANGLE_STRIP, [
      Mesh.corners,
      { size: 1, isPerInstance: true, data: Float32Array.from({ length: TRAIL_STEPS }, (_, step) => step / TRAIL_STEPS) },
    ]);
  }

  public draw({ uniforms }: SceneFrameInterface): void {
    const { gl } = this;
    this.trailProgram.use(uniforms);
    this.trail.draw();

    gl.enable(gl.DEPTH_TEST);
    this.planeProgram.use(uniforms);
    this.plane.draw();
    gl.disable(gl.DEPTH_TEST);
  }
}
