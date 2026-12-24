import type { PointType, UniformType } from '../../../interfaces/scene/scene.type';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../../gl/glsl';
import { Mesh } from '../../gl/mesh';
import { Program } from '../../gl/program';
import { CITY_VIEW } from './city-view.shader';
import { TRUCK, WITH_DECAL } from './models';

export type UniformsType = Readonly<Record<string, UniformType>>;

export type MotionType = 'none' | 'horse' | 'walk' | 'wheel';

export interface PoseInterface {
  readonly at: PointType;
  readonly yaw?: number;
  readonly size: number;
  readonly motion?: MotionType;
  readonly phase?: number;
  readonly isMirrored?: boolean;
}

const MOTIONS: Readonly<Record<MotionType, number>> = { none: 0, horse: 1, walk: 2, wheel: 3 };

const VERTEX = `${VERTEX_HEAD}${CITY_VIEW}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
uniform vec3 uAt;
uniform float uYaw;
uniform float uSize;
uniform float uMotion;
uniform float uPhase;
uniform float uMirror;
out vec3 vLocal;
out vec3 vLocalNormal;
out vec3 vNormal;
out vec4 vColor;

vec2 swung(vec2 point, vec2 pivot, float angle) {
  return rolled(point - pivot, angle) + pivot;
}

vec3 stepped(vec3 point, float hip, float knee, float stride, float fold) {
  float isFront = step(0.0, point.x) * step(uMotion, 1.5);
  float isLeft = step(0.0, point.z);
  float phase = uPhase + 3.14159 * abs(isFront - isLeft);
  float hipX = uMotion > 1.5 ? 0.0 : mix(-0.62, 0.53, isFront);
  float lower = 1.0 - smoothstep(knee - 0.10, knee + 0.04, point.y);
  float limb = 1.0 - smoothstep(hip - 0.24, hip, point.y);
  point.xy = swung(point.xy, vec2(hipX, knee), -max(cos(phase), 0.0) * fold * lower);
  point.xy = swung(point.xy, vec2(hipX, hip), sin(phase) * stride * limb);
  point.y += abs(sin(uPhase)) * 0.03;
  return point;
}

void main() {
  vec3 point = aPosition;
  vec3 normal = aNormal;
  if (uMotion > 2.5) {
    point.xy = rolled(point.xy, uPhase);
    normal.xy = rolled(normal.xy, uPhase);
  } else if (uMotion > 1.5) {
    point = stepped(point, 0.95, 0.5, 0.48, 0.9);
  } else if (uMotion > 0.5) {
    point = stepped(point, 1.08, 0.58, 0.34, 0.95);
    point.y += smoothstep(0.7, 1.4, point.x) * sin(uPhase * 2.0) * 0.035;
  }

  vLocal = aPosition;
  vLocalNormal = aNormal;
  vNormal = turned(normal, vec2(uYaw, 0.0));
  vColor = aColor;
  vec3 world = turned(point, vec2(uYaw, 0.0)) * uSize + uAt;
  world.y *= mix(1.0, -1.0, uMirror);
  gl_Position = cityView(world);
}`;

const FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vLocal;
in vec3 vLocalNormal;
in vec3 vNormal;
in vec4 vColor;
uniform sampler2D uDecal;
uniform vec2 uShot;
uniform vec3 uLamp;
uniform float uMirror;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 eye = vec3(-sin(uShot.x) * cos(uShot.y), sin(uShot.y), cos(uShot.x) * cos(uShot.y));
  vec3 paint = vColor.rgb;
  if (vColor.a < ${(WITH_DECAL / 2).toFixed(2)}) {
    float along = (vLocal.x - ${TRUCK.back.toFixed(2)}) / ${(TRUCK.front - TRUCK.back).toFixed(2)};
    float isOuter = step(0.5, vLocalNormal.z * sign(vLocal.z));
    vec2 place = vec2(vLocal.z > 0.0 ? along : 1.0 - along, (${TRUCK.top.toFixed(2)} - vLocal.y) / ${(TRUCK.top - TRUCK.floor).toFixed(2)});
    paint = mix(vec3(0.62, 0.60, 0.56), texture(uDecal, place).rgb, isOuter);
  }

  vec3 lamp = normalize(uLamp);
  float key = max(dot(normal, lamp), 0.0);
  float sky = normal.y * 0.5 + 0.5;
  float rim = pow(1.0 - max(dot(normal, eye), 0.0), 3.0) * (0.35 + 0.65 * sky);
  float shine = pow(max(dot(normal, normalize(lamp + eye)), 0.0), 38.0);
  vec3 color = paint * (vec3(0.070, 0.085, 0.120) * (0.6 + sky) + vec3(1.0, 0.89, 0.76) * key * 0.78);
  color += vec3(0.42, 0.52, 0.72) * rim * 0.20 + vec3(1.0, 0.88, 0.70) * shine * 0.22 * (0.3 + paint);
  color += paint * max(vColor.a, 0.0);
  color *= mix(1.0 + uLight * 0.25, 0.6, uMirror);
  outColor = vec4((color + grain() * 0.012) * uPresence, uPresence);
}`;

const SHADOW_VERTEX = `${VERTEX_HEAD}${CITY_VIEW}
layout(location = 0) in vec2 aCorner;
uniform vec3 uAt;
uniform float uYaw;
uniform vec2 uSpread;
out vec2 vCorner;

void main() {
  vCorner = aCorner;
  gl_Position = cityView(uAt + turned(vec3(aCorner.x * uSpread.x, 0.0, aCorner.y * uSpread.y), vec2(uYaw, 0.0)));
}`;

const SHADOW_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vCorner;

void main() {
  vec2 edge = smoothstep(vec2(1.0), vec2(0.35), abs(vCorner));
  outColor = vec4(vec3(0.0), edge.x * edge.y * 0.72 * uPresence);
}`;

export class ModelPainter {
  private readonly program: Program;
  private readonly shadowProgram: Program;
  private readonly quad: Mesh;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.shadowProgram = new Program(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);
    this.quad = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
  }

  public drawShadow({ at, yaw = 0, size }: PoseInterface, city: UniformsType, halfLength: number, halfWidth: number): void {
    this.gl.depthMask(false);
    this.shadowProgram.use({
      ...city,
      uAt: [at[0], at[1] + size * 0.015, at[2] ?? 0],
      uYaw: yaw,
      uSpread: [halfLength * size, halfWidth * size],
    });
    this.quad.draw();
    this.gl.depthMask(true);
  }

  public draw(mesh: Mesh, city: UniformsType, pose: PoseInterface): void {
    const { at, yaw = 0, size, motion = 'none', phase = 0, isMirrored = false } = pose;

    this.program.use({
      ...city,
      uAt: [at[0], at[1], at[2] ?? 0],
      uYaw: yaw,
      uSize: size,
      uMotion: MOTIONS[motion],
      uPhase: phase,
      uMirror: isMirrored ? 1 : 0,
    });
    mesh.draw();
  }
}
