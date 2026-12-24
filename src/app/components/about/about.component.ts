import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Facts } from '../../core/data/expertise.data';
import { SectionComponent } from '../../shared/components/section/section.component';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [SectionComponent],
  templateUrl: './about.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutComponent {
  protected readonly facts = Facts;
}
