import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RoomConfig } from '../../../core/config/room.config';
import { Captions } from '../../../core/data/captions.data';
import { RoomCameraService } from '../../../core/services/room-camera.service';

@Component({
  selector: 'app-wall',
  standalone: true,
  template: `<ng-content />`,
  styleUrl: './wall.component.css',
  host: {
    role: 'group',
    '[attr.aria-label]': 'label()',
    '[attr.inert]': 'offset() === 0 ? null : ""',
    '[style.visibility]': 'isVisible() ? null : "hidden"',
    '[style.--wall-angle]': 'angle()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WallComponent {
  private readonly camera = inject(RoomCameraService);

  public readonly index = input.required<number>();

  protected readonly label = computed(() => Captions[this.index()].title);
  protected readonly angle = computed(() => `${-this.index() * RoomConfig.wallAngle}deg`);
  protected readonly offset = computed(() => this.camera.offsetTo(this.index()));
  protected readonly isVisible = computed(() => this.camera.isInView(this.index()));
}
