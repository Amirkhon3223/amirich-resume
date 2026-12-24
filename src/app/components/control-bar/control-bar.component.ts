import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SiteConfig } from '../../core/config/site.config';
import { Captions } from '../../core/data/captions.data';
import { RoomCameraService } from '../../core/services/room-camera.service';
import { ExternalLinkComponent } from '../../shared/external-link/external-link.component';
import { RoomPlanComponent } from '../room-plan/room-plan.component';

@Component({
  selector: 'app-control-bar',
  standalone: true,
  imports: [ExternalLinkComponent, RoomPlanComponent],
  templateUrl: './control-bar.component.html',
  styleUrl: './control-bar.component.css',
  host: { '(focusin)': 'camera.endTour()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ControlBarComponent {
  protected readonly camera = inject(RoomCameraService);
  protected readonly contacts = SiteConfig.contacts;
  protected readonly caption = computed(() => Captions[this.camera.activeIndex()]);
  protected readonly turns = [
    { label: 'Turn left', steps: -1, arrow: 'M19 12H5m6-6-6 6 6 6' },
    { label: 'Turn right', steps: 1, arrow: 'M5 12h14m-6-6 6 6-6 6' },
  ] as const;
}
