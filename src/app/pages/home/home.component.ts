import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ControlBarComponent } from '../../components/control-bar/control-bar.component';
import { RoomComponent } from '../../components/room/room.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [ControlBarComponent, RoomComponent],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {}
