import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ResumePartInterface } from '../../core/interfaces/resume/resume.interfaces';
import type { SceneCueType } from '../../core/interfaces/scene/scene.type';
import { ExternalLinkComponent } from '../external-link/external-link.component';

@Component({
  selector: 'app-rich-text',
  standalone: true,
  imports: [ExternalLinkComponent, RouterLink],
  template: `
    @for (part of parts(); track $index) {@if (part.href; as href) {<app-external-link [href]="href" (pointerenter)="announce($event, part)" (focusin)="announce($event, part)" (pointerleave)="cueChange.emit(undefined)">{{ part.text }}</app-external-link>} @else if (part.route) {<a class="underline decoration-1 underline-offset-4 hover:decoration-2" [routerLink]="part.route">{{ part.text }}</a>} @else if (part.cue) {<span class="cursor-default transition-colors duration-200 hover:text-signal" (pointerenter)="announce($event, part)" (click)="announce($event, part)" (pointerleave)="cueChange.emit(undefined)">{{ part.text }}</span>} @else {{{ part.text }}}}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RichTextComponent {
  public readonly parts = input.required<readonly ResumePartInterface[]>();
  public readonly cueChange = output<SceneCueType | undefined>();

  protected announce(event: Event, { cue }: ResumePartInterface): void {
    if (cue) {
      event.stopPropagation();
      this.cueChange.emit(cue);
    }
  }
}
