import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RoomConfig } from '../../core/config/room.config';
import { Captions } from '../../core/data/captions.data';
import { RoomCameraService } from '../../core/services/room-camera.service';

const PLAN_RADIUS = 40;

const cornerPoint = (index: number): string => {
  const radians = ((index - 0.5) * RoomConfig.wallAngle * Math.PI) / 180;
  return `${(Math.sin(radians) * PLAN_RADIUS).toFixed(2)} ${(-Math.cos(radians) * PLAN_RADIUS).toFixed(2)}`;
};

@Component({
  selector: 'app-room-plan',
  standalone: true,
  templateUrl: './room-plan.component.html',
  host: { 'aria-hidden': 'true', class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomPlanComponent {
  protected readonly camera = inject(RoomCameraService);
  protected readonly sides = Captions.map(({ title }, index) => ({
    title,
    path: `M${cornerPoint(index)}L${cornerPoint(index + 1)}`,
  }));
}
