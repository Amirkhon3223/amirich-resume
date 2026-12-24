import type { SceneActInterface, SceneFrameInterface } from '../../interfaces/scene/scene.interfaces';
import { Mesh } from '../gl/mesh';
import { Program } from '../gl/program';
import { Texture } from '../gl/texture';
import { PORTRAIT_FRAGMENT, PORTRAIT_VERTEX, RIBBON_FRAGMENT, RIBBON_VERTEX } from './portrait.shaders';
import { RIBBON_POINTS, RibbonGeometry } from './ribbon-geometry';

const PORTRAIT_UNITS = 2.3;
const PORTRAIT_MIDDLE = 0.52;
const RIBBON_RADIUS = 0.17;
const RIBBON_ESCAPE = 0.9;
const PUSH_RADIUS = 0.75;
const PUSH_FORCE = 0.3;
const STIFFNESS = 48;
const DAMPING = 1.5 * Math.sqrt(STIFFNESS);

const coil = new Float32Array(
  Array.from({ length: RIBBON_POINTS }).flatMap((_, index) => {
    const share = index / (RIBBON_POINTS - 1);
    const angle = (share * 4.7 + 0.86) * Math.PI;
    const radius = 1.12 - share * 0.12;
    return [Math.cos(angle) * radius, share * 1.46 - 1.12, Math.sin(angle) * radius * 0.72];
  }),
);

export class PortraitAct implements SceneActInterface {
  private readonly geometry = new RibbonGeometry();
  private readonly points = coil.slice();
  private readonly speeds = new Float32Array(coil.length);
  private readonly ribbonProgram: Program;
  private readonly portraitProgram: Program;
  private readonly ribbon: Mesh;
  private readonly portrait: Mesh;
  private readonly photo: Texture;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    image: HTMLImageElement,
  ) {
    this.ribbonProgram = new Program(gl, RIBBON_VERTEX, RIBBON_FRAGMENT);
    this.portraitProgram = new Program(gl, PORTRAIT_VERTEX, PORTRAIT_FRAGMENT);
    this.photo = new Texture(gl, image);
    this.portrait = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
    this.ribbon = new Mesh(
      gl,
      gl.TRIANGLES,
      [
        { size: 3, data: this.geometry.positions },
        { size: 3, data: this.geometry.normals },
      ],
      this.geometry.indices,
    );
  }

  public draw(frame: SceneFrameInterface): void {
    const { gl } = this;
    const { x, y, width, height } = frame.layout.portrait;
    const center = [x + width / 2, y + height * PORTRAIT_MIDDLE] as const;
    const scale = height / PORTRAIT_UNITS;
    const uniforms = {
      ...frame.uniforms,
      uCenter: center,
      uScale: scale,
      uRect: [x, y, width, height],
      uHeight: gl.canvas.height,
      uLightCenter: [frame.pointer.x, frame.pointer.y],
    };

    if (frame.isStill) {
      this.points.set(coil);
    } else {
      this.movePoints(frame, (frame.pointer.x - center[0]) / scale, (center[1] - frame.pointer.y) / scale);
    }

    this.geometry.update(this.points, RIBBON_RADIUS * frame.presence);
    this.ribbon.update(0, this.geometry.positions);
    this.ribbon.update(1, this.geometry.normals);

    gl.enable(gl.DEPTH_TEST);
    this.ribbonProgram.use(uniforms);
    this.ribbon.draw();
    this.photo.bind();
    this.portraitProgram.use(uniforms);
    this.portrait.draw();
    gl.disable(gl.DEPTH_TEST);
  }

  private movePoints({ seconds, time, presence, turn }: SceneFrameInterface, pointerX: number, pointerY: number): void {
    const [yawSin, yawCos] = [Math.sin(turn.x), Math.cos(turn.x)];
    const [pitchSin, pitchCos] = [Math.sin(turn.y), Math.cos(turn.y)];
    const stretch = 1 + (1 - presence) * RIBBON_ESCAPE;

    for (let at = 0; at < coil.length; at += 3) {
      const [restX, restY, restZ] = [coil[at] * stretch, coil[at + 1] * stretch, coil[at + 2] * stretch];
      const depth = restZ * yawCos - restX * yawSin;
      const [x, y] = [this.points[at], this.points[at + 1]];
      const away = Math.hypot(x - pointerX, y - pointerY) || 1;
      const push = Math.max(0, 1 - away / PUSH_RADIUS) ** 2 * PUSH_FORCE;
      const phase = at * 0.015;

      const goal = [
        restX * yawCos + restZ * yawSin + Math.sin(time * 0.9 + phase) * 0.035 + ((x - pointerX) / away) * push,
        restY * pitchCos - depth * pitchSin + Math.sin(time * 0.7 + phase * 1.3) * 0.045 + ((y - pointerY) / away) * push,
        depth * pitchCos + restY * pitchSin + Math.sin(time * 0.6 + phase) * 0.04,
      ];

      for (let axis = 0; axis < 3; axis++) {
        const pull = (goal[axis] - this.points[at + axis]) * STIFFNESS - this.speeds[at + axis] * DAMPING;
        this.speeds[at + axis] += pull * seconds;
        this.points[at + axis] += this.speeds[at + axis] * seconds;
      }
    }
  }
}
