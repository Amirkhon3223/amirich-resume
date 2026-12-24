import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SkillGroups } from '../../../core/data/skills.data';

@Component({
  selector: 'app-about-wall',
  standalone: true,
  templateUrl: './about-wall.component.html',
  styleUrl: './about-wall.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutWallComponent {
  protected readonly skillGroups = SkillGroups;
}
