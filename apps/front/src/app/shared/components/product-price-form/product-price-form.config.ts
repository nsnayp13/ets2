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
	CURRENCY_CONFIG,
} from '../form-base/form-hasura.helper';
import { CustomValidators } from '../form-base/validators/custom-validators';
import { ApolloClient } from '@apollo/client';
import type { FieldController } from '../form-base/field-controller';

// Функция для установки Apollo Client (теперь использует Hasura helper)
export function setApolloClient(client: ApolloClient): void {
	setHasuraApolloClient(client);
}

// Основная конфигурация с массивами
export const ProductPriceFormConfig: TypedFormConfig<ProductPriceFormData> = createFormConfig({
	id: createNumberField('ID'),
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
	price_code1c: createStringField('Код 1С', {
		placeholder: 'Введите код 1С',
		required: false,
		minLength: 1,
		maxLength: 8,
		disabled: true,
		// Добавляем кастомный валидатор для проверки допустимых символов
		//validators: [CustomValidators.validCode1C()],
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
	currency_id: createHasuraConstraintField('Валюта', CURRENCY_CONFIG, {
		placeholder: 'Выберите валюту',
		required: false,
		// ✅ Callback при изменении валюты - управление несколькими полями
		onValueChange: ({ value, controller }) => {
			// Изменилась валюта

			const ctrl = controller as FieldController<ProductPriceFormData>;

			// Если выбран рубль (код = 'RUB') - блокируем поле currency_value и ставим 1
			if (value === 'RUB') {
				ctrl.disable('currency_value');
				ctrl.setValue('currency_value', 1);
				ctrl.setPlaceholder('currency_value', 'Для рублей всегда 1.00');
				// Также меняем минимальную сумму для рублей
				ctrl.setMinMax('min_sum', 1000); // Минимум 1000 рублей
				ctrl.setPlaceholder('min_sum', 'Минимум 1000 руб.');
			}
			// Если выбран доллар (код = 'USD')
			else if (value === 'USD') {
				ctrl.enable('currency_value');
				ctrl.setRequired('currency_value', true);
				ctrl.setPlaceholder('currency_value', 'Введите текущий курс USD');
				// Очищаем значение, если оно было 1 (от рублей)
				if (ctrl.getValue('currency_value') === 1) {
					ctrl.setValue('currency_value', null);
				}
				// Для долларов минимальная сумма 10
				ctrl.setMinMax('min_sum', 10);
				ctrl.setPlaceholder('min_sum', 'Минимум 10 USD');
			}
			// Если выбран евро (код = 'EUR')
			else if (value === 'EUR') {
				ctrl.enable('currency_value');
				ctrl.setRequired('currency_value', true);
				ctrl.setPlaceholder('currency_value', 'Введите текущий курс EUR');
				if (ctrl.getValue('currency_value') === 1) {
					ctrl.setValue('currency_value', null);
				}
				// Для евро минимальная сумма 8
				ctrl.setMinMax('min_sum', 8);
				ctrl.setPlaceholder('min_sum', 'Минимум 8 EUR');
			}
			// Если валюта не выбрана - блокируем поле
			else if (!value) {
				ctrl.disable('currency_value');
				ctrl.setValue('currency_value', null);
				ctrl.setPlaceholder('currency_value', 'Сначала выберите валюту');
				ctrl.setMinMax('min_sum', 0);
				ctrl.setPlaceholder('min_sum', 'Сначала выберите валюту');
			}
		},
	}),
	currency_value: createNumberField('Значение валюты', {
		placeholder: '0.00',
		min: 0,
		// Используем InputNumber для денежных сумм
		useInputNumber: true,
		minFractionDigits: 2, // Минимум 2 знака после запятой (отображается как 1.00)
		maxFractionDigits: 2, // Максимум 2 знака после запятой
		useGrouping: false, // Без разделителей тысяч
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
		// Используем InputNumber для гибкого ввода с автоформатированием
		useInputNumber: true,
		minFractionDigits: 3, // Минимум 3 знака после запятой (отображается как 1.000)
		maxFractionDigits: 3, // Максимум 3 знака после запятой
		useGrouping: false, // Без разделителей тысяч
		// Позволяет вводить 1 (отобразится как 1.000), 1.08 (как 1.080), 1.008 (как 1.008)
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
	min_sum: createNumberField('Минимальная сумма', {
		placeholder: '1.00',
		required: false,
		min: 0,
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
});
