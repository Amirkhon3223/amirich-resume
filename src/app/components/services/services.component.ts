import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Expertise } from '../../core/data/expertise.data';
import { SectionComponent } from '../../shared/components/section/section.component';

@Component({
  selector: 'app-services',
  standalone: true,
  imports: [SectionComponent],
  templateUrl: './services.component.html',
  host: { class: 'block bg-mist' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServicesComponent {
  protected readonly expertise = Expertise;
}
