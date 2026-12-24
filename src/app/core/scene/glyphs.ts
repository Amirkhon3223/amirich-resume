import type { GlyphInterface } from '../interfaces/scene/scene.interfaces';
import type { ColorType } from '../interfaces/scene/scene.type';

const GREETING_SIZE = 100;
const GREETING_WIDTH = 490;

const font = (size: number): string => `800 ${size}px "Mona Sans", Arial, sans-serif`;

const ellipse = (context: CanvasRenderingContext2D, angle: number): void => {
  context.beginPath();
  context.ellipse(256, 256, 196, 74, angle, 0, Math.PI * 2);
  context.stroke();
};

const polygon = (context: CanvasRenderingContext2D, points: readonly (readonly [number, number])[]): void => {
  context.beginPath();
  points.forEach(([x, y]) => context.lineTo(x, y));
  context.closePath();
  context.fill();
};

const word = (context: CanvasRenderingContext2D, text: string, size: number, x = 256, y = 256): void => {
  context.font = font(size);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, x, y);
};

const cutOut = (context: CanvasRenderingContext2D, paint: () => void): void => {
  context.globalCompositeOperation = 'destination-out';
  paint();
  context.globalCompositeOperation = 'source-over';
};

const greeting = (text: string, color: ColorType): GlyphInterface => ({
  color,
  paint: (context) => {
    context.font = font(GREETING_SIZE);
    word(context, text, (GREETING_SIZE * GREETING_WIDTH) / context.measureText(text).width);
  },
});

export const ToolGlyphs: readonly GlyphInterface[] = [
  {
    color: [1, 0.22, 0.46],
    paint: (context) => {
      polygon(context, [[256, 60], [436, 122], [408, 352], [256, 440], [104, 352], [76, 122]]);
      cutOut(context, () => polygon(context, [[256, 100], [368, 350], [324, 350], [300, 292], [212, 292], [188, 350], [144, 350]]));
      polygon(context, [[256, 180], [286, 254], [226, 254]]);
    },
  },
  {
    color: [0.36, 0.86, 1],
    paint: (context) => {
      context.lineWidth = 17;
      [0, 1, 2].forEach((turn) => ellipse(context, (turn * Math.PI) / 3));
      context.beginPath();
      context.arc(256, 256, 34, 0, Math.PI * 2);
      context.fill();
    },
  },
  {
    color: [0.27, 0.55, 1],
    paint: (context) => {
      context.beginPath();
      context.roundRect(96, 96, 320, 320, 26);
      context.fill();
      cutOut(context, () => word(context, 'TS', 172, 306, 330));
    },
  },
  {
    color: [0.3, 0.88, 0.92],
    paint: (context) => {
      word(context, 'GO', 212, 292);
      context.lineWidth = 15;
      [[40, 104, 214], [14, 96, 256], [58, 100, 298]].forEach(([from, to, y]) => {
        context.beginPath();
        context.moveTo(from, y);
        context.lineTo(to, y);
        context.stroke();
      });
    },
  },
];

export const GreetingGlyphs: readonly GlyphInterface[] = [
  greeting('Hello', [0.62, 0.84, 1]),
  greeting('Привет', [1, 0.66, 0.5]),
  greeting('Салом', [0.38, 0.94, 0.73]),
];
