import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
} from '@angular/core';
import { RoomConfig } from '../../core/config/room.config';
import { Works } from '../../core/data/projects.data';
import { RoomCameraService } from '../../core/services/room-camera.service';
import { AboutWallComponent } from '../walls/about-wall/about-wall.component';
import { ArchiveWallComponent } from '../walls/archive-wall/archive-wall.component';
import { IntroWallComponent } from '../walls/intro-wall/intro-wall.component';
import { WallComponent } from '../walls/wall/wall.component';
import { WorkWallComponent } from '../walls/work-wall/work-wall.component';

const DRAG_THRESHOLD_PX = 6;
const DRAG_GAIN = 1.3;
const MOMENTUM = 9;
const WHEEL_THRESHOLD_PX = 10;
const WHEEL_PAUSE_MS = 650;

@Component({
  selector: 'app-room',
  standalone: true,
  imports: [AboutWallComponent, ArchiveWallComponent, IntroWallComponent, WallComponent, WorkWallComponent],
  templateUrl: './room.component.html',
  styleUrl: './room.component.css',
  host: {
    '[style.--half-wall-tangent]': 'halfWallTangent',
    '(pointerdown)': 'startDrag($event)',
    '(click)': 'turnToSide($event)',
    '(window:pointermove)': 'moveDrag($event)',
    '(window:pointerup)': 'endDrag()',
    '(window:pointercancel)': 'endDrag()',
    '(window:wheel)': 'turnByWheel($event)',
    '(window:keydown.arrowright)': 'camera.turn(1)',
    '(window:keydown.arrowleft)': 'camera.turn(-1)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomComponent {
  protected readonly camera = inject(RoomCameraService);
  protected readonly works = Works;
  protected readonly halfWallTangent = Math.tan(Math.PI / RoomConfig.wallCount);

  private pointerX: number | null = null;
  private draggedPx = 0;
  private lastDragDegrees = 0;
  private lastWheelTime = 0;

  constructor() {
    const { style } = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      this.camera.start((angle) => style.setProperty('--camera-angle', `${angle}deg`));
      destroyRef.onDestroy(() => this.camera.stop());
    });
  }

  protected startDrag(event: PointerEvent): void {
    this.camera.endTour();
    this.pointerX = event.clientX;
    this.draggedPx = 0;
    this.lastDragDegrees = 0;
  }

  protected moveDrag(event: PointerEvent): void {
    if (this.pointerX === null) {
      return;
    }

    const movedPx = event.clientX - this.pointerX;
    this.pointerX = event.clientX;
    this.draggedPx += Math.abs(movedPx);

    if (this.isDragging) {
      this.lastDragDegrees = (-movedPx / innerWidth) * RoomConfig.wallAngle * DRAG_GAIN;
      this.camera.drag(this.lastDragDegrees);
    }
  }

  protected endDrag(): void {
    if (this.pointerX !== null && this.isDragging) {
      this.camera.release(this.lastDragDegrees * MOMENTUM);
    }

    this.pointerX = null;
  }

  protected turnToSide(event: MouseEvent): void {
    if (this.isDragging) {
      event.preventDefault();
      return;
    }

    if (event.target instanceof Element && !event.target.closest('app-wall')) {
      this.camera.turn(event.clientX > innerWidth / 2 ? 1 : -1);
    }
  }

  protected turnByWheel(event: WheelEvent): void {
    const distance = event.deltaX + event.deltaY;
    const isTooSoon = event.timeStamp - this.lastWheelTime < WHEEL_PAUSE_MS;

    if (event.ctrlKey || isTooSoon || Math.abs(distance) < WHEEL_THRESHOLD_PX) {
      return;
    }

    this.lastWheelTime = event.timeStamp;
    this.camera.turn(Math.sign(distance));
  }

  private get isDragging(): boolean {
    return this.draggedPx > DRAG_THRESHOLD_PX;
  }
}
