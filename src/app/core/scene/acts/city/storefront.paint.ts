import type { StorefrontInterface } from '../../../interfaces/scene/storefront.interfaces';
import type { InteriorType } from '../../../interfaces/scene/scene.type';
import { fillLine, paintCanvas } from '../../gl/paint';

export const FACADE_SIZE = 1536;
export const AWNING_HEIGHT = 256;
export const ATLAS_HEIGHT = FACADE_SIZE + AWNING_HEIGHT;

const SIGN = { top: 742, height: 236, margin: 84 };
const GROUND = 1010;
const WARM = ['#ffe2ab', '#f0a552', '#7a3f1c'] as const;

const glow = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, power = 1): void => {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  context.globalAlpha = power;
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  context.globalAlpha = 1;
};

const pane = (context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void => {
  const light = context.createLinearGradient(x, y, x + width * 0.3, y + height);
  WARM.forEach((color, index) => light.addColorStop(index / (WARM.length - 1), color));
  context.fillStyle = '#0c0d0f';
  context.fillRect(x - 14, y - 14, width + 28, height + 28);
  context.fillStyle = light;
  context.fillRect(x, y, width, height);
};

const shine = (context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void => {
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.fillStyle = 'rgba(255, 255, 255, 0.09)';
  context.beginPath();
  [[x, y + height * 0.7], [x + width * 0.62, y], [x + width * 0.86, y], [x + width * 0.1, y + height], [x, y + height]].forEach(
    ([pointX, pointY]) => context.lineTo(pointX, pointY),
  );
  context.fill();
  context.restore();
};

const paintWall = (context: CanvasRenderingContext2D, wall: string): void => {
  context.fillStyle = wall;
  context.fillRect(0, 0, FACADE_SIZE, FACADE_SIZE);
  context.strokeStyle = 'rgba(0, 0, 0, 0.24)';
  context.lineWidth = 2.5;

  for (let row = 0; row * 24 < FACADE_SIZE; row++) {
    context.beginPath();
    context.moveTo(0, row * 24);
    context.lineTo(FACADE_SIZE, row * 24);

    for (let x = (row % 2) * 32; x < FACADE_SIZE; x += 64) {
      context.moveTo(x, row * 24);
      context.lineTo(x, row * 24 + 24);
    }

    context.stroke();
  }

  const shade = context.createLinearGradient(0, 0, 0, FACADE_SIZE);
  shade.addColorStop(0, 'rgba(4, 6, 10, 0.72)');
  shade.addColorStop(0.45, 'rgba(4, 6, 10, 0.38)');
  shade.addColorStop(1, 'rgba(4, 6, 10, 0.1)');
  context.fillStyle = shade;
  context.fillRect(0, 0, FACADE_SIZE, FACADE_SIZE);
};

const paintUpperWindows = (context: CanvasRenderingContext2D): void => {
  [0, 1].forEach((row) =>
    [0, 1, 2, 3].forEach((column) => {
      const [x, y] = [130 + column * 350, 70 + row * 338];
      const isLit = (row * 3 + column * 5) % 4 !== 1;
      context.fillStyle = 'rgba(255, 255, 255, 0.12)';
      context.fillRect(x - 26, y + 252, 278, 20);
      pane(context, x, y, 226, 240);

      if (!isLit) {
        context.fillStyle = '#141b26';
        context.fillRect(x, y, 226, 240);
      }

      context.fillStyle = '#0c0d0f';
      context.fillRect(x + 108, y, 10, 240);
      context.fillRect(x, y + 112, 226, 10);
      shine(context, x, y, 226, 240);
    }),
  );
};

const paintSign = (context: CanvasRenderingContext2D, { sign, colors }: StorefrontInterface): void => {
  const { top, height, margin } = SIGN;
  const width = FACADE_SIZE - margin * 2;
  context.shadowColor = 'rgba(0, 0, 0, 0.7)';
  context.shadowBlur = 40;
  context.shadowOffsetY = 16;
  context.fillStyle = colors.sign;
  context.beginPath();
  context.roundRect(margin, top, width, height, 14);
  context.fill();
  context.shadowColor = 'transparent';

  context.save();
  context.clip();
  [0.14, 0.38, 0.62, 0.86].forEach((share) => glow(context, margin + width * share, top - 20, 260, '#fff3d6', 0.36));
  context.restore();

  context.fillStyle = colors.text;
  fillLine(context, sign[0], { x: FACADE_SIZE / 2, y: top + height * 0.34, width: width - 120, size: 108 });
  fillLine(context, sign[1], { x: FACADE_SIZE / 2, y: top + height * 0.75, width: width - 120, size: 84, weight: 650 });

  [0.14, 0.38, 0.62, 0.86].forEach((share) => {
    const x = margin + width * share;
    context.fillStyle = '#0c0d0f';
    context.fillRect(x - 4, top - 70, 8, 40);
    context.beginPath();
    context.roundRect(x - 34, top - 36, 68, 20, 10);
    context.fill();
    glow(context, x, top - 14, 90, '#fff0c8', 0.9);
  });
};

type InteriorPainterType = (context: CanvasRenderingContext2D, x: number) => void;

const interiors: Readonly<Record<InteriorType, InteriorPainterType>> = {
  classroom: (context, x) => {
    context.fillStyle = '#f7fbfa';
    context.fillRect(x + 48, GROUND + 144, 334, 128);
    context.strokeStyle = '#5b4632';
    context.lineWidth = 8;
    context.strokeRect(x + 48, GROUND + 144, 334, 128);
    context.fillStyle = '#17706e';
    fillLine(context, x < FACADE_SIZE / 2 ? 'I am, you are' : 'Business English', { x: x + 215, y: GROUND + 208, width: 280, size: 46, weight: 700 });
    context.fillStyle = 'rgba(38, 20, 10, 0.88)';
    [0, 1, 2, 3].forEach((seat) => {
      const center = x + 62 + seat * 102;
      context.beginPath();
      context.arc(center, GROUND + 348, 25, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.roundRect(center - 40, GROUND + 378, 80, 150, 30);
      context.fill();
    });
  },
  storage: (context, x) => {
    [[24, 0, 120], [150, 0, 96], [254, 0, 142], [40, 122, 92], [262, 144, 104], [140, 98, 84]].forEach(([left, up, size]) => {
      const top = FACADE_SIZE - 78 - up - size;
      context.fillStyle = '#8a5a2c';
      context.fillRect(x + left, top, size, size);
      context.fillStyle = 'rgba(255, 226, 170, 0.5)';
      context.fillRect(x + left + size * 0.42, top, size * 0.16, size);
      context.strokeStyle = 'rgba(40, 20, 6, 0.7)';
      context.lineWidth = 4;
      context.strokeRect(x + left, top, size, size);
    });
  },
};

const paintGroundFloor = (context: CanvasRenderingContext2D, paintInterior: InteriorPainterType): void => {
  const height = FACADE_SIZE - GROUND;
  [96, 1010].forEach((x) => {
    pane(context, x, GROUND + 60, 430, height - 150);
    paintInterior(context, x);
    context.fillStyle = '#0c0d0f';
    context.fillRect(x + 210, GROUND + 60, 10, height - 150);
    shine(context, x, GROUND + 60, 430, height - 150);
    context.fillStyle = 'rgba(12, 13, 15, 0.86)';
    context.fillRect(x - 14, FACADE_SIZE - 78, 458, 78);
  });

  pane(context, 610, GROUND + 60, 316, height - 60);
  glow(context, 768, GROUND + 110, 260, '#fff4d8', 0.85);
  context.fillStyle = '#17120f';
  context.fillRect(610, GROUND + 130, 316, 18);
  context.fillRect(610, GROUND + 60, 34, height);
  context.fillRect(892, GROUND + 60, 34, height);
  context.fillRect(610, FACADE_SIZE - 110, 316, 110);
  context.fillRect(760, GROUND + 130, 16, height);
  context.fillStyle = '#f6d38c';
  [738, 786].forEach((x) => {
    context.beginPath();
    context.roundRect(x, GROUND + 260, 12, 110, 6);
    context.fill();
  });
  shine(context, 644, GROUND + 148, 116, height - 260);
  shine(context, 776, GROUND + 148, 116, height - 260);
};

const paintAwning = (context: CanvasRenderingContext2D, { awning, colors }: StorefrontInterface): void => {
  const top = FACADE_SIZE;
  const slope = AWNING_HEIGHT * 0.56;
  const stripes = 16;

  Array.from({ length: stripes }).forEach((_, index) => {
    context.fillStyle = index % 2 ? colors.stripe : colors.awning;
    context.fillRect((index * FACADE_SIZE) / stripes, top, FACADE_SIZE / stripes + 1, slope);
  });
  const shade = context.createLinearGradient(0, top, 0, top + slope);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.12)');
  context.fillStyle = shade;
  context.fillRect(0, top, FACADE_SIZE, slope);
  context.fillStyle = colors.awning;
  context.fillRect(0, top + slope, FACADE_SIZE, AWNING_HEIGHT - slope);
  context.fillStyle = '#ffffff';
  fillLine(context, awning, {
    x: FACADE_SIZE / 2,
    y: top + slope + (AWNING_HEIGHT - slope) / 2,
    width: FACADE_SIZE * 0.7,
    size: 66,
    weight: 700,
  });
};

export const paintStorefront = (storefront: StorefrontInterface): HTMLCanvasElement =>
  paintCanvas(FACADE_SIZE, ATLAS_HEIGHT, (context) => {
    paintWall(context, storefront.colors.wall);
    paintUpperWindows(context);
    paintGroundFloor(context, interiors[storefront.interior]);
    paintSign(context, storefront);
    paintAwning(context, storefront);
  });
