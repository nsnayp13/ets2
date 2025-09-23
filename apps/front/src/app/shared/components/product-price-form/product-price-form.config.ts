import { TypedFormConfig } from '../form-base/form-builder.interface';
import { ProductPriceFormData } from './product-price-form.interface';
import {
	createFormConfig,
	createStringField,
	createNumberField,
	createConstraintField,
	createCallbackConstraintField,
	createArrayField,
	createBooleanField,
} from '../form-base/form-config.helper';
import {
	PARTNERS_SEARCH_GQL_CONFIG,
	PARTNER_BY_ID_GQL_CONFIG,
	PartnersResponse,
} from './partners.graphql';
import {
	PRICE_TYPES_GQL_CONFIG,
	PRICE_TYPE_BY_ID_GQL_CONFIG,
	PriceTypesResponse,
} from './price-types.graphql';
import { ApolloClient } from '@apollo/client';

// Получаем Apollo Client из DI (это нужно будет передать в конфигурацию)
let apolloClient: ApolloClient | null = null;

// Функция для установки Apollo Client
export function setApolloClient(client: ApolloClient): void {
	apolloClient = client;
}

// Callback-функция для поиска партнеров с реальной GraphQL логикой
const searchPartnersCallback = async (
	searchTerm: string,
): Promise<{ value: string | number; label: string }[]> => {
	if (!apolloClient) {
		return [];
	}

	const result = await apolloClient.query({
		query: PARTNERS_SEARCH_GQL_CONFIG.searchQuery,
		variables: PARTNERS_SEARCH_GQL_CONFIG.searchVariables(searchTerm),
		fetchPolicy: 'network-only',
	});

	// Маппим данные
	const partners = PARTNERS_SEARCH_GQL_CONFIG.dataMapper(result.data as PartnersResponse);

	return partners;
};

// Callback-функция для получения партнера по ID
const getPartnerByIdCallback = async (
	partnerId: string | number,
): Promise<{ value: string | number; label: string }[]> => {
	if (!apolloClient) {
		return [];
	}

	// Преобразуем в число для GraphQL
	const numericId = typeof partnerId === 'string' ? parseInt(partnerId, 10) : partnerId;

	const result = await apolloClient.query({
		query: PARTNER_BY_ID_GQL_CONFIG.query,
		variables: { id: numericId },
		fetchPolicy: 'network-only',
	});

	// Маппим данные
	const partners = PARTNER_BY_ID_GQL_CONFIG.dataMapper(result.data as PartnersResponse);

	return partners;
};

// Callback-функция для получения типов цен
const getPriceTypesCallback = async (): Promise<{ value: string | number; label: string }[]> => {
	if (!apolloClient) {
		return [];
	}

	const result = await apolloClient.query({
		query: PRICE_TYPES_GQL_CONFIG.searchQuery,
		variables: PRICE_TYPES_GQL_CONFIG.searchVariables(),
		fetchPolicy: 'network-only',
	});

	// Маппим данные
	const priceTypes = PRICE_TYPES_GQL_CONFIG.dataMapper(result.data as PriceTypesResponse);

	return priceTypes;
};

// Callback-функция для получения типа цены по ID
const getPriceTypeByIdCallback = async (
	priceTypeId: string | number,
): Promise<{ value: string | number; label: string }[]> => {
	if (!apolloClient) {
		return [];
	}

	const result = await apolloClient.query({
		query: PRICE_TYPE_BY_ID_GQL_CONFIG.query,
		fetchPolicy: 'network-only',
	});

	// Маппим данные и фильтруем по ID
	const priceTypes = PRICE_TYPE_BY_ID_GQL_CONFIG.dataMapper(result.data as PriceTypesResponse);
	const numericId = typeof priceTypeId === 'string' ? parseInt(priceTypeId, 10) : priceTypeId;

	return priceTypes.filter(type => type.value === numericId);
};

// Основная конфигурация с массивами
export const ProductPriceFormConfig: TypedFormConfig<ProductPriceFormData> = createFormConfig({
	id: createNumberField('ID', { disabled: true }),
	name: createStringField('Название', {
		placeholder: 'Введите название прайс-листа',
		required: true,
		minLength: 2,
		maxLength: 255,
	}),
	partner_id: createCallbackConstraintField(
		'Партнер',
		searchPartnersCallback,
		getPartnerByIdCallback,
		{
			placeholder: 'Введите название партнера для поиска',
			required: true,
			minSearchLength: 1,
		},
	),
	price_code1c: createStringField('Код 1С', {
		placeholder: 'Введите код 1С',
		required: true,
		minLength: 1,
		maxLength: 50,
	}),
	status: createConstraintField(
		'Статус',
		[
			{ value: 'Wk', label: 'Включен' },
			{ value: 'CH', label: 'Выключен' },
		],
		{
			placeholder: 'Выберите статус',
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
		placeholder: 'Введите ID',
		min: 1,
	}),
	currency_value: createNumberField('Значение валюты', {
		placeholder: '0.00',
		min: 0,
	}),
	currency_id: createStringField('ID валюты', {
		placeholder: 'Введите ID валюты',
		required: false,
	}),
	type: createCallbackConstraintField('Тип', getPriceTypesCallback, getPriceTypeByIdCallback, {
		placeholder: 'Выберите тип цены',
		required: true,
	}),
	// Добавляем недостающие поля
	coef: createNumberField('Коэффициент', {
		placeholder: '1.0',
		required: true,
		min: 0,
	}),
	trusted: createBooleanField('Доверенный', {
		placeholder: 'Отметить как доверенный',
		required: false,
	}),
	delivery_prob: createNumberField('Вероятность доставки (%)', {
		placeholder: '100',
		required: false,
		min: 0,
		max: 100,
	}),
	delivery_prob_id: createNumberField('ID вероятности доставки', {
		placeholder: '5',
		required: false,
		min: 1,
	}),
	min_sum: createStringField('Минимальная сумма', {
		placeholder: '1.00',
		required: false,
		pattern: '^\\d+(\\.\\d{1,2})?$',
	}),
	auto_loading_formulas: createArrayField(
		'Формулы автозагрузки',
		createFormConfig({
			formula: createStringField('Формула', {
				placeholder: 'Введите формулу автозагрузки',
				required: true,
				minLength: 1,
				maxLength: 255,
			}),
		}),
		{
			placeholder: 'Добавить формулу автозагрузки',
			required: false,
			displayItemCallback: (item: { formula: string }) => item.formula || 'Без формулы',
		},
	),
	auto_loading_email: createStringField('Email автозагрузки', {
		placeholder: 'example@domain.com',
		required: false,
		pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
	}),
	auto_loading_enabled: createBooleanField('Включить автозагрузку', {
		placeholder: 'Включить автоматическую загрузку',
		required: false,
	}),
});
