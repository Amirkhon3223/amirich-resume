import { Mesh } from './mesh';

const CORNER_STEPS = 10;

export const createSlabRim = (gl: WebGL2RenderingContext, width: number, height: number, radius: number): Mesh => {
  const outline = [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ].flatMap(([sideX, sideY, quarter]) =>
    Array.from({ length: CORNER_STEPS + 1 }, (_, step) => {
      const angle = (quarter + step / CORNER_STEPS) * (Math.PI / 2);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      return [sideX * (width / 2 - radius) + cos * radius, sideY * (height / 2 - radius) + sin * radius, cos, sin];
    }),
  );

  return new Mesh(gl, gl.TRIANGLE_STRIP, [
    {
      size: 3,
      data: new Float32Array([...outline, outline[0]].flatMap(([x, y]) => [x, y, 1, x, y, -1])),
    },
    {
      size: 2,
      data: new Float32Array([...outline, outline[0]].flatMap(([, , cos, sin]) => [cos, sin, cos, sin])),
    },
  ]);
};
