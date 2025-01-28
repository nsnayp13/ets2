import { Component, HostBinding, Input} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-card',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './card.component.html',
	styleUrl: './card.component.scss',
})
export class CardComponent {
  @HostBinding('style.padding')
  @Input()
  public padding = '32px';

  @HostBinding('style.border-radius')
  @Input()
  public radius = '16px';
}
