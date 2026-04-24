import { EntityRepository } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BasketEntity } from './basket.entity';
import { AccountEntity } from '../account/account.entity';
// Basket and Item models moved to apps/back, using interfaces instead
import { ItemEntity } from '../item/item.entity';
import {
	BasketInterface,
	ItemInterface,
	RemoveItemFromBasketResult,
	UpdateBasketItemResult,
} from './basket.interface';
import { OfferCalculationService } from '../offer/offer-calculation.service';
import { OfferEntity } from '../offer/offer.entity';
import { ItemStatusEntity } from '../item/item-status.entity';
import { HitEntity } from '../hit/hit.entity';
import { OfferCalculatedInterface } from '../offer/offer-calculated.interface';
import { OfferFacade } from '../offer/offer.facade';
import { UserEntity } from '../user/user.entity';

type BasketQuantityValidationParams = {
	qty: number;
	multyQty?: number | null;
	rest?: number | null;
};

@Injectable()
export class BasketService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(BasketEntity) private basketRepo: EntityRepository<BasketEntity>,
		@InjectRepository(OfferEntity) private offerRepo: EntityRepository<OfferEntity>,
		@InjectRepository(ItemStatusEntity)
		private itemStatusRepo: EntityRepository<ItemStatusEntity>,
		@InjectRepository(HitEntity) private hitRepo: EntityRepository<HitEntity>,
		@InjectRepository(ItemEntity) private itemRepo: EntityRepository<ItemEntity>,
		private readonly offerCalculationService: OfferCalculationService,
		private readonly offerFacade: OfferFacade,
	) {}

	getRepo() {
		return this.basketRepo;
	}

	createQb() {
		return this.em.createQueryBuilder(BasketEntity);
	}

	async findAll(): Promise<BasketEntity[]> {
		return this.basketRepo.findAll();
	}

	private mapItemToModel(item: ItemEntity): ItemInterface {
		return {
			id: item.id,
			quantity: item.qty || 0,
			productId: item.offer?.id,
			name: item.offer?.name,
			price: item.price,
			sum: item.price * (item.qty || 0),
			avia: item.avia,
			isActual: true,
			dateCreate: item.dateCreate,
			hitId: item.hit?.id,
		};
	}

	private mapBasketToModel(basket: BasketEntity): BasketInterface {
		return {
			id: basket.id,
			title: basket.title,
			dc: basket.dc,
			status: basket.status,
			active: basket.active,
			ownerId: basket.ownerId,
			visible: basket.visible,
			numberListId: basket.numberListId,
			offers: [],
		};
	}

	private mapNewBasketToModel(basket: BasketEntity): BasketInterface {
		return {
			id: basket.id,
			title: basket.title,
			dc: basket.dc,
			status: basket.status,
			active: basket.active,
			ownerId: basket.ownerId,
			visible: basket.visible,
			numberListId: basket.numberListId,
			offers: [],
		};
	}

	/**
	 * Сумма корзины: позиции по базовой цене + авиа по направлениям (одна доплата на department).
	 */
	private calculateBasketSum(offers: OfferCalculatedInterface[]): number {
		const itemsSum = offers.reduce((acc, offer) => {
			const qty = offer.basketItem?.quantity ?? 0;
			const price = offer.basketItem?.price ?? offer.prices?.price ?? 0;
			return acc + price * qty;
		}, 0);
		const aviaByDepartment = new Map<number, number>();
		for (const offer of offers) {
			if (offer.basketItem?.avia !== true) continue;
			const aviaPrice = offer.delivery?.aviaPrice;
			if (aviaPrice == null || Number(aviaPrice) <= 0) continue;
			const deptId = offer.pricelist?.departmentId ?? offer.pricelist?.id;
			if (deptId != null && !aviaByDepartment.has(deptId)) {
				aviaByDepartment.set(deptId, Number(aviaPrice));
			}
		}
		const aviaTotal = [...aviaByDepartment.values()].reduce((a, b) => a + b, 0);
		return itemsSum + aviaTotal;
	}

	async findAllForAccount(account: AccountEntity): Promise<BasketInterface[]> {
		const baskets = await this.basketRepo.find(
			{
				status: 1,
				account,
			},
			{
				populate: ['items', 'items.offer'],
			},
		);

		const calculatedOffersResults = await Promise.all(
			baskets.map(basket => this.getCalculatedOffersForBasket(basket, account)),
		);

		return baskets.map((basket, index) => {
			const offers = calculatedOffersResults[index];
			const sum = this.calculateBasketSum(offers);
			return {
				...this.mapBasketToModel(basket),
				offers,
				sum,
			};
		});
	}

	async findAllForAccountEnsuringFirstWorkingBasket(
		account: AccountEntity,
	): Promise<BasketInterface[]> {
		const baskets = await this.findAllForAccount(account);
		if (baskets.length > 0) {
			return baskets;
		}

		const createdBasket = await this.create(account, { visible: true });
		return [{ ...createdBasket, sum: 0 }];
	}

	async findOneForAccount(id: number, account: AccountEntity): Promise<BasketInterface | null> {
		const basket = await this.basketRepo.findOne(
			{
				id,
				account,
			},
			{
				populate: ['items', 'items.offer', 'items.hit'],
			},
		);

		if (!basket) {
			return null;
		}

		const calculatedOffers = await this.getCalculatedOffersForBasket(basket, account);
		const sum = this.calculateBasketSum(calculatedOffers);

		return {
			...this.mapBasketToModel(basket),
			offers: calculatedOffers,
			sum,
		};
	}

	private async getCalculatedOffersForBasket(
		basket: BasketEntity,
		account: AccountEntity,
	): Promise<OfferCalculatedInterface[]> {
		const offers = await this.offerFacade.filter({
			basketIds: [basket.id],
		});
		return this.offerCalculationService.calculatedOffers({
			offers,
			account,
			basket,
		});
	}

	async getBaskets(account: AccountEntity): Promise<BasketInterface[]> {
		const baskets = await this.basketRepo.find(
			{
				account,
				status: 1,
			},
			{
				populate: ['items', 'items.offer'],
			},
		);

		const calculatedOffersResults = await Promise.all(
			baskets.map(basket => this.getCalculatedOffersForBasket(basket, account)),
		);

		return baskets.map((basket, index) => ({
			id: basket.id,
			title: basket.title,
			dc: basket.dc,
			status: basket.status,
			active: basket.active,
			ownerId: basket.ownerId,
			visible: basket.visible,
			numberListId: basket.numberListId,
			offers: calculatedOffersResults[index],
		}));
	}

	getBasketQuantityValidation(params: BasketQuantityValidationParams): {
		isAllowed: boolean;
		isLastRemainder: boolean;
		message?: string;
	} {
		const qty = params.qty;
		const multyQty = params.multyQty && params.multyQty > 0 ? params.multyQty : 1;
		const rest = params.rest && params.rest > 0 ? params.rest : null;
		const isLastRemainder = rest !== null && qty === rest;
		const isAllowed = qty % multyQty === 0 || isLastRemainder;

		if (isAllowed) {
			return { isAllowed: true, isLastRemainder };
		}

		const canUseLastRemainder = rest !== null && rest % multyQty !== 0;
		return {
			isAllowed: false,
			isLastRemainder: false,
			message: canUseLastRemainder
				? `Количество должно быть кратно ${multyQty} или равно последнему остатку ${rest}`
				: `Количество должно быть кратно ${multyQty}`,
		};
	}

	assertAllowedBasketQuantity(params: BasketQuantityValidationParams): void {
		const validation = this.getBasketQuantityValidation(params);
		if (!validation.isAllowed) {
			throw new BadRequestException(validation.message);
		}
	}

	async create(
		account: AccountEntity,
		input: { title?: string; visible?: boolean },
	): Promise<BasketInterface> {
		const basket = new BasketEntity();
		basket.account = account;
		basket.title = input.title;
		basket.visible = input.visible ?? true;
		basket.ownerId = account.id.toString();
		basket.dc = new Date();
		basket.status = 1;
		basket.active = true;

		console.log('Basket before save:', basket);
		await this.em.persistAndFlush(basket);
		console.log('Basket after save:', basket);

		return this.mapNewBasketToModel(basket);
	}

	/**
	 * Удаляет корзину и все её позиции (items со статусом B.).
	 */
	async deleteBasket(account: AccountEntity, basketId: number): Promise<boolean> {
		const basket = await this.basketRepo.findOne({ id: basketId, account });
		if (!basket) {
			throw new NotFoundException(`Корзина с id ${basketId} не найдена`);
		}

		const items = await this.itemRepo.find(
			{
				basket,
				status: { code: 'B.' },
			},
			{ populate: ['status'] },
		);
		if (items.length > 0) {
			await this.em.removeAndFlush(items);
		}
		await this.em.removeAndFlush(basket);
		return true;
	}

	async addItem(
		account: AccountEntity,
		basketId: number,
		offerId: number,
		hitId: number,
		qty: number,
		price: number,
		avia?: boolean,
	): Promise<ItemInterface> {
		const [hit, basket, offer, status] = await Promise.all([
			this.hitRepo.findOne(hitId),
			this.basketRepo.findOne({ id: basketId, account }),
			this.offerRepo.findOne(offerId),
			this.itemStatusRepo.findOne({ code: 'B.' }), // Статус для товаров в корзине
		]);

		if (!basket) {
			throw new NotFoundException(`Basket with id ${basketId} not found`);
		}

		if (!offer) {
			throw new NotFoundException(`Offer with id ${offerId} not found`);
		}

		if (!status) {
			throw new NotFoundException(`Item status with code 'B.' not found`);
		}

		const item = new ItemEntity();
		item.basket = basket;
		item.offer = offer;
		item.account = account;
		item.hit = hit;
		item.qty = qty;
		item.price = price;
		item.avia = avia || false;
		item.dateCreate = new Date();
		item.status = status;

		await this.em.persistAndFlush(item);

		return this.mapItemToModel(item);
	}

	public async getItemsInBasketByOfferIds(
		basket: BasketEntity | null,
		offerIds: number[],
	): Promise<ItemEntity[]> {
		if (!basket || !offerIds.length) return [];
		return this.itemRepo.find(
			{
				basket,
				offer: { id: { $in: offerIds } },
				status: { code: 'B.' },
			},
			{ populate: ['offer'] },
		);
	}

	/**
	 * Добавляет товар в корзину с бизнес-проверками (inSale, кратность, цена)
	 * Все проверки и параметры берутся только через calculatedOffers!
	 */
	async addItemWithChecks(
		account: AccountEntity,
		user: UserEntity | null,
		basketId: number,
		offerId: number,
		hitId: number,
		qty: number,
		price: number,
		avia?: boolean,
		ignoreMultyQty?: boolean,
	): Promise<ItemInterface> {
		// Получаем оффер (для передачи в calculatedOffers)
		const offers = await this.offerFacade.filter({ ids: [offerId] });
		const offer = offers[0];
		if (!offer) throw new NotFoundException('Товар не найден');

		// Получаем актуальные данные через calculatedOffers
		const offersCalculated = await this.offerCalculationService.calculatedOffers({
			offers: [offer],
			account,
		});
		const calculated = offersCalculated[0];
		if (!calculated) throw new Error('Не удалось рассчитать параметры предложения');

		// Проверка inSale
		if (!calculated.inSale) throw new Error('Позиция не продаётся');

		// Проверка кратности (пропускаем если ignoreMultyQty = true)
		if (!ignoreMultyQty) {
			this.assertAllowedBasketQuantity({
				qty,
				multyQty: calculated.multyQty,
				rest: calculated.rest,
			});
		}

		// Проверка цены
		let finalPrice: number;
		if (user) {
			finalPrice = price;
		} else {
			finalPrice = calculated.prices.price;
		}

		// Добавляем в корзину
		return await this.addItem(account, basketId, offerId, hitId, qty, finalPrice, avia);
	}

	/**
	 * Удаляет товар из корзины по offerId и basketId. Возвращает basketItemId для подписки.
	 */
	async removeItemFromBasket(
		account: AccountEntity,
		basketId: number,
		offerId: number,
	): Promise<RemoveItemFromBasketResult> {
		const basket = await this.basketRepo.findOne({ id: basketId, account });
		if (!basket) {
			throw new NotFoundException(`Корзина с id ${basketId} не найдена`);
		}

		const offer = await this.offerRepo.findOne(offerId);
		if (!offer) {
			throw new NotFoundException(`Товар с id ${offerId} не найден`);
		}

		const items = await this.itemRepo.find(
			{
				basket,
				offer,
				status: { code: 'B.' },
			},
			{ populate: ['status'] },
		);

		if (items.length === 0) {
			throw new NotFoundException(`Товар с id ${offerId} не найден в корзине ${basketId}`);
		}

		const basketItemId = items[0].id;
		await this.em.removeAndFlush(items);

		return { removed: true, basketItemId };
	}

	/**
	 * Обновляет товар в корзине (количество, цену, флаг авиа) с бизнес-проверками (inSale, кратность)
	 * Все проверки и параметры берутся только через calculatedOffers!
	 */
	async updateBasketItem(
		account: AccountEntity,
		itemId: number,
		price: number,
		qty: number,
		avia?: boolean,
	): Promise<UpdateBasketItemResult> {
		// Находим товар в корзине по itemId
		const item = await this.itemRepo.findOne(
			{
				id: itemId,
				status: { code: 'B.' },
			},
			{
				populate: ['basket', 'offer', 'status'],
			},
		);

		if (!item) {
			throw new NotFoundException(`Товар с id ${itemId} не найден в корзине`);
		}

		const basketId = item.basket?.id ?? 0;
		const offerId = item.offer?.id ?? 0;

		// Получаем оффер (для передачи в calculatedOffers)
		const offers = await this.offerFacade.filter({ ids: [item.offer.id] });
		const offer = offers[0];
		if (!offer) throw new NotFoundException('Товар не найден');

		// Получаем актуальные данные через calculatedOffers
		const offersCalculated = await this.offerCalculationService.calculatedOffers({
			offers: [offer],
			account,
		});
		const calculated = offersCalculated[0];
		if (!calculated) throw new Error('Не удалось рассчитать параметры предложения');

		// Проверка inSale
		if (!calculated.inSale) throw new Error('Позиция не продаётся');

		// Проверка кратности
		this.assertAllowedBasketQuantity({
			qty,
			multyQty: calculated.multyQty,
			rest: calculated.rest,
		});

		// Если количество 0, удаляем товар из корзины
		if (qty <= 0) {
			const basketItemId = item.id;
			await this.em.removeAndFlush(item);
			return { item: null, basketId, offerId, basketItemId };
		}

		// Обновляем количество, цену и флаг авиа
		item.qty = qty;
		item.price = price;
		if (avia !== undefined) {
			item.avia = avia;
		}

		await this.em.flush();
		return { item: this.mapItemToModel(item), basketId, offerId };
	}
}
