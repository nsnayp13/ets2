import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';

@Component({
	selector: 'lib-text',
	templateUrl: './text.component.html',
	styleUrls: ['./text.component.scss'],
	imports: [NgClass],
	standalone: true,
})
export class TextComponent {
  @Input() size: '1' | '2' | '3' | '4' = '1';
  @Input() weight: 'semi-bold' | 'medium' | 'regular' = 'regular';
  @Input() color: 'white' | 'gray' | 'black' = 'black';
}
