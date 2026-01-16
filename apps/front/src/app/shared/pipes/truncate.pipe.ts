import { Pipe, PipeTransform } from '@angular/core';

/**
 * Pipe для обрезки текста с добавлением многоточия
 * Использование: {{ text | truncate:50 }}
 */
@Pipe({
	name: 'truncate',
	standalone: true,
})
export class TruncatePipe implements PipeTransform {
	transform(value: string | null | undefined, limit = 50): string {
		if (!value) return '';
		if (value.length <= limit) return value;
		return value.slice(0, limit) + '...';
	}
}
