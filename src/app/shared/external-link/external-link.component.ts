import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-external-link',
  standalone: true,
  template: `
    <a
      [href]="href()"
      target="_blank"
      rel="noopener"
      draggable="false"
      class="underline decoration-1 underline-offset-4 hover:decoration-2"
    ><ng-content /></a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExternalLinkComponent {
  public readonly href = input.required<string>();
}
