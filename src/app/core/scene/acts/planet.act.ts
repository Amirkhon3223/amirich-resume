import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import type { ColorType, PointType } from '../../interfaces/scene/scene.type';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { LightLines } from '../gl/light-lines';
import { Mesh } from '../gl/mesh';
import { Program } from '../gl/program';

const ORBIT_STEPS = 160;
const ORBIT_COLOR: ColorType = [0.1, 0.16, 0.18];
const PROBE_COLOR: ColorType = [0.75, 1, 0.92];

const VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec2 aCorner;
out vec2 vPoint;

void main() {
  vPoint = aCorner * 1.5;
  gl_Position = project(vec3(vPoint, 0.0));
}`;

const FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vPoint;
const float RADIUS = 0.92;

vec3 surface(vec3 normal, vec3 sun) {
  float spin = uTime * 0.07 + uTurn.x * 1.6;
  vec3 ground = vec3(normal.x * cos(spin) + normal.z * sin(spin), normal.y, normal.z * cos(spin) - normal.x * sin(spin));
  float height = clouds(ground * 2.1 + 3.0) + 0.35 * (noise(ground * 9.0) - 0.5) * 0.35;
  float land = smoothstep(0.505, 0.53, height);
  float day = smoothstep(-0.12, 0.45, dot(normal, sun));

  vec3 sea = mix(vec3(0.01, 0.10, 0.16), vec3(0.03, 0.42, 0.46), smoothstep(0.36, 0.52, height));
  vec3 soil = mix(vec3(0.10, 0.36, 0.22), vec3(0.62, 0.52, 0.34), smoothstep(0.55, 0.68, height));
  float ice = smoothstep(0.74, 0.86, abs(ground.y) + (height - 0.5) * 0.7);
  vec3 color = mix(mix(sea, soil, land), vec3(0.86, 0.94, 0.98), ice);

  vec3 middle = normalize(sun + vec3(0.0, 0.0, 1.0));
  color += vec3(1.0, 0.95, 0.85) * pow(max(dot(normal, middle), 0.0), 60.0) * (1.0 - land) * 0.55;

  float sky = smoothstep(0.52, 0.74, clouds(ground * vec3(2.4, 3.6, 2.4) + vec3(uTime * 0.02, 9.0, 0.0)));
  color = mix(color, vec3(0.95), sky * 0.8) * day;

  float lamps = step(0.80, noise(ground * 34.0)) * smoothstep(0.50, 0.62, noise(ground * 5.0 + 4.0)) * land;
  return color + vec3(1.0, 0.72, 0.36) * lamps * (1.0 - day) * (1.0 - sky) * 0.9;
}

void main() {
  float grow = 1.0 - 0.12 * exp(-uAge * 3.0);
  vec2 point = vPoint / (RADIUS * grow);
  float distance = length(point);
  float edge = fwidth(distance);
  vec3 sun = normalize(vec3(-0.62 + uTurn.x * 0.5, 0.52 - uTurn.y, 0.62));
  float disc = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, distance);
  vec3 normal = vec3(point, sqrt(max(1.0 - distance * distance, 0.0)));

  vec3 air = vec3(0.30, 0.86, 0.80);
  float sunSide = smoothstep(-0.55, 0.9, dot(normalize(vec3(point, 0.15)), sun));
  vec3 color = vec3(0.0);

  if (disc > 0.0) {
    float rim = pow(1.0 - normal.z, 2.6);
    color = (surface(normal, sun) + air * rim * sunSide * 1.1) * disc;
  }

  float halo = exp(-max(distance - 1.0, 0.0) * 9.0) * (1.0 - disc) * sunSide * 0.75;
  halo *= 1.0 - smoothstep(1.25, 1.55, distance);
  color += air * halo;
  color *= 1.0 + uLight * 0.35;
  outColor = vec4((color + grain() * 0.03 * disc) * uPresence, disc * uPresence);
}`;

const orbit = (isFront: boolean): readonly PointType[] =>
  Array.from({ length: ORBIT_STEPS + 1 }, (_, step) => {
    const angle = (step / ORBIT_STEPS + (isFront ? 0 : 1)) * Math.PI;
    const [x, z] = [Math.cos(angle) * 1.3, Math.sin(angle) * 1.3];
    return [x, x * 0.34 - z * 0.24, z];
  });

export class PlanetAct implements SceneActInterface {
  private readonly program: Program;
  private readonly mesh: Mesh;
  private readonly farOrbit: LightLines;
  private readonly nearOrbit: LightLines;

  constructor(gl: WebGL2RenderingContext) {
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.mesh = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
    this.farOrbit = new LightLines(gl, [orbit(false)]);
    this.nearOrbit = new LightLines(gl, [orbit(true)]);
  }

  public draw(frame: SceneFrameInterface): void {
    this.farOrbit.draw(frame, 5, ORBIT_COLOR, PROBE_COLOR);
    this.program.use(frame.uniforms);
    this.mesh.draw();
    this.nearOrbit.draw(frame, 5, ORBIT_COLOR, PROBE_COLOR);
  }
}
