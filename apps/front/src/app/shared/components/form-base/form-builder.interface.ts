// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export type FormDataType =
	| 'string'
	| 'number'
	| 'constraint'
	| 'boolean'
	| 'date'
	| 'email'
	| 'url'
	| 'array';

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

// Интерфейс для GraphQL запросов
export interface GraphQLQueryConfig<TData = Any, TVariables = Any> {
	query: Any; // TypedDocumentNode
	variables?: TVariables;
	// Функция для маппинга данных из GraphQL ответа в формат опций
	dataMapper: (data: TData) => { value: string | number; label: string }[];
	// Ключ для доступа к данным в ответе
	dataKey?: string;
	// Поддержка поиска
	searchQuery?: Any; // TypedDocumentNode для поискового запроса
	searchVariables?: (searchTerm: string) => TVariables; // Функция для генерации переменных поиска
}

// Интерфейс для сервисных методов
export interface ServiceMethodConfig<TData = Any> {
	serviceName: string;
	methodName: string;
	params?: Any[];
	// Функция для маппинга данных из сервиса в формат опций
	dataMapper: (data: TData) => { value: string | number; label: string }[];
}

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
export interface DynamicDataConfig<TData = Any, TVariables = Any> {
	// Тип загрузки данных
	type: 'static' | 'gql' | 'service' | 'callback';
	// Для статических данных
	options?: { value: string | number; label: string }[];
	// Для GraphQL запросов
	gqlConfig?: GraphQLQueryConfig<TData, TVariables>;
	// Для сервисных методов
	serviceConfig?: ServiceMethodConfig<TData>;
	// Для callback-функций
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
	min?: number;
	max?: number;
	minLength?: number;
	maxLength?: number;
	pattern?: string;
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
