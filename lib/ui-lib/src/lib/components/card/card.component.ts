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
	constructor(public el: ElementRef) {}

	/**
	 * Размер карточки с предустановленными значениями padding.
	 * xs: 4px, sm: 8px, md: 12px, lg: 16px, xl: 24px
	 */
	@Input()
	public size: 'xs' | 'sm' | 'md' | 'lg' | 'xl' = 'md';

	/**
	 * Прямое задание padding (игнорируется если задан size).
	 * @deprecated Используйте size вместо прямого задания padding.
	 */
	@HostBinding('style.padding')
	@Input()
	public padding = '12px';

	@HostBinding('style.border-radius')
	@Input()
	public radius = '4px';

	@HostBinding('class')
	@Input()
	color = 'bg-slate-500'; // Значение по умолчанию

	/**
	 * Вычисляемое значение padding на основе size.
	 */
	private readonly sizePaddingMap = {
		xs: '4px',
		sm: '8px',
		md: '12px',
		lg: '16px',
		xl: '24px',
	} as const;

	@HostBinding('style.padding')
	get computedPadding(): string {
		return this.sizePaddingMap[this.size];
	}
}
