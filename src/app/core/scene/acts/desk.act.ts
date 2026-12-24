import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import type { ColorType, UniformType } from '../../interfaces/scene/scene.type';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { paintCanvas } from '../gl/paint';
import { Program } from '../gl/program';
import { box, createSolid, lathe, slab } from '../gl/solid';
import { Texture } from '../gl/texture';
import { randomValues } from '../random-values';
import { LANDSCAPES } from './landscapes.shader';

const VIEW_SECONDS = 4.8;
const FADE_SECONDS = 1.3;
const TABLE = -0.7;
const WINDOW = { halfWidth: 1.32, bottom: -0.5, top: 1.2, z: -1.1 } as const;
const LAPTOP = { width: 1.24, depth: 0.82, height: 0.8, z: 0.32, thickness: 0.014 } as const;
const LID_TILT = -0.24;
const FLAT = -Math.PI / 2;
const DAYLIGHT: readonly ColorType[] = [
  [0.34, 0.42, 0.66],
  [1.0, 0.8, 0.76],
  [1.0, 0.6, 0.36],
];

const ROOM = `
uniform vec3 uPlace;
uniform float uTilt;

vec4 roomView(vec3 point) {
  return project(turned(point, uTurn * vec2(0.45, 0.9) + vec2(0.0, 0.13)));
}

vec3 placed(vec3 point) {
  return turned(point, vec2(0.0, uTilt)) + uPlace;
}
`;

const VIEW_VERTEX = `${VERTEX_HEAD}${ROOM}
layout(location = 0) in vec2 aCorner;
out vec2 vPlace;

void main() {
  vPlace = vec2(aCorner.x * ${WINDOW.halfWidth}, mix(${WINDOW.bottom}, ${WINDOW.top}, aCorner.y * 0.5 + 0.5));
  gl_Position = roomView(vec3(vPlace, ${WINDOW.z}));
}`;

const VIEW_FRAGMENT = `${FRAGMENT_HEAD}${LANDSCAPES}
in vec2 vPlace;
uniform float uFrom;
uniform float uTo;
uniform float uMix;

void main() {
  vec2 shift = vec2(uTurn.x, -uTurn.y);
  float wipe = smoothstep(0.0, 1.0, uMix * 1.6 - (vPlace.x / ${WINDOW.halfWidth} * 0.5 + 0.5) * 0.6);
  vec3 color = vec3(0.0);
  if (wipe < 1.0) {
    color += landscape(uFrom, vPlace, shift) * (1.0 - wipe);
  }
  if (wipe > 0.0) {
    color += landscape(uTo, vPlace, shift) * wipe;
  }
  float glare = bell((vPlace.x + vPlace.y * 0.5 - 0.7 + uTurn.x) * 5.0) * 0.035;
  color = (color + glare) * (0.92 + uLight * 0.2) + grain() * 0.02;
  outColor = vec4(color * uPresence, uPresence);
}`;

const SOLID_VERTEX = `${VERTEX_HEAD}${ROOM}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
out vec3 vNormal;
out vec3 vColor;

void main() {
  vNormal = turned(aNormal, vec2(0.0, uTilt));
  vColor = aColor.rgb;
  gl_Position = roomView(placed(aPosition));
}`;

const SOLID_FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vNormal;
in vec3 vColor;
uniform vec3 uDaylight;

void main() {
  vec3 normal = normalize(vNormal);
  float back = max(dot(normal, normalize(vec3(-0.25, 0.75, -0.75))), 0.0);
  float lamp = max(dot(normal, normalize(vec3(0.70, 0.55, 0.60))), 0.0);
  vec3 color = vColor * (0.07 + uDaylight * back * 1.05 + vec3(1.0, 0.82, 0.62) * lamp * 0.42);
  outColor = vec4((color + grain() * 0.012) * uPresence, uPresence);
}`;

const DECAL_VERTEX = `${VERTEX_HEAD}${ROOM}
layout(location = 0) in vec2 aCorner;
uniform vec2 uSize;
uniform float uDepth;
out vec2 vPlace;

void main() {
  vPlace = aCorner * vec2(0.5, -0.5) + 0.5;
  gl_Position = roomView(placed(vec3(aCorner * uSize * 0.5, uDepth)));
}`;

const DECAL_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vPlace;
uniform sampler2D uImage;
uniform vec3 uDaylight;
uniform float uIsScreen;

void main() {
  vec4 image = texture(uImage, vPlace);
  if (uIsScreen > 0.5) {
    float line = floor((vPlace.y - 0.13) / 0.045);
    float typed = mod(uAge * 2.6, 26.0);
    float written = step(vPlace.x, 0.30 + clamp(typed - line, 0.0, 1.0) * 0.7);
    float isCode = step(0.27, vPlace.x) * step(0.0, line) * step(line, 17.0);
    vec3 empty = vec3(0.055, 0.068, 0.090);
    vec3 color = mix(image.rgb, empty, isCode * (1.0 - written) * step(typed, 22.0));
    float caret = isCode * step(abs(line - floor(typed)), 0.5) * bell((vPlace.x - 0.30 - fract(typed) * 0.4) * 260.0);
    color += vec3(0.38, 0.94, 0.73) * caret;
    color += uDaylight * bell((vPlace.x + vPlace.y * 0.6 - 0.35 + uTurn.x * 1.4) * 4.5) * 0.045;
    outColor = vec4(color * 1.12 * uPresence, uPresence);
  } else {
    vec3 light = 0.10 + uDaylight * 0.62 + vec3(1.0, 0.82, 0.62) * 0.22;
    float glow = exp(-vPlace.y * 3.4) * 0.20;
    outColor = vec4(image.rgb * (light + glow) * uPresence, image.a * uPresence);
  }
}`;

const TABLE_VERTEX = `${VERTEX_HEAD}${ROOM}
layout(location = 0) in vec2 aCorner;
out vec2 vSpot;

void main() {
  vSpot = vec2(aCorner.x * 1.72, mix(${WINDOW.z + 0.12}, 1.35, aCorner.y * 0.5 + 0.5));
  gl_Position = roomView(vec3(vSpot.x, ${TABLE}, vSpot.y));
}`;

const TABLE_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vSpot;
uniform vec3 uDaylight;

void main() {
  float far = smoothstep(1.35, ${WINDOW.z}, vSpot.y);
  float grainLine = noise(vec3(vSpot.x * 2.2, vSpot.y * 34.0, 1.0)) * 0.6 + noise(vec3(vSpot.x * 9.0, vSpot.y * 120.0, 4.0)) * 0.4;
  vec3 wood = mix(vec3(0.050, 0.046, 0.046), vec3(0.120, 0.102, 0.094), grainLine);
  float bars = 1.0 - 0.75 * max(bell((abs(vSpot.x) - 0.44) * 22.0), smoothstep(1.18, 1.32, abs(vSpot.x)));
  vec3 color = wood * (0.35 + uDaylight * (0.5 + far * 1.7)) + uDaylight * far * far * bars * 0.30 * (0.7 + grainLine * 0.5);
  color += vec3(0.42, 0.58, 0.80) * exp(-length((vSpot - vec2(0.0, 0.92)) * vec2(1.2, 2.4)) * 2.4) * 0.12;
  vec2 box = abs(vSpot - vec2(0.0, ${LAPTOP.z})) - vec2(${LAPTOP.width / 2}, ${LAPTOP.depth / 2});
  color *= 1.0 - 0.72 * exp(-max(length(max(box, 0.0)), 0.0) * 13.0);
  color *= 1.0 - 0.6 * exp(-length(vSpot - vec2(0.98, 0.42)) * 7.0);
  float alpha = (1.0 - smoothstep(1.25, 1.70, abs(vSpot.x))) * (1.0 - smoothstep(0.85, 1.33, vSpot.y)) * uPresence;
  outColor = vec4((color + grain() * 0.012) * alpha, alpha);
}`;

const STEAM_VERTEX = `${VERTEX_HEAD}${ROOM}
layout(location = 0) in vec2 aCorner;
out vec2 vCorner;

void main() {
  vCorner = aCorner;
  gl_Position = roomView(vec3(0.98 + aCorner.x * 0.16, ${TABLE} + 0.46 + aCorner.y * 0.28, 0.42));
}`;

const STEAM_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vCorner;
uniform vec3 uDaylight;

void main() {
  float up = vCorner.y * 0.5 + 0.5;
  float sway = (noise(vec3(up * 2.4 - uTime * 0.5, uTime * 0.22, 2.0)) - 0.5) * up * 1.5;
  float wisps = noise(vec3((vCorner.x + sway) * 4.0, up * 4.0 - uTime * 0.9, uTime * 0.2));
  float body = bell((vCorner.x + sway) / (0.16 + up * 0.36)) * smoothstep(0.0, 0.12, up) * pow(1.0 - up, 1.3);
  outColor = vec4((0.25 + uDaylight * 0.6) * body * smoothstep(0.25, 0.8, wisps) * 0.6 * uPresence, 0.0);
}`;

const paintCode = (): HTMLCanvasElement =>
  paintCanvas(1280, 800, (context) => {
    const random = randomValues(400);
    const bar = (x: number, y: number, width: number, height: number, color: string): void => {
      context.fillStyle = color;
      context.beginPath();
      context.roundRect(x, y, width, height, height / 2);
      context.fill();
    };
    const colors = ['#62f0bb', '#8fb8ff', '#eceff2', '#ffb877', '#939ba5', '#d9a4ff'];

    context.fillStyle = '#0e1117';
    context.fillRect(0, 0, 1280, 800);
    context.fillStyle = '#161b23';
    context.fillRect(0, 0, 330, 800);
    context.fillStyle = '#1b212b';
    context.fillRect(0, 0, 1280, 64);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((color, dot) => bar(26 + dot * 32, 22, 20, 20, color));
    bar(370, 24, 170, 16, '#c9d1da');
    bar(600, 24, 130, 16, '#525c69');
    bar(780, 24, 150, 16, '#525c69');
    Array.from({ length: 15 }).forEach((_, row) =>
      bar(34 + (row % 5 ? 30 : 0), 108 + row * 42, 90 + random[row] * 130, 14, row === 4 ? '#eceff2' : '#4a5461'),
    );
    Array.from({ length: 18 }).forEach((_, row) => {
      const y = 104 + row * 36 + 12;
      let x = 400 + [0, 1, 1, 2, 2, 2, 1, 1, 0, 0, 1, 2, 3, 3, 2, 1, 1, 0][row] * 44;
      bar(356, y, 18, 10, '#333c48');

      if (row !== 8) {
        Array.from({ length: 2 + Math.floor(random[row + 40] * 4) }).forEach((_word, word) => {
          const width = 44 + random[row * 7 + word + 80] * 150;
          bar(x, y - 2, width, 15, colors[Math.floor(random[row * 5 + word + 200] * colors.length)]);
          x += width + 20;
        });
      }
    });
  });

const paintKeyboard = (): HTMLCanvasElement =>
  paintCanvas(1280, 846, (context) => {
    const key = (x: number, y: number, width: number, height: number): void => {
      context.beginPath();
      context.roundRect(x, y, width, height, 9);
      context.fill();
    };
    context.fillStyle = '#0c0e12';
    context.beginPath();
    context.roundRect(128, 70, 1024, 396, 16);
    context.fill();
    context.fillStyle = '#242932';
    Array.from({ length: 5 }).forEach((_, row) =>
      Array.from({ length: 14 }).forEach((_key, column) => key(138 + column * 72, 80 + row * 64, 64, 56)),
    );
    [138, 210, 282, 354].forEach((x) => key(x, 400, 64, 56));
    key(426, 400, 352, 56);
    [786, 858, 930, 1002, 1074].forEach((x) => key(x, 400, 64, 56));
    context.strokeStyle = 'rgba(20, 26, 34, 0.7)';
    context.lineWidth = 4;
    context.beginPath();
    context.roundRect(420, 520, 440, 270, 18);
    context.stroke();
    context.fillStyle = 'rgba(20, 26, 34, 0.12)';
    context.fill();
  });

const METAL: ColorType = [0.62, 0.65, 0.7];
const FRAME: ColorType = [0.12, 0.135, 0.16];

export class DeskAct implements SceneActInterface {
  private readonly viewProgram: Program;
  private readonly solidProgram: Program;
  private readonly decalProgram: Program;
  private readonly tableProgram: Program;
  private readonly steamProgram: Program;
  private readonly quad: Mesh;
  private readonly frame: Mesh;
  private readonly laptopBase: Mesh;
  private readonly laptopLid: Mesh;
  private readonly mug: Mesh;
  private readonly code: Texture;
  private readonly keyboard: Texture;

  constructor(private readonly gl: WebGL2RenderingContext) {
    const { halfWidth, bottom, top, z } = WINDOW;
    const upright = (x: number, width: number) =>
      ({ shape: box, color: FRAME, at: [x, bottom, z + 0.02], size: [width, top - bottom, 0.03] }) as const;
    const crossbar = (y: number, height: number, depth: number) =>
      ({ shape: box, color: FRAME, at: [0, y, z + depth], size: [halfWidth + 0.03, height, depth] }) as const;

    this.viewProgram = new Program(gl, VIEW_VERTEX, VIEW_FRAGMENT);
    this.solidProgram = new Program(gl, SOLID_VERTEX, SOLID_FRAGMENT);
    this.decalProgram = new Program(gl, DECAL_VERTEX, DECAL_FRAGMENT);
    this.tableProgram = new Program(gl, TABLE_VERTEX, TABLE_FRAGMENT);
    this.steamProgram = new Program(gl, STEAM_VERTEX, STEAM_FRAGMENT);
    this.quad = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
    this.frame = createSolid(gl, [
      upright(-halfWidth, 0.03),
      upright(-0.44, 0.014),
      upright(0.44, 0.014),
      upright(halfWidth, 0.03),
      crossbar(top, 0.05, 0.03),
      crossbar(bottom - 0.05, 0.05, 0.08),
    ]);
    this.laptopBase = createSolid(gl, [
      { shape: slab(LAPTOP.width, LAPTOP.depth, 0.05, LAPTOP.thickness), color: METAL },
    ]);
    this.laptopLid = createSolid(gl, [
      { shape: slab(LAPTOP.width, LAPTOP.height, 0.045, 0.009), color: [0.045, 0.05, 0.06] },
    ]);
    this.mug = createSolid(gl, [
      { shape: lathe([[0, 0], [0.082, 0], [0.09, 0.02], [0.09, 0.2], [0.083, 0.2], [0.08, 0.17]]), color: [0.8, 0.83, 0.86] },
      { shape: lathe([[0.081, 0.172], [0, 0.173]]), color: [0.1, 0.055, 0.035] },
    ]);
    this.code = new Texture(gl, paintCode());
    this.keyboard = new Texture(gl, paintKeyboard());
  }

  public draw({ uniforms, age }: SceneFrameInterface): void {
    const { gl } = this;
    const step = Math.floor(age / VIEW_SECONDS);
    const uMix = Math.max((age % VIEW_SECONDS) - VIEW_SECONDS + FADE_SECONDS, 0) / FADE_SECONDS;
    const [uFrom, uTo] = [step % DAYLIGHT.length, (step + 1) % DAYLIGHT.length];
    const room: Readonly<Record<string, UniformType>> = {
      ...uniforms,
      uFrom,
      uTo,
      uMix,
      uDaylight: DAYLIGHT[uFrom].map((value, channel) => value + (DAYLIGHT[uTo][channel] - value) * uMix),
      uPlace: [0, 0, 0],
      uTilt: 0,
    };
    const baseY = TABLE + LAPTOP.thickness + 0.012;
    const base = { ...room, uPlace: [0, baseY, LAPTOP.z], uTilt: FLAT };
    const lid = {
      ...room,
      uPlace: [
        0,
        baseY + LAPTOP.thickness + (Math.cos(LID_TILT) * LAPTOP.height) / 2,
        LAPTOP.z - LAPTOP.depth / 2 + (Math.sin(LID_TILT) * LAPTOP.height) / 2,
      ],
      uTilt: LID_TILT,
    };

    this.viewProgram.use(room);
    this.quad.draw();
    this.tableProgram.use(room);
    this.quad.draw();

    gl.enable(gl.DEPTH_TEST);
    this.drawSolid(this.frame, room);
    this.drawSolid(this.mug, { ...room, uPlace: [0.98, TABLE, 0.42] });
    this.drawSolid(this.laptopLid, lid);
    this.drawSolid(this.laptopBase, base);
    this.drawDecal(this.code, { ...lid, uSize: [LAPTOP.width - 0.05, LAPTOP.height - 0.06], uDepth: 0.0105, uIsScreen: 1 });
    this.drawDecal(this.keyboard, {
      ...base,
      uSize: [LAPTOP.width, LAPTOP.depth],
      uDepth: LAPTOP.thickness + 0.002,
      uIsScreen: 0,
    });
    gl.disable(gl.DEPTH_TEST);

    this.steamProgram.use(room);
    this.quad.draw();
  }

  private drawSolid(mesh: Mesh, uniforms: Readonly<Record<string, UniformType>>): void {
    this.solidProgram.use(uniforms);
    mesh.draw();
  }

  private drawDecal(texture: Texture, uniforms: Readonly<Record<string, UniformType>>): void {
    texture.bind();
    this.decalProgram.use(uniforms);
    this.quad.draw();
  }
}
