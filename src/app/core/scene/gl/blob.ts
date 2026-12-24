import type { PointType } from '../../interfaces/scene/scene.type';
import type { ShapeInterface } from './solid';

export interface BoneInterface {
  readonly from: PointType;
  readonly to?: PointType;
  readonly radius: number;
  readonly endRadius?: number;
}

const FIELD_EDGES = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
] as const;

const boneDistance = ({ from, to = from, radius, endRadius = radius }: BoneInterface, point: readonly number[]): number => {
  const along = [0, 1, 2].map((axis) => (to[axis] ?? 0) - (from[axis] ?? 0));
  const offset = [0, 1, 2].map((axis) => point[axis] - (from[axis] ?? 0));
  const length = along.reduce((sum, value) => sum + value * value, 0) || 1;
  const share = Math.min(Math.max(along.reduce((sum, value, axis) => sum + value * offset[axis], 0) / length, 0), 1);
  return Math.hypot(...offset.map((value, axis) => value - along[axis] * share)) - radius - (endRadius - radius) * share;
};

const field = (bones: readonly BoneInterface[], blend: number) => (point: readonly number[]): number =>
  bones.reduce((nearest, bone) => {
    const distance = boneDistance(bone, point);
    const share = Math.max(blend - Math.abs(nearest - distance), 0) / blend;
    return Math.min(nearest, distance) - (share * share * blend) / 4;
  }, 10);

const boundsOf = (bones: readonly BoneInterface[], step: number) =>
  [0, 1, 2].map((axis) => {
    const reach = bones.flatMap(({ from, to = from, radius, endRadius = radius }) =>
      [from, to].map((point) => ({ at: point[axis] ?? 0, radius: Math.max(radius, endRadius) + step * 2 })),
    );
    const low = Math.min(...reach.map(({ at, radius }) => at - radius));
    const high = Math.max(...reach.map(({ at, radius }) => at + radius));
    return { low, count: Math.ceil((high - low) / step) + 1 };
  });

export const blob = (bones: readonly BoneInterface[], step: number, blend = 0.08): ShapeInterface => {
  const distance = field(bones, blend);
  const bounds = boundsOf(bones, step);
  const [countX, countY, countZ] = bounds.map(({ count }) => count);
  const strides = [1, countX, countX * countY];
  const at = (x: number, y: number, z: number): number[] => [x, y, z].map((cell, axis) => bounds[axis].low + cell * step);
  const values = Float32Array.from({ length: countX * countY * countZ }, (_, index) =>
    distance(at(index % countX, Math.floor(index / countX) % countY, Math.floor(index / strides[2]))),
  );
  const vertexOf = new Map<number, number>();
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let z = 0; z < countZ - 1; z++) {
    for (let y = 0; y < countY - 1; y++) {
      for (let x = 0; x < countX - 1; x++) {
        const cell = x + y * strides[1] + z * strides[2];
        const corners = Array.from(
          { length: 8 },
          (_, corner) => values[cell + (corner & 1) + ((corner >> 1) & 1) * strides[1] + (corner >> 2) * strides[2]],
        );
        const crossings = FIELD_EDGES.filter(([a, b]) => corners[a] < 0 !== corners[b] < 0);

        if (!crossings.length) {
          continue;
        }

        const middle = [0, 1, 2].map(
          (axis) =>
            crossings.reduce((sum, [a, b]) => {
              const share = corners[a] / (corners[a] - corners[b]);
              return sum + ((a >> axis) & 1) * (1 - share) + ((b >> axis) & 1) * share;
            }, 0) / crossings.length,
        );
        const point = at(x + middle[0], y + middle[1], z + middle[2]);
        const slope = [0, 1, 2].map((axis) => {
          const shifted = (way: number): number[] => point.map((value, index) => value + (index === axis ? way * step * 0.5 : 0));
          return distance(shifted(1)) - distance(shifted(-1));
        });
        const length = Math.hypot(...slope) || 1;
        vertexOf.set(cell, positions.length / 3);
        positions.push(...point);
        normals.push(...slope.map((value) => value / length));
      }
    }
  }

  vertexOf.forEach((_, cell) =>
    strides.forEach((stride, axis) => {
      if (values[cell] < 0 === values[cell + stride] < 0) {
        return;
      }

      const [u, v] = [strides[(axis + 1) % 3], strides[(axis + 2) % 3]];
      const quad = [cell, cell - u, cell - v, cell - u - v].map((neighbour) => vertexOf.get(neighbour));

      if (quad.every((vertex): vertex is number => vertex !== undefined)) {
        indices.push(quad[0], quad[1], quad[2], quad[2], quad[1], quad[3]);
      }
    }),
  );

  return { positions, normals, indices };
};
