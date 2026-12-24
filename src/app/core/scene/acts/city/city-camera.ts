import type { ScenePointerInterface } from '../../../interfaces/scene/scene.interfaces';
import type { UniformType } from '../../../interfaces/scene/scene.type';
import type { CityPlaceInterface } from './city-plan';

type ShotType = readonly number[];

const STIFFNESS = 2.7;
const FAR = { aim: [0, 0.5, 0], range: 7, focal: 7, pitch: 0.31 } as const;
const NEAR_RANGE = 0.18;
const RANGE_SPAN = Math.log(FAR.range / NEAR_RANGE);
const SPIN = 0.07;
const CLIMB = 0.62;

export class CityCamera {
  private shot: ShotType = [...FAR.aim, Math.log(FAR.range), FAR.focal, 0, FAR.pitch];
  private speed: ShotType = this.shot.map(() => 0);

  public get zoom(): number {
    return Math.min(Math.max((Math.log(FAR.range) - this.shot[3]) / RANGE_SPAN, 0), 1);
  }

  public follow(place: CityPlaceInterface | undefined, time: number, seconds: number, isStill: boolean): void {
    const goal = place ? this.near(place) : this.far(time);

    if (isStill) {
      this.shot = goal;
      return;
    }

    const step = Math.exp(-STIFFNESS * seconds);
    const offsets = this.shot.map((value, index) => value - goal[index]);
    const pushes = this.speed.map((speed, index) => (speed + STIFFNESS * offsets[index]) * seconds);
    this.shot = goal.map((value, index) => value + (offsets[index] + pushes[index]) * step);
    this.speed = this.speed.map((speed, index) => (speed - STIFFNESS * pushes[index]) * step);
  }

  public uniforms(turn: ScenePointerInterface): Readonly<Record<string, UniformType>> {
    const [x, y, z, range, focal, yaw, pitch] = this.shot;
    const { zoom } = this;
    const reach = 1.5 - zoom * 1.1;

    return {
      uAim: [x, y, z],
      uRange: Math.exp(range),
      uFocal: focal,
      uZoom: zoom,
      uShot: [yaw + turn.x * reach, pitch + Math.sin(zoom * Math.PI) * CLIMB + turn.y * (1 - zoom * 0.75)],
    };
  }

  private near({ shot }: CityPlaceInterface): ShotType {
    return [...shot.aim, Math.log(shot.range), shot.focal, this.nearestLap(shot.yaw), shot.pitch];
  }

  private far(time: number): ShotType {
    return [...FAR.aim, Math.log(FAR.range), FAR.focal, this.nearestLap(time * SPIN), FAR.pitch];
  }

  private nearestLap(yaw: number): number {
    const lap = Math.PI * 2;
    return yaw + Math.round((this.shot[5] - yaw) / lap) * lap;
  }
}
