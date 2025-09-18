import {
	FormFieldConfig,
	TypedFormConfig,
	FormConfigBuilder,
	GraphQLQueryConfig,
	ServiceMethodConfig,
} from './form-builder.interface';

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
 * Утилитарная функция для создания constraint поля (select) с динамическими опциями
 */
export function createConstraintFieldWithOptions(
	label: string,
	options: { value: string | number; label: string }[],
	config: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	// Сортируем опции по алфавиту по label
	const sortedOptions = [...options].sort((a, b) => a.label.localeCompare(b.label, 'ru'));

	return createFieldConfig({
		datatype: 'constraint',
		label,
		options: sortedOptions,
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
	// Сортируем опции по алфавиту по label
	const sortedOptions = [...options].sort((a, b) => a.label.localeCompare(b.label, 'ru'));

	return createFieldConfig({
		datatype: 'constraint',
		label,
		options: sortedOptions,
		displayKey: 'label',
		valueKey: 'value',
		...config,
	});
}

/**
 * Утилитарная функция для создания constraint поля с GraphQL запросом
 * @param label - Название поля
 * @param gqlConfig - Конфигурация GraphQL запроса
 * @param search - Режим работы: false - предзагрузка всех данных, true - поиск на беке
 * @param config - Дополнительная конфигурация поля
 */
export function createGqlConstraintField<TData = Any, TVariables = Any>(
	label: string,
	gqlConfig: GraphQLQueryConfig<TData, TVariables>,
	search = false,
	config: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'constraint',
		label,
		options: [], // Будет заполнено динамически
		displayKey: 'label',
		valueKey: 'value',
		dynamicData: {
			type: 'gql',
			gqlConfig,
			search, // Передаем режим работы
			minSearchLength: search ? 1 : undefined, // Изменяем с 2 на 1
			loadingText: 'Загрузка...',
			emptyText: search ? 'Введите минимум 1 символ для поиска' : 'Нет данных',
			cache: !search, // Кэшируем только при предзагрузке
		},
		...config,
	});
}

/**
 * Утилитарная функция для создания constraint поля с сервисным методом
 */
export function createServiceConstraintField<TData = Any>(
	label: string,
	serviceConfig: ServiceMethodConfig<TData>,
	config: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	return createFieldConfig({
		datatype: 'constraint',
		label,
		options: [], // Будет заполнено динамически
		displayKey: 'label',
		valueKey: 'value',
		dynamicData: {
			type: 'service',
			serviceConfig,
			loadingText: 'Загрузка...',
			emptyText: 'Нет данных',
			cache: true,
		},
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
	// Сортируем новые опции по алфавиту по label
	const sortedOptions = [...newOptions].sort((a, b) => a.label.localeCompare(b.label, 'ru'));

	return {
		...fieldConfig,
		options: sortedOptions,
	};
}

/**
 * Функция для проверки, является ли поле динамическим
 */
export function isDynamicField(fieldConfig: FormFieldConfig | undefined): boolean {
	return !!(fieldConfig?.dynamicData && fieldConfig.dynamicData.type !== 'static');
}

/**
 * Функция для проверки, поддерживает ли поле поиск
 */
export function isSearchField(fieldConfig: FormFieldConfig | undefined): boolean {
	return !!(fieldConfig?.dynamicData && fieldConfig.dynamicData.search === true);
}

/**
 * Функция для получения текста загрузки для поля
 */
export function getLoadingText(fieldConfig: FormFieldConfig | undefined): string {
	return fieldConfig?.dynamicData?.loadingText || 'Загрузка...';
}

/**
 * Функция для получения текста пустого состояния для поля
 */
export function getEmptyText(fieldConfig: FormFieldConfig | undefined): string {
	return fieldConfig?.dynamicData?.emptyText || 'Нет данных';
}

/**
 * Функция для получения минимального количества символов для поиска
 */
export function getMinSearchLength(fieldConfig: FormFieldConfig | undefined): number {
	return fieldConfig?.dynamicData?.minSearchLength || 1; // Изменяем дефолтное значение с 2 на 1
}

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
	config: Partial<FormFieldConfig> = {},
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
	config: Partial<FormFieldConfig> & { displayItemCallback?: (item: T) => string } = {},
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
