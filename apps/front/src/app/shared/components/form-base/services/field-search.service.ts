import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { SearchEvent, FilterEvent } from '../types/field.types';
import { FormFieldConfig, CallbackDataConfig } from '../form-builder.interface';
import { ConstraintOption } from '../types/field.types';

@Injectable()
export class FieldSearchService {
	private searchTimeouts = new Map<string, number>();
	private inputTimeouts = new Map<string, number>();

	// Субъекты для событий поиска
	private searchRequestSubject = new Subject<SearchEvent>();
	private filterChangeSubject = new Subject<FilterEvent>();

	// Публичные Observable для подписки
	public readonly searchRequest$ = this.searchRequestSubject.asObservable();
	public readonly filterChange$ = this.filterChangeSubject.asObservable();

	/**
	 * Обработка изменения фильтра
	 */
	onFilterChange(
		fieldName: string,
		event: { filter?: string },
		fieldConfig?: FormFieldConfig,
	): void {
		const searchTerm = event.filter || '';
		this.filterChangeSubject.next({ fieldName, filter: searchTerm });
		this.onSearch(fieldName, searchTerm, fieldConfig);
	}

	/**
	 * Обработка поиска с debounce
	 */
	onSearch(fieldName: string, searchTerm: string, fieldConfig?: FormFieldConfig): void {
		if (!fieldConfig?.dynamicData?.search) {
			return;
		}

		const minLength = fieldConfig.dynamicData.minSearchLength || 1;

		// Очищаем предыдущий таймер
		if (this.searchTimeouts.has(fieldName)) {
			clearTimeout(this.searchTimeouts.get(fieldName));
		}

		// Если поисковый термин слишком короткий, эмитим пустой результат
		if (searchTerm.length < minLength) {
			this.searchRequestSubject.next({ fieldName, searchTerm: '' });
			return;
		}

		// Устанавливаем новый таймер с debounce
		const timeout = window.setTimeout(() => {
			this.searchRequestSubject.next({ fieldName, searchTerm });
		}, 300);

		this.searchTimeouts.set(fieldName, timeout);
	}

	/**
	 * Обработка callback поиска
	 */
	async handleCallbackSearch(
		fieldName: string,
		searchTerm: string,
		callbackConfig: CallbackDataConfig,
		onOptionsUpdate: (fieldName: string, options: ConstraintOption[]) => void,
		onLoadingChange: (fieldName: string, isLoading: boolean) => void,
	): Promise<void> {
		const minLength = callbackConfig.minSearchLength || 1;

		// Если searchTerm - это число (ID), то не проверяем minLength
		const isNumericSearch = !isNaN(Number(searchTerm)) && searchTerm.trim() !== '';

		if (!isNumericSearch && searchTerm.length < minLength) {
			onOptionsUpdate(fieldName, []);
			return;
		}

		// Устанавливаем состояние загрузки
		onLoadingChange(fieldName, true);

		try {
			// Выбираем callback в зависимости от типа поиска
			const options = isNumericSearch
				? await callbackConfig.getByIdCallback(searchTerm)
				: await callbackConfig.searchCallback(searchTerm);

			// Обновляем опции
			onOptionsUpdate(fieldName, options);
		} catch {
			onOptionsUpdate(fieldName, []);
		} finally {
			// Сбрасываем состояние загрузки
			onLoadingChange(fieldName, false);
		}
	}

	/**
	 * Debounce для обновления массивов строк
	 */
	updateStringArrayItemWithDebounce(
		fieldName: string,
		index: number,
		onUpdate: () => void,
	): void {
		const timeoutKey = `${fieldName}_${index}`;

		// Очищаем предыдущий таймер если есть
		if (this.inputTimeouts.has(timeoutKey)) {
			clearTimeout(this.inputTimeouts.get(timeoutKey));
		}

		// Устанавливаем новый таймер
		const timeout = window.setTimeout(() => {
			onUpdate();
			this.inputTimeouts.delete(timeoutKey);
		}, 300); // Debounce на 300ms

		this.inputTimeouts.set(timeoutKey, timeout);
	}

	/**
	 * Очистка всех таймеров
	 */
	clearAllTimeouts(): void {
		// Очищаем все таймеры поиска
		this.searchTimeouts.forEach(timeout => {
			if (timeout) {
				clearTimeout(timeout);
			}
		});
		this.searchTimeouts.clear();

		// Очищаем все таймеры ввода
		this.inputTimeouts.forEach(timeout => {
			if (timeout) {
				clearTimeout(timeout);
			}
		});
		this.inputTimeouts.clear();
	}

	/**
	 * Очистка конкретного таймера поиска
	 */
	clearSearchTimeout(fieldName: string): void {
		if (this.searchTimeouts.has(fieldName)) {
			clearTimeout(this.searchTimeouts.get(fieldName));
			this.searchTimeouts.delete(fieldName);
		}
	}

	/**
	 * Очистка конкретного таймера ввода
	 */
	clearInputTimeout(timeoutKey: string): void {
		if (this.inputTimeouts.has(timeoutKey)) {
			clearTimeout(this.inputTimeouts.get(timeoutKey));
			this.inputTimeouts.delete(timeoutKey);
		}
	}

	/**
	 * Деструктор - очистка ресурсов
	 */
	destroy(): void {
		this.clearAllTimeouts();
		this.searchRequestSubject.complete();
		this.filterChangeSubject.complete();
	}
}
