import type { SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import type { ColorType, PointType } from '../../interfaces/scene/scene.type';
import { FRAGMENT_HEAD, VERTEX_HEAD } from './glsl';
import { Mesh } from './mesh';
import { Program } from './program';

const VERTEX = `${VERTEX_HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aStart;
layout(location = 2) in vec3 aEnd;
layout(location = 3) in vec2 aAlong;
uniform float uWidth;
out float vAcross;
out float vAlong;

void main() {
  float end = aCorner.x * 0.5 + 0.5;
  vec4 start = project(turned(aStart, uTurn));
  vec4 finish = project(turned(aEnd, uTurn));
  vec2 direction = normalize((finish.xy / finish.w - start.xy / start.w) * uViewport + 0.0001);
  vec4 position = mix(start, finish, end);
  position.xy += vec2(-direction.y, direction.x) * aCorner.y * uWidth / uViewport * position.w;
  vAcross = aCorner.y;
  vAlong = mix(aAlong.x, aAlong.y, end);
  gl_Position = position;
}`;

const FRAGMENT = `${FRAGMENT_HEAD}
in float vAcross;
in float vAlong;
uniform vec3 uColor;
uniform vec3 uTraceColor;

void main() {
  float wire = exp(-vAcross * vAcross * 14.0) + exp(-vAcross * vAcross * 3.0) * 0.16;
  float drawn = smoothstep(vAlong - 0.05, vAlong + 0.01, uAge * 0.7);
  float trace = exp(-pow((fract(vAlong - uTime * 0.09 + 0.5) - 0.5) * 11.0, 2.0));
  vec3 color = uColor + uTraceColor * trace * 1.6;
  outColor = vec4(color * wire * drawn * uPresence * (1.0 + uLight), 0.0);
}`;

export class LightLines {
  private readonly program: Program;
  private readonly mesh: Mesh;

  constructor(gl: WebGL2RenderingContext, lines: readonly (readonly PointType[])[]) {
    const segments = lines.flatMap((line) =>
      line.slice(1).map((point, index) => ({
        start: line[index],
        end: point,
        along: [index / (line.length - 1), (index + 1) / (line.length - 1)],
      })),
    );
    const flat = (points: readonly PointType[]) => new Float32Array(points.flatMap(([x, y, z = 0]) => [x, y, z]));

    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.mesh = new Mesh(gl, gl.TRIANGLE_STRIP, [
      Mesh.corners,
      { size: 3, isPerInstance: true, data: flat(segments.map(({ start }) => start)) },
      { size: 3, isPerInstance: true, data: flat(segments.map(({ end }) => end)) },
      { size: 2, isPerInstance: true, data: new Float32Array(segments.flatMap(({ along }) => along)) },
    ]);
  }

  public draw({ uniforms }: SceneFrameInterface, uWidth: number, uColor: ColorType, uTraceColor: ColorType): void {
    this.program.use({ ...uniforms, uWidth, uColor, uTraceColor });
    this.mesh.draw();
  }
}
