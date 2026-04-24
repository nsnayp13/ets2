import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import {
	AccountEntity,
	BasketEntity,
	BasketService,
	ItemEntity,
	OrderService,
	ProductService,
} from '@ets/service';
import { KeyEncodeService } from './key-encode.service';
import {
	ExtFindByNumberItemDto,
	ExtFindByNumberResponseDto,
	OfferItemApi1_3Dto,
	ExtGetOffersResponseDto,
	ExtAddToBasketResponseDto,
	ExtGetBasketResponseDto,
	BasketItemDto,
	ExtRemoveBasketItemResponseDto,
	ExtChangeQtyResponseDto,
	ExtBasketClearResponseDto,
	ExtCreateOrderResponseDto,
	ExtCreateOrderErrorDto,
} from './dto';

/** Ключ, хранящийся в закодированном поле key (extFindByNumber → extGetOffers) */
interface HitKey {
	hitId: number;
	productId: number;
}

/** Ключ предложения offerKey (extGetOffers → extAddToBasket) */
interface OfferKey {
	offerId: number;
	hitId: number;
}

/** Ключ позиции корзины basketItemKey */
interface BasketItemKey {
	id: number;
}

@Injectable()
export class ExtApiService {
	constructor(
		private readonly em: EntityManager,
		private readonly productService: ProductService,
		private readonly basketService: BasketService,
		private readonly orderService: OrderService,
		private readonly keyEncodeService: KeyEncodeService,
	) {}

	// ─── Helpers ──────────────────────────────────────────────────────────────

	/** Найти или создать API-корзину (title = 'api') для аккаунта */
	private async getOrCreateApiBasket(account: AccountEntity): Promise<BasketEntity> {
		const existing = await this.em.findOne(BasketEntity, {
			account,
			title: 'api',
			status: 1,
		});
		if (existing) return existing;

		const basket = new BasketEntity();
		basket.account = account;
		basket.title = 'api';
		basket.status = 1;
		basket.active = true;
		basket.visible = false;
		basket.ownerId = String(account.id);
		basket.dc = new Date();
		await this.em.persistAndFlush(basket);
		return basket;
	}

	private mapOfferToDto(
		offer: {
			id: number;
			oem?: string;
			brand: string;
			name?: string | null;
			rest: number;
			inSale: boolean;
			prices: { price: number };
			delivery: { srok: number };
			pricelist: { name: string; probability: number };
			multyQty?: number;
			hitId?: number;
		},
		hitIdFallback: number,
		product: { oem: string; brand: string; name?: string },
	): OfferItemApi1_3Dto {
		const hitId = offer.hitId ?? hitIdFallback;
		return {
			offerKey: this.keyEncodeService.encode({ offerId: offer.id, hitId }, 'offerKey'),
			oem: offer.oem ?? product.oem,
			brand: offer.brand ?? product.brand,
			price: offer.prices.price,
			rest: offer.rest > 10 ? '>10' : offer.rest,
			title: offer.name ?? product.name ?? '',
			mult_qty_sale: offer.multyQty ?? null,
			srok: offer.delivery.srok,
			pricelist: {
				title: offer.pricelist.name,
				prob: offer.pricelist.probability,
			},
		};
	}

	// ─── Methods ──────────────────────────────────────────────────────────────

	/**
	 * Поиск артикула. Возвращает список найденных производителей с зашифрованным key.
	 */
	async extFindByNumber(
		account: AccountEntity,
		query: string,
	): Promise<ExtFindByNumberResponseDto> {
		const departmentId = account.department?.id ?? 0;
		const results = await this.productService.searchProducts(
			departmentId,
			query,
			account.id,
		);

		const items: ExtFindByNumberItemDto[] = results.map(r => ({
			oem: r.oem,
			brand: r.brand,
			title: r.name,
			key: this.keyEncodeService.encode({ hitId: r.hitId, productId: r.id }, 'key'),
		}));

		return items;
	}

	/**
	 * Получить список предложений по key из extFindByNumber.
	 */
	async extGetOffers(
		account: AccountEntity,
		key: string,
	): Promise<ExtGetOffersResponseDto | { error: true; code: 400 }> {
		let hitKey: HitKey;
		try {
			hitKey = this.keyEncodeService.decode<HitKey>(key, 'key');
		} catch {
			return { error: true, code: 400 };
		}

		const productOffer = await this.productService.productOffer(
			account,
			hitKey.productId,
			hitKey.hitId,
			undefined,
			false,
			false,
			false,
			false,
			false,
		);

		if (!productOffer.offers?.length) {
			return { error: true, code: 400 };
		}

		const product = productOffer.product;
		return productOffer.offers
			.filter(o => o.inSale)
			.map(o => this.mapOfferToDto(o, hitKey.hitId, product));
	}

	/**
	 * Добавить предложение в API-корзину.
	 */
	async extAddToBasket(
		account: AccountEntity,
		offerKey: string,
		qty: number,
	): Promise<ExtAddToBasketResponseDto> {
		let decoded: OfferKey;
		try {
			decoded = this.keyEncodeService.decode<OfferKey>(offerKey, 'offerKey');
		} catch {
			throw new BadRequestException('Invalid offerKey');
		}

		const basket = await this.getOrCreateApiBasket(account);

		const item = await this.basketService.addItemWithChecks(
			account,
			null,
			basket.id,
			decoded.offerId,
			decoded.hitId,
			qty,
			0,
			false,
			false,
		);

		return {
			basketItemKey: this.keyEncodeService.encode({ id: item.id }, 'basketItemKey'),
		};
	}

	/**
	 * Получить содержимое API-корзины.
	 */
	async extGetBasket(account: AccountEntity): Promise<ExtGetBasketResponseDto> {
		const basketEntity = await this.em.findOne(BasketEntity, {
			account,
			title: 'api',
			status: 1,
		});

		if (!basketEntity) {
			return { items: [] };
		}

		const basket = await this.basketService.findOneForAccount(basketEntity.id, account);
		if (!basket) {
			return { items: [] };
		}

		const items: BasketItemDto[] = basket.offers
			.filter(o => o.basketItem)
			.map(o => ({
				basketItemKey: this.keyEncodeService.encode(
					{ id: o.basketItem!.id },
					'basketItemKey',
				),
				qty: o.basketItem!.quantity,
				price: o.basketItem!.price,
				available: o.inSale,
				dc: o.basketItem!.dateCreate
					? new Date(o.basketItem!.dateCreate).toISOString()
					: new Date().toISOString(),
				offer: this.mapOfferToDto(
					o,
					o.basketItem!.hitId ?? 0,
					{
						oem: o.oem ?? '',
						brand: o.brand,
						name: o.name ?? '',
					},
				),
			}));

		return { items };
	}

	/**
	 * Удалить позицию из API-корзины.
	 */
	async extRemoveBasketItem(
		account: AccountEntity,
		basketItemKey: string,
	): Promise<ExtRemoveBasketItemResponseDto> {
		let decoded: BasketItemKey;
		try {
			decoded = this.keyEncodeService.decode<BasketItemKey>(basketItemKey, 'basketItemKey');
		} catch {
			throw new BadRequestException('Invalid basketItemKey');
		}

		const item = await this.em.findOne(
			ItemEntity,
			{ id: decoded.id, account },
			{ populate: ['basket'] },
		);

		if (!item) {
			throw new NotFoundException('Basket item not found');
		}

		await this.em.removeAndFlush(item);
		return { result: true };
	}

	/**
	 * Изменить количество позиции в API-корзине.
	 */
	async extChangeQty(
		account: AccountEntity,
		basketItemKey: string,
		qty: number,
	): Promise<ExtChangeQtyResponseDto> {
		let decoded: BasketItemKey;
		try {
			decoded = this.keyEncodeService.decode<BasketItemKey>(basketItemKey, 'basketItemKey');
		} catch {
			throw new BadRequestException('Invalid basketItemKey');
		}

		const item = await this.em.findOne(
			ItemEntity,
			{ id: decoded.id, account },
			{ populate: ['status'] },
		);

		if (!item) {
			throw new NotFoundException('Basket item not found');
		}

		await this.basketService.updateBasketItem(account, decoded.id, item.price, qty);
		return [true];
	}

	/**
	 * Полностью очистить API-корзину.
	 */
	async extBasketClear(account: AccountEntity): Promise<ExtBasketClearResponseDto> {
		const basket = await this.em.findOne(BasketEntity, {
			account,
			title: 'api',
			status: 1,
		});

		if (basket) {
			const items = await this.em.find(
				ItemEntity,
				{ basket, account, status: { code: 'B.' } },
				{ populate: ['status'] },
			);
			if (items.length > 0) {
				await this.em.removeAndFlush(items);
			}
		}

		return [true];
	}

	/**
	 * Создать заказ из API-корзины.
	 */
	async extCreateOrder(
		account: AccountEntity,
		comment: string,
	): Promise<ExtCreateOrderResponseDto | ExtCreateOrderErrorDto> {
		const basket = await this.em.findOne(
			BasketEntity,
			{ account, title: 'api', status: 1 },
			{ populate: ['items', 'items.status'] },
		);

		if (!basket) {
			return { error: true, errorCode: 400, description: 'Корзина пуста' };
		}

		const basketItems = basket.items
			.getItems()
			.filter(i => i.status?.code === 'B.');

		if (!basketItems.length) {
			return { error: true, errorCode: 400, description: 'Корзина пуста' };
		}

		const totalSum = this.orderService.calculateOrderTotal(
			basketItems.map(item => ({
				price: item.price,
				qty: item.qty,
			})),
		);
		const minimumOrderValidation = this.orderService.getMinimumOrderValidation({
			account,
			totalSum,
		});
		if (!minimumOrderValidation.isValid) {
			return {
				error: true,
				errorCode: 400,
				description: minimumOrderValidation.message ?? 'Минимальная сумма заказа не достигнута',
			};
		}

		const orderStatus = await this.orderService.getItemStatusOrFail('O.');
		const order = await this.orderService.createPersistedOrderHeader(
			account,
			comment,
			totalSum,
		);

		// Перенести позиции из корзины в заказ
		for (const item of basketItems) {
			item.order = order;
			item.basket = null;
			if (orderStatus) {
				item.status = orderStatus;
			}
		}

		await this.em.flush();
		return [true];
	}
}
