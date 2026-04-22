import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImgComponent } from '../img/img.component';

@Component({
	selector: 'lib-hr',
	standalone: true,
	imports: [CommonModule, ImgComponent],
	templateUrl: './hr.component.html',
	styleUrl: './hr.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HrComponent {
	/** `brand` — декоративная линия сайта; `neutral` — серая линия для форм (симметричные отступы). */
	@Input() variant: 'brand' | 'neutral' = 'brand';
	@Input() img?: string;
	@Input() width?: string | number; // 'full' | '1/2' | '1/3' | число процентов или Tailwind класс

	getWidthClass(): string {
		if (!this.width) {
			return 'w-1/3 md:w-1/3'; // дефолтное значение
		}
		if (typeof this.width === 'string') {
			// Поддержка Tailwind классов (full, 1/2, 1/3 и т.д.)
			if (this.width.includes('/') || this.width === 'full') {
				return `w-${this.width} md:w-${this.width}`;
			}
			// Если строка не Tailwind класс - возвращаем как есть (может быть кастомный класс)
			return this.width;
		}
		// Если число - вернём пустую строку, чтобы использовать ngStyle
		return '';
	}

	getWidthStyle(): { width?: string } {
		if (!this.width) {
			return {};
		}
		if (typeof this.width === 'number') {
			return { width: `${this.width}%` };
		}
		// Если строка и не Tailwind класс - может быть процент
		if (typeof this.width === 'string' && this.width.endsWith('%')) {
			return { width: this.width };
		}
		return {};
	}
}
