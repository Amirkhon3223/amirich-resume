import { SkillIcons } from '../data/skill-icons.data';
import type { GlyphInterface } from '../interfaces/scene/scene.interfaces';
import type { ColorType, LanguageType, SkillGlyphType } from '../interfaces/scene/scene.type';
import { boldFont } from './gl/paint';

const WORD_SIZE = 100;
const WORD_WIDTH = 490;
const ICON_SIZE = 24;
const ICON_SCALE = 18.5;
const ICON_OFFSET = 256 - (ICON_SIZE * ICON_SCALE) / 2;
const STROKE = 24;

const BLUE: ColorType = [0.27, 0.55, 1];
const SKY: ColorType = [0.36, 0.78, 1];
const MINT: ColorType = [0.38, 0.94, 0.73];
const CORAL: ColorType = [1, 0.42, 0.36];
const VIOLET: ColorType = [0.62, 0.5, 1];

type DotType = readonly [x: number, y: number];

const icon = (name: keyof typeof SkillIcons, color: ColorType): GlyphInterface => ({
  color,
  paint: (context) => {
    context.translate(ICON_OFFSET, ICON_OFFSET);
    context.scale(ICON_SCALE, ICON_SCALE);
    context.fill(new Path2D(SkillIcons[name]));
    context.resetTransform();
  },
});

const word = (text: string, color: ColorType): GlyphInterface => ({
  color,
  paint: (context) => {
    context.font = boldFont(WORD_SIZE);
    context.font = boldFont((WORD_SIZE * WORD_WIDTH) / context.measureText(text).width);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 256, 256);
  },
});

const line = (context: CanvasRenderingContext2D, ...points: readonly DotType[]): void => {
  context.beginPath();
  points.forEach(([x, y]) => context.lineTo(x, y));
  context.stroke();
};

const arc = (context: CanvasRenderingContext2D, [x, y]: DotType, radius: number, from = 0, to = Math.PI * 2): void => {
  context.beginPath();
  context.arc(x, y, radius, from, to);
  context.stroke();
};

const frame = (context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius = 22): void => {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.stroke();
};

const drawing = (color: ColorType, draw: (context: CanvasRenderingContext2D) => void): GlyphInterface => ({
  color,
  paint: (context) => {
    context.lineWidth = STROKE;
    context.lineJoin = 'round';
    draw(context);
  },
});

export const SkillGlyphs: Readonly<Record<SkillGlyphType, GlyphInterface>> = {
  go: icon('go', [0.3, 0.88, 0.92]),
  typescript: icon('typescript', BLUE),
  angular: icon('angular', [1, 0.22, 0.46]),
  react: icon('react', [0.36, 0.86, 1]),
  node: icon('node', [0.45, 0.86, 0.35]),
  postgres: icon('postgres', [0.38, 0.62, 1]),
  docker: icon('docker', [0.2, 0.62, 1]),
  aws: icon('aws', [1, 0.64, 0.2]),
  javascript: icon('javascript', [1, 0.86, 0.2]),
  mongo: icon('mongo', [0.32, 0.82, 0.4]),
  graphql: icon('graphql', [1, 0.3, 0.72]),
  rxjs: icon('rxjs', [0.95, 0.25, 0.68]),
  actions: icon('actions', SKY),
  stripe: icon('stripe', VIOLET),
  maps: icon('maps', [0.36, 0.82, 0.48]),
  claude: icon('claude', [1, 0.52, 0.36]),
  iiko: word('iiko', CORAL),
  rkeeper: word('r_keeper', SKY),
  rest: drawing(MINT, (context) => {
    line(context, [170, 96], [128, 118], [128, 222], [84, 256], [128, 290], [128, 394], [170, 416]);
    line(context, [342, 96], [384, 118], [384, 222], [428, 256], [384, 290], [384, 394], [342, 416]);
    line(context, [196, 214], [316, 214], [284, 180]);
    line(context, [316, 298], [196, 298], [228, 332]);
  }),
  sockets: drawing(MINT, (context) => {
    [84, 148, 212].forEach((radius) => {
      arc(context, [256, 256], radius, -0.62, 0.62);
      arc(context, [256, 256], radius, Math.PI - 0.62, Math.PI + 0.62);
    });
    arc(context, [256, 256], 22);
  }),
  roles: drawing(SKY, (context) => {
    line(context, [256, 64], [420, 122], [406, 282], [344, 382], [256, 448], [168, 382], [106, 282], [92, 122], [256, 64]);
    arc(context, [256, 204], 42);
    arc(context, [256, 350], 82, Math.PI * 1.08, Math.PI * 1.92);
  }),
  accounts: drawing(SKY, (context) => {
    frame(context, 106, 222, 300, 220, 34);
    arc(context, [256, 190], 88, Math.PI, 0);
    line(context, [168, 190], [168, 222]);
    line(context, [344, 190], [344, 222]);
    arc(context, [256, 314], 22);
    line(context, [256, 340], [256, 378]);
  }),
  relations: drawing(BLUE, (context) => {
    [[52, 70], [300, 150], [120, 314]].forEach(([x, y]) => {
      frame(context, x, y, 160, 128, 16);
      line(context, [x, y + 42], [x + 160, y + 42]);
    });
    line(context, [212, 134], [256, 134], [256, 214], [300, 214]);
    line(context, [280, 378], [380, 378], [380, 278]);
  }),
  components: drawing(VIOLET, (context) => {
    [[256, 128], [256, 384], [128, 256], [384, 256]].forEach(([x, y]) =>
      line(context, [x, y - 76], [x + 76, y], [x, y + 76], [x - 76, y], [x, y - 76]),
    );
  }),
  responsive: drawing(SKY, (context) => {
    line(context, [292, 366], [60, 366], [60, 110], [424, 110], [424, 180]);
    line(context, [130, 428], [292, 428]);
    frame(context, 330, 208, 128, 234, 24);
    line(context, [382, 402], [406, 402]);
  }),
  pipeline: drawing(MINT, (context) => {
    context.lineWidth = 34;
    context.beginPath();
    Array.from({ length: 121 }, (_, step) => (step / 120) * Math.PI * 2).forEach((angle) =>
      context.lineTo(256 + 208 * Math.sin(angle), 256 + 118 * Math.sin(angle * 2)),
    );
    context.stroke();
  }),
  tests: drawing([0.45, 0.9, 0.45], (context) => {
    line(context, [204, 72], [308, 72]);
    line(context, [222, 72], [222, 196], [104, 398], [128, 440], [384, 440], [408, 398], [290, 196], [290, 72]);
    line(context, [196, 344], [240, 386], [322, 300]);
  }),
  review: drawing(VIOLET, (context) => {
    line(context, [218, 386], [138, 450], [138, 386], [66, 386], [66, 82], [446, 82], [446, 386], [218, 386]);
    line(context, [196, 176], [138, 234], [196, 292]);
    line(context, [316, 176], [374, 234], [316, 292]);
    line(context, [280, 158], [232, 310]);
  }),
  agile: drawing([1, 0.72, 0.3], (context) => {
    [0, 1, 2].forEach((turn) => {
      context.translate(256, 256);
      context.rotate((turn * Math.PI * 2) / 3);
      arc(context, [0, 0], 172, 0, 1.55);
      line(context, [-34, 126], [4, 172], [-42, 210]);
      context.resetTransform();
    });
    arc(context, [256, 256], 34);
  }),
  leadership: drawing([1, 0.78, 0.36], (context) => {
    line(context, [256, 212], [256, 300]);
    line(context, [104, 356], [104, 300], [408, 300], [408, 356]);
    line(context, [256, 300], [256, 356]);
    [104, 256, 408].forEach((x) => arc(context, [x, 398], 42));
    line(context, [158, 74], [184, 208], [328, 208], [354, 74], [296, 128], [256, 58], [216, 128], [158, 74]);
  }),
};

export const SkillSlides: readonly SkillGlyphType[] = [
  'go',
  'typescript',
  'angular',
  'react',
  'node',
  'postgres',
  'docker',
  'aws',
];

export const GreetingGlyphs: Readonly<Record<LanguageType, GlyphInterface>> = {
  english: word('Hello', [0.62, 0.84, 1]),
  russian: word('Привет', [1, 0.66, 0.5]),
  tajik: word('Салом', MINT),
};
