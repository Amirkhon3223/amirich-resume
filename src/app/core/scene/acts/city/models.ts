import type { ColorType, PointType } from '../../../interfaces/scene/scene.type';
import { blob } from '../../gl/blob';
import type { BoneInterface } from '../../gl/blob';
import { box, lathe, loft, reshape } from '../../gl/solid';
import type { ShapeInterface, SolidPartInterface } from '../../gl/solid';

type PartsType = readonly SolidPartInterface[];

export const WITH_DECAL = -1;
export const TRUCK = { back: -3.9, front: 1.5, floor: 1, top: 3.5, half: 1.2, rampFoot: -6.7 } as const;
export const CARRIAGE_WHEELS = [
  { x: -1, z: 0.72, radius: 0.62 },
  { x: -1, z: -0.72, radius: 0.62 },
  { x: 0.78, z: 0.66, radius: 0.46 },
  { x: 0.78, z: -0.66, radius: 0.46 },
] as const;

const RUBBER: ColorType = [0.03, 0.032, 0.036];
const CHROME: ColorType = [0.62, 0.65, 0.7];
const GLASS: ColorType = [0.05, 0.075, 0.11];
const IVORY: ColorType = [0.84, 0.82, 0.77];
const BRASS: ColorType = [0.72, 0.52, 0.24];
const VELVET: ColorType = [0.42, 0.045, 0.07];
const NAVY: ColorType = [0.035, 0.12, 0.29];
const RED: ColorType = [0.72, 0.05, 0.11];
const SKIN: ColorType = [0.55, 0.36, 0.26];
const IRON: ColorType = [0.045, 0.06, 0.055];

const block = (from: PointType, to: PointType, color: ColorType, glow = 0): SolidPartInterface => ({
  shape: box,
  color,
  glow,
  at: [(from[0] + to[0]) / 2, from[1], ((from[2] ?? 0) + (to[2] ?? 0)) / 2],
  size: [(to[0] - from[0]) / 2, to[1] - from[1], ((to[2] ?? 0) - (from[2] ?? 0)) / 2],
});

const mirrored = (part: (side: number) => PartsType): PartsType => [-1, 1].flatMap(part);

const onAxle = (shape: ShapeInterface): ShapeInterface => reshape(shape, ([x, y, z = 0]) => [x, z, y]);

const tyre = (radius: number, x: number, z: number): PartsType => [
  {
    shape: onAxle(lathe([[radius * 0.62, -0.13], [radius * 0.94, -0.13], [radius, -0.08], [radius, 0.08], [radius * 0.94, 0.13], [radius * 0.62, 0.13]], 28)),
    color: RUBBER,
    at: [x, radius, z],
  },
  {
    shape: onAxle(lathe([[0, -0.09], [radius * 0.3, -0.12], [radius * 0.62, -0.1], [radius * 0.62, 0.1], [radius * 0.3, 0.12], [0, 0.09]], 20)),
    color: CHROME,
    at: [x, radius, z],
  },
];

const legs = (points: (side: number) => readonly PointType[], radii: readonly number[]): readonly BoneInterface[] =>
  [-1, 1].flatMap((side) => {
    const joints = points(side);
    return joints.slice(1).map((to, index) => ({ from: joints[index], to, radius: radii[index], endRadius: radii[index + 1] }));
  });

export const horseParts = (): PartsType => [
  {
    shape: blob(
      [
        { from: [-0.42, 1.27], to: [0.45, 1.24], radius: 0.33, endRadius: 0.32 },
        { from: [-0.62, 1.32], radius: 0.33 },
        { from: [0.55, 1.33], radius: 0.31 },
        { from: [0.62, 1.42], to: [1.1, 2.0], radius: 0.25, endRadius: 0.135 },
        { from: [1.12, 2.03], to: [1.52, 1.7], radius: 0.135, endRadius: 0.08 },
        { from: [1.2, 1.92], radius: 0.13 },
        { from: [1.04, 2.1, 0.06], to: [1.05, 2.27, 0.07], radius: 0.036, endRadius: 0.012 },
        { from: [1.04, 2.1, -0.06], to: [1.05, 2.27, -0.07], radius: 0.036, endRadius: 0.012 },
        ...legs((side) => [[0.52, 1.1, side * 0.17], [0.55, 0.58, side * 0.17], [0.53, 0.16, side * 0.17], [0.56, 0.06, side * 0.17]], [0.15, 0.068, 0.048, 0.07]),
        ...legs((side) => [[-0.6, 1.15, side * 0.17], [-0.74, 0.6, side * 0.17], [-0.68, 0.16, side * 0.17], [-0.65, 0.06, side * 0.17]], [0.2, 0.072, 0.05, 0.07]),
      ],
      0.045,
      0.1,
    ),
    color: [0.5, 0.47, 0.44],
  },
  {
    shape: blob(
      [
        { from: [0.58, 1.72], to: [0.98, 2.2], radius: 0.07, endRadius: 0.06 },
        { from: [1.04, 2.2], to: [1.18, 2.1], radius: 0.05, endRadius: 0.03 },
        { from: [-0.9, 1.46], to: [-1.1, 1.2], radius: 0.06, endRadius: 0.09 },
        { from: [-1.1, 1.2], to: [-1.12, 0.62], radius: 0.09, endRadius: 0.035 },
      ],
      0.04,
    ),
    color: [0.13, 0.11, 0.1],
  },
  ...mirrored((side) => [
    block([-0.95, 1.14, side * 0.345 - 0.012], [0.75, 1.2, side * 0.345 + 0.012], [0.08, 0.05, 0.04]),
  ]),
  { shape: reshape(lathe([[0.3, -0.05], [0.37, 0], [0.3, 0.05]], 28), ([x, y, z = 0]) => [y + x * 0.2, x, z]), color: [0.09, 0.055, 0.04], at: [0.58, 1.42, 0] },
];

const sitter = (at: PointType, coat: ColorType): PartsType => [
  {
    shape: blob(
      [
        { from: [0, 0], to: [0, 0.46], radius: 0.17, endRadius: 0.16 },
        { from: [0.02, 0.02, 0.1], to: [0.42, 0.04, 0.1], radius: 0.1, endRadius: 0.075 },
        { from: [0.02, 0.02, -0.1], to: [0.42, 0.04, -0.1], radius: 0.1, endRadius: 0.075 },
        { from: [0, 0.42, 0.18], to: [0.3, 0.22, 0.14], radius: 0.065, endRadius: 0.05 },
        { from: [0, 0.42, -0.18], to: [0.3, 0.22, -0.14], radius: 0.065, endRadius: 0.05 },
      ],
      0.05,
    ),
    color: coat,
    at,
  },
  { shape: blob([{ from: [0, 0.66], to: [0.02, 0.78], radius: 0.095, endRadius: 0.11 }], 0.04), color: SKIN, at },
];

export const carriageParts = (): PartsType => [
  {
    shape: loft(
      [[-1.42, 1.62, 1.4], [-1.3, 1.6, 1.08], [-1, 1.44, 0.82], [-0.6, 1.16, 0.7], [-0.1, 1.02, 0.66], [0.35, 1.06, 0.7], [0.7, 1.3, 0.84], [0.95, 1.56, 1.1], [1.05, 1.6, 1.38]],
      0.56,
    ),
    color: IVORY,
  },
  { shape: loft([[-1.28, 1.7, 1.5], [-1.05, 1.7, 1.3], [-0.98, 1.22, 1.2], [-0.45, 1.24, 1.1]], 0.48), color: VELVET },
  { shape: loft([[0.42, 1.26, 1.1], [0.8, 1.26, 1.2], [0.84, 1.66, 1.3], [0.98, 1.68, 1.5]], 0.48), color: VELVET },
  {
    shape: loft([[-1.7, 1.86, 1.5], [-1.62, 2.18, 1.7], [-1.38, 2.42, 2.28], [-1.0, 2.55, 2.47], [-0.55, 2.55, 2.48], [-0.2, 2.44, 2.39]], 0.62),
    color: VELVET,
  },
  ...mirrored((side) => [
    block([-1.4, 1.2, side * 0.565 - 0.006], [1, 1.23, side * 0.565 + 0.006], BRASS),
    block([-0.24, 1.0, side * 0.6 - 0.015], [-0.2, 2.42, side * 0.6 + 0.015], BRASS),
    block([1.0, 1.05, side * 0.38 - 0.022], [3.75, 1.1, side * 0.38 + 0.022], [0.16, 0.09, 0.05]),
    block([1.02, 1.5, side * 0.62 - 0.06], [1.14, 1.72, side * 0.62 + 0.06], [1, 0.78, 0.42], 1.5),
    block([1.0, 1.72, side * 0.62 - 0.075], [1.16, 1.77, side * 0.62 + 0.075], BRASS),
  ]),
  block([-1.1, 0.58, -0.7], [-0.9, 0.66, 0.7], BRASS),
  block([0.7, 0.42, -0.64], [0.86, 0.5, 0.64], BRASS),
  block([1.02, 1.42, -0.42], [1.5, 1.52, 0.42], [0.12, 0.07, 0.05]),
  block([1.42, 0.98, -0.42], [1.5, 1.42, 0.42], IVORY),
  ...sitter([1.2, 1.64, 0], [0.05, 0.06, 0.09]),
  { shape: lathe([[0.17, 0], [0.17, 0.015], [0.105, 0.02], [0.11, 0.25], [0, 0.252]], 20), color: [0.03, 0.03, 0.04], at: [1.21, 2.5, 0] },
  ...sitter([-0.86, 1.36, 0.22], [0.52, 0.1, 0.16]),
  ...sitter([-0.86, 1.36, -0.22], [0.12, 0.22, 0.34]),
];

export const carriageWheelParts = (): PartsType => [
  { shape: onAxle(lathe([[0.9, -0.05], [1, -0.05], [1, 0.05], [0.9, 0.05], [0.9, -0.05]], 40)), color: BRASS },
  { shape: onAxle(lathe([[0, -0.12], [0.13, -0.1], [0.13, 0.1], [0, 0.12]], 16)), color: BRASS },
  ...Array.from({ length: 12 }, (_, spoke): SolidPartInterface => {
    const [cos, sin] = [Math.cos((spoke / 12) * Math.PI * 2), Math.sin((spoke / 12) * Math.PI * 2)];
    const turn = ([x, y, z = 0]: PointType): PointType => [x * cos - y * sin, x * sin + y * cos, z];
    return {
      shape: reshape({ ...box, positions: box.positions.map((value, index) => value * [0.022, 0.92, 0.022][index % 3]) }, turn),
      color: IVORY,
    };
  }),
];

export const truckParts = (): PartsType => {
  const { back, front, floor, top, half } = TRUCK;
  const white: ColorType = [0.86, 0.89, 0.93];

  return [
    ...mirrored((side) => [
      block([back, floor, side * half - 0.03], [front, top, side * half + 0.03], [1, 1, 1], WITH_DECAL),
      block([2.25, 1.75, side * 1.005 - 0.01], [3.0, 2.5, side * 1.005 + 0.01], GLASS),
      block([3.5, 0.98, side * 0.78 - 0.17], [3.6, 1.24, side * 0.78 + 0.17], [1, 0.95, 0.82], 1.7),
      block([back - 0.03, 0.72, side * 0.98 - 0.16], [back, 0.92, side * 0.98 + 0.16], [1, 0.07, 0.05], 1.1),
      block([2.95, 1.7, side * 1.2 - 0.07], [3.06, 2.35, side * 1.2 + 0.07], RUBBER),
      block([-3.6, 0.45, side * 1.12 - 0.02], [1.2, 0.95, side * 1.12 + 0.02], [0.16, 0.18, 0.21]),
      ...tyre(0.5, 2.55, side * 0.9),
      ...tyre(0.5, -2.35, side * 0.93),
      ...[back + 0.1, -1.2, front - 0.1].map((x) =>
        block([x - 0.05, top - 0.02, side * (half + 0.03) - 0.02], [x + 0.05, top + 0.05, side * (half + 0.03) + 0.02], [1, 0.55, 0.12], 1.3),
      ),
    ]),
    block([back, top - 0.02, -half - 0.03], [front, top + 0.03, half + 0.03], white),
    block([back, floor - 0.12, -half], [front, floor, half], [0.3, 0.32, 0.35]),
    block([front - 0.05, floor, -half], [front, top, half], white),
    block([back + 0.3, top - 0.1, -0.5], [front - 0.6, top - 0.05, 0.5], [1, 0.9, 0.72], 1.6),
    block([-3.8, 0.62, -0.5], [3.2, 0.9, 0.5], RUBBER),
    {
      shape: loft([[1.62, 2.72, 0.62], [2.5, 2.8, 0.62], [3.02, 2.66, 0.62], [3.46, 1.66, 0.62], [3.55, 1.5, 0.62], [3.57, 0.7, 0.62]], 1),
      color: NAVY,
    },
    { shape: loft([[3.05, 2.62, 2.5], [3.47, 1.68, 1.6]], 0.9), color: GLASS },
    block([3.56, 0.5, -1.02], [3.7, 0.86, 1.02], CHROME),
    block([3.55, 1.02, -0.5], [3.6, 1.34, 0.5], [0.12, 0.14, 0.17]),
    block([3.565, 1.42, -0.62], [3.6, 1.5, 0.62], RED),
    { shape: loft([[TRUCK.rampFoot, 0.05, 0], [back, floor + 0.03, floor - 0.06]], 0.62), color: [0.42, 0.45, 0.49] },
    ...[[-0.2, 0.5, 0.9], [-0.2, -0.4, 0.75], [0.7, 0.1, 1.1], [0.75, -0.8, 1.4], [-0.1, 0.45, 1.6]].map(([x, z, height], index) =>
      block([x - 0.4, index === 4 ? floor + 0.9 : floor, z - 0.4], [x + 0.4, floor + height, z + 0.4], [0.55, 0.36, 0.19]),
    ),
  ];
};

export const carParts = (paint: ColorType, isTaxi: boolean): PartsType => [
  {
    shape: loft([[-2.42, 0.78, 0.4], [-2.32, 0.98, 0.3], [-1.5, 1.04, 0.28], [0.95, 1.0, 0.28], [2.05, 0.86, 0.3], [2.38, 0.68, 0.34], [2.44, 0.6, 0.4]], 0.92),
    color: paint,
  },
  { shape: loft([[-1.85, 1.03, 1], [-1.15, 1.44, 1], [0.2, 1.46, 1], [1.02, 1.0, 0.98]], 0.76), color: GLASS },
  { shape: loft([[-1.2, 1.47, 1.42], [-0.9, 1.52, 1.43], [0.0, 1.52, 1.44], [0.24, 1.48, 1.43]], 0.74), color: paint },
  ...mirrored((side) => [
    ...tyre(0.35, 1.45, side * 0.82),
    ...tyre(0.35, -1.45, side * 0.82),
    block([2.36, 0.58, side * 0.66 - 0.16], [2.45, 0.7, side * 0.66 + 0.16], [1, 0.95, 0.82], 1.8),
    block([-2.44, 0.74, side * 0.68 - 0.18], [-2.36, 0.88, side * 0.68 + 0.18], [1, 0.06, 0.05], 1.3),
    block([-0.42, 1.02, side * 0.77 - 0.01], [-0.34, 1.46, side * 0.77 + 0.01], paint),
  ]),
  ...(isTaxi ? [block([-0.55, 1.52, -0.28], [-0.35, 1.68, 0.28], [1, 0.9, 0.62], 1.5)] : []),
];

const personParts = (jacket: ColorType, trousers: ColorType, isCarrying: boolean): PartsType => [
  {
    shape: blob(
      [
        { from: [0, 0.98], to: [0, 1.1], radius: 0.15, endRadius: 0.155 },
        ...legs((side) => [[0, 0.95, side * 0.1], [0.01, 0.5, side * 0.1], [-0.01, 0.1, side * 0.1], [0.1, 0.05, side * 0.1]], [0.105, 0.075, 0.055, 0.05]),
      ],
      0.04,
    ),
    color: trousers,
  },
  {
    shape: blob(
      [
        { from: [0, 1.12], to: [0, 1.42], radius: 0.165, endRadius: 0.17 },
        ...legs(
          (side) =>
            isCarrying
              ? [[0, 1.42, side * 0.2], [0.1, 1.14, side * 0.25], [0.4, 1.1, side * 0.19]]
              : [[0, 1.42, side * 0.2], [-0.03, 1.14, side * 0.25], [0.06, 0.9, side * 0.24]],
          [0.07, 0.055, 0.045],
        ),
      ],
      0.04,
    ),
    color: jacket,
  },
  { shape: blob([{ from: [0, 1.62], to: [0.02, 1.71], radius: 0.09, endRadius: 0.105 }], 0.035), color: SKIN },
];

export const moverParts = (): PartsType => [
  ...personParts(RED, NAVY, true),
  { shape: lathe([[0.112, 0], [0.108, 0.07], [0.07, 0.115], [0, 0.125]], 18), color: NAVY, at: [0.01, 1.71, 0] },
  block([0.08, 1.71, -0.08], [0.22, 1.73, 0.08], NAVY),
];

export const studentParts = (jacket: ColorType): PartsType => [
  ...personParts(jacket, [0.05, 0.06, 0.09], false),
  { shape: blob([{ from: [-0.03, 1.75], to: [-0.04, 1.66], radius: 0.112, endRadius: 0.09 }], 0.035), color: [0.05, 0.035, 0.03] },
  block([-0.34, 1.0, -0.14], [-0.17, 1.42, 0.14], [0.1, 0.42, 0.42]),
];

export const crateParts = (): PartsType => [
  block([-0.3, 0, -0.28], [0.3, 0.48, 0.28], [0.6, 0.4, 0.21]),
  block([-0.302, 0, -0.045], [0.302, 0.484, 0.045], [0.78, 0.62, 0.4]),
];

export const lampParts = (height: number): PartsType => [
  { shape: lathe([[0.16, 0], [0.15, 0.3], [0.07, 0.5], [0.05, height * 0.6], [0.045, height - 0.12], [0.12, height - 0.06], [0.12, height]], 14), color: IRON },
  { shape: lathe([[0.1, height], [0.2, height + 0.18], [0.21, height + 0.34], [0.12, height + 0.5]], 14), color: [1, 0.86, 0.6], glow: 1.7 },
  { shape: lathe([[0.16, height + 0.48], [0.08, height + 0.6], [0.015, height + 0.72]], 14), color: IRON },
];

export const benchParts = (): PartsType => [
  ...[0, 1, 2].map((slat) => block([-0.95, 0.46, slat * 0.15 - 0.2], [0.95, 0.5, slat * 0.15 - 0.08], [0.17, 0.11, 0.07])),
  ...[0, 1, 2].map((slat) => block([-0.95, 0.6 + slat * 0.14, 0.24], [0.95, 0.7 + slat * 0.14, 0.27], [0.17, 0.11, 0.07])),
  ...[-0.8, 0, 0.8].map((x) => block([x - 0.03, 0, -0.2], [x + 0.03, 0.96, 0.3], IRON)),
];

export const bridgeParts = (): PartsType => {
  const half = 13;
  const deck = (x: number): number => 3.2 - (x / half) ** 2 * 2.3;
  const spots = Array.from({ length: 27 }, (_, index) => index - half);
  const stone: ColorType = [0.62, 0.6, 0.56];

  return [
    { shape: loft(spots.map((x) => [x, deck(x), Math.max(deck(x) - 0.45 - (x / half) ** 4 * 2, -0.4)] as const), 2), color: stone },
    ...mirrored((side) => [
      {
        shape: loft(spots.map((x) => [x, deck(x) + 1.08, deck(x) + 0.96] as const), 0.07),
        color: stone,
        at: [0, 0, side * 1.9] as const,
      },
      ...spots.map((x) => block([x - 0.06, deck(x) - 0.05, side * 1.9 - 0.05], [x + 0.06, deck(x) + 1, side * 1.9 + 0.05], stone)),
    ]),
  ];
};
