import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { paintCanvas } from '../gl/paint';
import { Program } from '../gl/program';
import { Texture } from '../gl/texture';

const SCREEN_WIDTH = 512;
const SCREEN_HEIGHT = 320;
const DETAIL = 1.75;

type PaintType = (context: CanvasRenderingContext2D) => void;

const box = (context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, isFilled = false): void => {
  context.beginPath();
  context.roundRect(x, y, width, height, Math.min(8, height / 2));

  if (isFilled) {
    context.fill();
  } else {
    context.stroke();
  }
};

const times = (count: number, action: (index: number) => void): void => {
  Array.from({ length: count }).forEach((_, index) => action(index));
};

const line = (context: CanvasRenderingContext2D, points: readonly (readonly [number, number])[]): void => {
  context.beginPath();
  points.forEach(([x, y]) => context.lineTo(x, y));
  context.stroke();
};

const screens: readonly PaintType[] = [
  (context) => {
    times(5, (row) => {
      box(context, 36, 76 + row * 44, 26, 26, true);
      box(context, 80, 84 + row * 44, 150 - (row % 3) * 34, 10, true);
      box(context, 280, 84 + row * 44, 70, 10);
      box(context, 400, 78 + row * 44, 72, 22);
    });
  },
  (context) => {
    times(35, (day) => {
      const [x, y] = [36 + (day % 7) * 64, 72 + Math.floor(day / 7) * 45];
      box(context, x, y, 54, 36, [9, 10, 17, 25].includes(day));
    });
  },
  (context) => {
    times(4, (column) => {
      times([3, 2, 4, 1][column], (card) => box(context, 36 + column * 113, 76 + card * 56, 98, 44, card === 0));
    });
  },
  (context) => {
    times(4, (level) => line(context, [[40, 96 + level * 54], [472, 96 + level * 54]]));
    context.lineWidth = 6;
    line(context, [[40, 238], [110, 196], [180, 214], [250, 142], [320, 164], [390, 98], [472, 82]]);
  },
  (context) => {
    line(context, [[36, 120], [180, 150], [300, 90], [476, 128]]);
    line(context, [[120, 70], [160, 180], [140, 286]]);
    line(context, [[350, 70], [330, 170], [390, 286]]);
    context.lineWidth = 7;
    line(context, [[92, 250], [152, 176], [326, 176], [402, 106]]);
    box(context, 78, 236, 28, 28, true);
    box(context, 388, 92, 28, 28, true);
  },
  (context) => {
    times(3, (row) => box(context, 36, 78 + row * 72, 270, 52));
    box(context, 336, 78, 140, 124);
    box(context, 336, 222, 140, 52, true);
  },
  (context) => {
    times(12, (bar) => box(context, 40 + bar * 37, 270 - [40, 66, 52, 90, 78, 118, 104, 140, 126, 164, 178, 196][bar], 22, [40, 66, 52, 90, 78, 118, 104, 140, 126, 164, 178, 196][bar], bar > 8));
  },
];

const paintScreens = (): HTMLCanvasElement =>
  paintCanvas(SCREEN_WIDTH * DETAIL, SCREEN_HEIGHT * DETAIL * screens.length, (context) => {
    Object.assign(context, { fillStyle: '#fff', strokeStyle: '#fff', lineWidth: 3, lineCap: 'round', lineJoin: 'round' });
    context.scale(DETAIL, DETAIL);

    screens.forEach((paint, index) => {
      context.save();
      context.translate(0, index * SCREEN_HEIGHT);
      line(context, [[0, 48], [SCREEN_WIDTH, 48]]);
      times(3, (dot) => box(context, 24 + dot * 22, 18, 12, 12, true));
      paint(context);
      context.restore();
    });
  });

const VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in float aIndex;
out vec2 vPoint;
out float vIndex;
out float vArrival;
out float vFocus;

void main() {
  float arrival = 1.0 - exp(-max(uAge - (6.0 - aIndex) * 0.09, 0.0) * 5.0);
  float wave = mod(uAge * 1.1 + 1.0, 8.5);
  float focus = 1.0 - smoothstep(0.0, 1.2, abs(wave - aIndex - 0.5));
  float reach = 1.0 - smoothstep(0.0, 0.9, distance(uPointer, vec2((aIndex - 3.0) * 0.2, 0.0)));
  vFocus = max(focus, reach * 0.7);
  vec3 point = vec3(aCorner * vec2(0.76, 0.475), (aIndex - 3.0) * 0.36);
  point.y += vFocus * 0.24 - (1.0 - arrival) * 1.4 + sin(uTime * 0.8 + aIndex * 0.7) * 0.02;
  vPoint = aCorner * vec2(0.5, -0.5) + 0.5;
  vIndex = aIndex;
  vArrival = arrival;
  gl_Position = project(turned(point, vec2(-0.72, 0.34) + uTurn * 0.6));
}`;

const FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vPoint;
in float vIndex;
in float vArrival;
in float vFocus;
uniform sampler2D uImage;

vec3 tint(float share) {
  vec3 ice = vec3(0.45, 0.72, 1.0);
  vec3 mint = vec3(0.38, 0.94, 0.73);
  vec3 lime = vec3(1.0, 0.80, 0.52);
  return share < 0.5 ? mix(ice, mint, share * 2.0) : mix(mint, lime, share * 2.0 - 1.0);
}

void main() {
  vec2 size = vec2(1.52, 0.95);
  vec2 inside = abs(vPoint - 0.5) * size - size * 0.5 + 0.05;
  float border = length(max(inside, 0.0)) + min(max(inside.x, inside.y), 0.0) - 0.05;
  float soft = fwidth(border);
  float shape = 1.0 - smoothstep(-soft, soft, border);
  float frame = 1.0 - smoothstep(0.004, 0.004 + soft * 1.6, abs(border + 0.006));
  float ink = texture(uImage, vec2(vPoint.x, (vIndex + clamp(vPoint.y, 0.004, 0.996)) / 7.0)).a;

  vec3 color = tint(vIndex / 6.0);
  vec3 glass = vec3(0.040, 0.047, 0.058) + color * (0.02 + 0.10 * vFocus * (1.0 - vPoint.y));
  vec3 light = color * (ink * (0.62 + 0.75 * vFocus) + frame * (0.7 + 0.7 * vFocus)) * (1.0 + uLight * 0.5);
  float alpha = shape * vArrival * uPresence;
  outColor = vec4((glass + light) * alpha, alpha * 0.93);
}`;

export class ScreensAct implements SceneActInterface {
  private readonly program: Program;
  private readonly mesh: Mesh;
  private readonly image: Texture;

  constructor(gl: WebGL2RenderingContext) {
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.image = new Texture(gl, paintScreens());
    this.mesh = new Mesh(gl, gl.TRIANGLE_STRIP, [
      Mesh.corners,
      { size: 1, isPerInstance: true, data: Float32Array.from(screens.keys()) },
    ]);
  }

  public draw({ uniforms }: SceneFrameInterface): void {
    this.image.bind();
    this.program.use(uniforms);
    this.mesh.draw();
  }
}
