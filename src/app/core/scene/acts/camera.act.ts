import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { FRAGMENT_HEAD, VERTEX_HEAD } from '../gl/glsl';
import { Mesh } from '../gl/mesh';
import { Program } from '../gl/program';
import { randomValues } from '../random-values';
import { IconTile } from './icon-tile';
import { LANDSCAPES } from './landscapes.shader';

const SHOT_SECONDS = 2.3;
const FIRST_SHOT = 0.7;
const PHOTOS = 4;
const HEARTS = 30;
const GRADIENT = [
  [0, '#fdf497'],
  [0.08, '#fdf497'],
  [0.44, '#fd5949'],
  [0.62, '#d6249f'],
  [0.95, '#285aeb'],
] as const;

const PHOTO_VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in float aIndex;
out vec2 vPlace;
out float vView;
out float vFade;

void main() {
  float life = ${(SHOT_SECONDS * PHOTOS).toFixed(2)};
  float since = uAge - ${FIRST_SHOT} - aIndex * ${SHOT_SECONDS};
  float age = mod(since, life);
  float round = floor(since / life);
  float out_ = 1.0 - exp(-age * 1.7);
  float angle = 0.75 + (aIndex + round * ${PHOTOS.toFixed(1)}) * 1.87 + age * 0.13;
  vec3 center = vec3(cos(angle) * 1.02, sin(angle) * 0.80, 0.0) * out_;
  center.z = 0.12 + sin(out_ * 3.14159) * 0.9 + out_ * 0.25;
  vFade = step(0.0, since) * (1.0 - smoothstep(life - 0.9, life, age));
  float size = mix(0.10, 1.0, smoothstep(0.0, 0.7, out_)) * (0.6 + 0.4 * vFade) * step(0.001, vFade);
  float lean = (hash(aIndex + round * 3.0 + 2.0) - 0.5) * 0.5 + (1.0 - out_) * 2.2;
  vec3 corner = vec3(rolled(aCorner * vec2(0.285, 0.345) * size, lean), 0.0);
  vPlace = aCorner;
  vView = mod(aIndex + round * ${PHOTOS.toFixed(1)}, 3.0);
  gl_Position = project(turned(corner, uTurn * 1.5 + vec2(sin(uTime * 0.9 + aIndex * 2.0) * 0.28, 0.0)) + turned(center, uTurn * 0.8));
}`;

const PHOTO_FRAGMENT = `${FRAGMENT_HEAD}${LANDSCAPES}
in vec2 vPlace;
in float vView;
in float vFade;

void main() {
  vec2 size = vec2(0.285, 0.345);
  vec2 outside = abs(vPlace) * size - size + 0.032;
  float border = length(max(outside, 0.0)) + min(max(outside.x, outside.y), 0.0) - 0.032;
  float soft = fwidth(border);
  float shape = 1.0 - smoothstep(-soft, soft, border);
  vec3 photo = landscape(vView, vPlace * vec2(0.62, 0.62) + vec2(0.12, 0.14), vec2(uTurn.x, 0.0));
  vec3 color = mix(photo * 1.05, vec3(0.94, 0.95, 0.97), smoothstep(-0.017 - soft, -0.017 + soft, border));
  float alpha = shape * uPresence * smoothstep(0.0, 0.5, vFade);
  outColor = vec4(color * alpha, alpha);
}`;

const HEART_VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aHeart;
out vec2 vPlace;
out float vTone;
out float vFade;

void main() {
  float life = 3.0 + aHeart.y * 1.8;
  float age = mod(uAge + aHeart.x * life, life);
  float share = age / life;
  vec3 center = vec3((aHeart.z - 0.5) * (0.7 + share * 1.9), -0.42 + share * 1.75, (aHeart.w - 0.5) * 0.9);
  center.x += sin(uTime * 1.3 + aHeart.x * 30.0) * 0.07;
  float size = (0.030 + aHeart.y * 0.046) * smoothstep(0.0, 0.16, share);
  vFade = smoothstep(0.0, 0.1, share) * (1.0 - smoothstep(0.6, 1.0, share)) * step(age, uAge);
  vTone = aHeart.w;
  vPlace = aCorner;
  gl_Position = project(turned(center, uTurn) + vec3(rolled(aCorner * size, sin(uTime * 1.6 + aHeart.x * 20.0) * 0.28), 0.0));
}`;

const HEART_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vPlace;
in float vTone;
in float vFade;

void main() {
  vec2 point = vec2(abs(vPlace.x), vPlace.y + 0.72) * 0.78;
  float reach = point.y + point.x > 1.0
    ? length(point - vec2(0.25, 0.75)) - 0.35355
    : sqrt(min(dot(point - vec2(0.0, 1.0), point - vec2(0.0, 1.0)), dot(point - 0.5 * max(point.x + point.y, 0.0), point - 0.5 * max(point.x + point.y, 0.0)))) * sign(point.x - point.y);
  float soft = fwidth(reach);
  float alpha = (1.0 - smoothstep(-soft, soft, reach)) * vFade * uPresence;
  vec3 color = mix(vec3(1.0, 0.19, 0.25), vec3(0.93, 0.18, 0.55), vTone) * (0.85 + 0.25 * vPlace.y);
  outColor = vec4(color * alpha, alpha);
}`;

const FLASH_VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec2 aCorner;
out vec2 vCorner;

void main() {
  vCorner = aCorner;
  gl_Position = project(vec3(aCorner * 1.9, 0.2) + turned(vec3(0.19, 0.19, 0.08), uTurn));
}`;

const FLASH_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vCorner;
uniform float uKick;

void main() {
  float reach = length(vCorner);
  float rays = bell(vCorner.y * 34.0) * exp(-abs(vCorner.x) * 5.0) + bell(vCorner.x * 34.0) * exp(-abs(vCorner.y) * 7.0);
  float power = (exp(-reach * 6.0) * 1.5 + rays * 0.7) * smoothstep(1.0, 0.4, reach) * uKick * uKick;
  vec3 aura = mix(vec3(0.84, 0.14, 0.62), vec3(0.99, 0.45, 0.25), vCorner.x * 0.5 + 0.5) * exp(-reach * 3.4) * 0.16 * smoothstep(1.0, 0.3, reach);
  outColor = vec4((vec3(1.0, 0.96, 0.92) * power + aura) * uPresence, 0.0);
}`;

export class CameraAct implements SceneActInterface {
  private readonly tile: IconTile;
  private readonly photoProgram: Program;
  private readonly heartProgram: Program;
  private readonly flashProgram: Program;
  private readonly photos: Mesh;
  private readonly hearts: Mesh;
  private readonly flash: Mesh;

  constructor(gl: WebGL2RenderingContext) {
    this.tile = new IconTile(gl, 0.86, (context, pixels) => {
      const gradient = context.createRadialGradient(pixels * 0.3, pixels * 1.07, 0, pixels * 0.3, pixels * 1.07, pixels * 1.16);
      GRADIENT.forEach(([stop, color]) => gradient.addColorStop(stop, color));
      context.fillStyle = gradient;
      context.fillRect(0, 0, pixels, pixels);
      context.strokeStyle = context.fillStyle = '#ffffff';
      context.lineWidth = pixels * 0.066;
      context.beginPath();
      context.roundRect(pixels * 0.2, pixels * 0.2, pixels * 0.6, pixels * 0.6, pixels * 0.17);
      context.stroke();
      context.beginPath();
      context.arc(pixels * 0.5, pixels * 0.5, pixels * 0.145, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.arc(pixels * 0.665, pixels * 0.335, pixels * 0.037, 0, Math.PI * 2);
      context.fill();
    });
    this.photoProgram = new Program(gl, PHOTO_VERTEX, PHOTO_FRAGMENT);
    this.heartProgram = new Program(gl, HEART_VERTEX, HEART_FRAGMENT);
    this.flashProgram = new Program(gl, FLASH_VERTEX, FLASH_FRAGMENT);
    this.photos = new Mesh(gl, gl.TRIANGLE_STRIP, [
      Mesh.corners,
      { size: 1, isPerInstance: true, data: Float32Array.from({ length: PHOTOS }, (_, index) => index) },
    ]);
    this.hearts = new Mesh(gl, gl.TRIANGLE_STRIP, [
      Mesh.corners,
      { size: 4, isPerInstance: true, data: randomValues(HEARTS * 4) },
    ]);
    this.flash = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
  }

  public draw(frame: SceneFrameInterface): void {
    const { uniforms, age } = frame;
    const sinceShot = age < FIRST_SHOT ? Infinity : (age - FIRST_SHOT) % SHOT_SECONDS;
    const uKick = Math.exp(-sinceShot * 6);

    this.tile.draw(frame, uKick);
    this.heartProgram.use(uniforms);
    this.hearts.draw();
    this.flashProgram.use({ ...uniforms, uKick });
    this.flash.draw();
    this.photoProgram.use(uniforms);
    this.photos.draw();
  }
}
