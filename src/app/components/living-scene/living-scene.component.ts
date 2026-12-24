import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { SceneActType, SceneCueType } from '../../core/interfaces/scene/scene.type';
import type { SceneImageInterface } from '../../core/interfaces/scene/scene.interfaces';
import type { SceneRenderer } from '../../core/scene/scene-renderer';

const PIXEL_BUDGET = 9_000_000;
const SLOW_FRAME = 26;
const SLOW_FRAMES_LIMIT = 45;
const QUALITY_STEP = 0.8;
const MIN_QUALITY = 0.5;
const MAX_FRAME_SECONDS = 1 / 30;
const WHEEL_SPEED = 1 / 2400;
const DRAG_SPEED = 1 / 700;

@Component({
  selector: 'app-living-scene',
  standalone: true,
  templateUrl: './living-scene.component.html',
  styleUrl: './living-scene.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LivingSceneComponent {
  public readonly cue = input.required<SceneCueType>();
  public readonly isLit = input.required<boolean>();
  public readonly image = input.required<SceneImageInterface>();

  protected readonly isScrollable = computed(() => this.image().act === 'works');
  protected readonly isRunning = signal(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly portrait = viewChild.required<ElementRef<HTMLImageElement>>('portrait');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private readonly listeners = new AbortController();

  private renderer: SceneRenderer | null = null;
  private resizeObserver?: ResizeObserver;
  private frame = 0;
  private lastTime = 0;
  private isStill = false;
  private quality = 1;
  private slowFrames = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      destroyRef.onDestroy(() => this.stop());
      this.zone.runOutsideAngular(() => this.start());
    });

    effect(() => {
      const [cue, isLit] = [this.cue(), this.isLit()];
      this.renderer?.setCue(cue);
      this.renderer?.setLit(isLit);
      this.settleWhenStill();
    });
  }

  private async start(): Promise<void> {
    const canvas = this.canvas().nativeElement;
    const portrait = this.portrait().nativeElement;
    const { signal } = this.listeners;
    const [{ SceneRenderer }] = await Promise.all([import('../../core/scene/scene-renderer'), portrait.decode()]);

    if (signal.aborted) {
      return;
    }

    this.renderer = SceneRenderer.create(canvas, portrait, this.image().act, () => this.settleWhenStill());

    if (!this.renderer) {
      return;
    }

    this.isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer.setCue(this.cue());
    this.renderer.setLit(this.isLit());
    this.resizeObserver = new ResizeObserver(() => this.measure());
    this.resizeObserver.observe(this.host);
    canvas.addEventListener('webglcontextlost', () => this.isRunning.set(false), { signal });
    this.isRunning.set(true);

    if (this.isScrollable()) {
      canvas.addEventListener('wheel', (event) => this.scrollScreens(event, event.deltaY * WHEEL_SPEED), { signal });
      canvas.addEventListener('pointermove', (event) => this.dragScreens(event), { signal });
    }

    if (!this.isStill) {
      addEventListener('pointermove', (event) => this.followPointer(event), { signal, passive: true });
      addEventListener('pointerdown', (event) => this.followPointer(event), { signal, passive: true });
      this.frame = requestAnimationFrame((time) => this.animate(time));
    }
  }

  private stop(): void {
    this.listeners.abort();
    this.resizeObserver?.disconnect();
    cancelAnimationFrame(this.frame);
    this.renderer?.dispose();
  }

  private animate(time: number): void {
    const elapsed = time - this.lastTime;
    const seconds = Math.min(elapsed / 1000, MAX_FRAME_SECONDS);
    this.lastTime = time;
    this.keepSmooth(elapsed);
    this.renderer?.advance(seconds);
    this.frame = requestAnimationFrame((next) => this.animate(next));
  }

  private keepSmooth(elapsed: number): void {
    this.slowFrames = elapsed > SLOW_FRAME ? this.slowFrames + 1 : Math.max(this.slowFrames - 1, 0);

    if (this.slowFrames > SLOW_FRAMES_LIMIT && this.quality > MIN_QUALITY) {
      this.quality *= QUALITY_STEP;
      this.slowFrames = 0;
      this.measure();
    }
  }

  private measure(): void {
    const bounds = this.host.getBoundingClientRect();
    const { x, y, width, height } = this.portrait().nativeElement.getBoundingClientRect();

    this.renderer?.setLayout({
      width: bounds.width,
      height: bounds.height,
      pixelRatio: Math.min(devicePixelRatio, Math.sqrt(PIXEL_BUDGET / (bounds.width * bounds.height))) * this.quality,
      portrait: new DOMRectReadOnly(x - bounds.x, y - bounds.y, width, height),
    });
    this.settleWhenStill();
  }

  private followPointer({ clientX, clientY }: PointerEvent): void {
    const { x, y } = this.host.getBoundingClientRect();
    this.renderer?.setPointer({ x: clientX - x, y: clientY - y });
  }

  private dragScreens(event: PointerEvent): void {
    if (event.buttons || event.pointerType === 'touch') {
      this.scrollScreens(event, -event.movementY * DRAG_SPEED);
    }
  }

  private scrollScreens(event: Event, share: number): void {
    event.preventDefault();
    this.renderer?.scrollBy(share);
    this.settleWhenStill();
  }

  private settleWhenStill(): void {
    if (this.isStill) {
      this.renderer?.settle();
    }
  }
}
