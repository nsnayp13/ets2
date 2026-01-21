import { ValidatorFn, AsyncValidatorFn } from '@angular/forms';
import type { FieldController } from './field-controller';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export type FormDataType =
	| 'string'
	| 'number'
	| 'constraint'
	| 'constraint-array'
	| 'boolean'
	| 'date'
	| 'email'
	| 'url'
	| 'array'
	| 'string-array'
	| 'photo-upload';

// Интерфейс для массивов
export interface ArrayFieldConfig<T = Any> {
	type: 'array';
	label: string;
	itemFormConfig: TypedFormConfig<T>; // Конфигурация для FormBase элемента
	allowAdd?: boolean;
	allowRemove?: boolean;
	minItems?: number;
	maxItems?: number;
	// Callback-функция для отображения элементов массива в view режиме
	displayItemCallback?: (item: T) => string;
}

// Интерфейс для массивов строк
export interface StringArrayFieldConfig {
	type: 'string-array';
	label: string;
	allowAdd?: boolean;
	allowRemove?: boolean;
	minItems?: number;
	maxItems?: number;
	placeholder?: string;
	// Настройки для элементов массива
	itemPlaceholder?: string;
	itemMinLength?: number;
	itemMaxLength?: number;
	itemPattern?: string;
}

// Удалены неиспользуемые интерфейсы GraphQLQueryConfig и ServiceMethodConfig
// Заменены на упрощенные Hasura хелперы

// Интерфейс для callback-функций
export interface CallbackDataConfig {
	type: 'callback';
	// Callback функция для поиска
	searchCallback: (searchTerm: string) => Promise<{ value: string | number; label: string }[]>;
	// Callback функция для получения по ID
	getByIdCallback: (id: string | number) => Promise<{ value: string | number; label: string }[]>;
	// Минимальное количество символов для поиска
	minSearchLength?: number;
	// Настройки загрузки
	loadingText?: string;
	emptyText?: string;
}

// Интерфейс для динамической загрузки данных
export interface DynamicDataConfig {
	// Тип загрузки данных (оставляем для совместимости, но используем только callback)
	type: 'static' | 'callback';
	// Для статических данных
	options?: { value: string | number; label: string }[];
	// Для callback-функций (основной способ)
	callbackConfig?: CallbackDataConfig;
	// Режим работы: false - предзагрузка, true - поиск на беке
	search?: boolean;
	// Минимальное количество символов для поиска
	minSearchLength?: number;
	// Настройки загрузки
	loadingText?: string;
	emptyText?: string;
	// Кэширование
	cache?: boolean;
	cacheKey?: string;
}

export interface FormFieldConfig {
	datatype: FormDataType;
	label?: string;
	placeholder?: string;
	required?: boolean;
	disabled?: boolean;
	readonly?: boolean;
	hidden?: boolean; // Скрыть поле визуально (но значение остается в форме)
	defaultValue?: unknown; // Значение по умолчанию для поля
	min?: number;
	max?: number;
	minLength?: number;
	maxLength?: number;
	pattern?: string;
	step?: number | string; // Шаг для числовых полей (например, 0.01, 0.001, 'any')
	// Поддержка масок PrimeNG (для строковых полей)
	mask?: string; // Маска для поля (например, '9999.999')
	slotChar?: string; // Символ-заполнитель (по умолчанию '_')
	unmask?: boolean; // Возвращать значение без маски (по умолчанию false)
	// Поддержка InputNumber PrimeNG (для числовых полей)
	useInputNumber?: boolean; // Использовать p-inputNumber вместо обычного input
	minFractionDigits?: number; // Минимальное количество десятичных знаков (для InputNumber)
	maxFractionDigits?: number; // Максимальное количество десятичных знаков (для InputNumber)
	useGrouping?: boolean; // Использовать разделители тысяч (по умолчанию false)
	// Поддержка textarea для строковых полей
	textarea?: boolean; // Использовать textarea вместо input (по умолчанию false)
	textareaRows?: number; // Количество строк для textarea (по умолчанию 3)
	textareaAutoResize?: boolean; // Автоматическое изменение размера textarea (по умолчанию false)
	// Кастомные валидаторы Angular
	validators?: ValidatorFn[]; // Синхронные валидаторы
	asyncValidators?: AsyncValidatorFn[]; // Асинхронные валидаторы
	// Для constraint (select) полей
	displayKey?: string; // ключ для отображения
	valueKey?: string; // ключ для значения
	options?: { value: string | number; label: string }[]; // массив опций
	// Динамическая загрузка данных
	dynamicData?: DynamicDataConfig;
	// Для вложенных объектов
	nested?: FormFieldConfig;
	// Для массивов - если datatype === 'array'
	arrayConfig?: ArrayFieldConfig;
	// Для массивов строк - если datatype === 'string-array'
	stringArrayConfig?: StringArrayFieldConfig;
	// Для загрузки фото - если datatype === 'photo-upload'
	photoUploadConfig?: {
		multiple?: boolean; // Множественный выбор файлов
		maxFiles?: number; // Максимальное количество файлов
		requiredAspectRatio?: 'square'; // Требуемое соотношение сторон
	};
	// Callback при изменении значения поля
	// Предоставляет FieldController для управления другими полями
	onValueChange?: (params: {
		value: Any; // Новое значение этого поля
		previousValue: Any; // Предыдущее значение
		fieldName: string; // Имя поля
		controller: FieldController<Any>; // API для управления другими полями
	}) => void;
}

export interface FormConfig {
	[fieldName: string]: FormFieldConfig;
}

// Типизированная версия конфига, привязанная к конкретному типу данных
export type TypedFormConfig<T> = {
	[K in keyof T]: FormFieldConfig;
};

// Утилитарный тип для создания конфига с автодополнением полей
export type FormConfigBuilder<T> = {
	[K in keyof T]-?: FormFieldConfig;
};

// Удален неиспользуемый интерфейс FormBuilderOptions
