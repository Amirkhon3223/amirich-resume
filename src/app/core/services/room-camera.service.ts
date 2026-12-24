import { Injectable, NgZone, computed, inject, signal } from '@angular/core';
import { RoomConfig } from '../config/room.config';
import { shortestOffset, wrapIndex } from '../utils/circular.util';

@Injectable({ providedIn: 'root' })
export class RoomCameraService {
  private readonly zone = inject(NgZone);

  private readonly facingStep = signal(0);
  private readonly touring = signal(true);

  public readonly activeIndex = computed(() => wrapIndex(this.facingStep(), RoomConfig.wallCount));
  public readonly isTouring = this.touring.asReadonly();

  private angle = 0;
  private targetAngle = 0;
  private isHeld = false;
  private isCalm = false;
  private frameId = 0;
  private lastFrameTime = 0;
  private tourId?: ReturnType<typeof setInterval>;
  private render?: (angle: number) => void;

  public start(render: (angle: number) => void): void {
    this.render = render;
    this.isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (this.isCalm) {
      this.touring.set(false);
      return;
    }

    this.zone.runOutsideAngular(() => {
      this.tourId = setInterval(() => this.continueTour(), RoomConfig.tourIntervalMs);
    });
  }

  public stop(): void {
    this.endTour();
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.render = undefined;
  }

  public endTour(): void {
    clearInterval(this.tourId);
    this.touring.set(false);
  }

  public turn(steps: number): void {
    this.endTour();
    this.turnBy(steps);
  }

  public face(index: number): void {
    this.turn(this.offsetTo(index));
  }

  public offsetTo(index: number): number {
    return shortestOffset(this.activeIndex(), index, RoomConfig.wallCount);
  }

  public isInView(index: number): boolean {
    return Math.abs(this.offsetTo(index)) <= RoomConfig.visibleNeighbours;
  }

  public drag(degrees: number): void {
    this.isHeld = true;
    this.angle += degrees;
    this.targetAngle = this.angle;
    this.requestFrame();
  }

  public release(momentum: number): void {
    this.isHeld = false;
    this.targetAngle =
      Math.round((this.angle + momentum) / RoomConfig.wallAngle) * RoomConfig.wallAngle;
    this.requestFrame();
  }

  private continueTour(): void {
    if (!document.hidden) {
      this.turnBy(1);
    }
  }

  private turnBy(steps: number): void {
    this.targetAngle =
      (Math.round(this.targetAngle / RoomConfig.wallAngle) + steps) * RoomConfig.wallAngle;
    this.requestFrame();
  }

  private requestFrame(): void {
    if (this.frameId || !this.render) {
      return;
    }

    this.lastFrameTime = performance.now();
    this.zone.runOutsideAngular(() => {
      this.frameId = requestAnimationFrame((time) => this.advance(time));
    });
  }

  private advance(time: number): void {
    const seconds = Math.min(Math.max(time - this.lastFrameTime, 0) / 1000, 0.05);
    const remaining = this.targetAngle - this.angle;
    const isSettled = Math.abs(remaining) < RoomConfig.settledAngle;

    this.lastFrameTime = time;
    this.angle =
      isSettled || this.isCalm
        ? this.targetAngle
        : this.angle + remaining * (1 - Math.exp(-RoomConfig.easingPerSecond * seconds));

    this.render?.(this.angle);
    this.facingStep.set(Math.round(this.angle / RoomConfig.wallAngle));

    this.frameId =
      isSettled || this.isHeld ? 0 : requestAnimationFrame((next) => this.advance(next));
  }
}
