import { TypedFormConfig } from './form-builder.interface';
import { ProductPriceFormData } from './product-price-form.interface';
import {
	createFormConfig,
	createStringField,
	createNumberField,
	createConstraintField,
} from './form-config.helper';

export const ProductPriceFormConfig: TypedFormConfig<ProductPriceFormData> = createFormConfig({
	id: createNumberField('ID', { disabled: true }),
	name: createStringField('Название', {
		placeholder: 'Введите название прайс-листа',
		required: true,
		minLength: 2,
		maxLength: 255,
	}),
	partner: createConstraintField('Партнер', [], {
		placeholder: 'Выберите партнера',
		required: true,
		displayKey: 'label',
		valueKey: 'value',
	}),
	price_code1c: createStringField('Код 1С', {
		placeholder: 'Введите код 1С',
		required: true,
		minLength: 1,
		maxLength: 50,
	}),
	status: createConstraintField(
		'Статус',
		[
			{ value: 'active', label: 'Активный' },
			{ value: 'inactive', label: 'Неактивный' },
			{ value: 'pending', label: 'Ожидание' },
			{ value: 'archived', label: 'Архивный' },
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
	currency_id: createNumberField('ID валюты', {
		placeholder: 'Введите ID валюты',
		min: 1,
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
