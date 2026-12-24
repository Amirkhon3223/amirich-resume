import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-section',
  standalone: true,
  templateUrl: './section.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionComponent {
  public readonly anchor = input.required<string>();
  public readonly heading = input.required<string>();
  public readonly lead = input<string>();
}
