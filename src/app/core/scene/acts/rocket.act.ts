import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { fillLine, loadImage, paintCanvas } from '../gl/paint';
import { Program } from '../gl/program';
import { paintPuff } from '../gl/puff';
import { box, createSolid, lathe } from '../gl/solid';
import type { SolidPartInterface } from '../gl/solid';
import { Texture } from '../gl/texture';
import { randomValues } from '../random-values';

const NOZZLE = -0.86;
const GROUND = -1.08;
const HULL = { bottom: -0.74, top: 1.16, radius: 0.165 } as const;
const BOOSTER_OFFSET = 0.262;
const SKIN = { width: 1024, height: 2048 } as const;
const PAD_PUFFS = 110;
const TRAIL_PUFFS = 80;
const NOSE_RINGS = 18;
const WRAPPED = -1;
const LOGO = '/assets/images/oogway-comics-logo.webp';
const LOGO_HEIGHT = 270;

const LAUNCH = `
float altitudeAt(float age) {
  float lift = max(age - 1.5, 0.0);
  return 1.9 * (lift - (1.0 - exp(-lift * 0.35)) / 0.35);
}

vec4 launchView(vec3 point) {
  float lean = smoothstep(4.0, 9.0, uAge) * 0.24;
  point.xy = rolled(point.xy, -lean);
  return project(turned(point, uTurn * vec2(0.7, 1.0) + vec2(-0.05, 0.04)));
}

vec3 shaken(vec3 point) {
  float power = smoothstep(0.3, 1.2, uAge) * (0.35 + 0.65 * (1.0 - smoothstep(3.0, 7.0, uAge)));
  return point + vec3(sin(uTime * 71.0), sin(uTime * 83.0), 0.0) * 0.0035 * power;
}
`;

const SOLID_VERTEX = `${VERTEX_HEAD}${LAUNCH}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
uniform float uIsGrounded;
out vec3 vPoint;
out vec3 vNormal;
out vec4 vColor;

void main() {
  vPoint = aPosition;
  vNormal = turned(aNormal, uTurn * vec2(0.7, 1.0));
  vColor = aColor;
  vec3 point = mix(shaken(aPosition), aPosition - vec3(0.0, altitudeAt(uAge), 0.0), uIsGrounded);
  gl_Position = launchView(point);
}`;

const SOLID_FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vPoint;
in vec3 vNormal;
in vec4 vColor;
uniform sampler2D uSkin;

void main() {
  vec3 normal = normalize(vNormal);
  float isWrapped = step(vColor.a, -0.5);
  vec2 place = vec2(atan(vPoint.x, vPoint.z) / 6.28318 + 0.5, (${HULL.top} - vPoint.y) / ${HULL.top - HULL.bottom});
  vec3 paint = mix(vColor.rgb, texture(uSkin, place).rgb, isWrapped);

  float burn = smoothstep(0.3, 1.0, uAge) * (0.86 + 0.14 * sin(uTime * 47.0) * sin(uTime * 31.0));
  float key = max(dot(normal, normalize(vec3(-0.62, 0.30, 0.72))), 0.0);
  float rim = pow(max(dot(normal, normalize(vec3(0.95, 0.15, 0.12))), 0.0), 2.0);
  float shine = pow(max(dot(normal, normalize(vec3(-0.34, 0.12, 0.93))), 0.0), 26.0);
  float under = exp(-(vPoint.y - ${NOZZLE}) * 2.6) * (0.55 - 0.45 * normal.y);

  vec3 color = paint * (0.035 + key * key * vec3(0.80, 0.84, 0.90) + rim * vec3(0.26, 0.40, 0.62));
  color += paint * under * vec3(1.5, 0.62, 0.20) * burn + shine * 0.16 * (0.25 + paint);
  color += vColor.rgb * max(vColor.a, 0.0) * (0.75 + 0.25 * sin(uTime * 3.0));
  color *= 1.0 + uLight * 0.25;
  outColor = vec4((color + grain() * 0.015) * uPresence, uPresence);
}`;

const GROUND_VERTEX = `${VERTEX_HEAD}${LAUNCH}
layout(location = 0) in vec2 aCorner;
out vec2 vGround;

void main() {
  vGround = aCorner * vec2(3.2, 2.0);
  gl_Position = launchView(vec3(vGround.x, ${GROUND} - altitudeAt(uAge), vGround.y - 0.2));
}`;

const GROUND_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vGround;

void main() {
  float burn = smoothstep(0.3, 1.0, uAge) * (0.88 + 0.12 * sin(uTime * 43.0));
  float reach = length(vGround * vec2(1.0, 1.3));
  float wet = 0.55 + 0.75 * noise(vec3(vGround * vec2(26.0, 9.0), uTime * 0.4));
  vec3 color = vec3(0.045, 0.055, 0.070) * wet;
  color += vec3(1.0, 0.48, 0.16) * exp(-reach * 2.1) * wet * burn * 1.25;
  color += vec3(0.42, 0.52, 0.66) * bell((abs(vGround.x) - 0.78) * 3.2) * bell(vGround.y * 2.4) * wet * 0.34;
  float alpha = (1.0 - smoothstep(0.7, 1.9, reach)) * uPresence;
  outColor = vec4(color * alpha, alpha);
}`;

const BEAM_VERTEX = `${VERTEX_HEAD}${LAUNCH}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec2 aBeam;
out vec2 vBeam;

void main() {
  float along = aCorner.y * 0.5 + 0.5;
  vBeam = vec2(aCorner.x, along);
  vec2 point = vec2(aBeam.x, ${GROUND} + 0.02) + rolled(vec2(aCorner.x * mix(0.05, 0.40, along), along * 2.9), aBeam.y);
  gl_Position = launchView(vec3(point.x, point.y - altitudeAt(uAge), -0.5));
}`;

const BEAM_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vBeam;

void main() {
  float power = bell(vBeam.x * 1.9) * pow(1.0 - vBeam.y, 1.5) * smoothstep(0.0, 0.12, vBeam.y);
  outColor = vec4(vec3(0.50, 0.64, 0.84) * power * 0.26 * uPresence * smoothstep(0.0, 0.5, uAge), 0.0);
}`;

const FLAME_VERTEX = `${VERTEX_HEAD}${LAUNCH}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aEngine;
out vec2 vFlame;
out float vSeed;

void main() {
  float power = smoothstep(0.35, 1.0, uAge);
  float room = mix(altitudeAt(uAge) + ${(NOZZLE - GROUND).toFixed(3)}, 9.0, smoothstep(0.6, 1.4, altitudeAt(uAge)));
  float reach = min(aEngine.z * power, room + 0.06);
  float along = aCorner.y * 0.5 + 0.5;
  vFlame = vec2(aCorner.x, along);
  vSeed = aEngine.x;
  gl_Position = launchView(shaken(vec3(aEngine.x + aCorner.x * aEngine.y, ${NOZZLE} + 0.03 - along * reach, 0.0)));
}`;

const FLAME_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vFlame;
in float vSeed;

void main() {
  float along = vFlame.y;
  float wave = noise(vec3(vFlame.x * 3.0 + vSeed * 9.0, along * 5.0 - uTime * 11.0, uTime * 2.0)) - 0.5;
  float across = vFlame.x + wave * along * 0.9;
  float width = mix(0.24, 0.62, sqrt(along)) * (1.0 - along * 0.35);
  float body = bell(across / width);
  float core = bell(across / (width * 0.42)) * (1.0 - smoothstep(0.0, 0.72, along));
  float diamonds = 0.78 + 0.32 * sin(along * 46.0) * (1.0 - along);
  float fade = pow(1.0 - along, 1.4) * smoothstep(0.0, 0.02, along);
  vec3 color = vec3(1.0, 0.42, 0.10) * body * 1.1 + vec3(1.0, 0.86, 0.58) * core * 1.9 * diamonds;
  color += vec3(0.25, 0.45, 1.0) * body * bell(along * 9.0) * 0.8;
  outColor = vec4(color * fade * uPresence * smoothstep(0.3, 0.6, uAge), 0.0);
}`;

const GLOW_VERTEX = `${VERTEX_HEAD}${LAUNCH}
layout(location = 0) in vec2 aCorner;
out vec2 vCorner;

void main() {
  vCorner = aCorner;
  gl_Position = launchView(vec3(aCorner * 1.5 + vec2(0.0, ${NOZZLE} - 0.18), 0.1));
}`;

const GLOW_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vCorner;

void main() {
  float reach = length(vCorner);
  float power = exp(-reach * 5.2) * smoothstep(1.0, 0.5, reach) * smoothstep(0.3, 1.0, uAge);
  float flicker = 0.9 + 0.1 * sin(uTime * 39.0);
  outColor = vec4(vec3(1.0, 0.55, 0.22) * power * flicker * 0.85 * uPresence, 0.0);
}`;

const PUFF_VERTEX = `${VERTEX_HEAD}${LAUNCH}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aPuff;
uniform float uIsTrail;
out vec2 vPlace;
out float vPower;
out float vHeat;

void main() {
  float altitude = altitudeAt(uAge);
  float bornAt = 0.45 + aPuff.x * 2.9;
  float age = uAge - bornAt;
  float way = aPuff.y * 6.28318;
  float spread = (1.0 - exp(-max(age, 0.0) * 1.1)) * (0.45 + aPuff.z * 1.15);
  vec3 center = vec3(cos(way) * spread, ${GROUND} + 0.05 + max(age, 0.0) * (0.05 + aPuff.w * 0.13), sin(way) * spread * 0.55);
  float size = 0.12 + (1.0 - exp(-max(age, 0.0) * 0.7)) * (0.26 + aPuff.w * 0.30);
  float power = smoothstep(0.0, 0.25, age) * exp(-max(age - 2.2, 0.0) * 0.28) * 0.9;

  if (uIsTrail > 0.5) {
    float life = 2.3;
    age = mod(uAge + aPuff.x * life, life);
    float born = altitudeAt(uAge - age);
    float drop = age * 0.55;
    center = vec3((aPuff.y - 0.5) * (0.30 + age * 0.42), ${NOZZLE} - 0.50 + born - drop, (aPuff.z - 0.5) * 0.3);
    size = 0.10 + age * (0.20 + aPuff.w * 0.16);
    power = smoothstep(0.0, 0.3, age) * (1.0 - age / life) * smoothstep(1.7, 2.6, uAge - age) * mix(0.75, 0.32, smoothstep(5.0, 9.0, uAge));
  }

  center.y -= altitude;
  vHeat = exp(-distance(center.xy, vec2(0.0, ${NOZZLE} - 0.25)) * 2.3);
  vPower = power;
  float spin = aPuff.y * 40.0 + uTime * (aPuff.w - 0.5) * 0.5;
  vPlace = rolled(aCorner * 0.5, spin) + 0.5;
  gl_Position = launchView(center + vec3(aCorner * size, 0.0));
}`;

const PUFF_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vPlace;
in float vPower;
in float vHeat;
uniform sampler2D uPuff;

void main() {
  vec4 puff = texture(uPuff, vPlace);
  float alpha = puff.a * vPower * uPresence * 0.62;
  float shade = puff.r / max(puff.a, 0.01);
  vec3 color = vec3(0.23, 0.26, 0.31) * (0.35 + shade * 1.1) + vec3(1.15, 0.46, 0.14) * vHeat * vHeat * (0.25 + shade);
  outColor = vec4(color * alpha, alpha);
}`;

const STREAK_VERTEX = `${VERTEX_HEAD}${LAUNCH}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aStar;
out float vAcross;
out float vPower;

void main() {
  float speed = smoothstep(3.5, 8.0, uAge);
  float fall = fract(aStar.y - altitudeAt(uAge) * (0.10 + aStar.z * 0.22));
  vec3 point = vec3((aStar.x - 0.5) * 4.4, (fall - 0.5) * 4.0, -0.9);
  point.xy += aCorner * vec2(0.0035, 0.02 + speed * (0.05 + aStar.z * 0.16));
  vAcross = aCorner.x;
  vPower = speed * (0.15 + aStar.w * 0.5);
  gl_Position = launchView(point);
}`;

const STREAK_FRAGMENT = `${FRAGMENT_HEAD}
in float vAcross;
in float vPower;

void main() {
  outColor = vec4(vec3(0.76, 0.86, 1.0) * bell(vAcross * 1.6) * vPower * uPresence, 0.0);
}`;

const paintSkin = (logo?: HTMLImageElement): HTMLCanvasElement =>
  paintCanvas(SKIN.width, SKIN.height, (context) => {
    const { width, height } = SKIN;
    context.fillStyle = '#e9edf2';
    context.fillRect(0, 0, width, height);

    const random = randomValues(120);
    Array.from({ length: 60 }).forEach((_, panel) => {
      context.fillStyle = `rgba(40, 52, 70, ${random[panel] * 0.07})`;
      context.fillRect((panel % 6) * (width / 6), Math.floor(panel / 6) * (height / 10), width / 6, height / 10);
    });
    context.strokeStyle = 'rgba(30, 40, 56, 0.32)';
    context.lineWidth = 3;
    Array.from({ length: 11 }).forEach((_, ring) => context.strokeRect(-9, ring * (height / 10), width + 18, height / 10));

    context.fillStyle = '#14181f';
    context.fillRect(0, 470, width, 74);
    context.fillRect(0, height - 150, width, 150);
    context.fillStyle = '#62f0bb';
    context.fillRect(0, 552, width, 14);
    context.fillRect(0, height - 172, width, 14);

    const logoWidth = logo ? (LOGO_HEIGHT * logo.width) / logo.height : 0;

    if (logo) {
      context.drawImage(logo, (width - logoWidth) / 2, 640, logoWidth, LOGO_HEIGHT);
    }

    context.save();
    context.translate(width / 2, 1395);
    context.rotate(-Math.PI / 2);
    context.fillStyle = '#10141b';
    fillLine(context, 'OOGWAY COMICS', { x: 0, y: -42, width: 830, size: 190, weight: '800 condensed' });
    fillLine(context, 'NASA SPACE APPS 2023 GLOBAL WINNER', { x: 0, y: 78, width: 830, size: 62, weight: 700 });
    context.restore();
  });

const nose = (radius: number, from: number, to: number): readonly (readonly [number, number])[] =>
  Array.from({ length: NOSE_RINGS + 1 }, (_, ring) => {
    const share = ring / NOSE_RINGS;
    return [radius * (1 - share ** 2.1) ** 0.8, from + (to - from) * share];
  });

const boosters: readonly SolidPartInterface[] = [-1, 1].flatMap((side) => {
  const at = [side * BOOSTER_OFFSET, 0, 0] as const;
  return [
    {
      shape: lathe([[0.085, -0.72], ...nose(0.085, 0.13, 0.4)]),
      color: [0.86, 0.89, 0.93],
      at,
    },
    { shape: lathe([[0.0865, -0.66], [0.0865, -0.56]]), color: [0.08, 0.1, 0.13], at },
    { shape: lathe([[0.0865, 0.1], [0.0865, 0.125]]), color: [0.38, 0.94, 0.73], at },
    { shape: lathe([[0.075, NOZZLE], [0.045, -0.72]]), color: [0.16, 0.17, 0.2], at },
    { shape: box, color: [0.2, 0.22, 0.26], at: [side * 0.2, -0.55, 0], size: [0.05, 0.03, 0.02] },
    { shape: box, color: [0.2, 0.22, 0.26], at: [side * 0.2, 0.02, 0], size: [0.05, 0.03, 0.02] },
  ] satisfies readonly SolidPartInterface[];
});

const rocketParts: readonly SolidPartInterface[] = [
  {
    shape: lathe([
      [HULL.radius, HULL.bottom],
      ...nose(HULL.radius, 0.7, HULL.top),
    ], 64),
    color: [1, 1, 1],
    glow: WRAPPED,
  },
  { shape: lathe([[0.12, NOZZLE], [0.07, HULL.bottom]]), color: [0.16, 0.17, 0.2] },
  ...boosters,
];

const TOWER = { x: -0.74, z: -0.32, half: 0.085, top: 0.98, step: 0.172 } as const;

const towerParts: readonly SolidPartInterface[] = [
  ...[-1, 1].flatMap((x) =>
    [-1, 1].map((z) => ({
      shape: box,
      color: [0.2, 0.23, 0.28] as const,
      at: [TOWER.x + x * TOWER.half, GROUND, TOWER.z + z * TOWER.half] as const,
      size: [0.011, TOWER.top - GROUND, 0.011] as const,
    })),
  ),
  ...Array.from({ length: 12 }).flatMap((_, floor) =>
    [-1, 1].map((z) => ({
      shape: box,
      color: [0.17, 0.2, 0.25] as const,
      at: [TOWER.x, GROUND + (floor + 1) * TOWER.step, TOWER.z + z * TOWER.half] as const,
      size: [TOWER.half + 0.01, 0.012, 0.008] as const,
    })),
  ),
  ...[-0.3, 0.12, 0.58].map((y) => ({
    shape: box,
    color: [0.24, 0.27, 0.32] as const,
    at: [TOWER.x + 0.27, y, TOWER.z + 0.05] as const,
    size: [0.2, 0.022, 0.022] as const,
  })),
  { shape: box, color: [0.16, 0.18, 0.22], at: [TOWER.x, TOWER.top, TOWER.z], size: [0.008, 0.26, 0.008] },
  { shape: box, color: [1, 0.12, 0.1], glow: 1.4, at: [TOWER.x, TOWER.top + 0.25, TOWER.z], size: [0.016, 0.026, 0.016] },
  ...[-0.8, -0.1, 0.45].map((y) => ({
    shape: box,
    color: [1, 0.86, 0.62] as const,
    glow: 1.1,
    at: [TOWER.x + TOWER.half, y, TOWER.z + TOWER.half + 0.014] as const,
    size: [0.014, 0.014, 0.006] as const,
  })),
  { shape: box, color: [0.13, 0.15, 0.18], at: [0, GROUND, 0], size: [0.44, 0.1, 0.24] },
];

export class RocketAct implements SceneActInterface {
  private readonly solidProgram: Program;
  private readonly groundProgram: Program;
  private readonly beamProgram: Program;
  private readonly flameProgram: Program;
  private readonly glowProgram: Program;
  private readonly puffProgram: Program;
  private readonly streakProgram: Program;
  private readonly rocket: Mesh;
  private readonly tower: Mesh;
  private readonly quad: Mesh;
  private readonly beams: Mesh;
  private readonly flames: Mesh;
  private readonly padPuffs: Mesh;
  private readonly trailPuffs: Mesh;
  private readonly streaks: Mesh;
  private skin: Texture;
  private readonly puff: Texture;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly onLoad: () => void,
  ) {
    const instanced = (size: number, data: Float32Array): Mesh =>
      new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners, { size, data, isPerInstance: true }]);

    this.solidProgram = new Program(gl, SOLID_VERTEX, SOLID_FRAGMENT);
    this.groundProgram = new Program(gl, GROUND_VERTEX, GROUND_FRAGMENT);
    this.beamProgram = new Program(gl, BEAM_VERTEX, BEAM_FRAGMENT);
    this.flameProgram = new Program(gl, FLAME_VERTEX, FLAME_FRAGMENT);
    this.glowProgram = new Program(gl, GLOW_VERTEX, GLOW_FRAGMENT);
    this.puffProgram = new Program(gl, PUFF_VERTEX, PUFF_FRAGMENT);
    this.streakProgram = new Program(gl, STREAK_VERTEX, STREAK_FRAGMENT);
    this.rocket = createSolid(gl, rocketParts);
    this.tower = createSolid(gl, towerParts);
    this.quad = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
    this.beams = instanced(2, new Float32Array([-1.05, -0.36, -0.7, -0.12, 0.72, 0.14, 1.08, 0.4]));
    this.flames = instanced(3, new Float32Array([-BOOSTER_OFFSET, 0.17, 0.95, BOOSTER_OFFSET, 0.17, 0.95, 0, 0.25, 1.25]));
    this.padPuffs = instanced(4, randomValues(PAD_PUFFS * 4));
    this.trailPuffs = instanced(4, randomValues(TRAIL_PUFFS * 4));
    this.streaks = instanced(4, randomValues(90 * 4));
    this.skin = new Texture(gl, paintSkin());
    this.puff = new Texture(gl, paintPuff());
    this.addLogo();
  }

  public draw({ uniforms, age }: SceneFrameInterface): void {
    const isNearGround = age < 7;
    this.streakProgram.use(uniforms);
    this.streaks.draw();

    if (isNearGround) {
      this.groundProgram.use(uniforms);
      this.quad.draw();
      this.beamProgram.use(uniforms);
      this.beams.draw();
      this.drawSolid(this.tower, { ...uniforms, uIsGrounded: 1 });
    }

    this.puff.bind();
    this.puffProgram.use({ ...uniforms, uIsTrail: 1 });
    this.trailPuffs.draw();
    this.glowProgram.use(uniforms);
    this.quad.draw();
    this.drawSolid(this.rocket, { ...uniforms, uIsGrounded: 0 });
    this.flameProgram.use(uniforms);
    this.flames.draw();

    if (isNearGround) {
      this.puff.bind();
      this.puffProgram.use({ ...uniforms, uIsTrail: 0 });
      this.padPuffs.draw();
    }
  }

  private async addLogo(): Promise<void> {
    const skin = paintSkin(await loadImage(LOGO));
    this.skin.dispose();
    this.skin = new Texture(this.gl, skin);
    this.onLoad();
  }

  private drawSolid(mesh: Mesh, uniforms: SceneFrameInterface['uniforms']): void {
    const { gl } = this;
    this.skin.bind();
    gl.enable(gl.DEPTH_TEST);
    this.solidProgram.use(uniforms);
    mesh.draw();
    gl.disable(gl.DEPTH_TEST);
  }
}
