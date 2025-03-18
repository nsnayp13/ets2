import { Component, Input } from '@angular/core';

@Component({
	selector: 'lib-text',
	templateUrl: './text.component.html',
	styleUrls: ['./text.component.scss'],
	standalone: true,
})
export class TextComponent {
	@Input() public size: '1' | '2' | '3' | '4' = '1';
	@Input() public weight: 'semi-bold' | 'medium' | 'regular' = 'medium';
	@Input() public color: 'white' | 'black' | 'gray' = 'black';
}
