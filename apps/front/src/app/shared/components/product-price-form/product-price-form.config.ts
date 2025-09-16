import { TypedFormConfig } from '../form-base/form-builder.interface';
import { ProductPriceFormData, ProductData } from './product-price-form.interface';
import {
	createFormConfig,
	createStringField,
	createNumberField,
	createConstraintField,
	createCallbackConstraintField,
} from '../form-base/form-config.helper';
import {
	PARTNERS_SEARCH_GQL_CONFIG,
	PARTNER_BY_ID_GQL_CONFIG, // Добавляем импорт
	PartnersResponse,
} from './partners.graphql';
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
		query: PARTNER_BY_ID_GQL_CONFIG.query, // Используем правильный запрос
		variables: { id: numericId },
		fetchPolicy: 'network-only',
	});

	// Маппим данные
	const partners = PARTNER_BY_ID_GQL_CONFIG.dataMapper(result.data as PartnersResponse);

	return partners;
};

// Конфигурация для продукта
export const ProductFormConfig: TypedFormConfig<ProductData> = createFormConfig({
	id: createNumberField('ID', { disabled: true }),
	title: createStringField('Название продукта', {
		placeholder: 'Введите название продукта',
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
});

// Основная конфигурация с массивами
export const ProductPriceFormConfig: TypedFormConfig<ProductPriceFormData> = createFormConfig({
	id: createNumberField('ID', { disabled: true }),
	name: createStringField('Название', {
		placeholder: 'Введите название прайс-листа',
		required: true,
		minLength: 2,
		maxLength: 255,
	}),
	// Изменяем на partner_id с двумя callback функциями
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
		// Изменяем на строковое поле
		placeholder: 'Введите ID валюты',
		required: false,
	}),
	type: createConstraintField(
		'Тип',
		[
			{ value: 'retail', label: 'Розничный' },
			{ value: 'wholesale', label: 'Оптовый' },
			{ value: 'special', label: 'Специальный' },
			{ value: 'promo', label: 'Промо' },
		],
		{
			placeholder: 'Выберите тип',
			required: true,
		},
	),
});
