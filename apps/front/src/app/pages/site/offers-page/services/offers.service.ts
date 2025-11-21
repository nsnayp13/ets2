import { inject, Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
	GET_OFFERS,
	GET_PRODUCT_CROSSES,
	GET_PRODUCT_OFFER,
	GET_PRODUCT_SEARCH,
} from '../offers.graphql';
import {
	OfferCalculated,
	ProductOffer,
	ProductOutput,
	ProductSearch,
} from '@common/back-gql/graphql';
import { NotificationToastService } from '@shared/services/notification-toast.service';

export interface ProductOfferVariables {
	productId: number;
	hitId: number;
	basketId?: number;
}

export interface OffersVariables {
	productId: number;
	hitId: number;
	basketId?: number;
	inStock?: boolean;
	pricelistIds?: number[];
	productIdOnly?: number;
}

@Injectable({
	providedIn: 'root',
})
export class OffersService {
	private readonly apollo = inject(Apollo);
	private readonly notificationToastService = inject(NotificationToastService);

	watchProductSearchList(query?: string, type = 0) {
		return this.apollo
			.watchQuery<{ productSearch: ProductSearch[] }>({
				query: GET_PRODUCT_SEARCH,
				variables: {
					query: query,
					type,
				},
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(map(result => result.data.productSearch));
	}

	getProductSearch(query?: string, type = 0): Observable<ProductSearch[]> {
		return this.watchProductSearchList(query, type);
	}

	/**
	 * Получает данные о товаре с предложениями, альтернативами, комплектами и изображениями
	 */
	getProductOffer(variables: ProductOfferVariables): Observable<ProductOffer> {
		return this.apollo
			.watchQuery<{ productOffer: ProductOffer }>({
				query: GET_PRODUCT_OFFER,
				variables,
				errorPolicy: 'all',
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(
				map(result => {
					if (result.errors && result.errors.length > 0) {
						throw new Error(result.errors[0].message);
					}

					if (!result.data) {
						throw new Error('Данные не найдены');
					}

					if (!result.data.productOffer) {
						throw new Error('Данные товара не найдены');
					}

					return result.data.productOffer;
				}),
			);
	}

	/**
	 * Получает данные о товаре Оффере
	 */
	getProductOfferList(
		productId: string,
		hitId: string,
		basketId?: string,
	): Observable<ProductOffer> {
		const productIdNum = parseInt(productId, 10);
		const hitIdNum = parseInt(hitId, 10);
		const basketIdNum = basketId ? parseInt(basketId, 10) : undefined;

		if (isNaN(productIdNum) || isNaN(hitIdNum)) {
			const errorMsg = `Неверные параметры: productId=${productId}, hitId=${hitId}`;
			throw new Error(errorMsg);
		}

		return this.getProductOffer({
			productId: productIdNum,
			hitId: hitIdNum,
			basketId: basketIdNum,
		}).pipe(
			catchError(error => {
				const contextError = new Error(
					`Ошибка получения данных товара (productId: ${productId}, hitId: ${hitId}): ${error.message}`,
				);

				this.notificationToastService.addToast(
					'Ошибка получения данных товара, обратитесь к администратору',
					'error',
				);

				throw contextError;
			}),
		);
	}

	/**
	 * Получает offers без kits, images, alternatives и других данных
	 * Оптимизированный запрос для правой панели
	 */
	getOffers(
		productId: string,
		hitId: string,
		basketId?: string,
		inStock?: boolean,
		pricelistIds?: number[],
		productIdOnly?: number,
	): Observable<OfferCalculated[]> {
		const productIdNum = parseInt(productId, 10);
		const hitIdNum = parseInt(hitId, 10);
		const basketIdNum = basketId ? parseInt(basketId, 10) : undefined;
		const productIdOnlyNum = productIdOnly ? parseInt(String(productIdOnly), 10) : undefined;

		if (isNaN(productIdNum) || isNaN(hitIdNum)) {
			const errorMsg = `Неверные параметры: productId=${productId}, hitId=${hitId}`;
			throw new Error(errorMsg);
		}

		return this.apollo
			.watchQuery<{ offersCalculated: OfferCalculated[] }>({
				query: GET_OFFERS,
				variables: {
					productId: productIdNum,
					hitId: hitIdNum,
					basketId: basketIdNum,
					inStock,
					pricelistIds,
					productIdOnly: productIdOnlyNum,
				},
				errorPolicy: 'all',
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(
				map(result => {
					if (result.errors && result.errors.length > 0) {
						throw new Error(result.errors[0].message);
					}

					if (!result.data) {
						throw new Error('Данные не найдены');
					}

					return result.data.offersCalculated || [];
				}),
				catchError(error => {
					const contextError = new Error(
						`Ошибка получения offers (productId: ${productId}, hitId: ${hitId}): ${error.message}`,
					);

					this.notificationToastService.addToast(
						'Ошибка получения предложений, обратитесь к администратору',
						'error',
					);

					throw contextError;
				}),
			);
	}

	getProductsCrosses(productId: string, hasCatalogs = true) {
		const productIdNum = Number(productId);

		if (isNaN(productIdNum)) {
			throw new Error('Invalid product ID');
		}

		return this.apollo
			.watchQuery<{ product: ProductOutput }>({
				query: GET_PRODUCT_CROSSES,
				variables: {
					productId: productIdNum,
					hasCatalogs,
				},
				errorPolicy: 'all',
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(
				map(result =>
					// Преобразуем в { label, value } для select
					result.data.product.crosses.map(cross => ({
						label: `${cross.brand.code} ${cross.oem}`,
						value: String(cross.id),
					})),
				),
			);
	}
}
