import type { ColorType, PointType } from '../../interfaces/scene/scene.type';
import { Mesh } from './mesh';

export interface ShapeInterface {
  readonly positions: readonly number[];
  readonly normals: readonly number[];
  readonly indices: readonly number[];
}

export interface SolidPartInterface {
  readonly shape: ShapeInterface;
  readonly color: ColorType;
  readonly glow?: number;
  readonly at?: PointType;
  readonly size?: PointType;
}

const CORNER_STEPS = 10;

const FACES = [
  { normal: [0, 1, 0], corners: [[-1, 1, -1], [1, 1, -1], [-1, 1, 1], [1, 1, 1]] },
  { normal: [0, 0, 1], corners: [[-1, 0, 1], [1, 0, 1], [-1, 1, 1], [1, 1, 1]] },
  { normal: [0, 0, -1], corners: [[-1, 0, -1], [1, 0, -1], [-1, 1, -1], [1, 1, -1]] },
  { normal: [1, 0, 0], corners: [[1, 0, -1], [1, 0, 1], [1, 1, -1], [1, 1, 1]] },
  { normal: [-1, 0, 0], corners: [[-1, 0, -1], [-1, 0, 1], [-1, 1, -1], [-1, 1, 1]] },
] as const;

const quadIndices = (start: number): number[] => [0, 1, 2, 2, 1, 3].map((corner) => start + corner);

export const box: ShapeInterface = {
  positions: FACES.flatMap(({ corners }) => corners.flat()),
  normals: FACES.flatMap(({ normal, corners }) => corners.flatMap(() => normal)),
  indices: FACES.flatMap((_, face) => quadIndices(face * 4)),
};

export const lathe = (profile: readonly (readonly [radius: number, height: number])[], sides = 40): ShapeInterface => {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  profile.slice(1).forEach(([topRadius, topHeight], ring) => {
    const [radius, height] = profile[ring];
    const length = Math.hypot(topRadius - radius, topHeight - height) || 1;
    const [out, up] = [(topHeight - height) / length, (radius - topRadius) / length];

    for (let side = 0; side <= sides; side++) {
      const angle = (side / sides) * Math.PI * 2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      positions.push(cos * radius, height, sin * radius, cos * topRadius, topHeight, sin * topRadius);
      normals.push(cos * out, up, sin * out, cos * out, up, sin * out);

      if (side < sides) {
        const start = positions.length / 3 - 2;
        indices.push(...[0, 2, 1, 1, 2, 3].map((corner) => start + corner));
      }
    }
  });

  return { positions, normals, indices };
};

export const slab = (width: number, height: number, radius: number, depth: number): ShapeInterface => {
  const outline = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ].flatMap(([sideX, sideY], quarter) =>
    Array.from({ length: CORNER_STEPS + 1 }, (_, step) => {
      const angle = (quarter + step / CORNER_STEPS) * (Math.PI / 2);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      return [sideX * (width / 2 - radius) + cos * radius, sideY * (height / 2 - radius) + sin * radius, cos, sin];
    }),
  );
  const count = outline.length;
  const rows = [
    { z: depth, normal: () => [0, 0, 1] },
    { z: depth, normal: (cos: number, sin: number) => [cos, sin, 0] },
    { z: -depth, normal: (cos: number, sin: number) => [cos, sin, 0] },
    { z: -depth, normal: () => [0, 0, -1] },
  ];
  const cap = (start: number): number[] =>
    Array.from({ length: count - 2 }).flatMap((_, step) => [start, start + step + 1, start + step + 2]);
  const rim = outline.flatMap((_, step) => {
    const next = (step + 1) % count;
    return [count + step, count * 2 + step, count + next, count + next, count * 2 + step, count * 2 + next];
  });

  return {
    positions: rows.flatMap(({ z }) => outline.flatMap(([x, y]) => [x, y, z])),
    normals: rows.flatMap(({ normal }) => outline.flatMap(([, , cos, sin]) => normal(cos, sin))),
    indices: [...cap(0), ...rim, ...cap(count * 3)],
  };
};

export const loft = (
  sections: readonly (readonly [x: number, top: number, bottom: number])[],
  halfWidth: number,
): ShapeInterface => {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const face = (corners: readonly PointType[], normal: PointType): void => {
    indices.push(...quadIndices(positions.length / 3));
    positions.push(...corners.flatMap(([x, y, z = 0]) => [x, y, z]));
    normals.push(...corners.flatMap(() => [normal[0], normal[1], normal[2] ?? 0]));
  };
  const strip = (from: readonly [number, number], to: readonly [number, number], way: number): void => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    face(
      [from, to].flatMap(([x, y]) => [-1, 1].map((side) => [x, y, side * halfWidth] as const)),
      [(-way * (to[1] - from[1])) / length, (way * (to[0] - from[0])) / length, 0],
    );
  };

  sections.slice(1).forEach(([x, top, bottom], index) => {
    const [beforeX, beforeTop, beforeBottom] = sections[index];
    strip([beforeX, beforeTop], [x, top], 1);
    strip([beforeX, beforeBottom], [x, bottom], -1);
    [-1, 1].forEach((side) =>
      face(
        [[beforeX, beforeBottom], [x, bottom], [beforeX, beforeTop], [x, top]].map(
          ([pointX, y]) => [pointX, y, side * halfWidth] as const,
        ),
        [0, 0, side],
      ),
    );
  });
  const [first, last] = [sections[0], sections[sections.length - 1]];
  strip([first[0], first[2]], [first[0], first[1]], 1);
  strip([last[0], last[1]], [last[0], last[2]], 1);

  return { positions, normals, indices };
};

const mapPoints = (values: readonly number[], change: (point: PointType) => PointType): number[] =>
  values.flatMap((_, index) => (index % 3 ? [] : change([values[index], values[index + 1], values[index + 2]]).map((value) => value ?? 0)));

export const reshape = (shape: ShapeInterface, change: (point: PointType) => PointType): ShapeInterface => ({
  ...shape,
  positions: mapPoints(shape.positions, change),
  normals: mapPoints(shape.normals, change),
});

export const createSolid = (gl: WebGL2RenderingContext, parts: readonly SolidPartInterface[]): Mesh => {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  parts.forEach(({ shape, color, glow = 0, at = [0, 0, 0], size = [1, 1, 1] }) => {
    const start = positions.length / 3;
    positions.push(...shape.positions.map((value, index) => value * (size[index % 3] ?? 1) + (at[index % 3] ?? 0)));
    normals.push(...shape.normals);
    colors.push(...Array.from({ length: shape.positions.length / 3 }).flatMap(() => [...color, glow]));
    indices.push(...shape.indices.map((index) => start + index));
  });

  return new Mesh(
    gl,
    gl.TRIANGLES,
    [
      { size: 3, data: new Float32Array(positions) },
      { size: 3, data: new Float32Array(normals) },
      { size: 4, data: new Float32Array(colors) },
    ],
    new Uint16Array(indices),
  );
};
