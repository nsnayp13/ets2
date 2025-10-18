import { Injectable } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { FormFieldConfig, TypedFormConfig, CallbackDataConfig } from '../form-builder.interface';
import { ConstraintOption } from '../types/field.types';

@Injectable()
export class DynamicDataService {
	/**
	 * Загрузка данных для всех динамических полей
	 */
	async loadDynamicFieldsData<T = Record<string, unknown>>(
		formConfig: TypedFormConfig<T>,
		form: FormGroup,
		onFieldDataLoad: (fieldName: string, options: ConstraintOption[]) => void,
		onLoadingChange: (fieldName: string, isLoading: boolean) => void,
	): Promise<void> {
		const promises: Promise<void>[] = [];

		Object.keys(formConfig).forEach(fieldName => {
			const fieldConfig = formConfig[fieldName as keyof T];
			const control = form.get(fieldName);
			const currentValue = control?.value;

			if (!this.isCallbackConstraintField(fieldConfig)) return;

			// Случай 1: Предзагрузка всех данных (search: false)
			if (fieldConfig?.dynamicData?.search === false) {
				const promise = this.loadFieldData(
					fieldName,
					fieldConfig,
					'', // Пустой термин = загрузить все
					false,
					onFieldDataLoad,
					onLoadingChange,
				);
				promises.push(promise);
			}
			// Случай 2: Загрузка опций по существующему значению (для search полей)
			else if (this.hasValue(currentValue)) {
				const promise = this.loadFieldData(
					fieldName,
					fieldConfig,
					currentValue,
					true, // true = поиск по ID
					onFieldDataLoad,
					onLoadingChange,
				);
				promises.push(promise);
			}
		});

		// Ждем загрузки всех динамических данных
		if (promises.length > 0) {
			await Promise.all(promises);
		}
	}

	/**
	 * Универсальный метод для загрузки данных в поле
	 */
	async loadFieldData(
		fieldName: string,
		fieldConfig: FormFieldConfig,
		searchTermOrId: unknown,
		isIdSearch = false,
		onFieldDataLoad: (fieldName: string, options: ConstraintOption[]) => void,
		onLoadingChange: (fieldName: string, isLoading: boolean) => void,
	): Promise<void> {
		if (!fieldConfig?.dynamicData?.callbackConfig) return;

		// Устанавливаем состояние загрузки
		onLoadingChange(fieldName, true);

		try {
			// Выбираем нужный callback в зависимости от типа загрузки
			const options = isIdSearch
				? await fieldConfig.dynamicData.callbackConfig.getByIdCallback(
						searchTermOrId as string | number,
					)
				: await fieldConfig.dynamicData.callbackConfig.searchCallback(
						searchTermOrId as string,
					);

			// Обновляем опции
			onFieldDataLoad(fieldName, options);
		} catch {
			onFieldDataLoad(fieldName, []);
		} finally {
			// Сбрасываем состояние загрузки
			onLoadingChange(fieldName, false);
		}
	}

	/**
	 * Обработка callback поиска
	 */
	async handleCallbackSearch(
		fieldName: string,
		searchTerm: string,
		callbackConfig: CallbackDataConfig,
		onFieldDataLoad: (fieldName: string, options: ConstraintOption[]) => void,
		onLoadingChange: (fieldName: string, isLoading: boolean) => void,
	): Promise<void> {
		const minLength = callbackConfig.minSearchLength || 1;

		// Если searchTerm - это число (ID), то не проверяем minLength
		const isNumericSearch = !isNaN(Number(searchTerm)) && searchTerm.trim() !== '';

		if (!isNumericSearch && searchTerm.length < minLength) {
			onFieldDataLoad(fieldName, []);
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
			onFieldDataLoad(fieldName, options);
		} catch {
			onFieldDataLoad(fieldName, []);
		} finally {
			onLoadingChange(fieldName, false);
		}
	}

	/**
	 * Проверка, является ли поле callback constraint полем
	 */
	private isCallbackConstraintField(fieldConfig: FormFieldConfig | undefined): boolean {
		return (
			this.isConstraintFieldConfig(fieldConfig) &&
			fieldConfig?.dynamicData?.type === 'callback' &&
			!!fieldConfig?.dynamicData?.callbackConfig
		);
	}

	/**
	 * Проверка, является ли поле constraint полем
	 */
	private isConstraintFieldConfig(fieldConfig: FormFieldConfig | undefined): boolean {
		return (
			fieldConfig?.datatype === 'constraint' || fieldConfig?.datatype === 'constraint-array'
		);
	}

	/**
	 * Получение конфигурации динамических данных поля
	 */
	getFieldDynamicDataConfig(
		fieldConfig: FormFieldConfig | undefined,
	): CallbackDataConfig | undefined {
		if (!this.isCallbackConstraintField(fieldConfig)) return undefined;
		return fieldConfig?.dynamicData?.callbackConfig;
	}

	/**
	 * Проверка, поддерживает ли поле поиск
	 */
	isSearchField(fieldConfig: FormFieldConfig | undefined): boolean {
		return !!fieldConfig?.dynamicData?.search;
	}

	/**
	 * Проверка, поддерживает ли поле предзагрузку
	 */
	isPreloadField(fieldConfig: FormFieldConfig | undefined): boolean {
		return fieldConfig?.dynamicData?.search === false;
	}

	/**
	 * Получение минимальной длины поискового запроса
	 */
	getMinSearchLength(fieldConfig: FormFieldConfig | undefined): number {
		return fieldConfig?.dynamicData?.minSearchLength || 1;
	}

	/**
	 * Получение текста загрузки для поля
	 */
	getLoadingText(fieldConfig: FormFieldConfig | undefined): string {
		return fieldConfig?.dynamicData?.loadingText || 'Загрузка...';
	}

	/**
	 * Получение текста пустого состояния для поля
	 */
	getEmptyText(fieldConfig: FormFieldConfig | undefined): string {
		return fieldConfig?.dynamicData?.emptyText || 'Нет данных';
	}

	/**
	 * Проверка, имеет ли поле значение (для одиночных значений и массивов)
	 */
	private hasValue(value: unknown): boolean {
		if (value === null || value === undefined || value === '') return false;
		if (Array.isArray(value)) return value.length > 0;
		return true;
	}
}
