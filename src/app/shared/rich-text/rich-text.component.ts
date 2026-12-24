import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ResumePartInterface } from '../../core/interfaces/resume/resume.interfaces';
import { ExternalLinkComponent } from '../external-link/external-link.component';

@Component({
  selector: 'app-rich-text',
  standalone: true,
  imports: [ExternalLinkComponent, RouterLink],
  template: `
    @for (part of parts(); track $index) {@if (part.href; as href) {<app-external-link [href]="href">{{ part.text }}</app-external-link>} @else if (part.route) {<a class="underline decoration-1 underline-offset-4 hover:decoration-2" [routerLink]="part.route">{{ part.text }}</a>} @else {{{ part.text }}}}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RichTextComponent {
  public readonly parts = input.required<readonly ResumePartInterface[]>();
}
