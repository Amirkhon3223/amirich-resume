import type {
  SceneActInterface,
  SceneFrameInterface,
  SceneLayoutInterface,
  ScenePointerInterface,
} from '../interfaces/scene/scene.interfaces';
import type { SceneActType, SceneCueType } from '../interfaces/scene/scene.type';
import { CameraAct } from './acts/camera.act';
import { CityAct } from './acts/city/city.act';
import { ContributionsAct } from './acts/contributions.act';
import { DeskAct } from './acts/desk.act';
import { EmblemAct } from './acts/emblem.act';
import { NetworkAct } from './acts/network.act';
import { PlaneAct } from './acts/plane.act';
import { RocketAct } from './acts/rocket.act';
import { PortraitAct } from './acts/portrait.act';
import { ScreensAct } from './acts/screens.act';
import { SwarmAct } from './acts/swarm.act';
import { WorksAct } from './acts/works.act';
import { GreetingGlyphs, SkillGlyphs, SkillSlides } from './glyphs';
import { Starfield } from './starfield';

const STILL_AGE = 2;
const HEIGHT_UNITS = 2.75;
const HALF_WIDTH_UNITS = 1.5;
const YAW_REACH = 0.84;
const PITCH_REACH = 0.2;
const HIDDEN = 0.01;
const BACKDROP = [12 / 255, 14 / 255, 17 / 255] as const;
const WARM_UP_SECONDS = 0.25;
const AWAY: ScenePointerInterface = { x: -99999, y: -99999 };

const approach = (from: number, to: number, speed: number, seconds: number): number =>
  from + (to - from) * (1 - Math.exp(-speed * seconds));

interface StageInterface {
  act: SceneActInterface;
  age: number;
  presence: number;
}

export class SceneRenderer {
  private readonly factories: Readonly<Partial<Record<SceneActType, () => SceneActInterface>>>;
  private readonly stages = new Map<SceneActType, StageInterface>();
  private readonly stars: Starfield;

  private layout?: SceneLayoutInterface;
  private active: SceneActType;
  private detail?: string;
  private wheel = 0;
  private pointerGoal = AWAY;
  private pointer = AWAY;
  private turn: ScenePointerInterface = { x: 0, y: 0 };
  private isLit = false;
  private light = 0;
  private time = 0;
  private warmUp = 0;

  public static create(
    canvas: HTMLCanvasElement,
    portrait: HTMLImageElement,
    home: SceneActType,
    onLoad: () => void,
  ): SceneRenderer | null {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true });
    return gl && new SceneRenderer(gl, portrait, home, onLoad);
  }

  private constructor(
    private readonly gl: WebGL2RenderingContext,
    portrait: HTMLImageElement,
    private readonly home: SceneActType,
    onLoad: () => void,
  ) {
    this.active = home;
    this.factories = {
      portrait: () => new PortraitAct(gl, portrait),
      rocket: () => new RocketAct(gl, onLoad),
      screens: () => new ScreensAct(gl),
      emblem: () => new EmblemAct(gl),
      city: () => new CityAct(gl),
      tools: () => new SwarmAct(gl, SkillGlyphs, SkillSlides),
      greetings: () => new SwarmAct(gl, GreetingGlyphs),
      desk: () => new DeskAct(gl),
      plane: () => new PlaneAct(gl),
      network: () => new NetworkAct(gl),
      contributions: () => new ContributionsAct(gl),
      camera: () => new CameraAct(gl),
      works: () => new WorksAct(gl, onLoad),
    };
    this.stars = new Starfield(gl);
    this.stage(home).presence = 1;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(...BACKDROP, 1);
  }

  public setLayout(layout: SceneLayoutInterface): void {
    const { canvas } = this.gl;
    this.layout = layout;
    canvas.width = Math.round(layout.width * layout.pixelRatio);
    canvas.height = Math.round(layout.height * layout.pixelRatio);
  }

  public setCue(cue: SceneCueType): void {
    const [act, detail] = cue.split(':') as [SceneActType, string?];
    this.active = act;
    this.detail = detail;
  }

  public scrollBy(share: number): void {
    this.wheel += share;
  }

  public setPointer(pointer: ScenePointerInterface): void {
    this.pointer = this.pointerGoal === AWAY ? pointer : this.pointer;
    this.pointerGoal = pointer;
  }

  public setLit(isLit: boolean): void {
    this.isLit = isLit;
  }

  public settle(): void {
    const active = this.stage(this.active);
    this.stages.forEach((stage) => {
      stage.presence = stage === active ? 1 : 0;
      stage.age = STILL_AGE;
    });
    this.time = STILL_AGE;
    this.light = this.isLit ? 1 : 0;
    this.draw(0, true);
  }

  public advance(seconds: number): void {
    this.time += seconds;
    this.light = approach(this.light, this.isLit ? 1 : 0, 3.5, seconds);
    this.pointer = {
      x: approach(this.pointer.x, this.pointerGoal.x, 9, seconds),
      y: approach(this.pointer.y, this.pointerGoal.y, 9, seconds),
    };
    this.turnToPointer(seconds);
    this.changeActs(seconds);
    this.draw(seconds, false);
  }

  public dispose(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private get center(): ScenePointerInterface {
    const { portrait, height } = this.layout!;
    return { x: portrait.x + portrait.width / 2, y: height / 2 };
  }

  private get scale(): number {
    const { width, height } = this.layout!;
    return Math.min(height / HEIGHT_UNITS, (width - this.center.x) / HALF_WIDTH_UNITS);
  }

  private stage(name: SceneActType): StageInterface {
    const stage = this.stages.get(name) ?? this.createStage(name);
    this.stages.set(name, stage);
    return stage;
  }

  private createStage(name: SceneActType): StageInterface {
    try {
      return { act: this.factories[name]!(), age: 0, presence: 0 };
    } catch (error) {
      console.error(`Scene "${name}" is unavailable`, error);

      if (name === this.home) {
        throw error;
      }

      return this.stage(this.home);
    }
  }

  private changeActs(seconds: number): void {
    const active = this.stage(this.active);

    if (active.presence < HIDDEN) {
      active.age = 0;
    }

    new Set(this.stages.values()).forEach((stage) => {
      stage.age += seconds;
      stage.presence = approach(stage.presence, stage === active ? 1 : 0, 6, seconds);
    });
    if (this.home === 'portrait') {
      this.warmUpNextAct(seconds);
    }
  }

  private warmUpNextAct(seconds: number): void {
    this.warmUp += seconds;

    if (this.warmUp > WARM_UP_SECONDS) {
      this.warmUp = 0;
      const names = Object.keys(this.factories) as SceneActType[];
      const next = names.find((name) => !this.stages.has(name));

      if (next) {
        this.stage(next);
      }
    }
  }

  private turnToPointer(seconds: number): void {
    if (!this.layout) {
      return;
    }

    const { width, height } = this.layout;
    const isPointing = this.pointerGoal !== AWAY;
    const yaw = isPointing ? ((this.pointer.x - this.center.x) / width) * YAW_REACH : 0;
    const pitch = isPointing ? ((this.pointer.y - this.center.y) / height) * PITCH_REACH : 0;

    this.turn = {
      x: approach(this.turn.x, yaw + Math.sin(this.time * 0.5) * 0.12, 4, seconds),
      y: approach(this.turn.y, pitch, 4, seconds),
    };
  }

  private draw(seconds: number, isStill: boolean): void {
    if (!this.layout) {
      return;
    }

    const { gl, layout, turn, pointer, time } = this;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const frameFor = (age: number, presence: number): SceneFrameInterface => ({
      seconds,
      time,
      age,
      presence,
      isStill,
      detail: this.detail,
      wheel: this.wheel,
      pointer,
      turn,
      layout,
      uniforms: this.uniformsFor(layout, age, presence),
    });

    this.stars.draw(frameFor(time, 1 - (this.stages.get('portrait')?.presence ?? 0) * 0.6));
    new Set(this.stages.values()).forEach(({ act, age, presence }) => {
      if (presence > HIDDEN) {
        gl.clear(gl.DEPTH_BUFFER_BIT);
        act.draw(frameFor(age, presence));
      }
    });
  }

  private uniformsFor(layout: SceneLayoutInterface, age: number, presence: number): SceneFrameInterface['uniforms'] {
    const { center, scale, pointer, turn } = this;

    return {
      uViewport: [layout.width, layout.height],
      uPixelRatio: layout.pixelRatio,
      uCenter: [center.x, center.y],
      uScale: scale,
      uTurn: [turn.x, turn.y],
      uPointer: [(pointer.x - center.x) / scale, (center.y - pointer.y) / scale],
      uTime: this.time,
      uLight: this.light,
      uAge: age,
      uPresence: presence,
    };
  }
}
