import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StageLayoutComponent } from '../../components/stage-layout/stage-layout.component';
import { Works } from '../../core/data/projects.data';
import { PortfolioGraph } from '../../core/data/structured-data';
import type { SceneImageInterface } from '../../core/interfaces/scene/scene.interfaces';
import type { SceneCueType } from '../../core/interfaces/scene/scene.type';
import { PageMetaService } from '../../core/services/page-meta.service';
import { followReadingLine } from '../../core/utils/reading-line.util';
import { ExternalLinkComponent } from '../../shared/external-link/external-link.component';
import { ListRowComponent } from '../../shared/list-row/list-row.component';

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [ExternalLinkComponent, ListRowComponent, RouterLink, StageLayoutComponent],
  templateUrl: './portfolio.component.html',
  styleUrl: './portfolio.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioComponent {
  protected readonly works = Works;
  protected readonly selected = signal(0);
  protected readonly cue = computed<SceneCueType>(() => `works:${this.selected()}`);
  protected readonly cover: SceneImageInterface = {
    act: 'works',
    source: `${Works[0].image}-desktop.webp`,
    width: 1280,
    height: 2400,
    alt: `${Works[0].title} website`,
  };

  private readonly rows = viewChildren(ListRowComponent, { read: ElementRef<HTMLElement> });

  constructor() {
    inject(PageMetaService).apply({
      title: 'Portfolio of Amirkhon Isomadinov | Engineer Open to Offers',
      description:
        `${Works.length} websites by Amirkhon (Amirich) Isomadinov, most of them built with React. New York software engineer, open to offers: remote, full-time or contract.`,
      path: '/portfolio',
      image: { path: '/assets/images/og-portfolio.jpg', alt: 'Websites built by Amirich Isomadinov' },
      graph: PortfolioGraph,
    });
    followReadingLine(this.rows, (index) => this.selected.set(Math.min(Math.max(index, 0), Works.length - 1)));
  }

  protected hostOf(href: string): string {
    return new URL(href).host;
  }
}
