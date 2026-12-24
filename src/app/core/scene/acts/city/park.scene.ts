import type { SceneFrameInterface } from '../../../interfaces/scene/scene.interfaces';
import type { ColorType, PointType } from '../../../interfaces/scene/scene.type';
import { Mesh } from '../../gl/mesh';
import { Program } from '../../gl/program';
import { randomValues } from '../../random-values';
import type { Foliage, GroveInterface, TreeInterface } from './foliage';
import type { HaloInterface, Halos } from './halos';
import type { ModelPainter, PoseInterface, UniformsType } from './model-painter';
import { LAMP_HEIGHT } from './model-shelf';
import type { ModelNameType, ModelShelf } from './model-shelf';
import { CARRIAGE_WHEELS } from './models';
import {
  BANK,
  BANK_FRAGMENT,
  FAR_SHORE,
  FLAT_VERTEX,
  LAMP_LAP,
  LEAF_FRAGMENT,
  LEAF_VERTEX,
  PARK_METRE,
  SKY_FRAGMENT,
  SKY_VERTEX,
  WATER_FRAGMENT,
} from './park.shaders';

const SHOT = { aim: [1.25, 2.15, 0], range: 14.6, focal: 3.75, yaw: -0.36, pitch: 0.04 } as const;
const ARRIVAL = 2.2;
const DRIVE_SPEED = 1.7;
const STRIDE = 2.5;
const CARRIAGE_X = -1.4;
const HORSE_X = CARRIAGE_X + 2.75;
const LAP = LAMP_LAP * 4;
const LAMP_Z = -4.3;
const LAMP_LIGHT: ColorType = [1, 0.72, 0.4];
const DUSK_LAMP = [-0.42, 0.7, 0.62] as const;
const FALLING_LEAVES = 70;
const FAR_LAMPS = 9;
const HORIZON = -640;

const treesOf = (count: number, seed: number, tree: (random: Float32Array, index: number) => TreeInterface): readonly TreeInterface[] => {
  const random = randomValues((count + seed) * 4);
  return Array.from({ length: count }, (_, index) => tree(random.subarray((index + seed) * 4, (index + seed) * 4 + 4), index));
};

const scaled = ({ x, z, height, tone }: TreeInterface): TreeInterface => ({
  x: x * PARK_METRE,
  z: z * PARK_METRE,
  height: height * PARK_METRE,
  tone,
});

const NEAR_TREES = treesOf(3, 3, ([shift, deep, tall, tone], index) => ({
  x: (index * LAP) / 3 + shift * 7,
  z: -7.6 - deep * 2.4,
  height: 12 + tall * 2.5,
  tone,
})).map(scaled);

const FAR_TREES = [
  ...treesOf(34, 11, ([shift, deep, tall, tone], index) => ({
    x: -118 + index * 5.2 + shift * 4,
    z: FAR_SHORE - 2 - deep * 9,
    height: 8 + tall * 6,
    tone,
  })),
  ...treesOf(46, 60, ([shift, deep, tall, tone], index) => ({
    x: -118 + index * 3.9 + shift * 3,
    z: FAR_SHORE - 1 - deep * 3,
    height: 2.6 + tall * 2.6,
    tone: tone * 0.7,
  })),
].map(scaled);

const BRIDGE: PointType = [-19, 0.1, -47];

const metres = ([x, y, z = 0]: PointType): readonly [number, number, number] => [x * PARK_METRE, y * PARK_METRE, z * PARK_METRE];

export class ParkScene {
  private readonly skyProgram: Program;
  private readonly waterProgram: Program;
  private readonly bankProgram: Program;
  private readonly leafProgram: Program;
  private readonly quad: Mesh;
  private readonly fallingLeaves: Mesh;
  private readonly nearTrees: GroveInterface;
  private readonly farTrees: GroveInterface;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly painter: ModelPainter,
    private readonly shelf: ModelShelf,
    private readonly halos: Halos,
    private readonly foliage: Foliage,
  ) {
    this.skyProgram = new Program(gl, SKY_VERTEX, SKY_FRAGMENT);
    this.waterProgram = new Program(gl, FLAT_VERTEX, WATER_FRAGMENT);
    this.bankProgram = new Program(gl, FLAT_VERTEX, BANK_FRAGMENT);
    this.leafProgram = new Program(gl, LEAF_VERTEX, LEAF_FRAGMENT);
    this.quad = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
    this.fallingLeaves = new Mesh(gl, gl.TRIANGLE_STRIP, [
      Mesh.corners,
      { size: 4, data: randomValues(FALLING_LEAVES * 4), isPerInstance: true },
    ]);
    this.nearTrees = foliage.plant(NEAR_TREES);
    this.farTrees = foliage.plant(FAR_TREES);
  }

  public draw({ uniforms, time, turn, presence }: SceneFrameInterface, share: number): void {
    const { gl } = this;
    const drive = time * DRIVE_SPEED;
    const park: UniformsType = {
      ...uniforms,
      uPresence: presence * share,
      uAim: metres(SHOT.aim),
      uRange: SHOT.range * PARK_METRE * (1 + (1 - share) * ARRIVAL),
      uFocal: SHOT.focal,
      uShot: [SHOT.yaw + turn.x * 0.34, SHOT.pitch + turn.y * 0.16],
      uLamp: DUSK_LAMP,
      uDrive: drive,
    };

    gl.clear(gl.DEPTH_BUFFER_BIT);
    this.drawFarShore(park);
    this.drawReflections(park, drive);
    this.bankProgram.use({ ...park, uArea: [-90, BANK - 0.5, 90, 60] });
    this.quad.draw();
    gl.enable(gl.DEPTH_TEST);
    this.foliage.draw(this.nearTrees, park, { ground: [0, 0, 0], offset: -drive * PARK_METRE, lap: LAP * PARK_METRE });
    this.drawPromenade(park, drive);
    this.drawCarriage(park, drive);
    gl.disable(gl.DEPTH_TEST);
    this.leafProgram.use(park);
    this.fallingLeaves.draw();
  }

  private drawFarShore(park: UniformsType): void {
    const { gl } = this;
    this.drawSky(park, 0);

    [true, false].forEach((isMirrored) => {
      if (isMirrored) {
        this.drawSky(park, 1);
      }

      gl.enable(gl.DEPTH_TEST);
      this.foliage.draw(this.farTrees, park, { ground: [0, 0, 0], isMirrored });
      this.place('bridge', park, { at: BRIDGE, yaw: 0.12, isMirrored });
      gl.disable(gl.DEPTH_TEST);

      if (isMirrored) {
        this.waterProgram.use({ ...park, uArea: [-1100, HORIZON, 700, BANK + 1] });
        this.quad.draw();
        gl.clear(gl.DEPTH_BUFFER_BIT);
      }
    });

    this.light(
      Array.from({ length: FAR_LAMPS }, (_, index) => index * 13 - 100).flatMap((x) => [
        { at: [x, 2.6, FAR_SHORE + 3], radius: 3.2, color: LAMP_LIGHT },
        { at: [x, -3.4, FAR_SHORE + 3], radius: 2.6, color: [0.42, 0.28, 0.15] },
      ]),
      park,
    );
  }

  private drawSky(park: UniformsType, uMirror: number): void {
    this.skyProgram.use({ ...park, uMirror });
    this.quad.draw();
  }

  private drawReflections(park: UniformsType, drive: number): void {
    const { gl } = this;
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    this.drawVehicle(park, drive, true);
    gl.disable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
  }

  private drawPromenade(park: UniformsType, drive: number): void {
    const wrapped = (x: number): number => ((((x - drive + LAP / 2) % LAP) + LAP) % LAP) - LAP / 2;
    const spots = [0, 1, 2, 3].map((index) => index * LAMP_LAP);

    spots.forEach((spot) => {
      this.place('lamp', park, { at: [wrapped(spot), 0, LAMP_Z] });
      this.place('bench', park, { at: [wrapped(spot + LAMP_LAP / 2), 0, LAMP_Z - 0.6], yaw: Math.PI });
    });
    this.light(
      spots.map((spot) => ({ at: [wrapped(spot), LAMP_HEIGHT + 0.25, LAMP_Z], radius: 3.4, color: LAMP_LIGHT })),
      park,
    );
  }

  private drawCarriage(park: UniformsType, drive: number): void {
    [
      { x: CARRIAGE_X, halfLength: 2, halfWidth: 1.05 },
      { x: HORSE_X, halfLength: 1.35, halfWidth: 0.62 },
    ].forEach(({ x, halfLength, halfWidth }) =>
      this.painter.drawShadow({ at: metres([x, 0, 0]), size: PARK_METRE }, park, halfLength, halfWidth),
    );

    this.drawVehicle(park, drive, false);
    this.light(
      [-0.62, 0.62].map((z) => ({ at: [CARRIAGE_X + 1.08, 1.62, z], radius: 1.1, color: LAMP_LIGHT })),
      park,
    );
  }

  private drawVehicle(park: UniformsType, drive: number, isMirrored: boolean): void {
    const sway = Math.sin(drive * 1.9) * 0.012;
    this.place('horse', park, { at: [HORSE_X, 0, 0], motion: 'horse', phase: drive * STRIDE, isMirrored });
    this.place('carriage', park, { at: [CARRIAGE_X, sway, 0], isMirrored });
    CARRIAGE_WHEELS.forEach(({ x, z, radius }) =>
      this.place('carriageWheel', park, {
        at: [CARRIAGE_X + x, radius, z],
        size: radius,
        motion: 'wheel',
        phase: -drive / radius,
        isMirrored,
      }),
    );
  }

  private place(name: ModelNameType, park: UniformsType, { at, size = 1, ...pose }: Omit<PoseInterface, 'size'> & { size?: number }): void {
    this.painter.draw(this.shelf.take(name), park, { ...pose, at: metres(at), size: size * PARK_METRE });
  }

  private light(halos: readonly HaloInterface[], park: UniformsType): void {
    this.halos.draw(
      halos.map(({ at, radius, color }) => ({ at: metres(at), radius: radius * PARK_METRE, color })),
      park,
    );
  }
}
