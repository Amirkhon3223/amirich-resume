import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { Program } from '../gl/program';
import { randomValues } from '../random-values';

const GRID_REACH = 10;
const BLOCK = 0.135;
const ISLAND_RADIUS = 1.32;
const PARK = { halfWidth: 1, from: -7, to: -2 } as const;

const CITY_VIEW = `
vec4 cityView(vec3 point) {
  return project(turned(point - vec3(0.0, 0.5, 0.0), vec2(uTime * 0.07 + uTurn.x * 1.5, 0.31 + uTurn.y)));
}
`;

const BUILDING_VERTEX = `${VERTEX_HEAD}${CITY_VIEW}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aPlace;
layout(location = 3) in vec2 aSize;
out vec3 vWall;
out vec3 vNormal;
out float vSeed;
out float vTop;

void main() {
  float reach = length(aPlace.xy);
  float rise = 1.0 - exp(-max(uAge - reach * 0.55, 0.0) * 3.2);
  float height = aPlace.z * rise * uPresence;
  vec3 point = vec3(aPlace.x, 0.0, aPlace.y) + vec3(aPosition.x * aSize.x, aPosition.y * height, aPosition.z * aSize.y);
  vWall = point;
  vNormal = aNormal;
  vSeed = aPlace.w;
  vTop = aPosition.y;
  gl_Position = cityView(point);
}`;

const BUILDING_FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vWall;
in vec3 vNormal;
in float vSeed;
in float vTop;

void main() {
  float along = abs(vNormal.x) > 0.5 ? vWall.z : vWall.x;
  vec2 cell = vec2(along / 0.0165, vWall.y / 0.024);
  vec2 inner = abs(fract(cell) - 0.5);
  float detail = 1.0 - smoothstep(0.35, 0.95, max(fwidth(cell.x), fwidth(cell.y)));
  float pane = (1.0 - smoothstep(0.24, 0.36, inner.x)) * (1.0 - smoothstep(0.24, 0.34, inner.y));
  float seed = hash2(floor(cell) + vSeed * 91.0 + vNormal.xz * 7.0);
  float blink = step(0.985, hash(floor(uTime * 0.5 + seed * 40.0) + seed * 13.0));
  float isLit = step(0.56 - vSeed * 0.2, seed) * (1.0 - blink);
  float windows = mix(0.24, pane * isLit * (0.7 + 0.9 * fract(seed * 17.0)), detail);

  vec3 warm = mix(vec3(1.0, 0.72, 0.38), vec3(0.72, 0.86, 1.0), step(0.82, fract(vSeed * 7.0 + seed)));
  float side = 0.55 + 0.45 * abs(vNormal.x);
  vec3 color = vec3(0.030, 0.037, 0.050) * side + vec3(0.10, 0.075, 0.045) * exp(-vWall.y * 9.0);
  color += warm * windows * side * (1.0 - abs(vNormal.y)) * (1.0 + uLight * 0.6);
  color += abs(vNormal.y) * vec3(0.045, 0.055, 0.072);
  outColor = vec4(color + grain() * 0.02, 1.0);
}`;

const GROUND_VERTEX = `${VERTEX_HEAD}${CITY_VIEW}
layout(location = 0) in vec2 aCorner;
out vec2 vGround;

void main() {
  vGround = aCorner * 1.7;
  gl_Position = cityView(vec3(vGround.x, 0.0, vGround.y));
}`;

const GROUND_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vGround;

float traffic(float along, float lane, float way) {
  float speed = (0.10 + 0.08 * hash(lane)) * way;
  float place = along * 9.0 - uTime * speed * 9.0 + hash(lane + 5.0) * 30.0;
  float isCar = step(0.45, hash(floor(place) + lane * 31.0));
  return isCar * exp(-pow((fract(place) - 0.5) * 7.0, 2.0));
}

void main() {
  vec2 block = vGround / ${BLOCK.toFixed(3)} + 0.5;
  vec2 street = abs(fract(block) - 0.5);
  vec2 near = smoothstep(0.38, 0.5, street);
  float reach = length(vGround);
  float inside = 1.0 - smoothstep(1.24, 1.42, reach);
  float opening = smoothstep(reach * 0.5, reach * 0.5 + 0.7, uAge);

  vec2 park = abs(vGround / ${BLOCK.toFixed(3)} - vec2(0.0, ${((PARK.from + PARK.to) / 2).toFixed(1)}));
  float isPark = step(park.x, ${(PARK.halfWidth + 0.45).toFixed(2)}) * step(park.y, ${((PARK.to - PARK.from) / 2 + 0.45).toFixed(2)});

  vec2 line = floor(block + 0.5);
  vec3 cars = vec3(1.0, 0.80, 0.52) * traffic(vGround.y, line.x, 1.0) * near.x;
  cars += vec3(1.0, 0.26, 0.18) * traffic(vGround.x, line.y + 40.0, -1.0) * near.y;
  vec3 color = vec3(0.16, 0.105, 0.05) * max(near.x, near.y) + cars * 1.1;

  float trees = noise(vec3(vGround * 34.0, 1.0));
  float lamps = smoothstep(0.80, 0.92, noise(vec3(vGround * 46.0, 7.0)));
  color = mix(color, vec3(0.018, 0.13, 0.075) * (0.5 + trees) + vec3(1.0, 0.8, 0.5) * lamps * 0.8, isPark);
  float alpha = inside * opening * uPresence;
  outColor = vec4(color * alpha * (1.0 + uLight * 0.5), alpha * 0.6);
}`;

const cube = (): { positions: number[]; normals: number[]; indices: number[] } => {
  const faces = [
    { normal: [0, 1, 0], corners: [[-1, 1, -1], [1, 1, -1], [-1, 1, 1], [1, 1, 1]] },
    { normal: [0, 0, 1], corners: [[-1, 0, 1], [1, 0, 1], [-1, 1, 1], [1, 1, 1]] },
    { normal: [0, 0, -1], corners: [[-1, 0, -1], [1, 0, -1], [-1, 1, -1], [1, 1, -1]] },
    { normal: [1, 0, 0], corners: [[1, 0, -1], [1, 0, 1], [1, 1, -1], [1, 1, 1]] },
    { normal: [-1, 0, 0], corners: [[-1, 0, -1], [-1, 0, 1], [-1, 1, -1], [-1, 1, 1]] },
  ];

  return {
    positions: faces.flatMap(({ corners }) => corners.flat()),
    normals: faces.flatMap(({ normal, corners }) => corners.flatMap(() => normal)),
    indices: faces.flatMap((_, face) => [0, 1, 2, 2, 1, 3].map((corner) => face * 4 + corner)),
  };
};

const buildings = (): { places: number[]; sizes: number[] } => {
  const side = GRID_REACH * 2 + 1;
  const random = randomValues(side * side * 4);
  const places: number[] = [];
  const sizes: number[] = [];

  for (let index = 0; index < side * side; index++) {
    const [column, row] = [(index % side) - GRID_REACH, Math.floor(index / side) - GRID_REACH];
    const [x, z] = [column * BLOCK, row * BLOCK];
    const isPark = Math.abs(column) <= PARK.halfWidth && row >= PARK.from && row <= PARK.to;

    if (isPark || Math.hypot(x, z) > ISLAND_RADIUS) {
      continue;
    }

    const [tall, wide, deep, seed] = random.subarray(index * 4, index * 4 + 4);
    const midtown = Math.exp(-(x ** 2 + (z - 0.08) ** 2) * 6);
    const downtown = Math.exp(-((x + 0.1) ** 2 + (z - 1.05) ** 2) * 14);
    const height = 0.07 + tall * 0.12 + tall ** 2 * (midtown * 1.5 + downtown * 0.85);
    const size = [0.034 + wide * 0.016, 0.034 + deep * 0.016];

    places.push(x, z, height, seed);
    sizes.push(...size);

    if (height > 0.5) {
      places.push(x, z, height * 1.16, seed, x, z, height * 1.42, seed);
      sizes.push(size[0] * 0.6, size[1] * 0.6, 0.004, 0.004);
    }
  }

  return { places, sizes };
};

export class CityAct implements SceneActInterface {
  private readonly buildingProgram: Program;
  private readonly groundProgram: Program;
  private readonly buildings: Mesh;
  private readonly ground: Mesh;

  constructor(private readonly gl: WebGL2RenderingContext) {
    const { positions, normals, indices } = cube();
    const { places, sizes } = buildings();

    this.buildingProgram = new Program(gl, BUILDING_VERTEX, BUILDING_FRAGMENT);
    this.groundProgram = new Program(gl, GROUND_VERTEX, GROUND_FRAGMENT);
    this.ground = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
    this.buildings = new Mesh(
      gl,
      gl.TRIANGLES,
      [
        { size: 3, data: new Float32Array(positions) },
        { size: 3, data: new Float32Array(normals) },
        { size: 4, isPerInstance: true, data: new Float32Array(places) },
        { size: 2, isPerInstance: true, data: new Float32Array(sizes) },
      ],
      new Uint16Array(indices),
    );
  }

  public draw({ uniforms }: SceneFrameInterface): void {
    const { gl } = this;
    this.groundProgram.use(uniforms);
    this.ground.draw();

    gl.enable(gl.DEPTH_TEST);
    this.buildingProgram.use(uniforms);
    this.buildings.draw();
    gl.disable(gl.DEPTH_TEST);
  }
}
