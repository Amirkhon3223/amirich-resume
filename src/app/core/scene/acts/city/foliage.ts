import { FRAGMENT_HEAD, VERTEX_HEAD } from '../../gl/glsl';
import { Mesh } from '../../gl/mesh';
import { paintCanvas } from '../../gl/paint';
import { Program } from '../../gl/program';
import { Texture } from '../../gl/texture';
import { randomValues } from '../../random-values';
import { CITY_VIEW } from './city-view.shader';
import type { UniformsType } from './model-painter';

export interface TreeInterface {
  readonly x: number;
  readonly z: number;
  readonly height: number;
  readonly tone: number;
}

interface FoliageLookInterface {
  readonly ground: readonly number[];
  readonly offset?: number;
  readonly lap?: number;
  readonly isMirrored?: boolean;
}

export interface GroveInterface {
  readonly leaves: Mesh;
  readonly trunks: Mesh;
}

const LEAF_CARDS = 230;
const CROWN = [
  [0.02, 0.86, 0.02, 0.13],
  [-0.11, 0.75, 0.05, 0.15],
  [0.14, 0.77, -0.06, 0.14],
  [-0.23, 0.58, -0.02, 0.13],
  [0.25, 0.6, 0.06, 0.13],
  [0.02, 0.62, 0.14, 0.16],
  [0.01, 0.6, -0.15, 0.15],
] as const;
const TRUNK_SIDES = 7;
const CARD = 256;

const TREE_PLACE = `${CITY_VIEW}
layout(location = 2) in vec4 aTree;
uniform vec3 uGround;
uniform float uOffset;
uniform float uLap;
uniform float uMirror;

vec3 rooted(vec3 point) {
  float x = uLap > 0.0 ? mod(aTree.x + uOffset + uLap * 0.5, uLap) - uLap * 0.5 : aTree.x;
  float sway = sin(uTime * 0.9 + aTree.w * 20.0 + point.y * 2.0) * 0.012 * point.y * point.y;
  vec3 world = uGround + vec3(x, 0.0, aTree.y) + (point + vec3(sway, 0.0, 0.0)) * aTree.z;
  world.y *= mix(1.0, -1.0, uMirror);
  return world;
}
`;

const LEAF_VERTEX = `${VERTEX_HEAD}${TREE_PLACE}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aLeaf;
out vec2 vPlace;
out vec3 vShade;

void main() {
  vec3 center = rooted(aLeaf.xyz);
  float turn = aLeaf.w * 40.0 + sin(uTime * 1.4 + aLeaf.w * 50.0) * 0.07;
  vPlace = aCorner * 0.5 + 0.5;
  vec3 green = vec3(0.045, 0.105, 0.050);
  vec3 gold = vec3(0.42, 0.215, 0.045);
  vec3 rust = vec3(0.34, 0.085, 0.035);
  float tone = fract(aTree.w * 7.3) + (aLeaf.w - 0.5) * 0.25;
  vec3 leaf = tone < 0.45 ? mix(green, gold, smoothstep(0.2, 0.45, tone) * 0.35) : mix(gold, rust, smoothstep(0.62, 0.95, tone));
  float up = (aLeaf.y - 0.66) / 0.34;
  float glow = smoothstep(0.75, 0.30, aLeaf.y);
  vShade = leaf * (0.42 + 0.40 * up + 0.35 * aLeaf.w) + leaf * vec3(1.6, 1.25, 0.85) * glow * 0.95;
  gl_Position = facing(center, rolled(aCorner * 0.082 * aTree.z * (0.75 + aLeaf.w * 0.6), turn));
}`;

const LEAF_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vPlace;
in vec3 vShade;
uniform sampler2D uLeaves;
uniform float uMirror;

void main() {
  vec4 leaves = texture(uLeaves, vPlace);
  float cover = smoothstep(0.25, 0.6, leaves.a) * uPresence;
  if (cover < 0.05) {
    discard;
  }
  vec3 color = vShade * (0.45 + leaves.r / max(leaves.a, 0.01) * 1.1) * mix(1.0 + uLight * 0.3, 0.55, uMirror);
  outColor = vec4(color, cover);
}`;

const TRUNK_VERTEX = `${VERTEX_HEAD}${TREE_PLACE}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
out vec3 vNormal;
out float vHeight;

void main() {
  vNormal = aNormal;
  vHeight = aPosition.y;
  gl_Position = cityView(rooted(aPosition));
}`;

const TRUNK_FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vNormal;
in float vHeight;
uniform vec3 uLamp;

void main() {
  float key = max(dot(normalize(vNormal), normalize(uLamp * vec3(1.0, 0.3, 1.0))), 0.0);
  vec3 color = vec3(0.085, 0.066, 0.055) * (0.35 + key * 1.5) * (1.4 - vHeight);
  outColor = vec4(color * uPresence, uPresence);
}`;

const branch = (from: readonly number[], to: readonly number[], radius: number, endRadius: number): number[][] => {
  const ring = (center: readonly number[], size: number, side: number): number[] => {
    const angle = (side / TRUNK_SIDES) * Math.PI * 2;
    return [center[0] + Math.cos(angle) * size, center[1], center[2] + Math.sin(angle) * size, Math.cos(angle), 0, Math.sin(angle)];
  };

  return Array.from({ length: TRUNK_SIDES }).flatMap((_, side) => {
    const [a, b] = [ring(from, radius, side), ring(from, radius, side + 1)];
    const [c, d] = [ring(to, endRadius, side), ring(to, endRadius, side + 1)];
    return [a, b, c, c, b, d];
  });
};

const trunkFaces = (): number[][] => [
  ...branch([0, 0, 0], [0.012, 0.42, 0], 0.03, 0.017),
  ...branch([0.012, 0.4, 0], [-0.1, 0.72, 0.04], 0.015, 0.004),
  ...branch([0.012, 0.42, 0], [0.12, 0.76, -0.05], 0.015, 0.004),
  ...branch([0.012, 0.41, 0], [0.02, 0.88, 0.02], 0.014, 0.003),
  ...branch([0.005, 0.3, 0], [0.15, 0.56, 0.09], 0.01, 0.003),
];

const paintLeaves = (): HTMLCanvasElement =>
  paintCanvas(CARD, CARD, (context) => {
    const random = randomValues(95 * 5);

    Array.from({ length: 95 }).forEach((_, leaf) => {
      const [turn, reach, spin, tone, size] = random.subarray(leaf * 5, leaf * 5 + 5);
      const distance = Math.sqrt(reach) * CARD * 0.42;
      const shade = Math.round(70 + tone * 185);
      context.save();
      context.translate(CARD / 2 + Math.cos(turn * 6.28) * distance, CARD / 2 + Math.sin(turn * 6.28) * distance);
      context.rotate(spin * 6.28);
      context.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
      context.beginPath();
      context.ellipse(0, 0, 9 + size * 8, 4 + size * 4, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    });
  });

const leafCards = (): number[] => {
  const random = randomValues(LEAF_CARDS * 5);

  return Array.from({ length: LEAF_CARDS }).flatMap((_, card) => {
      const [turn, rise, reach, pick, tone] = random.subarray(card * 5, card * 5 + 5);
      const [x, y, z, radius] = CROWN[Math.floor(pick * CROWN.length)];
      const height = rise * 2 - 1;
      const size = radius * (0.5 + 0.5 * Math.sqrt(reach));
      const ring = Math.sqrt(1 - height ** 2) * size;
      return [x + Math.cos(turn * 6.28) * ring, y + height * size * 0.78, z + Math.sin(turn * 6.28) * ring, tone];
    });
};

export class Foliage {
  private readonly leafProgram: Program;
  private readonly trunkProgram: Program;
  private readonly cards: Texture;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.leafProgram = new Program(gl, LEAF_VERTEX, LEAF_FRAGMENT);
    this.trunkProgram = new Program(gl, TRUNK_VERTEX, TRUNK_FRAGMENT);
    this.cards = new Texture(gl, paintLeaves());
  }

  public plant(trees: readonly TreeInterface[]): GroveInterface {
    const { gl } = this;
    const [cards, trunk] = [leafCards(), trunkFaces()];
    const treesFor = (count: number): Float32Array =>
      new Float32Array(trees.flatMap(({ x, z, height, tone }) => Array.from({ length: count }).flatMap(() => [x, z, height, tone])));
    const repeated = (data: readonly number[]): Float32Array => new Float32Array(trees.flatMap(() => data));

    return {
      leaves: new Mesh(gl, gl.TRIANGLE_STRIP, [
        Mesh.corners,
        { size: 4, data: repeated(cards), isPerInstance: true },
        { size: 4, data: treesFor(LEAF_CARDS), isPerInstance: true },
      ]),
      trunks: new Mesh(gl, gl.TRIANGLES, [
        { size: 3, data: repeated(trunk.flatMap((vertex) => vertex.slice(0, 3))) },
        { size: 3, data: repeated(trunk.flatMap((vertex) => vertex.slice(3))) },
        { size: 4, data: treesFor(trunk.length) },
      ]),
    };
  }

  public draw(
    { leaves, trunks }: GroveInterface,
    city: UniformsType,
    { ground, offset = 0, lap = 0, isMirrored = false }: FoliageLookInterface,
  ): void {
    const { gl } = this;
    const look = { ...city, uGround: ground, uOffset: offset, uLap: lap, uMirror: isMirrored ? 1 : 0 };
    this.trunkProgram.use(look);
    trunks.draw();

    this.cards.bind();
    gl.disable(gl.BLEND);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    this.leafProgram.use(look);
    leaves.draw();
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.enable(gl.BLEND);
  }
}
