import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SiteConfig } from '../../core/config/site.config';

@Component({
  selector: 'app-footer',
  standalone: true,
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  protected readonly site = SiteConfig;
  protected readonly currentYear = new Date().getFullYear();
}
