import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturedProjects, MoreProjects } from '../../core/data/projects.data';
import type { ProjectLayoutType } from '../../core/interfaces/project/project.type';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ProjectCardComponent } from '../../shared/components/project-card/project-card.component';
import { SectionComponent } from '../../shared/components/section/section.component';

const COLUMN_CLASSES: Readonly<Record<ProjectLayoutType, string>> = {
  wide: 'lg:col-span-12',
  desktop: 'lg:col-span-7',
  phone: 'lg:col-span-5',
};

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [IconComponent, ProjectCardComponent, SectionComponent],
  templateUrl: './projects.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsComponent {
  protected readonly featured = FeaturedProjects;
  protected readonly more = MoreProjects;
  protected readonly columnClasses = COLUMN_CLASSES;
}
