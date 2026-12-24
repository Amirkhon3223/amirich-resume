import { BrandMark } from '../../data/brand-mark.data';
import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import type { ColorType, PointType } from '../../interfaces/scene/scene.type';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { LightLines } from '../gl/light-lines';
import { Mesh } from '../gl/mesh';
import { Program } from '../gl/program';
import { randomValues } from '../random-values';

const LETTER_HEIGHT = 1.26;
const CURVE_STEPS = 4;
const RING_SEGMENTS = 240;
const RING_RADIUS = 1.26;
const RINGS = [
  { radius: 0.805, width: 0.075, gain: 0.26 },
  { radius: 0.905, width: 0.09, gain: 0.6 },
  { radius: 1, width: 0.07, gain: 1.35 },
  { radius: 1.073, width: 0.022, gain: 0.5 },
  { radius: 1.148, width: 0.018, gain: 0.34 },
] as const;
const BONE: ColorType = [0.62, 0.68, 0.76];
const GOLD: ColorType = [0.847, 0.718, 0.506];

const DUST_COUNT = 1600;

const RING_PLANE = `
vec3 onRingPlane(float arc, float radius, float lift) {
  vec3 point = turned(vec3(cos(arc) * radius, lift, sin(arc) * radius), vec2(uTurn.x * 0.4, 0.58 + uTurn.y * 1.5));
  point.xy = rolled(point.xy, -0.3 - uTurn.x * 0.12);
  return point;
}
`;

const RING_VERTEX = `${VERTEX_HEAD}${RING_PLANE}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec2 aArc;
layout(location = 2) in vec3 aRing;
out float vAcross;
out float vArc;
out float vNear;
out float vGain;

void main() {
  float arc = mix(aArc.x, aArc.y, aCorner.x * 0.5 + 0.5);
  float opening = 1.0 - exp(-uAge * 2.6);
  float radius = aRing.x * mix(0.55, 1.0, opening) + aCorner.y * aRing.y;
  vec3 point = onRingPlane(arc, radius, 0.0);
  vAcross = aCorner.y;
  vArc = arc / 6.2831853;
  vNear = clamp(0.5 + point.z / (2.0 * aRing.x), 0.0, 1.0);
  vGain = aRing.z * opening;
  gl_Position = project(point);
}`;

const RING_FRAGMENT = `${FRAGMENT_HEAD}
in float vAcross;
in float vArc;
in float vNear;
in float vGain;

void main() {
  float wire = exp(-vAcross * vAcross * 6.0) - 0.0025;
  float crescent = 0.10 + 1.25 * pow(vNear, 1.7);
  float head = fract(uTime * 0.06 - vArc);
  float flare = exp(-head * 9.0) + exp(-(1.0 - head) * 60.0);
  float power = wire * vGain * (crescent + flare * 0.9);
  vec3 color = mix(vec3(0.847, 0.718, 0.506), vec3(1.0, 1.0, 0.82), clamp(power * 0.75, 0.0, 1.0));
  outColor = vec4(color * power * uPresence * (1.0 + uLight * 0.5), 0.0);
}`;

const DUST_VERTEX = `${VERTEX_HEAD}${RING_PLANE}
layout(location = 0) in vec4 aGrain;
out float vPower;

void main() {
  float radius = mix(0.72, 1.62, aGrain.y);
  float gather = exp(-uAge * (1.4 + aGrain.w * 2.0));
  float arc = aGrain.x * 6.2831853 + uTime * 0.16 / (radius * radius) + gather * 3.0;
  float lift = (aGrain.z - 0.5) * 0.09 + gather * (aGrain.w - 0.5) * 2.4;
  vec3 point = onRingPlane(arc, radius * (1.0 + gather * 0.8), lift);
  float near = clamp(0.5 + point.z / (2.0 * radius), 0.0, 1.0);
  vPower = (0.12 + 0.9 * near * near) * (0.35 + 0.65 * aGrain.w) * (0.7 + 0.3 * sin(uTime * 3.0 + aGrain.x * 90.0));
  gl_Position = project(point);
  gl_PointSize = (1.4 + 2.6 * aGrain.w * near) * uPixelRatio;
}`;

const DUST_FRAGMENT = `${FRAGMENT_HEAD}
in float vPower;

void main() {
  float dot = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5));
  outColor = vec4(vec3(1.0, 0.86, 0.6) * dot * vPower * uPresence * (1.0 + uLight), 0.0);
}`;

const letterOutlines = (): readonly (readonly PointType[])[] => {
  const scale = LETTER_HEIGHT / BrandMark.height;
  const place = (x: number, y: number): PointType => [
    (x - BrandMark.center[0]) * scale,
    (BrandMark.center[1] - y) * scale,
  ];

  return BrandMark.path
    .split('Z')
    .map((outline) => (outline.match(/-?[\d.]+/g) ?? []).map(Number))
    .filter(({ length }) => length > 2)
    .map((numbers) => {
      const points: PointType[] = [place(numbers[0], numbers[1])];

      for (let at = 2; at + 5 < numbers.length; at += 6) {
        const [x0, y0] = [numbers[at - 2], numbers[at - 1]];
        const [x1, y1, x2, y2, x3, y3] = numbers.slice(at, at + 6);

        for (let step = 1; step <= CURVE_STEPS; step++) {
          const share = step / CURVE_STEPS;
          const rest = 1 - share;
          const mix = (a: number, b: number, c: number, d: number): number =>
            rest ** 3 * a + 3 * rest ** 2 * share * b + 3 * rest * share ** 2 * c + share ** 3 * d;
          points.push(place(mix(x0, x1, x2, x3), mix(y0, y1, y2, y3)));
        }
      }

      return points;
    });
};

export class EmblemAct implements SceneActInterface {
  private readonly letter: LightLines;
  private readonly ringProgram: Program;
  private readonly rings: Mesh;
  private readonly dustProgram: Program;
  private readonly dust: Mesh;

  constructor(gl: WebGL2RenderingContext) {
    const arcs = RINGS.flatMap(({ radius, width, gain }) =>
      Array.from({ length: RING_SEGMENTS }, (_, segment) => ({
        arc: [segment, segment + 1].map((step) => (step / RING_SEGMENTS) * Math.PI * 2),
        ring: [radius * RING_RADIUS, width, gain],
      })),
    );

    this.letter = new LightLines(gl, letterOutlines());
    this.ringProgram = new Program(gl, RING_VERTEX, RING_FRAGMENT);
    this.rings = new Mesh(gl, gl.TRIANGLE_STRIP, [
      Mesh.corners,
      { size: 2, isPerInstance: true, data: new Float32Array(arcs.flatMap(({ arc }) => arc)) },
      { size: 3, isPerInstance: true, data: new Float32Array(arcs.flatMap(({ ring }) => ring)) },
    ]);
    this.dustProgram = new Program(gl, DUST_VERTEX, DUST_FRAGMENT);
    this.dust = new Mesh(gl, gl.POINTS, [{ size: 4, data: randomValues(DUST_COUNT * 4) }]);
  }

  public draw(frame: SceneFrameInterface): void {
    this.ringProgram.use(frame.uniforms);
    this.rings.draw();
    this.dustProgram.use(frame.uniforms);
    this.dust.draw();
    this.letter.draw(frame, 6, BONE, GOLD);
  }
}
