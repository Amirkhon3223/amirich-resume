import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SiteConfig } from '../../core/config/site.config';
import { ButtonComponent } from '../components/button/button.component';
import { IconComponent } from '../components/icon/icon.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [ButtonComponent, IconComponent],
  templateUrl: './navbar.component.html',
  host: {
    class: 'sticky top-0 z-20 block bg-white/95',
    '(keydown.escape)': 'closeMenu()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarComponent {
  protected readonly site = SiteConfig;
  protected readonly isMenuOpen = signal(false);

  protected toggleMenu(): void {
    this.isMenuOpen.update((isOpen) => !isOpen);
  }

  protected closeMenu(): void {
    this.isMenuOpen.set(false);
  }
}
