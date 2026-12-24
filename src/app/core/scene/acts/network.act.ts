import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import type { ColorType, PointType } from '../../interfaces/scene/scene.type';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { LightLines } from '../gl/light-lines';
import { Mesh } from '../gl/mesh';
import { fillLine, paintCanvas } from '../gl/paint';
import { Program } from '../gl/program';
import { Texture } from '../gl/texture';
import { randomValues } from '../random-values';
import { IconTile } from './icon-tile';

const PEOPLE = 54;
const RADIUS = 1.12;
const WALKS = 26;
const WALK_LENGTH = 7;
const NEIGHBOURS = 5;
const SPIN = 0.16;
const FACE = 192;
const BLUE = '#0a66c2';
const TONES = ['#0a66c2', '#378fe9', '#70b5f9', '#1b3d5f', '#56687a', '#0f8f7e'] as const;
const LINE: ColorType = [0.05, 0.16, 0.3];
const PULSE: ColorType = [0.3, 0.62, 1];

const PERSON_VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aPlace;
layout(location = 2) in vec2 aPerson;
uniform float uSide;
out vec2 vPlace;
out float vNear;

void main() {
  vec3 center = turned(aPlace, uTurn);
  float isShown = step(0.0, center.z * uSide) * (uSide < 0.0 ? 1.0 : smoothstep(0.42, 0.60, length(center.xy)));
  vec4 middle = project(center);
  vec2 pixel = vec2(middle.x, -middle.y) / middle.w * uViewport * 0.5 + uViewport * 0.5;
  float touch = bell(distance(pixel, uCenter + vec2(uPointer.x, -uPointer.y) * uScale) / (uScale * 0.32));
  float pop = clamp((uAge * 1.5 - aPerson.y) * 3.0, 0.0, 1.0);
  pop = pop * (1.0 + 0.35 * sin(pop * 3.14159));
  vNear = center.z / ${RADIUS} * 0.5 + 0.5;
  vPlace = vec2((aPerson.x + aCorner.x * 0.5 + 0.5) / ${TONES.length.toFixed(1)}, 0.5 - aCorner.y * 0.5);
  gl_Position = project(center + vec3(aCorner * (0.082 + touch * 0.05) * pop * isShown, 0.0));
}`;

const PERSON_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vPlace;
in float vNear;
uniform sampler2D uPeople;

void main() {
  vec4 person = texture(uPeople, vPlace) * uPresence;
  outColor = vec4(person.rgb * mix(0.26, 1.08, vNear), person.a);
}`;

const sphere: readonly PointType[] = Array.from({ length: PEOPLE }, (_, index) => {
  const height = 1 - ((index + 0.5) / PEOPLE) * 2;
  const ring = Math.sqrt(1 - height ** 2);
  const angle = index * 2.39996;
  return [Math.cos(angle) * ring * RADIUS, height * RADIUS, Math.sin(angle) * ring * RADIUS];
});

const distance = (from: PointType, to: PointType): number =>
  Math.hypot(from[0] - to[0], from[1] - to[1], (from[2] ?? 0) - (to[2] ?? 0));

const walks = (): readonly (readonly PointType[])[] => {
  const random = randomValues(WALKS * WALK_LENGTH);

  return Array.from({ length: WALKS }, (_, walk) => {
    const path = [sphere[(walk * 2) % PEOPLE]];

    while (path.length < WALK_LENGTH) {
      const last = path[path.length - 1];
      const near = sphere
        .filter((point) => !path.includes(point))
        .sort((a, b) => distance(last, a) - distance(last, b));
      path.push(near[Math.floor(random[walk * WALK_LENGTH + path.length] * NEIGHBOURS)]);
    }

    return path;
  });
};

const paintPeople = (): HTMLCanvasElement =>
  paintCanvas(FACE * TONES.length, FACE, (context) => {
    TONES.forEach((tone, index) => {
      const [x, y, radius] = [(index + 0.5) * FACE, FACE / 2, FACE / 2 - 6];
      context.save();
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = tone;
      context.fill();
      context.clip();
      context.fillStyle = '#f3f8fd';
      context.beginPath();
      context.arc(x, y - 18, 32, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.ellipse(x, y + 74, 58, 48, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
      context.strokeStyle = '#eaf3fc';
      context.lineWidth = 7;
      context.beginPath();
      context.arc(x, y, radius - 2, 0, Math.PI * 2);
      context.stroke();
    });
  });

export class NetworkAct implements SceneActInterface {
  private readonly tile: IconTile;
  private readonly lines: LightLines;
  private readonly program: Program;
  private readonly people: Mesh;
  private readonly faces: Texture;

  constructor(gl: WebGL2RenderingContext) {
    this.tile = new IconTile(gl, 0.72, (context, pixels) => {
      context.fillStyle = BLUE;
      context.fillRect(0, 0, pixels, pixels);
      context.fillStyle = '#ffffff';
      fillLine(context, 'in', { x: pixels * 0.5, y: pixels * 0.5, width: pixels, size: pixels * 0.76 });
    });
    this.lines = new LightLines(gl, walks());
    this.program = new Program(gl, PERSON_VERTEX, PERSON_FRAGMENT);
    this.faces = new Texture(gl, paintPeople());
    this.people = new Mesh(gl, gl.TRIANGLE_STRIP, [
      Mesh.corners,
      { size: 3, isPerInstance: true, data: new Float32Array(sphere.flatMap(([x, y, z = 0]) => [x, y, z])) },
      {
        size: 2,
        isPerInstance: true,
        data: new Float32Array(sphere.flatMap((_, index) => [(index * 5 + (index >> 2)) % TONES.length, (index * 0.618) % 1.4])),
      },
    ]);
  }

  public draw(frame: SceneFrameInterface): void {
    const { turn, time, uniforms } = frame;
    const spun = { ...uniforms, uTurn: [turn.x * 1.6 + time * SPIN, turn.y * 1.4 + 0.12] };

    this.lines.draw({ ...frame, uniforms: spun }, 9, LINE, PULSE);
    this.drawPeople(spun, -1);
    this.tile.draw(frame);
    this.drawPeople(spun, 1);
  }

  private drawPeople(uniforms: SceneFrameInterface['uniforms'], uSide: number): void {
    this.faces.bind();
    this.program.use({ ...uniforms, uSide });
    this.people.draw();
  }
}
