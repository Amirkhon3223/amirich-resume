import { ChangeDetectionStrategy, Component, ElementRef, computed, model, viewChildren } from '@angular/core';
import { ResumeEntries } from '../../core/data/resume.data';
import type { SceneCueType } from '../../core/interfaces/scene/scene.type';
import { followReadingLine } from '../../core/utils/reading-line.util';
import { ListRowComponent } from '../../shared/list-row/list-row.component';
import { RichTextComponent } from '../../shared/rich-text/rich-text.component';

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
  protected readonly activeEntry = computed(() =>
    this.entries.find(({ cue, headline, details = [] }) =>
      [cue, ...[...headline, ...details].map((part) => part.cue)].includes(this.cue()),
    ),
  );

  private readonly rows = viewChildren(ListRowComponent, { read: ElementRef<HTMLElement> });

  constructor() {
    followReadingLine(this.rows, (index) => this.cue.set(this.entries[index]?.cue ?? 'portrait'));
  }
}
