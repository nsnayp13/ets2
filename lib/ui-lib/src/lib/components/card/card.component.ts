import { Component, ElementRef, HostBinding, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-card',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './card.component.html',
	styleUrl: './card.component.scss',
})
export class CardComponent {
  constructor(public el: ElementRef) { }

	@HostBinding('style.padding')
	@Input()
	public padding = '16px';

	@HostBinding('style.border-radius')
	@Input()
	public radius = '4px';
}
