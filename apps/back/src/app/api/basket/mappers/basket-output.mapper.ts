import type { ItemInterface } from '@ets/service';
import type { OfferCalculatedInterface } from '@ets/service';
import type { OfferCalculatedType } from '../../offer-calculated/offer-calculated.type';
import type { ItemModel } from '../model/item.model';

function toDate(value: Date | string | null | undefined): Date | undefined {
	if (value == null) return undefined;
	return value instanceof Date ? value : new Date(value);
}

/**
 * Маппер сущностей корзины в выходной формат для GraphQL (резолвер + подписки).
 * Один источник правды для формы BasketItemAddedOutput / BasketItemUpdatedOutput и для полей offers в BasketModel.
 */

/**
 * Преобразует ItemInterface (сервис) в форму ItemModel для GraphQL.
 */
export function mapItemToItemModel(item: ItemInterface): ItemModel {
	return {
		id: item.id,
		quantity: item.quantity,
		productId: item.productId,
		name: item.name,
		price: item.price,
		sum: item.sum,
		dateCreate: toDate(item.dateCreate),
		isActual: item.isActual,
		avia: item.avia,
		hitId: item.hitId,
	};
}

/**
 * Преобразует OfferCalculatedInterface (сервис) в форму OfferCalculated для GraphQL.
 * Используется в Query baskets/basket и в подписках basketItemAdded / basketItemUpdated.
 */
export function mapOfferCalculatedToOutput(offer: OfferCalculatedInterface): OfferCalculatedType {
	return {
		id: offer.id,
		productId: offer.productId,
		name: offer.name,
		brand: offer.brand,
		crossGroupId: offer.crossGroupId,
		rest: offer.rest,
		inSale: offer.inSale,
		isActual: offer.isActual,
		loyaltyScope: offer.loyaltyScope,
		multyQty: offer.multyQty,
		weight: offer.weight,
		dimensions: offer.dimensions ?? null,
		oem: offer.oem,
		hitId: offer.hitId,
		basketItem: offer.basketItem ? mapItemToItemModel(offer.basketItem) : undefined,
		delivery: {
			srok: offer.delivery.srok,
			aviaSrok: offer.delivery.aviaSrok,
			aviaPrice: offer.delivery.aviaPrice,
		},
		pricelist: {
			id: offer.pricelist.id,
			departmentId: offer.pricelist.departmentId,
			isEts: offer.pricelist.isEts,
			probability: offer.pricelist.probability,
			name: offer.pricelist.name,
			shortName: offer.pricelist.shortName,
		},
		prices: {
			price: offer.prices.price,
			specialPrice: offer.prices.specialPrice,
			priceOrigin: offer.prices.priceOrigin,
			rivalPrices: offer.prices.rivalPrices.map((r) => ({ name: r.name, price: r.price })),
		},
	};
}
