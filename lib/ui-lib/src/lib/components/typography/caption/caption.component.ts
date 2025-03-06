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
	// @Input() public size: '1' | '2' = '1';
	// @Input() public weight: 'semi-bold' | 'medium' | 'regular' = 'medium';
	// @Input() public color: 'black' | 'gray' = 'black';

	// Входные параметры для размера текста, жирности и цвета
	@Input() textSize: string = 'text-base'; // По умолчанию "text-base"
	@Input() fontWeight: string = 'font-normal'; // По умолчанию "font-normal"
	@Input() textColor: string = 'text-black'; // По умолчанию "text-black"
}
