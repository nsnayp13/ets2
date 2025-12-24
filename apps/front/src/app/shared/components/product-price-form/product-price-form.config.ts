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
	createHasuraConstraintField,
	PRICE_TYPES_CONFIG,
	CURRENCY_CONFIG,
} from '../form-base/form-hasura.helper';
import { CustomValidators } from '../form-base/validators/custom-validators';
import { ApolloClient, gql } from '@apollo/client';
import type { FieldController } from '../form-base/field-controller';
import { ContractorOutput } from '@common/back-gql/graphql';
import { Apollo } from 'apollo-angular';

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
						dadata: true,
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
	currency_id: createHasuraConstraintField('Валюта', CURRENCY_CONFIG, {
		placeholder: 'Выберите валюту',
		required: true,
		// ✅ Callback при изменении валюты - управление несколькими полями
		onValueChange: ({
			value,
			controller,
		}: {
			value: unknown;
			controller: FieldController<ProductPriceFormData>;
		}) => {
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
		required: true,
		min: 0,
		// Используем InputNumber для денежных сумм
		useInputNumber: true,
		minFractionDigits: 2, // Минимум 2 знака после запятой (отображается как 1.00)
		maxFractionDigits: 2, // Максимум 2 знака после запятой
		useGrouping: false, // Без разделителей тысяч
	}),
	type_id: createHasuraConstraintField('Тип', PRICE_TYPES_CONFIG, {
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
		placeholder: '',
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
			required: false,
			minSearchLength: 2,
			loadingText: 'Поиск контрагентов...',
			emptyText: 'Введите для поиска',
		},
	),
});
