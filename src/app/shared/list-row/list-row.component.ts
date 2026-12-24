import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-list-row',
  standalone: true,
  template: '<ng-content />',
  styleUrl: './list-row.component.css',
  host: { '[class.is-active]': 'isActive()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListRowComponent {
  public readonly isActive = input.required<boolean>();
}
