import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { IconNameType } from '../../../core/interfaces/shared/icon/icon.type';

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg class="h-full w-full" aria-hidden="true" focusable="false">
      <use [attr.href]="href()"></use>
    </svg>
  `,
  host: { class: 'block shrink-0' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  public readonly name = input.required<IconNameType>();

  protected readonly href = computed(() => `/assets/icons/sprite.svg#${this.name()}`);
}
