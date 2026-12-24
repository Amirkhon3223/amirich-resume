import { randomValues } from '../random-values';
import { paintCanvas } from './paint';

const SIZE = 192;
const GRID = 32;
const OCTAVES = [1, 2, 4, 8];

const smooth = (share: number): number => share * share * (3 - 2 * share);

export const paintPuff = (): HTMLCanvasElement => {
  const values = randomValues(GRID * GRID);
  const at = (column: number, row: number): number => values[(row % GRID) * GRID + (column % GRID)];
  const noise = (x: number, y: number): number => {
    const [column, row] = [Math.floor(x), Math.floor(y)];
    const [across, down] = [smooth(x - column), smooth(y - row)];
    const top = at(column, row) * (1 - across) + at(column + 1, row) * across;
    const bottom = at(column, row + 1) * (1 - across) + at(column + 1, row + 1) * across;
    return top * (1 - down) + bottom * down;
  };
  const density = (x: number, y: number): number => {
    const billow = OCTAVES.reduce(
      (sum, octave) => sum + Math.abs(noise(x * octave * 4 + 3, y * octave * 4 + 5) - 0.5) / octave,
      0,
    );
    const reach = Math.hypot(x - 0.5, y - 0.5) * 2;
    return Math.min(Math.max(1.15 - reach - billow * 0.75, 0) * 2.2, 1);
  };

  return paintCanvas(SIZE, SIZE, (context) => {
    const image = context.createImageData(SIZE, SIZE);

    for (let index = 0; index < SIZE * SIZE; index++) {
      const [x, y] = [(index % SIZE) / SIZE, Math.floor(index / SIZE) / SIZE];
      const thickness = density(x, y);
      const shade = 0.5 + (thickness - density(x - 0.03, y - 0.05)) * 1.6;
      image.data.set([shade * 255, shade * 255, shade * 255, smooth(thickness) * 255], index * 4);
    }

    context.putImageData(image, 0, 0);
  });
};
