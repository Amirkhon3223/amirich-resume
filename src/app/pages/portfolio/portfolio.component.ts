import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ControlBarComponent } from '../../components/control-bar/control-bar.component';
import { RoomComponent } from '../../components/room/room.component';
import { PageMetaService } from '../../core/services/page-meta.service';

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [ControlBarComponent, RoomComponent],
  templateUrl: './portfolio.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioComponent {
  constructor() {
    inject(PageMetaService).apply({
      title: 'Portfolio | Amirkhon (Amirich) Isomadinov',
      description:
        'Websites, booking flows and CRM systems built by Amirkhon Isomadinov: LexFlow, Central Park City Tours, NYIEB, Meridian Moving and more.',
      path: '/portfolio',
    });
  }
}
