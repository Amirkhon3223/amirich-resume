import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { WorkInterface } from '../../../core/interfaces/project/project.interfaces';
import { RoomCameraService } from '../../../core/services/room-camera.service';

@Component({
  selector: 'app-work-wall',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './work-wall.component.html',
  styleUrl: './work-wall.component.css',
  host: {
    '[class.is-active]': 'offset() === 0',
    '[style.--tone]': 'work().tone',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkWallComponent {
  private readonly camera = inject(RoomCameraService);

  public readonly index = input.required<number>();
  public readonly work = input.required<WorkInterface>();

  protected readonly offset = computed(() => this.camera.offsetTo(this.index()));
  protected readonly isLoaded = computed(() => this.camera.isInView(this.index()));
}
