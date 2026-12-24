import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ResumeBarComponent } from '../../components/resume-bar/resume-bar.component';
import { ResumeSheetComponent } from '../../components/resume-sheet/resume-sheet.component';
import { PageMetaService } from '../../core/services/page-meta.service';

@Component({
  selector: 'app-resume',
  standalone: true,
  imports: [ResumeBarComponent, ResumeSheetComponent],
  templateUrl: './resume.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumeComponent {
  constructor() {
    inject(PageMetaService).apply({
      title: 'Amirkhon (Amirich) Isomadinov | Software Engineer in New York',
      description:
        'Resume of Amirkhon Isomadinov (Amirich), software engineer in New York and owner of Amirich LLC. Angular, React and Go. Global Winner of the NASA Space Apps Challenge 2023.',
      path: '/',
    });
  }
}
