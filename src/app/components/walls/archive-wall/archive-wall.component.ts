import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MoreProjects } from '../../../core/data/projects.data';
import { ExternalLinkComponent } from '../../../shared/external-link/external-link.component';

@Component({
  selector: 'app-archive-wall',
  standalone: true,
  imports: [ExternalLinkComponent],
  templateUrl: './archive-wall.component.html',
  styleUrl: './archive-wall.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArchiveWallComponent {
  protected readonly projects = MoreProjects;
}
