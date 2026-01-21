import { ValidatorFn, AsyncValidatorFn } from '@angular/forms';
import { FormFieldConfig, TypedFormConfig, FormConfigBuilder } from './form-builder.interface';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * Утилитарная функция для создания типизированного конфига формы
 * Обеспечивает типобезопасность и автодополнение
 */
export function createFormConfig<T>(config: FormConfigBuilder<T>): TypedFormConfig<T> {
	return config as TypedFormConfig<T>;
}

/**
 * Утилитарная функция для создания конфигурации поля с типизацией
 */
export function createFieldConfig(config: Partial<FormFieldConfig>): FormFieldConfig {
	return {
		datatype: 'string',
		...config,
	} as FormFieldConfig;
}

/**
 * Утилитарная функция для создания constraint поля (select)
 */
export function createConstraintField(
	label: string,
	options: { value: string | number; label: string }[] = [],
	config: Partial<FormFieldConfig> & {
		sortBy?: 'label' | 'value'; // Поле для сортировки опций (по умолчанию 'label')
	} = {},
): FormFieldConfig {
	// Объединяем опции из параметра и из config (если есть)
	const allOptions = config.options || options;

	// Определяем поле для сортировки (по умолчанию 'label')
	const sortBy = config.sortBy || 'label';

	// Всегда сортируем опции по выбранному полю
	const sortedOptions =
		allOptions.length > 0
			? [...allOptions].sort((a, b) => {
					if (sortBy === 'value') {
						// Сортировка по value (числовая или строковая)
						if (typeof a.value === 'number' && typeof b.value === 'number') {
							return a.value - b.value;
						}
						return String(a.value).localeCompare(String(b.value), 'ru');
					} else {
						// Сортировка по label (по умолчанию)
						return a.label.localeCompare(b.label, 'ru');
					}
				})
			: [];

	// Удаляем sortBy из config, чтобы не передавать его в FormFieldConfig
	const { sortBy: _, ...restConfig } = config;

	return createFieldConfig({
		datatype: 'constraint',
		label,
		displayKey: 'label',
		valueKey: 'value',
		...restConfig,
		// Перезаписываем options отсортированными, чтобы они не были перезаписаны из config
		options: sortedOptions,
	});
}

/**
 * Утилитарная функция для создания constraint-array поля (multiselect)
 */
export function createConstraintArrayField(
	label: string,
	options: { value: string | number; label: string }[] = [],
	config: Partial<FormFieldConfig> & {
		sortBy?: 'label' | 'value'; // Поле для сортировки опций (по умолчанию 'label')
	} = {},
): FormFieldConfig {
	// Объединяем опции из параметра и из config (если есть)
	const allOptions = config.options || options;

	// Определяем поле для сортировки (по умолчанию 'label')
	const sortBy = config.sortBy || 'label';

	// Всегда сортируем опции по выбранному полю
	const sortedOptions =
		allOptions.length > 0
			? [...allOptions].sort((a, b) => {
					if (sortBy === 'value') {
						// Сортировка по value (числовая или строковая)
						if (typeof a.value === 'number' && typeof b.value === 'number') {
							return a.value - b.value;
						}
						return String(a.value).localeCompare(String(b.value), 'ru');
					} else {
						// Сортировка по label (по умолчанию)
						return a.label.localeCompare(b.label, 'ru');
					}
				})
			: [];

	// Удаляем sortBy из config, чтобы не передавать его в FormFieldConfig
	const { sortBy: _, ...restConfig } = config;

	return createFieldConfig({
		datatype: 'constraint-array',
		label,
		displayKey: 'label',
		valueKey: 'value',
		...restConfig,
		// Перезаписываем options отсортированными, чтобы они не были перезаписаны из config
		options: sortedOptions,
	});
}

// Удален неиспользуемый createGqlConstraintField - заменен на createHasuraConstraintField

// Удален неиспользуемый createServiceConstraintField

/**
 * Утилитарная функция для создания строкового поля
 */
export function createStringField(
	label: string,
	config: Partial<FormFieldConfig> & {
		validators?: ValidatorFn[];
		asyncValidators?: AsyncValidatorFn[];
	} = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'string',
		label,
		...config,
	});
}

/**
 * Утилитарная функция для создания числового поля
 */
export function createNumberField(
	label: string,
	config: Partial<FormFieldConfig> & {
		validators?: ValidatorFn[];
		asyncValidators?: AsyncValidatorFn[];
	} = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'number',
		label,
		...config,
	});
}

// Удален неиспользуемый updateConstraintFieldOptions

// Удалены неиспользуемые утилитарные функции:
// - isDynamicField, isSearchField, getLoadingText, getEmptyText, getMinSearchLength
// Логика встроена в FormBaseComponent

/**
 * Функция для создания поля с callback-функциями (поиск и получение по ID)
 */
export function createCallbackConstraintField(
	label: string,
	searchCallback: (searchTerm: string) => Promise<{ value: string | number; label: string }[]>,
	getByIdCallback: (id: string | number) => Promise<{ value: string | number; label: string }[]>,
	options: {
		placeholder?: string;
		required?: boolean;
		minSearchLength?: number;
		loadingText?: string;
		emptyText?: string;
	} = {},
): FormFieldConfig {
	return {
		datatype: 'constraint',
		label,
		placeholder: options.placeholder || 'Введите для поиска...',
		required: options.required || false,
		dynamicData: {
			type: 'callback',
			search: true,
			callbackConfig: {
				type: 'callback',
				searchCallback,
				getByIdCallback,
				minSearchLength: options.minSearchLength || 1,
				loadingText: options.loadingText || 'Загрузка...',
				emptyText: options.emptyText || 'Нет данных',
			},
		},
	};
}

/**
 * Утилитарная функция для создания булевого поля
 */
export function createBooleanField(
	label: string,
	config: Partial<FormFieldConfig> & {
		validators?: ValidatorFn[];
		asyncValidators?: AsyncValidatorFn[];
	} = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'boolean',
		label,
		...config,
	});
}

/**
 * Утилитарная функция для создания поля массива
 */
export function createArrayField<T = Any>(
	label: string,
	itemConfig: TypedFormConfig<T>,
	config: Partial<FormFieldConfig> & {
		displayItemCallback?: (item: T) => string;
		validators?: ValidatorFn[];
		asyncValidators?: AsyncValidatorFn[];
	} = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'array',
		label,
		arrayConfig: {
			type: 'array',
			label,
			itemFormConfig: itemConfig,
			displayItemCallback: config.displayItemCallback,
			...config,
		},
		...config,
	});
}

/**
 * Утилитарная функция для создания поля загрузки фото
 */
export function createPhotoUploadField(
	label: string,
	config: Partial<FormFieldConfig> & {
		multiple?: boolean; // Множественный выбор файлов
		maxFiles?: number; // Максимальное количество файлов
		requiredAspectRatio?: 'square'; // Требуемое соотношение сторон
		validators?: ValidatorFn[];
		asyncValidators?: AsyncValidatorFn[];
	} = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'photo-upload',
		label,
		photoUploadConfig: {
			multiple: config.multiple || false,
			maxFiles: config.maxFiles,
			requiredAspectRatio: config.requiredAspectRatio,
		},
		...config,
	});
}

/**
 * Создает конфигурацию для поля массива строк
 * @param label - Название поля
 * @param config - Дополнительные настройки
 * @returns Конфигурация поля массива строк
 */
export function createStringArrayField(
	label: string,
	config: Partial<FormFieldConfig> & {
		itemPlaceholder?: string;
		itemMinLength?: number;
		itemMaxLength?: number;
		itemPattern?: string;
		allowAdd?: boolean;
		allowRemove?: boolean;
		minItems?: number;
		maxItems?: number;
		validators?: ValidatorFn[];
		asyncValidators?: AsyncValidatorFn[];
	} = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'string-array',
		label,
		stringArrayConfig: {
			type: 'string-array',
			label,
			itemPlaceholder: config.itemPlaceholder || 'Введите значение',
			itemMinLength: config.itemMinLength,
			itemMaxLength: config.itemMaxLength,
			itemPattern: config.itemPattern,
			allowAdd: config.allowAdd !== false,
			allowRemove: config.allowRemove !== false,
			minItems: config.minItems,
			maxItems: config.maxItems, // undefined означает "без лимита"
		},
		...config,
	});
}
