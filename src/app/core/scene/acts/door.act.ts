import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { Program } from '../gl/program';

const DOOR = `
const vec2 DOOR = vec2(0.46, 0.98);
const float FLOOR_LEVEL = -1.0;

float openness() {
  return 1.0 - exp(-uAge * 1.5) * (1.0 + uAge * 1.5);
}
`;

const ROOM_VIEW = `
vec4 roomView(vec3 point) {
  return project(turned(point, vec2(0.28, 0.10) + uTurn * vec2(0.8, 1.0)));
}
`;

const OPENING_VERTEX = `${VERTEX_HEAD}${DOOR}${ROOM_VIEW}
layout(location = 0) in vec2 aCorner;
out vec2 vPoint;

void main() {
  vPoint = aCorner * (DOOR + 0.5);
  gl_Position = roomView(vec3(vPoint + vec2(0.0, FLOOR_LEVEL + DOOR.y), 0.0));
}`;

const OPENING_FRAGMENT = `${FRAGMENT_HEAD}${DOOR}
in vec2 vPoint;

vec3 morning(vec2 point) {
  float horizon = -0.30;
  vec2 view = point + vec2(uTurn.x * 0.55, -uTurn.y * 0.4);
  float height = view.y - horizon;
  vec2 sun = view - vec2(0.10, horizon + 0.17);
  vec3 sky = mix(vec3(1.0, 0.64, 0.44), vec3(0.46, 0.70, 0.92), smoothstep(0.0, 0.62, height));
  sky = mix(sky, vec3(0.16, 0.36, 0.70), smoothstep(0.5, 1.4, height));
  float veil = clouds(vec3(view.x * 2.2 + uTime * 0.03, view.y * 6.0, uTime * 0.02));
  sky = mix(sky, vec3(1.0, 0.90, 0.84), smoothstep(0.48, 0.72, veil) * 0.75);
  sky += vec3(1.0, 0.82, 0.55) * (exp(-dot(sun, sun) * 26.0) * 0.6 + 1.0 - smoothstep(0.075, 0.085, length(sun)));

  float depth = max(-height, 0.0);
  float waves = clouds(vec3(view.x * 20.0 / (0.10 + depth * 1.6), 9.0 / (0.06 + depth), uTime * 0.7));
  vec3 sea = mix(vec3(0.95, 0.62, 0.48), vec3(0.05, 0.24, 0.36), smoothstep(0.0, 0.34, depth));
  sea *= 0.75 + 0.5 * waves;
  sea += vec3(1.0, 0.80, 0.55) * smoothstep(0.50, 0.72, waves) * bell(sun.x / (0.07 + depth * 0.5)) * 0.95;
  return mix(sea, sky, smoothstep(-0.003, 0.003, height));
}

void main() {
  vec2 outside = abs(vPoint) - DOOR;
  float border = length(max(outside, 0.0)) + min(max(outside.x, outside.y), 0.0);
  float soft = fwidth(border);
  float inside = 1.0 - smoothstep(-soft, soft, border);
  float open = openness();
  float jamb = (1.0 - smoothstep(0.035, 0.035 + soft, border)) * (1.0 - inside);
  vec3 glow = vec3(1.0, 0.74, 0.56) * exp(-max(border, 0.0) * 7.0) * (1.0 - inside) * 0.30 * open;
  glow *= 1.0 - smoothstep(0.2, 0.5, border);
  vec3 color = morning(vPoint) * (1.0 + uLight * 0.25) * inside + vec3(0.42, 0.34, 0.31) * jamb * (0.3 + open) + glow;
  outColor = vec4(color * uPresence, max(inside, jamb) * uPresence);
}`;

const LEAF_VERTEX = `${VERTEX_HEAD}${DOOR}${ROOM_VIEW}
layout(location = 0) in vec2 aCorner;
out vec2 vPoint;
out float vAngle;

void main() {
  vAngle = openness() * 1.95 + sin(uTime * 0.6) * 0.03;
  vPoint = aCorner;
  float reach = (aCorner.x + 1.0) * DOOR.x;
  vec3 point = vec3(-DOOR.x + cos(vAngle) * reach, aCorner.y * DOOR.y + FLOOR_LEVEL + DOOR.y, sin(vAngle) * reach);
  gl_Position = roomView(point);
}`;

const LEAF_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vPoint;
in float vAngle;

float panel(vec2 center, vec2 size) {
  vec2 outside = abs(vPoint - center) - size;
  float border = max(outside.x, outside.y);
  return 1.0 - smoothstep(0.0, 0.018 + fwidth(border), abs(border));
}

void main() {
  float grazing = smoothstep(1.2, 1.9, vAngle);
  float bevel = panel(vec2(0.0, 0.47), vec2(0.62, 0.36)) + panel(vec2(0.0, -0.46), vec2(0.62, 0.38));
  float knob = 1.0 - smoothstep(0.045, 0.06, length((vPoint - vec2(0.82, -0.04)) * vec2(0.47, 1.0)));
  vec3 color = mix(vec3(0.075, 0.085, 0.10), vec3(0.30, 0.22, 0.19), grazing * (0.55 - 0.45 * vPoint.x));
  color += bevel * vec3(0.10, 0.09, 0.09) + knob * vec3(0.9, 0.72, 0.48);
  outColor = vec4((color + grain() * 0.02) * uPresence, uPresence);
}`;

const FLOOR_VERTEX = `${VERTEX_HEAD}${DOOR}${ROOM_VIEW}
layout(location = 0) in vec2 aCorner;
out vec2 vPoint;

void main() {
  vPoint = vec2(aCorner.x * 1.7, (aCorner.y + 1.0) * 1.1);
  gl_Position = roomView(vec3(vPoint.x, FLOOR_LEVEL, vPoint.y));
}`;

const FLOOR_FRAGMENT = `${FRAGMENT_HEAD}${DOOR}
in vec2 vPoint;

void main() {
  float spread = DOOR.x + vPoint.y * 0.34;
  float softness = 0.02 + vPoint.y * 0.16;
  float beam = 1.0 - smoothstep(spread - softness, spread + softness, abs(vPoint.x + vPoint.y * 0.12));
  float fade = exp(-vPoint.y * 1.25) * (1.0 - smoothstep(1.2, 2.2, vPoint.y));
  vec3 color = vec3(1.0, 0.70, 0.50) * beam * fade * openness() * 0.75;
  outColor = vec4(color * uPresence * (1.0 + uLight * 0.4), 0.0);
}`;

export class DoorAct implements SceneActInterface {
  private readonly programs: readonly Program[];
  private readonly mesh: Mesh;

  constructor(gl: WebGL2RenderingContext) {
    this.programs = [
      new Program(gl, FLOOR_VERTEX, FLOOR_FRAGMENT),
      new Program(gl, OPENING_VERTEX, OPENING_FRAGMENT),
      new Program(gl, LEAF_VERTEX, LEAF_FRAGMENT),
    ];
    this.mesh = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
  }

  public draw({ uniforms }: SceneFrameInterface): void {
    this.programs.forEach((program) => {
      program.use(uniforms);
      this.mesh.draw();
    });
  }
}
