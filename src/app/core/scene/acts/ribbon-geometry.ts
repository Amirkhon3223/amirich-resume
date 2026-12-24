export const RIBBON_POINTS = 210;

const SIDES = 20;
const CAP_RINGS = 6;
const RINGS = RIBBON_POINTS + CAP_RINGS * 2;

const ringShape = Array.from({ length: SIDES }, (_, side) => {
  const angle = (side / SIDES) * Math.PI * 2;
  return [Math.cos(angle), Math.sin(angle)] as const;
});

const capShape = Array.from({ length: CAP_RINGS }, (_, ring) => {
  const angle = ((CAP_RINGS - ring) / CAP_RINGS) * (Math.PI / 2);
  return [Math.sin(angle), Math.cos(angle)] as const;
});

export class RibbonGeometry {
  public readonly positions = new Float32Array(RINGS * SIDES * 3);
  public readonly normals = new Float32Array(RINGS * SIDES * 3);
  public readonly indices = RibbonGeometry.createIndices();

  private offset = 0;
  private radius = 0;

  public update(points: Float32Array, radius: number): void {
    this.offset = 0;
    this.radius = radius;
    let [nx, ny, nz] = [0, 0, 1];

    for (let index = 0; index < RIBBON_POINTS; index++) {
      const at = index * 3;
      const before = Math.max(index - 1, 0) * 3;
      const after = Math.min(index + 1, RIBBON_POINTS - 1) * 3;

      let tx = points[after] - points[before];
      let ty = points[after + 1] - points[before + 1];
      let tz = points[after + 2] - points[before + 2];
      const length = Math.hypot(tx, ty, tz) || 1;
      tx /= length;
      ty /= length;
      tz /= length;

      const along = nx * tx + ny * ty + nz * tz;
      nx -= along * tx;
      ny -= along * ty;
      nz -= along * tz;
      let size = Math.hypot(nx, ny, nz);

      if (size < 0.001) {
        [nx, ny, nz] = [-ty, tx, 0];
        size = Math.hypot(nx, ny) || 1;
      }

      nx /= size;
      ny /= size;
      nz /= size;

      const center = [points[at], points[at + 1], points[at + 2]] as const;
      const tangent = [tx, ty, tz] as const;
      const normal = [nx, ny, nz] as const;
      const side = [ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx] as const;

      if (index === 0) {
        capShape.forEach(([push, width]) => this.addRing(center, tangent, normal, side, -push, width));
      }

      this.addRing(center, tangent, normal, side, 0, 1);

      if (index === RIBBON_POINTS - 1) {
        [...capShape].reverse().forEach(([push, width]) => this.addRing(center, tangent, normal, side, push, width));
      }
    }
  }

  private static createIndices(): Uint16Array {
    const indices: number[] = [];

    for (let ring = 0; ring < RINGS - 1; ring++) {
      for (let side = 0; side < SIDES; side++) {
        const start = ring * SIDES;
        const nextSide = (side + 1) % SIDES;
        const [a, b, c, d] = [start + side, start + nextSide, start + SIDES + side, start + SIDES + nextSide];
        indices.push(a, c, b, b, c, d);
      }
    }

    return new Uint16Array(indices);
  }

  private addRing(
    center: readonly number[],
    tangent: readonly number[],
    normal: readonly number[],
    side: readonly number[],
    push: number,
    width: number,
  ): void {
    for (const [cos, sin] of ringShape) {
      for (let axis = 0; axis < 3; axis++) {
        const direction = (normal[axis] * cos + side[axis] * sin) * width + tangent[axis] * push;
        this.positions[this.offset + axis] = center[axis] + direction * this.radius;
        this.normals[this.offset + axis] = direction;
      }

      this.offset += 3;
    }
  }
}
