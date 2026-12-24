import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ResumeDepths } from '../../core/config/resume.config';
import type { ResumeDepthType } from '../../core/interfaces/resume/resume.type';

@Component({
  selector: 'app-resume-bar',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './resume-bar.component.html',
  styleUrl: './resume-bar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumeBarComponent {
  public readonly depth = input.required<ResumeDepthType | null>();
  public readonly depthChange = output<ResumeDepthType>();

  protected readonly depths = ResumeDepths;

  protected print(): void {
    window.print();
  }
}
