import { FormFieldConfig, TypedFormConfig, FormConfigBuilder } from './form-builder.interface';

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
 * Утилитарная функция для создания constraint поля (select) с динамическими опциями
 */
export function createConstraintFieldWithOptions(
	label: string,
	options: { value: string | number; label: string }[],
	config: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'constraint',
		label,
		options,
		displayKey: 'label',
		valueKey: 'value',
		...config,
	});
}

/**
 * Утилитарная функция для создания constraint поля (select) с пустыми опциями
 * (для случаев, когда опции загружаются динамически)
 */
export function createConstraintField(
	label: string,
	options: { value: string | number; label: string }[],
	config: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'constraint',
		label,
		options,
		displayKey: 'label',
		valueKey: 'value',
		...config,
	});
}

/**
 * Утилитарная функция для создания строкового поля
 */
export function createStringField(
	label: string,
	config: Partial<FormFieldConfig> = {},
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
	config: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'number',
		label,
		...config,
	});
}

/**
 * Функция для обновления опций в constraint поле
 */
export function updateConstraintFieldOptions(
	fieldConfig: FormFieldConfig,
	newOptions: { value: string | number; label: string }[],
): FormFieldConfig {
	return {
		...fieldConfig,
		options: newOptions,
	};
}
