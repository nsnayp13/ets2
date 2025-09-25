import { TypedFormConfig } from '../form-base/form-builder.interface';
import { ProductPriceFormData } from './product-price-form.interface';
import {
	createFormConfig,
	createStringField,
	createNumberField,
	createConstraintField,
	createStringArrayField,
	createBooleanField,
} from '../form-base/form-config.helper';
import {
	setHasuraApolloClient,
	createHasuraConstraintField,
	PARTNERS_CONFIG,
	PRICE_TYPES_CONFIG,
} from '../form-base/form-hasura.helper';
import { CustomValidators } from '../form-base/validators/custom-validators';
import { ApolloClient } from '@apollo/client';

// Функция для установки Apollo Client (теперь использует Hasura helper)
export function setApolloClient(client: ApolloClient): void {
	setHasuraApolloClient(client);
}

// Основная конфигурация с массивами
export const ProductPriceFormConfig: TypedFormConfig<ProductPriceFormData> = createFormConfig({
	id: createNumberField('ID', { disabled: true }),
	name: createStringField('Название', {
		placeholder: 'Введите название прайс-листа',
		required: true,
		minLength: 2,
		maxLength: 255,
		// Добавляем асинхронный валидатор для проверки уникальности названия
		asyncValidators: [CustomValidators.uniqueName()],
	}),
	partner_id: createHasuraConstraintField('Партнер', PARTNERS_CONFIG, {
		placeholder: 'Введите название партнера для поиска',
		required: true,
	}),
	price_code1c: createStringField('Код 1С', {
		placeholder: 'Введите код 1С',
		required: true,
		minLength: 1,
		maxLength: 50,
		// Добавляем кастомный валидатор для проверки допустимых символов
		validators: [CustomValidators.validCode1C()],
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
		// Добавляем валидатор для положительных чисел
		validators: [CustomValidators.positiveNumber()],
	}),
	delivery_days: createNumberField('Дни доставки', {
		placeholder: '0',
		required: true,
		min: 0,
		max: 365,
		// Добавляем валидатор для положительных чисел
		validators: [CustomValidators.positiveNumber()],
	}),
	multiplicity_sale_template_id: createNumberField('ID шаблона кратности продаж', {
		placeholder: 'Введите ID',
		min: 1,
	}),
	currency_value: createNumberField('Значение валюты', {
		placeholder: '0.00',
		min: 0,
		mask: '999999.99',
		slotChar: '0',
		unmask: true,
	}),
	currency_id: createStringField('ID валюты', {
		placeholder: 'Введите ID валюты',
		required: false,
	}),
	type: createHasuraConstraintField('Тип', PRICE_TYPES_CONFIG, {
		placeholder: 'Выберите тип цены',
		required: true,
	}),
	// Добавляем недостающие поля
	coef: createNumberField('Коэффициент', {
		placeholder: '1.000',
		required: true,
		min: 0,
		mask: '9.999',
		slotChar: '0',
		unmask: true,
		// Добавляем кастомный валидатор для проверки коэффициента
		validators: [CustomValidators.coefficient()],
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
		// Добавляем валидатор для процентов
		validators: [CustomValidators.percentage()],
	}),
	delivery_prob_id: createNumberField('ID вероятности доставки', {
		placeholder: '5',
		required: false,
		min: 1,
	}),
	min_sum: createStringField('Минимальная сумма', {
		placeholder: '1.00',
		required: false,
		mask: '999999.99',
		slotChar: '0',
		unmask: false, // Оставляем маску для отображения
		// Добавляем валидатор для денежного формата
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
});
