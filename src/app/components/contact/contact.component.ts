import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SiteConfig } from '../../core/config/site.config';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './contact.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactComponent {
  protected readonly socials = SiteConfig.socials;
}
