import { Works } from '../../data/projects.data';
import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import type { UniformType } from '../../interfaces/scene/scene.type';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { Program } from '../gl/program';
import { createSolid, slab } from '../gl/solid';
import { Texture } from '../gl/texture';

interface DeviceInterface {
  readonly name: 'desktop' | 'phone';
  readonly size: readonly [width: number, height: number];
  readonly visibleShare: number;
  readonly radius: number;
  readonly bezel: number;
  readonly depth: number;
  readonly place: readonly [x: number, y: number, z: number];
  readonly lean: number;
}

interface ShownWorkInterface {
  readonly index: number;
  readonly textures: readonly Texture[];
}

const DEVICES: readonly DeviceInterface[] = [
  {
    name: 'desktop',
    size: [2.02, 1.27],
    visibleShare: 800 / 2400,
    radius: 0.05,
    bezel: 0.02,
    depth: 0.022,
    place: [-0.16, 0.16, -0.25],
    lean: 0.2,
  },
  {
    name: 'phone',
    size: [0.5, 1.06],
    visibleShare: 1690 / 3400,
    radius: 0.085,
    bezel: 0.018,
    depth: 0.03,
    place: [0.86, -0.17, 0.5],
    lean: -0.3,
  },
];
const TOUR_SECONDS = 6.5;
const FLIP_SECONDS = 0.9;
const MANUAL_SECONDS = 5;
const CACHE_SIZE = 3;

const DEVICE_VIEW = `
uniform vec2 uSize;
uniform float uDepth;
uniform vec3 uPlace;
uniform float uLean;
uniform float uFlip;
uniform float uMirror;

vec3 placed(vec3 point) {
  vec3 local = turned(point, vec2(uLean + uFlip, 0.0));
  float arrival = 1.0 - exp(-uAge * 3.2);
  vec3 world = local + uPlace * vec3(1.0, 1.0, mix(3.0, 1.0, arrival));
  world.y += sin(uTime * 0.8 + uPlace.x * 3.0) * 0.018 - (1.0 - arrival) * 0.5;
  world.y = mix(world.y, -1.72 - world.y, uMirror);
  return turned(world, uTurn * vec2(0.9, 1.4) + vec2(0.0, 0.06));
}
`;

const SCREEN_VERTEX = `${VERTEX_HEAD}${DEVICE_VIEW}
layout(location = 0) in vec2 aCorner;
out vec2 vPoint;
out vec3 vNormal;
out float vHeight;

void main() {
  vPoint = aCorner * uSize * 0.5;
  vec3 point = placed(vec3(vPoint, uDepth + 0.001));
  vNormal = normalize(turned(turned(vec3(0.0, 0.0, 1.0), vec2(uLean + uFlip, 0.0)), uTurn));
  vHeight = vPoint.y / uSize.y + 0.5;
  gl_Position = project(point);
}`;

const SCREEN_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vPoint;
in vec3 vNormal;
in float vHeight;
uniform sampler2D uImage;
uniform vec2 uSize;
uniform float uRadius;
uniform float uBezel;
uniform float uShare;
uniform float uScroll;
uniform float uMirror;

float slab(vec2 point, vec2 halfSize, float radius) {
  vec2 outside = abs(point) - halfSize + radius;
  return length(max(outside, 0.0)) + min(max(outside.x, outside.y), 0.0) - radius;
}

void main() {
  float border = slab(vPoint, uSize * 0.5, uRadius);
  float inner = slab(vPoint, uSize * 0.5 - uBezel, max(uRadius - uBezel, 0.004));
  float soft = fwidth(border);
  vec2 view = vPoint / (uSize - uBezel * 2.0) + 0.5;
  vec2 place = vec2(view.x, (1.0 - view.y) * uShare + uScroll * (1.0 - uShare));
  vec3 page = texture(uImage, clamp(place, 0.0, 1.0)).rgb;

  float sheen = bell((vPoint.x * 0.8 + vPoint.y + vNormal.x * 2.6 - 0.25) * 3.4) * 0.055;
  vec3 color = mix(page * 0.94 + sheen, vec3(0.018, 0.020, 0.024), smoothstep(-soft, soft, inner));
  color += vec3(0.30, 0.34, 0.38) * (1.0 - smoothstep(0.0, soft * 1.8, abs(border + soft)));
  color *= 1.0 + uLight * 0.12;
  float shape = 1.0 - smoothstep(-soft, soft, border);
  float alpha = shape * uPresence * mix(1.0, 0.30 * smoothstep(0.62, 0.0, vHeight), uMirror);
  outColor = vec4(color * alpha, alpha);
}`;

const RIM_VERTEX = `${VERTEX_HEAD}${DEVICE_VIEW}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
out vec3 vNormal;

void main() {
  vNormal = turned(turned(aNormal, vec2(uLean + uFlip, 0.0)), uTurn);
  gl_Position = project(placed(aPosition));
}`;

const RIM_FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vNormal;

void main() {
  vec3 normal = normalize(vNormal);
  float key = pow(max(dot(normal, normalize(vec3(-0.5, 0.75, 0.45))), 0.0), 3.0);
  float fill = max(dot(normal, normalize(vec3(0.9, 0.1, 0.4))), 0.0);
  vec3 color = vec3(0.10, 0.11, 0.13) + vec3(0.78, 0.84, 0.90) * key + vec3(0.20, 0.24, 0.30) * fill;
  outColor = vec4(color * uPresence, uPresence);
}`;

const AURA_VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec2 aCorner;
out vec2 vCorner;

void main() {
  vCorner = aCorner;
  gl_Position = project(turned(vec3(aCorner * vec2(2.1, 1.5) + vec2(0.0, 0.1), -0.7), uTurn));
}`;

const AURA_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vCorner;
uniform sampler2D uImage;
uniform float uScroll;

void main() {
  vec2 place = vec2(vCorner.x * 0.4 + 0.5, uScroll * 0.6 + 0.2 - vCorner.y * 0.12);
  vec3 tone = textureLod(uImage, place, 8.0).rgb;
  float grey = dot(tone, vec3(0.333));
  vec3 color = max(mix(vec3(grey), tone, 1.9), 0.0);
  float falloff = 1.0 - smoothstep(0.15, 1.0, length(vCorner));
  outColor = vec4(color * falloff * falloff * 0.42 * uPresence * (1.0 + uLight * 0.6) + grain() * 0.012 * falloff, 0.0);
}`;

const loadTexture = async (gl: WebGL2RenderingContext, source: string): Promise<Texture> => {
  const image = new Image();
  image.src = source;
  await image.decode();
  return new Texture(gl, image);
};

export class WorksAct implements SceneActInterface {
  private readonly screenProgram: Program;
  private readonly rimProgram: Program;
  private readonly auraProgram: Program;
  private readonly quad: Mesh;
  private readonly rims: readonly Mesh[];
  private readonly loaded = new Map<number, ShownWorkInterface>();
  private readonly loading = new Set<number>();

  private shown?: ShownWorkInterface;
  private next?: ShownWorkInterface;
  private flip = 1;
  private scroll = 0;
  private scrollGoal = 0;
  private lastWheel = 0;
  private manualUntil = -1;
  private shownSince = 0;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly onLoad: () => void,
  ) {
    this.screenProgram = new Program(gl, SCREEN_VERTEX, SCREEN_FRAGMENT);
    this.rimProgram = new Program(gl, RIM_VERTEX, RIM_FRAGMENT);
    this.auraProgram = new Program(gl, AURA_VERTEX, AURA_FRAGMENT);
    this.quad = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
    this.rims = DEVICES.map(({ size, radius, depth }) =>
      createSolid(gl, [{ shape: slab(...size, radius, depth), color: [0, 0, 0] }]),
    );
    this.load(0);
  }

  public draw(frame: SceneFrameInterface): void {
    const tour = Math.floor(frame.age / TOUR_SECONDS) % Works.length;
    this.request(frame.detail === undefined ? tour : Number(frame.detail), frame);
    this.turnPages(frame);

    if (!this.shown) {
      return;
    }

    this.scrollPages(frame);
    this.shown.textures[0].bind();
    this.auraProgram.use({ ...frame.uniforms, uScroll: this.scroll });
    this.quad.draw();

    [1, 0].forEach((uMirror) => DEVICES.forEach((device, index) => this.drawDevice(frame, device, index, uMirror)));
  }

  private drawDevice({ uniforms }: SceneFrameInterface, device: DeviceInterface, index: number, uMirror: number): void {
    const angle = (this.flip - 1) * Math.PI;
    const values: Readonly<Record<string, UniformType>> = {
      ...uniforms,
      uMirror,
      uSize: device.size,
      uDepth: device.depth,
      uPlace: device.place,
      uLean: device.lean,
      uFlip: this.flip < 0.5 ? angle + Math.PI : angle,
      uRadius: device.radius,
      uBezel: device.bezel,
      uShare: device.visibleShare,
      uScroll: this.scroll,
    };

    if (!uMirror) {
      this.rimProgram.use(values);
      this.rims[index].draw();
    }

    this.shown?.textures[index].bind();
    this.screenProgram.use(values);
    this.quad.draw();
  }

  private turnPages({ seconds, time, isStill }: SceneFrameInterface): void {
    const before = this.flip;
    this.flip = isStill ? 1 : Math.min(this.flip + seconds / FLIP_SECONDS, 1);

    if (this.next && (isStill || (before < 0.5 && this.flip >= 0.5))) {
      this.shown = this.next;
      this.next = undefined;
      this.shownSince = time;
      this.scroll = this.scrollGoal = 0;
      this.manualUntil = -1;
    }
  }

  private scrollPages({ seconds, time, wheel, isStill }: SceneFrameInterface): void {
    if (wheel !== this.lastWheel) {
      this.scrollGoal = Math.min(Math.max(this.scrollGoal + wheel - this.lastWheel, 0), 1);
      this.lastWheel = wheel;
      this.manualUntil = time + MANUAL_SECONDS;
    } else if (time > this.manualUntil) {
      const wave = 0.5 - 0.5 * Math.cos(Math.max(time - this.shownSince - 1, 0) * 0.42);
      this.scrollGoal += (wave * 0.92 - this.scrollGoal) * Math.min(seconds * 1.6, 1);
    }

    this.scroll += (this.scrollGoal - this.scroll) * (isStill ? 1 : Math.min(seconds * 9, 1));
  }

  private request(index: number, { time }: SceneFrameInterface): void {
    if (index === (this.next ?? this.shown)?.index) {
      return;
    }

    const work = this.loaded.get(index);

    if (!work) {
      this.load(index);
    } else if (!this.shown) {
      this.shown = work;
      this.shownSince = time;
    } else if (this.flip === 1) {
      this.next = work;
      this.flip = 0;
    }
  }

  private async load(index: number): Promise<void> {
    if (this.loading.has(index)) {
      return;
    }

    this.loading.add(index);
    const textures = await Promise.all(
      DEVICES.map(({ name }) => loadTexture(this.gl, `${Works[index].image}-${name}.webp`)),
    );
    this.loading.delete(index);
    this.loaded.set(index, { index, textures });
    this.forgetOldest();
    this.onLoad();
  }

  private forgetOldest(): void {
    const spare = [...this.loaded.values()].filter((work) => work !== this.shown && work !== this.next);

    if (this.loaded.size > CACHE_SIZE && spare.length > 1) {
      spare[0].textures.forEach((texture) => texture.dispose());
      this.loaded.delete(spare[0].index);
    }
  }
}
