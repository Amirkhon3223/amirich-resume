import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  model,
  viewChildren,
} from '@angular/core';
import { ResumeEntries } from '../../core/data/resume.data';
import type { SceneShapeType } from '../../core/interfaces/scene/scene.type';
import { ExternalLinkComponent } from '../../shared/external-link/external-link.component';
import { RichTextComponent } from '../../shared/rich-text/rich-text.component';

@Component({
  selector: 'app-resume-table',
  standalone: true,
  imports: [ExternalLinkComponent, RichTextComponent],
  templateUrl: './resume-table.component.html',
  styleUrl: './resume-table.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumeTableComponent {
  public readonly shape = model.required<SceneShapeType>();

  protected readonly entries = ResumeEntries;

  private readonly rows = viewChildren<ElementRef<HTMLElement>>('row');

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (matchMedia('(hover: hover)').matches) {
        return;
      }

      const followScroll = () => this.shape.set(this.shapeAtReadingLine());
      addEventListener('scroll', followScroll, { passive: true });
      destroyRef.onDestroy(() => removeEventListener('scroll', followScroll));
    });
  }

  private shapeAtReadingLine(): SceneShapeType {
    const progress = scrollY / (document.documentElement.scrollHeight - innerHeight || 1);
    const readingLine = innerHeight * (0.5 + progress * 0.5);
    const passed = this.rows().filter(({ nativeElement }) => nativeElement.getBoundingClientRect().top < readingLine);

    return this.entries[passed.length - 1]?.shape ?? 'portrait';
  }
}
