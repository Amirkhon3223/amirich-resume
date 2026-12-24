import type { GlyphInterface, SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import type { ColorType } from '../../interfaces/scene/scene.type';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { paintCanvas } from '../gl/paint';
import { Program } from '../gl/program';
import { randomValues } from '../random-values';

const PARTICLE_COUNT = 14000;
const CANVAS_SIZE = 512;
const SCALE = 1.16;
const GLYPH_SECONDS = 3.6;
const MORPH_SECONDS = 1.1;
const GRAIN_DELAY = 0.35;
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
  float share = clamp((uStep - aGrain.x * ${GRAIN_DELAY}) / ${1 - GRAIN_DELAY}, 0.0, 1.0);
  share = share * share * (3.0 - 2.0 * share);
  float flight = sin(share * 3.14159265);
  float angle = aGrain.y * 6.2831853 + share * 4.0;
  vec3 point = vec3(mix(aFrom, aTo, share), (aGrain.z - 0.5) * 0.16);
  point += vec3(cos(angle), sin(angle * 1.3), sin(angle)) * flight * (0.12 + 0.40 * aGrain.w);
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
  outColor = vec4(vColor * spot(0.18) * uPresence * (1.0 + uLight * 0.6), 0.0);
}`;

const scatterOver = ({ paint }: GlyphInterface): Float32Array => {
  const canvas = paintCanvas(CANVAS_SIZE, CANVAS_SIZE, (context) => {
    context.fillStyle = context.strokeStyle = '#fff';
    context.lineCap = 'round';
    paint(context);
  });
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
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

const blend = (from: ColorType, to: ColorType, share: number): ColorType => {
  const [red, green, blue] = from.map((value, index) => value + (to[index] - value) * share);
  return [red, green, blue];
};

interface FlightInterface {
  readonly name: string;
  readonly since: number;
  readonly fromColor: ColorType;
}

export class SwarmAct implements SceneActInterface {
  private readonly program: Program;
  private readonly mesh: Mesh;
  private readonly grains = randomValues(PARTICLE_COUNT * 4);
  private readonly targets = new Map<string, Float32Array>();
  private from: Float32Array;
  private flight: FlightInterface;

  constructor(
    gl: WebGL2RenderingContext,
    private readonly glyphs: Readonly<Record<string, GlyphInterface>>,
    private readonly slides: readonly string[] = Object.keys(glyphs),
  ) {
    const [name] = slides;
    this.from = this.targetOf(name);
    this.flight = { name, since: -MORPH_SECONDS, fromColor: glyphs[name].color };
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.mesh = new Mesh(gl, gl.POINTS, [
      { size: 2, data: this.from.slice() },
      { size: 2, data: this.from.slice() },
      { size: 4, data: this.grains },
    ]);
  }

  public draw({ time, detail, isStill, uniforms }: SceneFrameInterface): void {
    const name = this.nameAt(time, detail);

    if (name !== this.flight.name) {
      this.flyTo(name, time);
    }

    this.program.use({
      ...uniforms,
      uStep: isStill ? 1 : this.stepAt(time),
      uFromColor: this.flight.fromColor,
      uToColor: this.glyphs[name].color,
    });
    this.mesh.draw();
  }

  private nameAt(time: number, detail = ''): string {
    if (detail in this.glyphs) {
      return detail;
    }

    const { name, since } = this.flight;
    return time - since < GLYPH_SECONDS ? name : this.slides[(this.slides.indexOf(name) + 1) % this.slides.length];
  }

  private stepAt(time: number): number {
    return Math.min(Math.max((time - this.flight.since) / MORPH_SECONDS, 0), 1);
  }

  private flyTo(name: string, time: number): void {
    const { name: before, fromColor } = this.flight;
    const step = this.stepAt(time);
    const reached = this.targetOf(before);

    this.from = this.from.map((value, index) => {
      const grain = this.grains[Math.floor(index / 2) * 4];
      const share = Math.min(Math.max((step - grain * GRAIN_DELAY) / (1 - GRAIN_DELAY), 0), 1);
      return value + (reached[index] - value) * share * share * (3 - 2 * share);
    });
    this.flight = {
      name,
      since: time,
      fromColor: blend(fromColor, this.glyphs[before].color, step),
    };
    this.mesh.update(0, this.from);
    this.mesh.update(1, this.targetOf(name));
  }

  private targetOf(name: string): Float32Array {
    const target = this.targets.get(name) ?? scatterOver(this.glyphs[name]);
    this.targets.set(name, target);
    return target;
  }
}
