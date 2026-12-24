import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ButtonVariantType } from '../../../core/interfaces/shared/button/button.type';
import type { IconNameType } from '../../../core/interfaces/shared/icon/icon.type';
import { IconComponent } from '../icon/icon.component';

const VARIANT_CLASSES: Readonly<Record<ButtonVariantType, string>> = {
  primary: 'bg-accent text-white hover:bg-accent-deep',
  inverse: 'bg-white text-accent-deep hover:bg-accent-soft',
  outline: 'border border-white/50 text-white hover:bg-white/10',
};

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './button.component.html',
  host: { class: 'inline-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonComponent {
  public readonly href = input.required<string>();
  public readonly variant = input<ButtonVariantType>('primary');
  public readonly icon = input<IconNameType>();

  protected readonly variantClasses = computed(() => VARIANT_CLASSES[this.variant()]);
  protected readonly target = computed(() => (this.href().startsWith('#') ? null : '_blank'));
}
