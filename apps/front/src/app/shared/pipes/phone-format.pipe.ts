import { Pipe, PipeTransform } from '@angular/core';

/**
 * Pipe для форматирования номера телефона в формат +7 (111) 111-11-11
 *
 * @example
 * {{ phoneNumber | phoneFormat }}
 */
@Pipe({
	name: 'phoneFormat',
	standalone: true,
})
export class PhoneFormatPipe implements PipeTransform {
	transform(phone: string | null | undefined): string {
		if (!phone) {
			return '';
		}

		// Убираем все нецифровые символы
		const digits = phone.replace(/\D/g, '');

		// Если номер начинается с 8, заменяем на 7
		const normalized = digits.startsWith('8') ? '7' + digits.slice(1) : digits;

		// Если номер начинается с 7 и имеет 11 цифр, форматируем
		if (normalized.startsWith('7') && normalized.length === 11) {
			const code = normalized.slice(1, 4);
			const part1 = normalized.slice(4, 7);
			const part2 = normalized.slice(7, 9);
			const part3 = normalized.slice(9, 11);
			return `+7 (${code}) ${part1}-${part2}-${part3}`;
		}

		// Если номер имеет 10 цифр (без 7), добавляем 7
		if (normalized.length === 10) {
			const code = normalized.slice(0, 3);
			const part1 = normalized.slice(3, 6);
			const part2 = normalized.slice(6, 8);
			const part3 = normalized.slice(8, 10);
			return `+7 (${code}) ${part1}-${part2}-${part3}`;
		}

		// Если не удалось распознать формат, возвращаем как есть
		return phone;
	}
}
