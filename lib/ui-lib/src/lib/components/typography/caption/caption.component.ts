import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';

@Component({
	selector: 'lib-caption',
	templateUrl: './caption.component.html',
	styleUrls: ['./caption.component.scss'],
	standalone: true,
	imports: [NgClass],
})
export class CaptionComponent {
	@Input() textSize: string = 'text-base';
	@Input() fontWeight: 'font-normal' | 'font-semibold' | 'font-bold' = 'font-normal';
  @Input() align: 'text-left' | 'text-center' | 'text-right' = 'text-left';
  @Input() textColor: string = 'text-black';
}
