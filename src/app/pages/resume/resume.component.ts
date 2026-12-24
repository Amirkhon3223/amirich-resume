import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ResumeTableComponent } from '../../components/resume-table/resume-table.component';
import { StageLayoutComponent } from '../../components/stage-layout/stage-layout.component';
import { SiteConfig } from '../../core/config/site.config';
import { ResumeGraph } from '../../core/data/structured-data';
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
  protected readonly role = SiteConfig.role;
  protected readonly cue = signal<SceneCueType>('portrait');
  protected readonly isLit = signal(false);
  protected readonly portrait: SceneImageInterface = {
    act: 'portrait',
    source: '/assets/images/portrait.webp',
    width: 543,
    height: 683,
    alt: 'Amirkhon (Amirich) Isomadinov, software engineer in New York',
  };

  private readonly document = inject(DOCUMENT);

  constructor() {
    inject(PageMetaService).apply({
      title: 'Amirkhon Isomadinov | NYC Software Engineer, Open to Offers',
      description:
        'Amirkhon (Amirich) Isomadinov, software engineer in New York. Open to offers: remote, full-time or contract. Go, Angular, React. NASA Space Apps 2023 Global Winner.',
      path: '/',
      image: { path: '/assets/images/og-resume.jpg', alt: 'Amirich Isomadinov, software engineer in New York, open to offers' },
      graph: ResumeGraph,
    });
  }

  protected toggleLight(): void {
    this.isLit.update((isLit) => !isLit);
  }

  protected print(): void {
    this.document.defaultView?.print();
  }
}
