import type { ColorType, PointType } from '../../interfaces/scene/scene.type';
import { Mesh } from './mesh';

interface ShapeInterface {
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
