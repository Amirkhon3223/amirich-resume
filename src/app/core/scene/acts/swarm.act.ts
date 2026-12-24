import type { GlyphInterface, SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { Program } from '../gl/program';
import { randomValues } from '../random-values';

const PARTICLE_COUNT = 9000;
const CANVAS_SIZE = 512;
const SCALE = 1.16;
const GLYPH_SECONDS = 3.2;
const PIXEL_STEP = 2;

const VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec2 aFrom;
layout(location = 1) in vec2 aTo;
layout(location = 2) in vec4 aGrain;
uniform float uStep;
uniform vec3 uFromColor;
uniform vec3 uToColor;
out vec3 vColor;

void main() {
  float share = clamp((uStep - aGrain.x * 0.35) / 0.65, 0.0, 1.0);
  share = share * share * (3.0 - 2.0 * share);
  float flight = sin(share * 3.14159265);
  float angle = aGrain.y * 6.2831853 + share * 4.0;
  vec3 point = vec3(mix(aFrom, aTo, share), (aGrain.z - 0.5) * 0.16);
  point += vec3(cos(angle), sin(angle * 1.3), sin(angle)) * flight * (0.25 + 0.65 * aGrain.w);
  point += vec3(sin(uTime * 1.1 + aGrain.y * 40.0), cos(uTime * 0.9 + aGrain.z * 40.0), 0.0) * 0.008;
  point = turned(point, uTurn);

  vec2 away = point.xy - uPointer;
  float push = 1.0 - smoothstep(0.0, 0.42, length(away));
  point.xy += normalize(away + 0.0001) * push * push * 0.26;
  point.z += push * 0.4;

  float spark = step(0.94, aGrain.w);
  vColor = mix(uFromColor, uToColor, share) * (0.50 + 0.45 * aGrain.x + spark * 0.8) + spark * 0.25 + push * 0.25;
  gl_Position = project(point);
  gl_PointSize = (uScale / 300.0 * 1.7 + 0.9 + spark * 1.5) * uPixelRatio * (1.0 + point.z * 0.3);
}`;

const FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vColor;

void main() {
  float dot = smoothstep(0.5, 0.18, length(gl_PointCoord - 0.5));
  outColor = vec4(vColor * dot * uPresence * (1.0 + uLight * 0.6), 0.0);
}`;

const scatterOver = ({ paint }: GlyphInterface): Float32Array => {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_SIZE;
  canvas.height = CANVAS_SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.fillStyle = context.strokeStyle = '#fff';
  context.lineCap = 'round';
  paint(context);

  const { data } = context.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  const inked: (readonly [number, number])[] = [];

  for (let y = 0; y < CANVAS_SIZE; y += PIXEL_STEP) {
    for (let x = 0; x < CANVAS_SIZE; x += PIXEL_STEP) {
      if (data[(y * CANVAS_SIZE + x) * 4 + 3] > 128) {
        inked.push([x, y]);
      }
    }
  }

  const random = randomValues(PARTICLE_COUNT * 3);
  return new Float32Array(
    Array.from({ length: PARTICLE_COUNT }).flatMap((_, index) => {
      const [pick, shiftX, shiftY] = random.subarray(index * 3, index * 3 + 3);
      const [x, y] = inked[Math.floor(pick * inked.length)];
      return [
        (((x + shiftX * PIXEL_STEP) / CANVAS_SIZE) * 2 - 1) * SCALE,
        (1 - ((y + shiftY * PIXEL_STEP) / CANVAS_SIZE) * 2) * SCALE,
      ];
    }),
  );
};

export class SwarmAct implements SceneActInterface {
  private readonly program: Program;
  private readonly mesh: Mesh;
  private readonly targets: readonly Float32Array[];
  private activeIndex = -1;

  constructor(
    gl: WebGL2RenderingContext,
    private readonly glyphs: readonly GlyphInterface[],
  ) {
    this.targets = glyphs.map(scatterOver);
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.mesh = new Mesh(gl, gl.POINTS, [
      { size: 2, data: this.targets[0].slice() },
      { size: 2, data: this.targets[0].slice() },
      { size: 4, data: randomValues(PARTICLE_COUNT * 4) },
    ]);
  }

  public draw({ age, uniforms }: SceneFrameInterface): void {
    const index = Math.floor(age / GLYPH_SECONDS);
    const [from, to] = [Math.max(index - 1, 0), index].map((step) => step % this.glyphs.length);

    if (index !== this.activeIndex) {
      this.activeIndex = index;
      this.mesh.update(0, this.targets[from]);
      this.mesh.update(1, this.targets[to]);
    }

    this.program.use({
      ...uniforms,
      uStep: Math.min(((age % GLYPH_SECONDS) / GLYPH_SECONDS) * 2, 1),
      uFromColor: this.glyphs[from].color,
      uToColor: this.glyphs[to].color,
    });
    this.mesh.draw();
  }
}
