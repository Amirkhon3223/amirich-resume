import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { FeaturedProjectInterface } from '../../../core/interfaces/project/project.interfaces';
import type { ProjectLayoutType } from '../../../core/interfaces/project/project.type';
import { IconComponent } from '../icon/icon.component';

const DESKTOP_IMAGE_SIZES: Readonly<Record<ProjectLayoutType, string>> = {
  wide: '(min-width: 1024px) 1100px, 92vw',
  desktop: '(min-width: 1024px) 640px, 92vw',
  phone: '92vw',
};

@Component({
  selector: 'app-project-card',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './project-card.component.html',
  styleUrl: './project-card.component.css',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectCardComponent {
  public readonly project = input.required<FeaturedProjectInterface>();

  protected readonly desktopSrcset = computed(() => {
    const image = this.project().desktopImage;
    return `${image}-640.webp 640w, ${image}-1280.webp 1280w`;
  });
  protected readonly desktopSizes = computed(() => DESKTOP_IMAGE_SIZES[this.project().layout]);
}
