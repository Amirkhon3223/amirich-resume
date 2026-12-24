import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  model,
  viewChildren,
} from '@angular/core';
import { ResumeEntries } from '../../core/data/resume.data';
import type { ResumeEntryInterface } from '../../core/interfaces/resume/resume.interfaces';
import type { SceneCueType } from '../../core/interfaces/scene/scene.type';
import { followReadingLine } from '../../core/utils/reading-line.util';
import { ListRowComponent } from '../../shared/list-row/list-row.component';
import { RichTextComponent } from '../../shared/rich-text/rich-text.component';

const CUE_SECONDS = 6;

const actOf = (cue: SceneCueType): string => cue.split(':')[0];

const cuesOf = ({ cue, headline, details = [] }: ResumeEntryInterface): readonly SceneCueType[] => [
  ...new Set([cue, ...[...headline, ...details].flatMap((part) => (part.href && part.cue) || [])]),
];

@Component({
  selector: 'app-resume-table',
  standalone: true,
  imports: [ListRowComponent, RichTextComponent],
  templateUrl: './resume-table.component.html',
  styleUrl: './resume-table.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumeTableComponent {
  public readonly cue = model.required<SceneCueType>();

  protected readonly entries = ResumeEntries;
  protected readonly activeEntry = computed(() => this.entries.find((entry) => cuesOf(entry).map(actOf).includes(actOf(this.cue()))));

  private readonly rows = viewChildren(ListRowComponent, { read: ElementRef<HTMLElement> });

  constructor() {
    const destroyRef = inject(DestroyRef);

    followReadingLine(this.rows, (index) => this.activate(this.entries[index]));
    afterNextRender(() => {
      if (matchMedia('(hover: none) and (prefers-reduced-motion: no-preference)').matches) {
        const timer = setInterval(() => this.showNextCue(), CUE_SECONDS * 1000);
        destroyRef.onDestroy(() => clearInterval(timer));
      }
    });
  }

  private activate(entry: ResumeEntryInterface | undefined): void {
    if (entry !== this.activeEntry()) {
      this.cue.set(entry?.cue ?? 'portrait');
    }
  }

  private showNextCue(): void {
    const entry = this.activeEntry();

    if (entry) {
      const cues = cuesOf(entry);
      this.cue.set(cues[(cues.indexOf(this.cue()) + 1) % cues.length]);
    }
  }
}
