import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { SceneShapeType } from '../../core/interfaces/scene/scene.type';
import type { SceneRenderer } from '../../core/scene/scene-renderer';

const MAX_PIXEL_RATIO = 1.5;
const MAX_FRAME_SECONDS = 1 / 30;

@Component({
  selector: 'app-living-scene',
  standalone: true,
  templateUrl: './living-scene.component.html',
  styleUrl: './living-scene.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LivingSceneComponent {
  public readonly shape = input.required<SceneShapeType>();
  public readonly isLit = input.required<boolean>();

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

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      destroyRef.onDestroy(() => this.stop());
      this.zone.runOutsideAngular(() => this.start());
    });

    effect(() => {
      const [shape, isLit] = [this.shape(), this.isLit()];
      this.renderer?.setShape(shape);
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

    this.renderer = SceneRenderer.create(canvas, portrait);

    if (!this.renderer) {
      return;
    }

    this.isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer.setShape(this.shape());
    this.renderer.setLit(this.isLit());
    this.resizeObserver = new ResizeObserver(() => this.measure());
    this.resizeObserver.observe(this.host);
    canvas.addEventListener('webglcontextlost', () => this.isRunning.set(false), { signal });
    this.isRunning.set(true);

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
    const seconds = Math.min((time - this.lastTime) / 1000, MAX_FRAME_SECONDS);
    this.lastTime = time;
    this.renderer?.advance(seconds);
    this.frame = requestAnimationFrame((next) => this.animate(next));
  }

  private measure(): void {
    const bounds = this.host.getBoundingClientRect();
    const { x, y, width, height } = this.portrait().nativeElement.getBoundingClientRect();

    this.renderer?.setLayout({
      width: bounds.width,
      height: bounds.height,
      pixelRatio: Math.min(devicePixelRatio, MAX_PIXEL_RATIO),
      portrait: new DOMRectReadOnly(x - bounds.x, y - bounds.y, width, height),
    });
    this.settleWhenStill();
  }

  private followPointer({ clientX, clientY }: PointerEvent): void {
    const { x, y } = this.host.getBoundingClientRect();
    this.renderer?.setPointer({ x: clientX - x, y: clientY - y });
  }

  private settleWhenStill(): void {
    if (this.isStill) {
      this.renderer?.settle();
    }
  }
}
