import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { SceneImageInterface } from '../../core/interfaces/scene/scene.interfaces';
import type { SceneCueType } from '../../core/interfaces/scene/scene.type';
import { LivingSceneComponent } from '../living-scene/living-scene.component';

@Component({
  selector: 'app-stage-layout',
  standalone: true,
  imports: [LivingSceneComponent],
  template: `
    <app-living-scene class="scene" [cue]="cue()" [isLit]="isLit()" [image]="image()" />
    <main class="sheet"><ng-content /></main>
  `,
  styleUrl: './stage-layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StageLayoutComponent {
  public readonly cue = input.required<SceneCueType>();
  public readonly image = input.required<SceneImageInterface>();
  public readonly isLit = input(false);
}
