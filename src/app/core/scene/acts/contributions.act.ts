import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { Program } from '../gl/program';
import { box } from '../gl/solid';
import { randomValues } from '../random-values';

const PITCH = 0.103;
const LETTERS = [
  ['.##.', '#...', '#.##', '#..#', '.##.'],
  ['#', '#', '#', '#', '#'],
  ['###', '.#.', '.#.', '.#.', '.#.'],
  ['#..#', '#..#', '####', '#..#', '#..#'],
  ['#..#', '#..#', '#..#', '#..#', '.##.'],
  ['###.', '#..#', '###.', '#..#', '###.'],
] as const;
const WORD = LETTERS[0].map((_, row) => `.${LETTERS.map((letter) => letter[row]).join('.')}.`);
const WEEKS = WORD[0].length;
const ROWS = ['.'.repeat(WEEKS), ...WORD, '.'.repeat(WEEKS)];

const BOARD = `
vec3 boardPoint(vec3 point) {
  return turned(point, uTurn * vec2(0.7, 1.2) + vec2(0.06 + sin(uTime * 0.3) * 0.06, 0.92)) + vec3(0.0, 0.05, 0.0);
}
`;

const VERTEX = `${VERTEX_HEAD}${BOARD}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aDay;
out vec3 vNormal;
out vec3 vLocal;
out float vLevel;

void main() {
  float cycle = mod(uAge + 0.6, 9.0) - (aDay.x + 1.4) * 0.45;
  float word = smoothstep(0.7, 1.4, cycle) * (1.0 - smoothstep(6.0, 6.7, cycle));
  float wave = 0.5 + 0.5 * sin(aDay.x * 3.4 + aDay.y * 4.0 - uTime * 2.1);
  float busy = pow(fract(aDay.w * 7.0), 1.4) * (0.35 + 0.65 * wave);
  float shine = 0.88 + 0.12 * sin(uTime * 2.4 - aDay.x * 4.0);
  vLevel = mix(busy, aDay.z * shine, word);

  vec4 middle = project(boardPoint(vec3(aDay.x, 0.0, aDay.y)));
  vec2 pixel = vec2(middle.x, -middle.y) / middle.w * uViewport * 0.5 + uViewport * 0.5;
  float reach = distance(pixel, uCenter + vec2(uPointer.x, -uPointer.y) * uScale) / uScale;
  float touch = bell(reach / 0.24) + 0.35 * bell((reach - 0.42 - 0.08 * sin(uTime * 3.0)) / 0.10);
  vLevel = clamp(vLevel + touch * 0.45, 0.0, 1.15);

  float rise = 1.0 - exp(-max(uAge * 1.6 - (aDay.x + 1.4) * 0.7, 0.0) * 4.0);
  float height = (0.022 + vLevel * 0.20 + touch * 0.09) * rise;
  vNormal = aNormal;
  vLocal = aPosition;
  gl_Position = project(boardPoint(vec3(aDay.x, 0.0, aDay.y) + aPosition * vec3(0.043, height, 0.043)));
}`;

const FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vNormal;
in vec3 vLocal;
in float vLevel;

void main() {
  float level = vLevel * 4.0;
  vec3 color = mix(vec3(0.082, 0.102, 0.130), vec3(0.040, 0.250, 0.150), clamp(level, 0.0, 1.0));
  color = mix(color, vec3(0.020, 0.440, 0.205), clamp(level - 1.0, 0.0, 1.0));
  color = mix(color, vec3(0.150, 0.650, 0.255), clamp(level - 2.0, 0.0, 1.0));
  color = mix(color, vec3(0.270, 0.900, 0.370), clamp(level - 3.0, 0.0, 1.0));
  float isTop = step(0.5, vNormal.y);
  vec2 edge = max(abs(vLocal.xz), vec2(isTop < 0.5 ? abs(vLocal.y * 2.0 - 1.0) : 0.0));
  float bevel = smoothstep(0.80, 0.98, max(edge.x, edge.y)) * isTop;
  float light = isTop > 0.5 ? 1.05 : (0.34 + 0.22 * abs(vNormal.x)) * (0.45 + 0.55 * vLocal.y);
  color = color * light + color * bevel * 0.45;
  outColor = vec4((color * (1.0 + uLight * 0.4) + grain() * 0.012) * uPresence, uPresence);
}`;

const GLOW_VERTEX = `${VERTEX_HEAD}${BOARD}
layout(location = 0) in vec2 aCorner;
out vec2 vCorner;

void main() {
  vCorner = aCorner;
  gl_Position = project(boardPoint(vec3(aCorner.x * 2.1, -0.02, aCorner.y * 1.0)));
}`;

const GLOW_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vCorner;

void main() {
  float power = exp(-dot(vCorner, vCorner) * 4.2) * (1.0 - smoothstep(0.7, 1.0, length(vCorner)));
  outColor = vec4(vec3(0.10, 0.62, 0.28) * power * 0.42 * uPresence, 0.0);
}`;

export class ContributionsAct implements SceneActInterface {
  private readonly program: Program;
  private readonly glowProgram: Program;
  private readonly days: Mesh;
  private readonly glow: Mesh;

  constructor(private readonly gl: WebGL2RenderingContext) {
    const random = randomValues(WEEKS * ROWS.length);
    const days = ROWS.flatMap((row, rowIndex) =>
      [...row].flatMap((cell, week) => [
        (week - (WEEKS - 1) / 2) * PITCH,
        (rowIndex - (ROWS.length - 1) / 2) * PITCH,
        cell === '#' ? 1 : 0,
        random[rowIndex * WEEKS + week],
      ]),
    );

    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.glowProgram = new Program(gl, GLOW_VERTEX, GLOW_FRAGMENT);
    this.glow = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
    this.days = new Mesh(
      gl,
      gl.TRIANGLES,
      [
        { size: 3, data: new Float32Array(box.positions) },
        { size: 3, data: new Float32Array(box.normals) },
        { size: 4, isPerInstance: true, data: new Float32Array(days) },
      ],
      new Uint16Array(box.indices),
    );
  }

  public draw({ uniforms }: SceneFrameInterface): void {
    const { gl } = this;
    this.glowProgram.use(uniforms);
    this.glow.draw();
    gl.enable(gl.DEPTH_TEST);
    this.program.use(uniforms);
    this.days.draw();
    gl.disable(gl.DEPTH_TEST);
  }
}
