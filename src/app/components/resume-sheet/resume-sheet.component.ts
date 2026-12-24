import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteConfig } from '../../core/config/site.config';
import { ResumeTopics } from '../../core/data/resume.data';
import type { ResumeDepthType } from '../../core/interfaces/resume/resume.type';
import { flowWords } from '../../core/utils/word-flow.util';

const FULL_DEPTH: ResumeDepthType = 2;
const FLOWING_CLASS = 'is-flowing';

@Component({
  selector: 'app-resume-sheet',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './resume-sheet.component.html',
  styleUrl: './resume-sheet.component.css',
  host: { '[attr.data-depth]': 'deepest()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumeSheetComponent {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly depths = signal<readonly ResumeDepthType[]>(ResumeTopics.map(() => 0));

  public readonly commonDepth = computed(() => {
    const [first, ...rest] = this.depths();
    return rest.every((depth) => depth === first) ? first : null;
  });

  protected readonly fullName = SiteConfig.fullName;
  protected readonly deepest = computed(() => Math.max(...this.depths()));
  protected readonly topics = computed(() =>
    ResumeTopics.map(({ name, phrases }, index) => {
      const depth = this.depths()[index];

      return {
        name,
        phrases: phrases.map((phrase) => ({
          ...phrase,
          words: phrase.text.split(' '),
          isHidden: phrase.from > depth,
        })),
        isEmpty: phrases.every(({ from }) => from > depth),
        canGrow: phrases.some(({ from }) => from > depth),
      };
    }),
  );

  public showAll(depth: ResumeDepthType): void {
    this.flowTo(ResumeTopics.map(() => depth));
  }

  protected grow(topicIndex: number): void {
    this.flowTo(this.depths().map((depth, index) => (index === topicIndex ? FULL_DEPTH : depth)));
  }

  private flowTo(depths: readonly ResumeDepthType[]): void {
    void flowWords(this.element, FLOWING_CLASS, () => {
      this.depths.set(depths);
      this.changeDetector.detectChanges();
    });
  }
}
