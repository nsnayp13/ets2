import { Directive, ElementRef, Input, OnChanges } from '@angular/core';

@Directive({
	selector: '[etsCurrencyFormat]',
	standalone: true,
})
export class CurrencyFormatDirective implements OnChanges {
	@Input('etsCurrencyFormat') currencyFormatInput!: {
		value: number | string;
		currency: 'RUB' | 'USD' | 'EUR';
	};

	private currencySymbols: Record<string, string> = {
		RUB: '₽',
		USD: '$',
		EUR: '€',
	};

	constructor(private el: ElementRef<HTMLElement>) {}

	ngOnChanges(): void {
		if (this.currencyFormatInput) {
			const { value, currency } = this.currencyFormatInput;
			const num = typeof value === 'number' ? value : Number(value);
			if (isNaN(num)) {
				this.el.nativeElement.textContent = '';
				return;
			}
			const formatted = num.toLocaleString('ru-RU').replace(/\u00A0/g, ' ');
			const currencySymbol = this.currencySymbols[currency] || currency;
			this.el.nativeElement.textContent = `${formatted} ${currencySymbol}`;
		}
	}
}
