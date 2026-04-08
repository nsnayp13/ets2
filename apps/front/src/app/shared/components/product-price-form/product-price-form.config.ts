import { TypedFormConfig } from '../form-base/form-builder.interface';
import { ProductPriceFormData } from './product-price-form.interface';
import {
	createFormConfig,
	createStringField,
	createNumberField,
	createConstraintField,
	createStringArrayField,
	createBooleanField,
	createCallbackConstraintField,
} from '../form-base/form-config.helper';
import {
	setHasuraApolloClient,
	setBackendApolloClient,
	createDepartmentConstraintField,
} from '../form-base/form-hasura.helper';
import { CustomValidators } from '../form-base/validators/custom-validators';
import { ApolloClient, gql } from '@apollo/client';
import type { FieldController } from '../form-base/field-controller';
import { ContractorOutput } from '../../../../../../common/back-gql/graphql';
import { Apollo } from 'apollo-angular';
import {
	GET_CURRENCIES_CONSTRAINT_QUERY,
	CurrenciesConstraintResponse,
} from '../../graphql/currencies/currencies-constraint.query';
import {
	GET_PRICE_TYPES_CONSTRAINT_QUERY,
	PriceTypesConstraintResponse,
} from '../../graphql/price-types/price-types-constraint.query';

// Глобальный Apollo Client для поиска контрагентов (основной Apollo Client для бэкенда)
let backApollo: Apollo | null = null;

// Функция для установки Apollo Client (Hasura для формы, основной Apollo для поиска контрагентов и Department)
export function setApolloClient(hasuraClient: ApolloClient, apollo?: Apollo): void {
	setHasuraApolloClient(hasuraClient);
	if (apollo) {
		backApollo = apollo;
		setBackendApolloClient(apollo);
	}
}

// GraphQL запрос для поиска контрагентов
const SEARCH_CONTRACTORS = gql`
	query SearchContractors($filter: ContractorSearchFilterInput!) {
		searchContractors(filter: $filter) {
			id
			title
			inn
			fullName
			address
		}
	}
`;

// GraphQL запрос для получения контрагента по ID
const GET_CONTRACTOR = gql`
	query GetContractor($id: Int!) {
		contractor(id: $id) {
			id
			title
			inn
			kpp
			fullName
		}
	}
`;

// Функция для получения метки контрагента
function getContractorLabel(contractor: ContractorOutput | null): string {
	if (!contractor) return '';

	const parts: string[] = [];

	// Название или полное имя
	if (contractor.title) {
		parts.push(contractor.title);
	} else if (contractor.fullName) {
		parts.push(contractor.fullName);
	}

	// ИНН
	if (contractor.inn) {
		parts.push(`ИНН: ${contractor.inn}`);
	}

	// КПП
	if (contractor.kpp) {
		parts.push(`КПП: ${contractor.kpp}`);
	}

	return parts.length > 0 ? parts.join(', ') : '';
}

// Функция поиска контрагентов
async function searchContractors(searchTerm: string): Promise<{ value: number; label: string }[]> {
	if (!backApollo || !searchTerm.trim()) {
		return [];
	}

	try {
		const result = await backApollo
			.query<{ searchContractors: ContractorOutput[] }>({
				query: SEARCH_CONTRACTORS,
				variables: {
					filter: {
						searchQuery: searchTerm.trim(),
						dadata: false,
					},
				},
				fetchPolicy: 'network-only',
			})
			.toPromise();

		if (!result?.data?.searchContractors) {
			return [];
		}

		return result.data.searchContractors
			.filter(contractor => contractor.id !== null && contractor.id !== undefined)
			.map(contractor => ({
				value: contractor.id as number,
				label: getContractorLabel(contractor),
			}));
	} catch {
		return [];
	}
}

// Функция получения контрагента по ID
async function getContractorById(id: number | string): Promise<{ value: number; label: string }[]> {
	if (!backApollo) {
		return [];
	}

	const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
	if (!numericId) {
		return [];
	}

	try {
		const result = await backApollo
			.query<{ contractor: ContractorOutput | null }>({
				query: GET_CONTRACTOR,
				variables: { id: numericId },
				fetchPolicy: 'network-only',
			})
			.toPromise();

		if (!result?.data?.contractor) {
			return [];
		}

		const contractor = result.data.contractor;
		if (!contractor?.id) {
			return [];
		}
		return [
			{
				value: contractor.id,
				label: getContractorLabel(contractor),
			},
		];
	} catch {
		return [];
	}
}

// Кэш для валют (чтобы не загружать каждый раз)
let currenciesCache: Array<{ code: string; name?: string; rate: number }> | null = null;

// Функция загрузки всех валют
async function loadCurrencies(): Promise<{ value: string; label: string; rate: number }[]> {
	if (!backApollo) {
		return [];
	}

	// Используем кэш если есть
	if (currenciesCache) {
		return currenciesCache.map(currency => ({
			value: currency.code,
			label: currency.name || currency.code,
			rate: currency.rate,
		}));
	}

	try {
		const result = await backApollo
			.query<CurrenciesConstraintResponse>({
				query: GET_CURRENCIES_CONSTRAINT_QUERY,
				fetchPolicy: 'cache-first',
			})
			.toPromise();

		if (!result?.data?.currencies) {
			return [];
		}

		// Сохраняем в кэш
		currenciesCache = result.data.currencies.map(currency => ({
			code: currency.code,
			name: currency.name,
			rate: currency.rate,
		}));

		return result.data.currencies.map(currency => ({
			value: currency.code,
			label: currency.name || currency.code,
			rate: currency.rate,
		}));
	} catch {
		return [];
	}
}

// Функция получения валюты по коду
async function getCurrencyByCode(
	code: string | number,
): Promise<Array<{ value: string; label: string; rate: number }>> {
	if (!backApollo) {
		return [];
	}

	const currencyCode = typeof code === 'number' ? String(code) : code;
	if (!currencyCode) {
		return [];
	}

	// Загружаем все валюты если кэш пуст
	if (!currenciesCache) {
		await loadCurrencies();
	}

	// Ищем валюту по коду
	const currency = currenciesCache?.find(c => c.code === currencyCode);
	if (!currency) {
		return [];
	}

	return [
		{
			value: currency.code,
			label: currency.name || currency.code,
			rate: currency.rate,
		},
	];
}

// Кэш для типов цен (чтобы не загружать каждый раз)
let priceTypesCache: Array<{ id: number; name?: string }> | null = null;

// Функция загрузки всех типов цен
async function loadPriceTypes(): Promise<{ value: number; label: string }[]> {
	if (!backApollo) {
		return [];
	}

	// Используем кэш если есть
	if (priceTypesCache) {
		return priceTypesCache.map(priceType => ({
			value: priceType.id,
			label: priceType.name || `ID: ${priceType.id}`,
		}));
	}

	try {
		const result = await backApollo
			.query<PriceTypesConstraintResponse>({
				query: GET_PRICE_TYPES_CONSTRAINT_QUERY,
				fetchPolicy: 'cache-first',
			})
			.toPromise();

		if (!result?.data?.priceTypes) {
			return [];
		}

		// Сохраняем в кэш
		priceTypesCache = result.data.priceTypes.map(priceType => ({
			id: priceType.id,
			name: priceType.name,
		}));

		return result.data.priceTypes.map(priceType => ({
			value: priceType.id,
			label: priceType.name || `ID: ${priceType.id}`,
		}));
	} catch {
		return [];
	}
}

// Функция получения типа цены по ID
async function getPriceTypeById(
	id: number | string,
): Promise<Array<{ value: number; label: string }>> {
	if (!backApollo) {
		return [];
	}

	const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
	if (!numericId) {
		return [];
	}

	// Загружаем все типы цен если кэш пуст
	if (!priceTypesCache) {
		await loadPriceTypes();
	}

	// Ищем тип цены по ID
	const priceType = priceTypesCache?.find(pt => pt.id === numericId);
	if (!priceType) {
		return [];
	}

	return [
		{
			value: priceType.id,
			label: priceType.name || `ID: ${priceType.id}`,
		},
	];
}

// Основная конфигурация с массивами
export const ProductPriceFormConfig: TypedFormConfig<ProductPriceFormData> = createFormConfig({
	id: createNumberField('ID', {
		hidden: true,
		disabled: false,
	}),
	name: createStringField('Название', {
		placeholder: 'Введите название прайс-листа',
		required: true,
		minLength: 2,
		maxLength: 255,
		// Добавляем асинхронный валидатор для проверки уникальности названия
		asyncValidators: [CustomValidators.uniqueName()],
	}),
	department_id: createDepartmentConstraintField('Партнер', {
		placeholder: 'Выберите партнера',
		required: true,
		// ✅ Пример: автоматически устанавливаем дни доставки для определенных партнеров
		onValueChange: ({ value, controller }) => {
			// Изменился партнер

			// Для определенных партнеров устанавливаем фиксированные дни доставки
			// Здесь можно использовать реальные ID партнеров из вашей системы
			const partnerDeliveryDays: Record<number, number> = {
				100: 5, // Партнер с id=100 всегда 5 дней
				200: 3, // Партнер с id=200 всегда 3 дня
				300: 7, // Партнер с id=300 всегда 7 дней
			};

			const ctrl = controller as FieldController<ProductPriceFormData>;

			if (value && partnerDeliveryDays[value as number]) {
				ctrl.disable('delivery_days');
				ctrl.setValue('delivery_days', partnerDeliveryDays[value as number]);
				ctrl.setPlaceholder('delivery_days', 'Фиксировано для данного партнера');
			} else {
				ctrl.enable('delivery_days');
				ctrl.setPlaceholder('delivery_days', 'Введите количество дней');
			}
		},
	}),
	price_code1c: createStringField('Альфа-Авто - Код 1С', {
		placeholder: 'Введите код 1С',
		required: false,
		minLength: 1,
		maxLength: 8,
		disabled: true,
		hidden: true, // Скрыто из формы, отображается в отдельном блоке над формой
		// Добавляем кастомный валидатор для проверки допустимых символов
		//validators: [CustomValidators.validCode1C()],
	}),
	status: createConstraintField(
		'Показывать на сайте',
		[
			{ value: 'Wk', label: 'Включен' },
			{ value: 'CH', label: 'Выключен' },
		],
		{
			placeholder: 'Выберите вариант',
			required: true,
		},
	),
	update_days: createNumberField('Дни обновления', {
		placeholder: '0',
		required: true,
		min: 0,
		max: 365,
	}),
	delivery_days: createNumberField('Дни доставки', {
		placeholder: '0',
		required: true,
		min: 0,
		max: 365,
	}),
	multiplicity_sale_template_id: createNumberField('ID шаблона кратности продаж', {
		placeholder: '1',
		min: 1,
		disabled: true,
		hidden: true,
		defaultValue: 1,
	}),
	currency_id: {
		datatype: 'constraint',
		label: 'Валюта',
		placeholder: 'Выберите валюту',
		required: true,
		dynamicData: {
			type: 'callback',
			search: false, // Без поиска, предзагрузка всех данных
			callbackConfig: {
				type: 'callback',
				searchCallback: async () => {
					// Всегда возвращаем все валюты (предзагрузка)
					const currencies = await loadCurrencies();
					return currencies.map(c => ({ value: c.value, label: c.label }));
				},
				getByIdCallback: async (code: string | number) => {
					const currencies = await getCurrencyByCode(code);
					return currencies.map(c => ({ value: c.value, label: c.label }));
				},
				minSearchLength: 0,
				loadingText: 'Загрузка валют...',
				emptyText: 'Нет данных',
			},
		},
		// ✅ Callback при изменении валюты - управление несколькими полями
		onValueChange: ({
			value,
			previousValue: _previousValue,
			controller,
		}: {
			value: unknown;
			previousValue: unknown;
			controller: FieldController<ProductPriceFormData>;
		}) => {
			// Изменилась валюта
			const ctrl = controller as FieldController<ProductPriceFormData>;

			// Если валюта не выбрана - блокируем поле
			if (!value) {
				ctrl.disable('currency_value');
				ctrl.setMinMax('min_sum', 0);
				return;
			}

			const currencyCode = String(value);

			// Если выбран EUC
			if (currencyCode === 'EUC') {
				ctrl.enable('currency_value');
				return;
			}

			// Для всех остальных валют получаем rate и блокируем поле
			// Используем кэш валют для получения rate
			getCurrencyByCode(currencyCode).then(currencies => {
				const currency = currencies[0];

				if (currency) {
					ctrl.disable('currency_value');
					ctrl.setValue('currency_value', currency.rate);
				}
			});
		},
	},
	currency_value: createNumberField('Значение валюты', {
		placeholder: '0.00',
		required: true,
		min: 0,
		// Используем InputNumber для денежных сумм
		useInputNumber: true,
		minFractionDigits: 2, // Минимум 2 знака после запятой (отображается как 1.00)
		maxFractionDigits: 2, // Максимум 2 знака после запятой
		useGrouping: false, // Без разделителей тысяч
	}),
	type_id: {
		datatype: 'constraint',
		label: 'Тип',
		placeholder: 'Выберите тип цены',
		required: true,
		dynamicData: {
			type: 'callback',
			search: false, // Без поиска, предзагрузка всех данных
			callbackConfig: {
				type: 'callback',
				searchCallback: async () => {
					// Всегда возвращаем все типы цен (предзагрузка)
					return await loadPriceTypes();
				},
				getByIdCallback: async (id: string | number) => {
					return await getPriceTypeById(id);
				},
				minSearchLength: 0,
				loadingText: 'Загрузка типов цен...',
				emptyText: 'Нет данных',
			},
		},
	},
	// Добавляем недостающие поля
	coef: createConstraintField(
		'Наценка (коэффициент)',
		[
			{ value: 1.0, label: '0%' },
			{ value: 1.01, label: '1%' },
			{ value: 1.02, label: '2%' },
			{ value: 1.03, label: '3%' },
			{ value: 1.04, label: '4%' },
			{ value: 1.05, label: '5%' },
			{ value: 1.06, label: '6%' },
			{ value: 1.07, label: '7%' },
			{ value: 1.08, label: '8%' },
			{ value: 1.09, label: '9%' },
			{ value: 1.1, label: '10%' },
			{ value: 1.11, label: '11%' },
			{ value: 1.12, label: '12%' },
			{ value: 1.13, label: '13%' },
			{ value: 1.14, label: '14%' },
			{ value: 1.15, label: '15%' },
			{ value: 1.16, label: '16%' },
			{ value: 1.17, label: '17%' },
			{ value: 1.18, label: '18%' },
			{ value: 1.19, label: '19%' },
			{ value: 1.2, label: '20%' },
			{ value: 1.21, label: '21%' },
			{ value: 1.22, label: '22%' },
			{ value: 1.23, label: '23%' },
			{ value: 1.24, label: '24%' },
			{ value: 1.25, label: '25%' },
			{ value: 1.26, label: '26%' },
			{ value: 1.27, label: '27%' },
			{ value: 1.28, label: '28%' },
			{ value: 1.29, label: '29%' },
			{ value: 1.3, label: '30%' },
		],
		{
			placeholder: 'Выберите наценку',
			required: true,
			sortBy: 'value',
		},
	),
	trusted: createBooleanField('Доверенный', {
		placeholder: '',
		required: false,
	}),
	delivery_prob: createConstraintField(
		'Вероятность доставки (%)',
		[
			{ value: 20, label: '20%' },
			{ value: 40, label: '40%' },
			{ value: 60, label: '60%' },
			{ value: 80, label: '80%' },
			{ value: 100, label: '100%' },
		],
		{
			placeholder: 'Выберите вероятность доставки',
			required: false,
			sortBy: 'value',
		},
	),
	delivery_prob_id: createConstraintField(
		'Вероятность доставки',
		[
			{ value: 1, label: 'низкая' },
			{ value: 2, label: 'ниже среднего' },
			{ value: 3, label: 'средняя' },
			{ value: 4, label: 'выше среднего' },
			{ value: 5, label: 'высокая' },
		],
		{
			placeholder: 'Выберите вероятность доставки',
			required: false,
			defaultValue: 5,
			sortBy: 'value',
		},
	),
	min_sum: createNumberField('Минимальная сумма', {
		placeholder: '1.00',
		required: false,
		// Используем InputNumber для денежных сумм
		useInputNumber: true,
		minFractionDigits: 2, // Минимум 2 знака после запятой (отображается как 1.00)
		maxFractionDigits: 2, // Максимум 2 знака после запятой
		useGrouping: false, // Без разделителей тысяч
		validators: [CustomValidators.minSum()],
	}),
	auto_loading_formulas: createStringArrayField('Формулы автозагрузки', {
		placeholder: 'Добавить формулу автозагрузки',
		required: false,
		itemPlaceholder: 'Введите формулу автозагрузки',
		itemMinLength: 1,
		itemMaxLength: 255,
		allowAdd: true,
		allowRemove: true,
	}),
	auto_loading_email: createStringField('Email автозагрузки', {
		placeholder: 'example@domain.com',
		required: false,
		pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
	}),
	auto_loading_enabled: createBooleanField('Включить автозагрузку', {
		placeholder: 'Включить автоматическую загрузку',
		required: false,
	}),
	auto_load_email_settings: createStringField('Настройки темы письма и названия файла', {
		required: false,
		hidden: true,
		defaultValue: null,
	}),
	upload_mapping_art: createNumberField('Маппинг: Артикул (№ колонки)', {
		placeholder: '1',
		required: false,
		min: 0,
		defaultValue: 1,
	}),
	upload_mapping_brand: createNumberField('Маппинг: Бренд (№ колонки)', {
		placeholder: '2',
		required: false,
		min: 0,
		defaultValue: 2,
	}),
	upload_mapping_name: createNumberField('Маппинг: Наименование (№ колонки)', {
		placeholder: '3',
		required: false,
		min: 0,
		defaultValue: 3,
	}),
	upload_mapping_price: createNumberField('Маппинг: Цена (№ колонки)', {
		placeholder: '4',
		required: false,
		min: 0,
		defaultValue: 4,
	}),
	upload_mapping_qty: createNumberField('Маппинг: Количество (№ колонки)', {
		placeholder: '5',
		required: false,
		min: 0,
		defaultValue: 5,
	}),
	onecId: createStringField('ID 1С', {
		placeholder: 'ID документа в 1С',
		required: false,
		disabled: true,
		hidden: true,
		maxLength: 36,
	}),
	contractor_id: createCallbackConstraintField(
		'Контрагент',
		searchContractors,
		getContractorById,
		{
			placeholder: 'Введите наименование контрагента для поиска',
			required: true,
			minSearchLength: 2,
			loadingText: 'Поиск контрагентов...',
			emptyText: 'Введите для поиска',
		},
	),
});
