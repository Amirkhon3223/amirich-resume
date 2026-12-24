type PaintType = (context: CanvasRenderingContext2D) => void;

export const paintCanvas = (width: number, height: number, paint: PaintType): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  return canvas;
};

export const boldFont = (size: number, weight: number | string = 800): string => `${weight} ${size}px "Mona Sans", Arial, sans-serif`;

export const fillLine = (
  context: CanvasRenderingContext2D,
  text: string,
  { x, y, width, size, weight }: { x: number; y: number; width: number; size: number; weight?: number | string },
): void => {
  context.font = boldFont(size, weight);
  const fitted = Math.min(size, (size * width) / context.measureText(text).width);
  context.font = boldFont(fitted, weight);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, x, y);
};

export const loadImage = async (source: string): Promise<HTMLImageElement> => {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
};
