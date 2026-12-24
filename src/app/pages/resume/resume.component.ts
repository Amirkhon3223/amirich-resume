import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ResumeTableComponent } from '../../components/resume-table/resume-table.component';
import { StageLayoutComponent } from '../../components/stage-layout/stage-layout.component';
import type { SceneImageInterface } from '../../core/interfaces/scene/scene.interfaces';
import type { SceneCueType } from '../../core/interfaces/scene/scene.type';
import { PageMetaService } from '../../core/services/page-meta.service';

@Component({
  selector: 'app-resume',
  standalone: true,
  imports: [ResumeTableComponent, StageLayoutComponent],
  templateUrl: './resume.component.html',
  styleUrl: './resume.component.css',
  host: { '(document:keydown.escape)': 'toggleLight()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumeComponent {
  protected readonly cue = signal<SceneCueType>('portrait');
  protected readonly isLit = signal(false);
  protected readonly portrait: SceneImageInterface = {
    act: 'portrait',
    source: '/assets/images/portrait.webp',
    width: 543,
    height: 683,
    alt: 'Portrait of Amirich Isomadinov',
  };

  private readonly document = inject(DOCUMENT);

  constructor() {
    inject(PageMetaService).apply({
      title: 'Amirkhon (Amirich) Isomadinov | Software Engineer in New York',
      description:
        'Resume of Amirkhon Isomadinov (Amirich), software engineer in New York and owner of Amirich LLC. Angular, React and Go. Global Winner of the NASA Space Apps Challenge 2023.',
      path: '/',
    });
  }

  protected toggleLight(): void {
    this.isLit.update((isLit) => !isLit);
  }

  protected print(): void {
    this.document.defaultView?.print();
  }
}
