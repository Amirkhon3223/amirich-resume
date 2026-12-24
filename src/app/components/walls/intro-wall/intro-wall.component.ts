import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SiteConfig } from '../../../core/config/site.config';
import { RoomCameraService } from '../../../core/services/room-camera.service';
import { ExternalLinkComponent } from '../../../shared/external-link/external-link.component';

@Component({
  selector: 'app-intro-wall',
  standalone: true,
  imports: [ExternalLinkComponent],
  templateUrl: './intro-wall.component.html',
  styleUrl: './intro-wall.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IntroWallComponent {
  private readonly camera = inject(RoomCameraService);

  protected readonly site = SiteConfig;

  protected showWork(): void {
    this.camera.turn(1);
  }
}
