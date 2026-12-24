import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SiteConfig } from '../../core/config/site.config';
import { HeroWall } from '../../core/data/projects.data';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-hero-section',
  standalone: true,
  imports: [ButtonComponent, IconComponent],
  templateUrl: './hero-section.component.html',
  styleUrl: './hero-section.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroSectionComponent {
  protected readonly site = SiteConfig;
  protected readonly wallRows = HeroWall.map((images) => [...images, ...images]);
  protected readonly isPaused = signal(false);

  protected toggleMotion(): void {
    this.isPaused.update((isPaused) => !isPaused);
  }
}
