export type FormDataType =
	| 'string'
	| 'number'
	| 'constraint'
	| 'boolean'
	| 'date'
	| 'email'
	| 'url';

export interface FormFieldConfig {
	datatype: FormDataType;
	label?: string;
	placeholder?: string;
	required?: boolean;
	disabled?: boolean;
	readonly?: boolean;
	min?: number;
	max?: number;
	minLength?: number;
	maxLength?: number;
	pattern?: string;
	// Для constraint (select) полей
	displayKey?: string; // ключ для отображения
	valueKey?: string; // ключ для значения
	options?: { value: string | number; label: string }[]; // массив опций
	// Для вложенных объектов
	nested?: FormFieldConfig;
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

export interface FormBuilderOptions<T = unknown> {
	config: FormConfig;
	initialData?: T | null;
	validationMessages?: Record<string, string>;
}
