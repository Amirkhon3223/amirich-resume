import type { StorefrontInterface } from '../../../interfaces/scene/storefront.interfaces';
import type { StorefrontPropType } from '../../../interfaces/scene/scene.type';
import { fillLine, paintCanvas } from '../../gl/paint';
import { randomValues } from '../../random-values';

export const FACADE_SIZE = 1536;
export const AWNING_HEIGHT = 256;
export const PROP_HEIGHT = 640;
export const ATLAS_HEIGHT = FACADE_SIZE + AWNING_HEIGHT + PROP_HEIGHT;

const SIGN = { top: 742, height: 236, margin: 84 };
const GROUND = 1010;
const LEAVES = 420;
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

const paintGroundFloor = (context: CanvasRenderingContext2D): void => {
  const height = FACADE_SIZE - GROUND;
  [96, 1010].forEach((x) => {
    pane(context, x, GROUND + 60, 430, height - 150);
    context.fillStyle = 'rgba(40, 18, 6, 0.55)';
    [0, 1, 2].forEach((shelf) => {
      context.fillRect(x + 20, GROUND + 200 + shelf * 80, 390, 7);
      [0, 1, 2, 3, 4, 5, 6].forEach((item) => {
        const tall = 24 + ((item * 17 + shelf * 23 + x) % 34);
        context.fillRect(x + 34 + item * 54, GROUND + 200 + shelf * 80 - tall, 34, tall);
      });
    });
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

const wheel = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, spokes: number): void => {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  Array.from({ length: spokes }).forEach((_, spoke) => {
    const angle = (spoke / spokes) * Math.PI * 2;
    context.moveTo(x, y);
    context.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  });
  context.stroke();
};

const lamp = (context: CanvasRenderingContext2D, x: number): void => {
  context.fillStyle = '#0a0c0f';
  context.fillRect(x - 7, 70, 14, 570);
  context.fillRect(x - 18, 580, 36, 60);
  context.beginPath();
  context.roundRect(x - 26, 24, 52, 60, 12);
  context.fill();
  context.fillStyle = '#fff2cf';
  context.beginPath();
  context.roundRect(x - 18, 32, 36, 44, 8);
  context.fill();
  glow(context, x, 54, 150, '#ffd991', 0.8);
};

const props: Readonly<Record<StorefrontPropType, (context: CanvasRenderingContext2D) => void>> = {
  carriage: (context) => {
    lamp(context, 1440);
    context.fillStyle = '#f3efe6';
    context.beginPath();
    context.moveTo(96, 400);
    context.bezierCurveTo(100, 520, 200, 540, 300, 530);
    context.bezierCurveTo(400, 540, 440, 500, 470, 440);
    context.lineTo(540, 440);
    context.lineTo(540, 410);
    context.lineTo(440, 400);
    context.bezierCurveTo(400, 470, 330, 450, 300, 400);
    context.closePath();
    context.fill();
    context.fillStyle = '#8c1f2b';
    context.beginPath();
    context.moveTo(84, 410);
    context.bezierCurveTo(60, 260, 130, 190, 260, 196);
    context.bezierCurveTo(210, 250, 200, 330, 214, 410);
    context.closePath();
    context.fill();
    context.fillRect(214, 392, 170, 30);
    context.strokeStyle = '#f0d9a6';
    context.lineWidth = 9;
    wheel(context, 176, 530, 98, 12);
    wheel(context, 452, 556, 72, 10);
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(520, 500);
    context.lineTo(640, 470);
    context.stroke();
    context.fillStyle = '#fff0c2';
    context.beginPath();
    context.roundRect(396, 330, 26, 40, 6);
    context.fill();
    glow(context, 409, 350, 110, '#ffd991', 0.85);
  },
  trees: (context) => {
    const random = randomValues(LEAVES * 3);
    [120, 1416].forEach((x) => {
      context.fillStyle = '#15181c';
      context.beginPath();
      context.roundRect(x - 62, 520, 124, 120, 10);
      context.fill();
      context.fillStyle = '#3a2c20';
      context.fillRect(x - 8, 340, 16, 190);
      Array.from({ length: LEAVES }).forEach((_, leaf) => {
        const [turn, reach, tone] = random.subarray(leaf * 3, leaf * 3 + 3);
        const shade = 22 + tone * 52;
        const distance = Math.sqrt(reach) * 118;
        context.fillStyle = `rgb(${shade}, ${shade + 48}, ${shade + 10})`;
        context.beginPath();
        context.arc(x + Math.cos(turn * 6.28) * distance * 0.84, 280 + Math.sin(turn * 6.28) * distance, 7 + tone * 7, 0, Math.PI * 2);
        context.fill();
      });
    });
    lamp(context, 300);
  },
  truck: (context) => {
    lamp(context, 1440);
    context.fillStyle = '#eef2f6';
    context.beginPath();
    context.roundRect(20, 180, 500, 370, 12);
    context.fill();
    context.fillStyle = '#c40d23';
    context.fillRect(20, 486, 500, 18);
    context.fillStyle = '#06254f';
    fillLine(context, 'MERIDIAN', { x: 270, y: 320, width: 420, size: 92 });
    context.fillStyle = '#c40d23';
    fillLine(context, 'MOVING SERVICES', { x: 270, y: 396, width: 360, size: 44, weight: 700 });
    context.fillStyle = '#0a2f63';
    context.beginPath();
    [[532, 280], [622, 280], [676, 400], [700, 420], [700, 556], [532, 556]].forEach(([x, y]) => context.lineTo(x, y));
    context.fill();
    context.fillStyle = '#9fc4e6';
    context.beginPath();
    [[556, 304], [610, 304], [648, 396], [556, 396]].forEach(([x, y]) => context.lineTo(x, y));
    context.fill();
    context.fillStyle = '#0b0d10';
    context.fillRect(20, 548, 680, 20);
    [130, 240, 616].forEach((x) => {
      context.fillStyle = '#07080a';
      context.beginPath();
      context.arc(x, 580, 54, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#aab4bf';
      context.beginPath();
      context.arc(x, 580, 25, 0, Math.PI * 2);
      context.fill();
    });
    glow(context, 700, 490, 120, '#fff1c9', 0.9);
  },
};

export const paintStorefront = (storefront: StorefrontInterface): HTMLCanvasElement =>
  paintCanvas(FACADE_SIZE, ATLAS_HEIGHT, (context) => {
    paintWall(context, storefront.colors.wall);
    paintUpperWindows(context);
    paintGroundFloor(context);
    paintSign(context, storefront);
    paintAwning(context, storefront);
    context.translate(0, FACADE_SIZE + AWNING_HEIGHT);
    context.clearRect(0, 0, FACADE_SIZE, PROP_HEIGHT);
    props[storefront.prop](context);
  });
