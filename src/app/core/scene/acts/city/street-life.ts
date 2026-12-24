import type { ColorType, PointType } from '../../../interfaces/scene/scene.type';
import { fillLine, paintCanvas } from '../../gl/paint';
import { Texture } from '../../gl/texture';
import { STREET } from './city-plan';
import type { CityPlaceInterface } from './city-plan';
import { Foliage } from './foliage';
import type { GroveInterface } from './foliage';
import type { HaloInterface, Halos } from './halos';
import type { ModelPainter, MotionType, UniformsType } from './model-painter';
import { LAMP_HEIGHT } from './model-shelf';
import type { ModelNameType, ModelShelf } from './model-shelf';
import { TRUCK } from './models';

type SpotType = readonly [x: number, height: number, away: number];

interface ActorInterface {
  readonly model: ModelNameType;
  readonly spot: SpotType;
  readonly yaw?: number;
  readonly motion?: MotionType;
  readonly phase?: number;
  readonly shadow?: readonly [halfLength: number, halfWidth: number];
}

interface CastInterface {
  readonly actors: readonly ActorInterface[];
  readonly lights: readonly (Omit<HaloInterface, 'at'> & { readonly spot: SpotType })[];
}

interface StrollInterface {
  readonly spot: SpotType;
  readonly yaw: number;
}

const { metre } = STREET;
const LAMP_LIGHT: ColorType = [1, 0.74, 0.42];
const HEADLIGHT: ColorType = [0.95, 0.88, 0.72];
const TAIL_LIGHT: ColorType = [0.9, 0.1, 0.06];
const DECAL = { width: 1080, height: 500 } as const;
const PARKED = { x: 1.9, away: 4.6 } as const;
const CAR_REACH = 34;
const STEP_RATE = 5.2;
const LOADING_SPEED = 1.15;
const LOADING_PATH: readonly SpotType[] = [
  [0, 0, 0.1],
  [-1.2, 0, 1.6],
  [-5.6, 0, 2.2],
  [-6.6, 0, 3.6],
  [PARKED.x + TRUCK.rampFoot, 0, PARKED.away],
  [PARKED.x + TRUCK.back, TRUCK.floor, PARKED.away],
  [PARKED.x - 1.2, TRUCK.floor, PARKED.away],
];

const lengthBetween = (from: SpotType, to: SpotType): number => Math.hypot(...from.map((value, axis) => to[axis] - value));

const strollAlong = (path: readonly SpotType[], distance: number): StrollInterface => {
  let left = distance;

  for (let index = 1; index < path.length; index++) {
    const [from, to] = [path[index - 1], path[index]];
    const length = lengthBetween(from, to);

    if (left <= length || index === path.length - 1) {
      const share = Math.min(left / length, 1);
      const [x, height, away] = from.map((value, axis) => value + (to[axis] - value) * share);
      return { spot: [x, height, away], yaw: Math.atan2(to[2] - from[2], to[0] - from[0]) };
    }

    left -= length;
  }

  return { spot: path[0], yaw: 0 };
};

const LOADING_LENGTH = LOADING_PATH.slice(1).reduce((sum, spot, index) => sum + lengthBetween(LOADING_PATH[index], spot), 0);

const mover = (time: number, order: number): readonly ActorInterface[] => {
  const trip = (time * LOADING_SPEED + order * LOADING_LENGTH * 0.66) % (LOADING_LENGTH * 2);
  const isCarrying = trip < LOADING_LENGTH;
  const { spot, yaw } = strollAlong(LOADING_PATH, isCarrying ? trip : LOADING_LENGTH * 2 - trip);
  const heading = isCarrying ? yaw : yaw + Math.PI;
  const [x, height, away] = spot;
  const reach = 0.48;

  return [
    { model: 'mover', spot, yaw: heading, motion: 'walk', phase: time * STEP_RATE + order * 2, shadow: [0.42, 0.34] },
    ...(isCarrying
      ? ([
          { model: 'crate', spot: [x + Math.cos(heading) * reach, height + 0.98, away + Math.sin(heading) * reach], yaw: heading },
        ] as const)
      : []),
  ];
};

const traffic = (time: number, speed: number, shift: number): number =>
  ((((time * speed + shift) % (CAR_REACH * 2)) + CAR_REACH * 2) % (CAR_REACH * 2)) - CAR_REACH;

const driving = (model: 'taxi' | 'car', x: number, away: number, way: 1 | -1): CastInterface => ({
  actors: [{ model, spot: [x, 0, away], yaw: way > 0 ? 0 : Math.PI, shadow: [2.8, 1.25] }],
  lights: [-0.66, 0.66].flatMap((side) => [
    { spot: [x + way * 2.5, 0.64, away + side] as const, radius: 1.1, color: HEADLIGHT },
    { spot: [x - way * 2.45, 0.8, away + side] as const, radius: 0.5, color: TAIL_LIGHT },
  ]),
});

const lamp = (x: number, away: number): CastInterface => ({
  actors: [{ model: 'lamp', spot: [x, 0, away], shadow: [0.3, 0.3] }],
  lights: [{ spot: [x, LAMP_HEIGHT + 0.25, away], radius: 2.2, color: LAMP_LIGHT }],
});

const student = (model: 'student' | 'teacher', time: number, order: number): ActorInterface => {
  const way = order % 2 ? 1 : -1;
  const x = ((time * 1.05 + order * 6.1) % 22) - 11;
  return {
    model,
    spot: [x * way, 0, 1.3 + order * 0.42],
    yaw: way > 0 ? 0 : Math.PI,
    motion: 'walk',
    phase: time * STEP_RATE + order,
    shadow: [0.4, 0.32],
  };
};

const casts: Readonly<Record<string, (time: number) => readonly CastInterface[]>> = {
  movers: (time) => [
    {
      actors: [
        { model: 'truck', spot: [PARKED.x, 0, PARKED.away], shadow: [4.6, 1.7] },
        ...[0, 1, 2].flatMap((order) => mover(time, order)),
        ...([[-2.6, 0, 0.7], [-3.3, 0, 0.75], [-2.95, 0.48, 0.72], [2.7, 0, 0.7], [3.35, 0, 0.8]] as const).map(
          (spot, order): ActorInterface => ({ model: 'crate', spot, yaw: order * 0.35, shadow: spot[1] ? undefined : [0.42, 0.42] }),
        ),
      ],
      lights: [
        ...[-0.78, 0.78].map((side) => ({ spot: [PARKED.x + 3.7, 1.1, PARKED.away + side] as const, radius: 1.3, color: HEADLIGHT })),
        { spot: [PARKED.x + TRUCK.back + 0.6, 3, PARKED.away], radius: 2.2, color: LAMP_LIGHT },
      ],
    },
    lamp(-7.6, 1.6),
    lamp(6.4, 1.6),
    driving('car', traffic(time, -5.5, 8), 9.6, -1),
  ],
  school: (time) => [
    { actors: [student('student', time, 0), student('teacher', time, 1), student('teacher', time, 2), student('student', time, 3)], lights: [] },
    lamp(-3.4, 2.5),
    lamp(7.6, 2.5),
    driving('taxi', 4.4, 4.1, 1),
    driving('taxi', traffic(time, 5, 62), 6.9, 1),
    driving('taxi', traffic(time, -6, 22), 8.9, -1),
    driving('car', traffic(time, 5, 30), 6.9, 1),
  ],
};

const paintDecal = (): HTMLCanvasElement =>
  paintCanvas(DECAL.width, DECAL.height, (context) => {
    const { width, height } = DECAL;
    context.fillStyle = '#eef2f6';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#c40d23';
    context.fillRect(0, height - 92, width, 26);
    context.fillStyle = '#06254f';
    context.fillRect(0, height - 60, width, 60);
    fillLine(context, 'MERIDIAN', { x: width / 2, y: 160, width: width * 0.8, size: 190 });
    context.fillStyle = '#c40d23';
    fillLine(context, 'MOVING SERVICES', { x: width / 2, y: 310, width: width * 0.8, size: 84, weight: 700 });
  });

export class StreetLife {
  private readonly decal: Texture;
  private readonly trees: GroveInterface;

  constructor(
    gl: WebGL2RenderingContext,
    private readonly painter: ModelPainter,
    private readonly shelf: ModelShelf,
    private readonly halos: Halos,
    private readonly foliage: Foliage,
  ) {
    this.decal = new Texture(gl, paintDecal());
    this.trees = foliage.plant(
      [-5.7, 5.7].map((x, index) => ({ x: x * metre, z: -2.6 * metre, height: 5.2 * metre, tone: 0.02 + index * 0.015 })),
    );
  }

  public draw(name: string, place: CityPlaceInterface, city: UniformsType, time: number, isMirrored: boolean): void {
    const scene = casts[name]?.(time) ?? [];
    const { x, front } = place;
    const locate = ([along, height, away]: SpotType): PointType => [x + along * metre, height * metre, front - away * metre];
    const actors = scene.flatMap((cast) => cast.actors);
    this.decal.bind();

    if (!isMirrored) {
      actors.forEach(({ spot, yaw, shadow }) => {
        if (shadow) {
          this.painter.drawShadow({ at: locate(spot), yaw, size: metre }, city, ...shadow);
        }
      });
    }

    actors.forEach(({ model, spot, ...pose }) =>
      this.painter.draw(this.shelf.take(model), city, { ...pose, at: locate(spot), size: metre, isMirrored }),
    );

    if (name === 'school') {
      this.foliage.draw(this.trees, city, { ground: [x, 0, front], isMirrored });
    }

    if (!isMirrored) {
      this.halos.draw(
        scene.flatMap(({ lights }) => lights).map(({ spot, radius, color }) => ({ at: locate(spot), radius: radius * metre, color })),
        city,
      );
    }
  }
}
