import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
	name: 'currencyFormat',
	standalone: true,
})
export class CurrencyFormatPipe implements PipeTransform {
	private currencySymbols: Record<string, string> = {
		RUB: '₽',
		USD: '$',
		EUR: '€',
	};

	transform(
		value: number | string | null | undefined,
		currency: 'RUB' | 'USD' | 'EUR' = 'RUB',
	): string {
		if (value === null || value === undefined || value === '') return '';
		const num = typeof value === 'number' ? value : Number(value);
		if (isNaN(num)) return '';
		// Форматируем число с пробелами по тысячам
		const formatted = num.toLocaleString('ru-RU').replace(/\u00A0/g, ' ');
		const currencySymbol = this.currencySymbols[currency] || currency;
		return `${formatted} ${currencySymbol}`;
	}
}
