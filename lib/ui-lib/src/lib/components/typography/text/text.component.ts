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
  @Input() size: '1' | '2' | '3' | '4' = '3';
  @Input() weight: 'bold' | 'semi-bold' | 'medium' | 'regular' = 'regular';
  @Input() color: 'white' | 'gray' | 'black' = 'black';

  getSizeClass(size: string): string {
    switch (size) {
      case '1': return 'text-xs leading-4'; // 12px
      case '2': return 'text-sm leading-5'; // 14px
      case '3': return 'text-base leading-6'; // 16px
      case '4': return 'text-lg leading-7'; // 18px
      default: return 'text-sm leading-5';
    }
  }

  getWeightClass(weight: string): string {
    switch (weight) {
      case 'bold': return 'font-bold';
      case 'semi-bold': return 'font-semibold';
      case 'medium': return 'font-medium';
      case 'regular': return 'font-normal';
      default: return 'font-normal';
    }
  }

  getColorClass(color: string): string {
    switch (color) {
      case 'gray': return 'text-gray-500';
      case 'white': return 'text-white';
      case 'black': return 'text-black';
      default: return 'text-black';
    }
  }
}
