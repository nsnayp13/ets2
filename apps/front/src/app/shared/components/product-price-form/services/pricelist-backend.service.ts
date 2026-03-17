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
import { ProductPriceFormData } from '../product-price-form.interface';
// Импортируем типы из common
import {
	PriceListOutput,
	PricelistCreateInput,
	PriceListUpdateInput,
} from '@common/back-gql/graphql';

@Injectable({
	providedIn: 'root',
})
export class PricelistBackendService {
	private apollo = inject(Apollo);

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
			auto_loading_enabled: backend.autoLoadingEnabled || null,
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
		// Вспомогательная функция для преобразования в число
		const toInt = (value: number | string | null | undefined): number | undefined => {
			if (value === null || value === undefined) return undefined;
			const num = typeof value === 'string' ? parseInt(value, 10) : value;
			return isNaN(num) ? undefined : num;
		};

		return {
			name: form.name,
			departmentId: toInt(form.department_id) || 0,
			priceCode1c: form.price_code1c || undefined,
			status: form.status,
			updateDays: toInt(form.update_days),
			deliveryDays: toInt(form.delivery_days) || 0,
			multiplicitySaleTemplateId: toInt(form.multiplicity_sale_template_id) || 0,
			currencyId: form.currency_id || 'RUB',
			currencyValue:
				form.currency_value !== null && form.currency_value !== undefined
					? typeof form.currency_value === 'string'
						? parseFloat(form.currency_value)
						: form.currency_value
					: undefined,
			typeId: toInt(form.type_id) || 0,
			coef: typeof form.coef === 'string' ? parseFloat(form.coef) : form.coef,
			trusted: form.trusted || undefined,
			deliveryProb: toInt(form.delivery_prob),
			deliveryProbId: toInt(form.delivery_prob_id),
			minSum: form.min_sum || undefined,
			autoLoadingFormulas: form.auto_loading_formulas || undefined,
			autoLoadingEmail: form.auto_loading_email || undefined,
			autoLoadingEnabled:
				form.auto_loading_enabled !== null ? form.auto_loading_enabled : undefined,
			uploadMapping: [
				form.upload_mapping_art ?? 1,
				form.upload_mapping_brand ?? 2,
				form.upload_mapping_name ?? 3,
				form.upload_mapping_price ?? 4,
				form.upload_mapping_qty ?? 5,
			],
			onecId: form.onecId || undefined,
			contractorId: toInt(form.contractor_id),
		} as PricelistCreateInput;
	}

	/**
	 * Преобразование данных формы в PriceListUpdateInput
	 */
	private transformFormToUpdateDto(form: ProductPriceFormData): PriceListUpdateInput {
		// Вспомогательная функция для преобразования в число
		const toInt = (value: number | string | null | undefined): number | undefined => {
			if (value === null || value === undefined) return undefined;
			const num = typeof value === 'string' ? parseInt(value, 10) : value;
			return isNaN(num) ? undefined : num;
		};

		return {
			id: toInt(form.id) || 0,
			name: form.name,
			departmentId: toInt(form.department_id),
			priceCode1c: form.price_code1c || undefined,
			status: form.status,
			updateDays: toInt(form.update_days),
			deliveryDays: toInt(form.delivery_days),
			multiplicitySaleTemplateId: toInt(form.multiplicity_sale_template_id),
			currencyId: form.currency_id || undefined,
			currencyValue:
				form.currency_value !== null && form.currency_value !== undefined
					? typeof form.currency_value === 'string'
						? parseFloat(form.currency_value)
						: form.currency_value
					: undefined,
			typeId: toInt(form.type_id),
			coef: typeof form.coef === 'string' ? parseFloat(form.coef) : form.coef,
			trusted: form.trusted || undefined,
			deliveryProb: toInt(form.delivery_prob),
			deliveryProbId: toInt(form.delivery_prob_id),
			minSum: form.min_sum || undefined,
			autoLoadingFormulas: form.auto_loading_formulas || undefined,
			autoLoadingEmail: form.auto_loading_email || undefined,
			autoLoadingEnabled:
				form.auto_loading_enabled !== null ? form.auto_loading_enabled : undefined,
			uploadMapping: [
				form.upload_mapping_art ?? 1,
				form.upload_mapping_brand ?? 2,
				form.upload_mapping_name ?? 3,
				form.upload_mapping_price ?? 4,
				form.upload_mapping_qty ?? 5,
			],
			onecId: form.onecId || undefined,
			contractorId: toInt(form.contractor_id),
		} as PriceListUpdateInput;
	}
}
