import { Injectable } from '@angular/core';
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
import { PriceListModel, CreatePricelistDto, UpdatePricelistDto } from '@common/back-gql/graphql';

@Injectable({
	providedIn: 'root',
})
export class PricelistBackendService {
	constructor(private apollo: Apollo) {}

	/**
	 * Получение одного прайс-листа по ID
	 */
	getPricelist(id: number): Observable<ProductPriceFormData> {
		return this.apollo
			.query<{ pricelist: PriceListModel }>({
				query: GET_PRICELIST,
				variables: { id },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => this.transformBackendToForm(result.data.pricelist)));
	}

	/**
	 * Получение всех прайс-листов
	 */
	getPricelists(): Observable<ProductPriceFormData[]> {
		return this.apollo
			.query<{ pricelists: PriceListModel[] }>({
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
	 */
	createPricelist(data: ProductPriceFormData): Observable<ProductPriceFormData> {
		const input = this.transformFormToCreateDto(data);

		return this.apollo
			.mutate<{ createPricelist: PriceListModel }>({
				mutation: CREATE_PRICELIST,
				variables: { input },
			})
			.pipe(
				map(result => {
					if (!result.data?.createPricelist) {
						throw new Error('Ошибка создания прайс-листа');
					}
					return this.transformBackendToForm(result.data.createPricelist);
				}),
			);
	}

	/**
	 * Обновление существующего прайс-листа
	 */
	updatePricelist(data: ProductPriceFormData): Observable<ProductPriceFormData> {
		const input = this.transformFormToUpdateDto(data);

		return this.apollo
			.mutate<{ updatePricelist: PriceListModel }>({
				mutation: UPDATE_PRICELIST,
				variables: { input },
			})
			.pipe(
				map(result => {
					if (!result.data?.updatePricelist) {
						throw new Error('Ошибка обновления прайс-листа');
					}
					return this.transformBackendToForm(result.data.updatePricelist);
				}),
			);
	}

	/**
	 * Создание прайс-листа в 1С
	 */
	createPricelistIn1C(id: number): Observable<ProductPriceFormData> {
		return this.apollo
			.mutate<{ createPricelistIn1C: PriceListModel }>({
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
	 * Преобразование данных из Backend в формат формы
	 */
	private transformBackendToForm(backend: PriceListModel): ProductPriceFormData {
		return {
			id: backend.id,
			name: backend.name,
			partner_id: backend.partnerId,
			price_code1c: backend.priceCode1c || '',
			status: backend.status,
			update_days: backend.updateDays || 0,
			delivery_days: backend.deliveryDays || 0, // Обрабатываем nullable
			multiplicity_sale_template_id: backend.multiplicitySaleTemplateId,
			currency_value: null, // Это поле не используется в Backend
			currency_id: backend.currencyId,
			type: backend.type || 0, // Оставляем как number, соответствует типу в ProductPriceFormData
			coef: backend.coef,
			trusted: backend.trusted || null,
			delivery_prob: backend.deliveryProb || null,
			delivery_prob_id: backend.deliveryProbId || null,
			min_sum: backend.minSum || null,
			auto_loading_formulas: backend.autoLoadingFormulas || null,
			auto_loading_email: backend.autoLoadingEmail || null,
			auto_loading_enabled: backend.autoLoadingEnabled || null,
			onecId: backend.onecId || null,
		};
	}

	/**
	 * Преобразование данных формы в CreatePricelistDto
	 */
	private transformFormToCreateDto(form: ProductPriceFormData): CreatePricelistDto {
		return {
			name: form.name,
			partnerId: form.partner_id || 0,
			priceCode1c: form.price_code1c || undefined,
			status: form.status,
			updateDays: form.update_days || undefined,
			deliveryDays: form.delivery_days,
			multiplicitySaleTemplateId: form.multiplicity_sale_template_id || 0,
			currencyId: form.currency_id || 'RUB',
			type: form.type, // Передаем как есть (number), соответствует типу в DTO
			coef: form.coef,
			trusted: form.trusted || undefined,
			deliveryProb: form.delivery_prob || undefined,
			deliveryProbId: form.delivery_prob_id || undefined,
			minSum: form.min_sum || undefined,
			autoLoadingFormulas: form.auto_loading_formulas || undefined,
			autoLoadingEmail: form.auto_loading_email || undefined,
			autoLoadingEnabled:
				form.auto_loading_enabled !== null ? form.auto_loading_enabled : undefined,
			onecId: form.onecId || undefined,
		};
	}

	/**
	 * Преобразование данных формы в UpdatePricelistDto
	 */
	private transformFormToUpdateDto(form: ProductPriceFormData): UpdatePricelistDto {
		return {
			id: form.id || 0,
			name: form.name,
			partnerId: form.partner_id || undefined,
			priceCode1c: form.price_code1c || undefined,
			status: form.status,
			updateDays: form.update_days || undefined,
			deliveryDays: form.delivery_days,
			multiplicitySaleTemplateId: form.multiplicity_sale_template_id || undefined,
			currencyId: form.currency_id || undefined,
			type: form.type, // Передаем как есть (number), соответствует типу в DTO
			coef: form.coef,
			trusted: form.trusted || undefined,
			deliveryProb: form.delivery_prob || undefined,
			deliveryProbId: form.delivery_prob_id || undefined,
			minSum: form.min_sum || undefined,
			autoLoadingFormulas: form.auto_loading_formulas || undefined,
			autoLoadingEmail: form.auto_loading_email || undefined,
			autoLoadingEnabled:
				form.auto_loading_enabled !== null ? form.auto_loading_enabled : undefined,
			onecId: form.onecId || undefined,
		};
	}
}
