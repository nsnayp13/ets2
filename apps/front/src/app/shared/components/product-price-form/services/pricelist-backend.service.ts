import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import {
	GET_PRICELIST,
	GET_PRICELISTS,
	CREATE_PRICELIST,
	UPDATE_PRICELIST,
	CREATE_PRICELIST_IN_1C,
} from '../graphql/pricelist.graphql';
import {
	AutoLoadEmailMatchType,
	AutoLoadEmailRule,
	AutoLoadEmailSettings,
	ProductPriceFormData,
} from '../product-price-form.interface';
// Импортируем типы из common
import {
	PriceListOutput,
	PricelistCreateInput,
	PriceListUpdateInput,
} from '../../../../../../../common/back-gql/graphql';

@Injectable({
	providedIn: 'root',
})
export class PricelistBackendService {
	private apollo = inject(Apollo);
	private readonly autoLoadEmailMatchTypes: AutoLoadEmailMatchType[] = [
		'contains',
		'startsWith',
		'endsWith',
		'regex',
	];

	/**
	 * Получение одного прайс-листа по ID
	 * Возвращает formData для patchValue и raw для view-режима (contractor, department, type)
	 */
	getPricelist(id: number): Observable<{ formData: ProductPriceFormData; raw: PriceListOutput }> {
		return this.apollo
			.query<{ pricelist: PriceListOutput }>({
				query: GET_PRICELIST,
				variables: { id },
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					const raw = result.data.pricelist;
					return {
						formData: this.transformBackendToForm(raw),
						raw,
					};
				}),
			);
	}

	/**
	 * Получение всех прайс-листов
	 */
	getPricelists(): Observable<ProductPriceFormData[]> {
		return this.apollo
			.query<{ pricelists: PriceListOutput[] }>({
				query: GET_PRICELISTS,
				fetchPolicy: 'cache-first',
			})
			.pipe(
				map(result =>
					result.data.pricelists.map(item => this.transformBackendToForm(item)),
				),
			);
	}

	/**
	 * Создание нового прайс-листа
	 * Возвращает formData и raw для обновления pricelistDetail после сохранения
	 */
	createPricelist(
		data: ProductPriceFormData,
	): Observable<{ formData: ProductPriceFormData; raw: PriceListOutput }> {
		const input = this.transformFormToCreateDto(data);

		return this.apollo
			.mutate<{ createPricelist: PriceListOutput }>({
				mutation: CREATE_PRICELIST,
				variables: { input },
			})
			.pipe(
				map(result => {
					if (!result.data?.createPricelist) {
						throw new Error('Ошибка создания прайс-листа');
					}
					const raw = result.data.createPricelist;
					return {
						formData: this.transformBackendToForm(raw),
						raw,
					};
				}),
			);
	}

	/**
	 * Обновление существующего прайс-листа
	 * Возвращает formData и raw для обновления pricelistDetail после сохранения
	 */
	updatePricelist(
		data: ProductPriceFormData,
	): Observable<{ formData: ProductPriceFormData; raw: PriceListOutput }> {
		const input = this.transformFormToUpdateDto(data);

		return this.apollo
			.mutate<{ updatePricelist: PriceListOutput }>({
				mutation: UPDATE_PRICELIST,
				variables: { input },
			})
			.pipe(
				map(result => {
					if (!result.data?.updatePricelist) {
						throw new Error('Ошибка обновления прайс-листа');
					}
					const raw = result.data.updatePricelist;
					return {
						formData: this.transformBackendToForm(raw),
						raw,
					};
				}),
			);
	}

	/**
	 * Создание прайс-листа в 1С
	 */
	createPricelistIn1C(id: number): Observable<ProductPriceFormData> {
		return this.apollo
			.mutate<{ createPricelistIn1C: PriceListOutput }>({
				mutation: CREATE_PRICELIST_IN_1C,
				variables: { id },
			})
			.pipe(
				map(result => {
					if (!result.data?.createPricelistIn1C) {
						throw new Error('Ошибка создания прайс-листа в 1С');
					}
					return this.transformBackendToForm(result.data.createPricelistIn1C);
				}),
			);
	}

	/**
	 * Нормализация auto_loading_formulas: гарантированно string[] | null
	 */
	private ensureStringArray(value: unknown): string[] | null {
		if (value == null) return null;
		if (Array.isArray(value)) {
			const arr = value.filter((x): x is string => typeof x === 'string');
			return arr.length > 0 ? arr : null;
		}
		if (typeof value === 'string') return value.trim() ? [value.trim()] : null;
		return null;
	}

	/**
	 * Опциональные строки, nullable в БД: пусто в форме → явный null в variables,
	 * иначе Apollo уберёт ключ (undefined) и на бэке поле не обновится.
	 */
	private optionalNullableString(value: string | null | undefined): string | null {
		if (value == null) return null;
		const t = String(value).trim();
		return t === '' ? null : t;
	}

	/**
	 * Минимальная сумма: пусто / 0 / неположительное → явный null в variables (в БД NULL, не "0" и не 0).
	 */
	private optionalNullableMinSum(value: string | number | null | undefined): string | null {
		if (value === null || value === undefined) return null;
		if (typeof value === 'number') {
			if (Number.isNaN(value) || value <= 0) return null;
			return String(value);
		}
		const t = String(value).trim();
		if (t === '') return null;
		const n = Number(t.replace(',', '.'));
		if (Number.isNaN(n) || n <= 0) return null;
		return t;
	}

	/** Массив формул: null / пустой → null, чтобы сбросить в БД */
	private optionalNullableStringArray(value: string[] | null | undefined): string[] | null {
		if (value == null) return null;
		const arr = value.map(s => String(s).trim()).filter(Boolean);
		return arr.length === 0 ? null : arr;
	}

	private optionalNullableInt(value: number | string | null | undefined): number | null {
		if (value === null || value === undefined || value === '') return null;
		const num = typeof value === 'string' ? parseInt(value, 10) : value;
		return Number.isNaN(num) ? null : num;
	}

	private optionalNullableFloat(value: number | string | null | undefined): number | null {
		if (value === null || value === undefined || value === '') return null;
		const num = typeof value === 'string' ? parseFloat(value) : value;
		return Number.isNaN(num) ? null : num;
	}

	private normalizeAutoLoadEmailRule(rule: unknown): AutoLoadEmailRule | null {
		if (!rule || typeof rule !== 'object') return null;

		const candidate = rule as { type?: unknown; value?: unknown };
		if (
			typeof candidate.type !== 'string' ||
			!this.autoLoadEmailMatchTypes.includes(candidate.type as AutoLoadEmailMatchType)
		) {
			return null;
		}

		const value = typeof candidate.value === 'string' ? candidate.value.trim() : '';
		if (!value) return null;

		return {
			type: candidate.type as AutoLoadEmailMatchType,
			value,
		};
	}

	private normalizeAutoLoadEmailSettings(value: unknown): AutoLoadEmailSettings | null {
		if (!value || typeof value !== 'object') return null;

		const candidate = value as {
			title?: unknown;
			fileName?: unknown;
		};

		const normalized: AutoLoadEmailSettings = {
			title: this.normalizeAutoLoadEmailRule(candidate.title),
			fileName: this.normalizeAutoLoadEmailRule(candidate.fileName),
		};

		return normalized.title || normalized.fileName ? normalized : null;
	}

	/**
	 * Преобразование данных из Backend в формат формы
	 */
	private transformBackendToForm(backend: PriceListOutput): ProductPriceFormData {
		return {
			id: backend.id,
			name: backend.name,
			department_id: backend.departmentId || 0,
			price_code1c: backend.priceCode1c || '',
			status: backend.status,
			update_days: backend.updateDays || 0,
			delivery_days: backend.deliveryDays || 0, // Обрабатываем nullable
			multiplicity_sale_template_id: backend.multiplicitySaleTemplateId || 0,
			currency_value: backend.currencyValue || null,
			currency_id: backend.currencyId,
			type_id: backend.typeId || 0, // Оставляем как number, соответствует типу в ProductPriceFormData
			coef: backend.coef,
			trusted: backend.trusted ?? false,
			delivery_prob: backend.deliveryProb || null,
			delivery_prob_id: backend.deliveryProbId || null,
			min_sum: backend.minSum || null,
			auto_loading_formulas: this.ensureStringArray(backend.autoLoadingFormulas),
			auto_loading_email: backend.autoLoadingEmail || null,
			auto_loading_enabled: backend.autoLoadingEnabled || false,
			auto_load_email_settings: this.normalizeAutoLoadEmailSettings(
				backend.autoLoadEmailSettings,
			),
			upload_mapping_art: backend.uploadMapping?.[0] ?? 1,
			upload_mapping_brand: backend.uploadMapping?.[1] ?? 2,
			upload_mapping_name: backend.uploadMapping?.[2] ?? 3,
			upload_mapping_price: backend.uploadMapping?.[3] ?? 4,
			upload_mapping_qty: backend.uploadMapping?.[4] ?? 5,
			onecId: backend.onecId || null,
			contractor_id:
				'contractorId' in backend
					? ((backend as { contractorId?: number | null }).contractorId ?? null)
					: null,
		};
	}

	/**
	 * Преобразование данных формы в PricelistCreateInput
	 */
	private transformFormToCreateDto(form: ProductPriceFormData): PricelistCreateInput {
		// Вспомогательная функция для преобразования в число (обязательные числовые поля)
		const toInt = (value: number | string | null | undefined): number | undefined => {
			if (value === null || value === undefined) return undefined;
			const num = typeof value === 'string' ? parseInt(value, 10) : value;
			return isNaN(num) ? undefined : num;
		};

		return {
			name: form.name,
			departmentId: toInt(form.department_id) || 0,
			priceCode1c: this.optionalNullableString(form.price_code1c),
			status: form.status,
			updateDays: toInt(form.update_days),
			deliveryDays: toInt(form.delivery_days) || 0,
			multiplicitySaleTemplateId: toInt(form.multiplicity_sale_template_id) || 0,
			currencyId: this.optionalNullableString(form.currency_id) ?? 'RUB',
			currencyValue: this.optionalNullableFloat(form.currency_value),
			typeId: toInt(form.type_id) || 0,
			coef: typeof form.coef === 'string' ? parseFloat(form.coef) : form.coef,
			trusted: form.trusted === null ? null : form.trusted,
			deliveryProb: this.optionalNullableInt(form.delivery_prob),
			deliveryProbId: this.optionalNullableInt(form.delivery_prob_id),
			minSum: this.optionalNullableMinSum(form.min_sum),
			autoLoadingFormulas: this.optionalNullableStringArray(form.auto_loading_formulas),
			autoLoadingEmail: this.optionalNullableString(form.auto_loading_email),
			autoLoadingEnabled:
				form.auto_loading_enabled === null ? null : form.auto_loading_enabled,
			autoLoadEmailSettings: this.normalizeAutoLoadEmailSettings(
				form.auto_load_email_settings,
			),
			uploadMapping: [
				toInt(form.upload_mapping_art) ?? 1,
				toInt(form.upload_mapping_brand) ?? 2,
				toInt(form.upload_mapping_name) ?? 3,
				toInt(form.upload_mapping_price) ?? 4,
				toInt(form.upload_mapping_qty) ?? 5,
			],
			onecId: this.optionalNullableString(form.onecId),
			contractorId: this.optionalNullableInt(form.contractor_id),
		} as PricelistCreateInput;
	}

	/**
	 * Преобразование данных формы в PriceListUpdateInput
	 */
	private transformFormToUpdateDto(form: ProductPriceFormData): PriceListUpdateInput {
		// Числа обязательных полей (без смысла «очистить в null» через пустую строку)
		const toInt = (value: number | string | null | undefined): number | undefined => {
			if (value === null || value === undefined) return undefined;
			const num = typeof value === 'string' ? parseInt(value, 10) : value;
			return isNaN(num) ? undefined : num;
		};

		return {
			id: toInt(form.id) || 0,
			name: form.name,
			departmentId: toInt(form.department_id),
			priceCode1c: this.optionalNullableString(form.price_code1c),
			status: form.status,
			updateDays: toInt(form.update_days),
			deliveryDays: toInt(form.delivery_days),
			multiplicitySaleTemplateId: toInt(form.multiplicity_sale_template_id),
			currencyId: this.optionalNullableString(form.currency_id),
			currencyValue: this.optionalNullableFloat(form.currency_value),
			typeId: toInt(form.type_id),
			coef: typeof form.coef === 'string' ? parseFloat(form.coef) : form.coef,
			trusted: form.trusted === null ? null : form.trusted,
			deliveryProb: this.optionalNullableInt(form.delivery_prob),
			deliveryProbId: this.optionalNullableInt(form.delivery_prob_id),
			minSum: this.optionalNullableMinSum(form.min_sum),
			autoLoadingFormulas: this.optionalNullableStringArray(form.auto_loading_formulas),
			autoLoadingEmail: this.optionalNullableString(form.auto_loading_email),
			autoLoadingEnabled:
				form.auto_loading_enabled === null ? null : form.auto_loading_enabled,
			autoLoadEmailSettings: this.normalizeAutoLoadEmailSettings(
				form.auto_load_email_settings,
			),
			uploadMapping: [
				toInt(form.upload_mapping_art) ?? 1,
				toInt(form.upload_mapping_brand) ?? 2,
				toInt(form.upload_mapping_name) ?? 3,
				toInt(form.upload_mapping_price) ?? 4,
				toInt(form.upload_mapping_qty) ?? 5,
			],
			onecId: this.optionalNullableString(form.onecId),
			contractorId: this.optionalNullableInt(form.contractor_id),
		} as PriceListUpdateInput;
	}
}
