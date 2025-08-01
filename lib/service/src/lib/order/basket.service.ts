import { EntityRepository } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Injectable } from '@nestjs/common';
import { BasketEntity } from './basket.entity';
import { AccountEntity } from '../account/account.entity';
import { BasketModel } from './basket.model';
import { ItemModel } from './item.model';
import { ItemEntity } from './item.entity';
import { OfferCalculationService } from '../offer/offer-calculation.service';
import { OfferEntity } from '../offer/offer.entity';
import { NotFoundException } from '@nestjs/common';
import { ItemStatusEntity } from './item-status.entity';
import { HitEntity } from '../hit/hit.entity';
import { OfferCalculatedType } from '../offer/offer-calculated.type';
import { OfferFacade } from '../offer/offer.facade';
import { UserEntity } from '../user/user.entity';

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

	private mapItemToModel(item: ItemEntity): ItemModel {
		return {
			id: item.id,
			quantity: item.qty || 0,
			productId: item.offer?.id?.toString(),
			name: item.offer?.name,
			price: item.price,
			sum: item.price * (item.qty || 0),
			avia: item.avia,
		};
	}

	private mapBasketToModel(basket: BasketEntity): BasketModel {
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

	private mapNewBasketToModel(basket: BasketEntity): BasketModel {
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

	private calculateBasketSum(offers: any[]): number {
		return offers.reduce((acc, offer) => {
			const qty = offer.basketItem?.quantity ?? 0;
			const price = offer.prices?.price ?? 0;
			return acc + price * qty;
		}, 0);
	}

	async findAllForAccount(account: AccountEntity): Promise<BasketModel[]> {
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

	async findOneForAccount(id: number, account: AccountEntity): Promise<BasketModel | null> {
		const basket = await this.basketRepo.findOne(
			{
				id,
				account,
			},
			{
				populate: ['items', 'items.offer'],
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
	): Promise<OfferCalculatedType[]> {
		const offers = await this.offerFacade.filter({
			basketIds: [basket.id],
		});
		return this.offerCalculationService.calculatedOffers(offers, account, basket);
	}

	async getBaskets(account: AccountEntity): Promise<BasketModel[]> {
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

	async create(
		account: AccountEntity,
		input: { title?: string; visible?: boolean },
	): Promise<BasketModel> {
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

	async addItem(
		account: AccountEntity,
		basketId: number,
		offerId: number,
		hitId: number,
		qty: number,
		price: number,
		avia?: boolean,
	): Promise<boolean> {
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
		return true;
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
	): Promise<boolean> {
		// Получаем оффер (для передачи в calculatedOffers)
		const offers = await this.offerFacade.filter({ ids: [offerId] });
		const offer = offers[0];
		if (!offer) throw new NotFoundException('Товар не найден');

		// Получаем актуальные данные через calculatedOffers
		const offersCalculated = await this.offerCalculationService.calculatedOffers(
			[offer],
			account,
			null,
		);
		const calculated = offersCalculated[0];
		if (!calculated) throw new Error('Не удалось рассчитать параметры предложения');

		// Проверка inSale
		if (!calculated.inSale) throw new Error('Позиция не продаётся');

		// Проверка кратности
		const multyQty = calculated.multyQty ?? 1;
		// Не учитываем кратность если количество равно rest (остатку)
		if (qty !== calculated.rest && qty % multyQty !== 0) {
			throw new Error(`Количество должно быть кратно ${multyQty}`);
		}

		// Проверка цены
		let finalPrice: number;
		if (user) {
			finalPrice = price;
		} else {
			finalPrice = calculated.prices.price;
		}

		// Добавляем в корзину
		return this.addItem(account, basketId, offerId, hitId, qty, finalPrice, avia);
	}

	/**
	 * Удаляет товар из корзины по offerId и basketId
	 */
	async removeItemFromBasket(
		account: AccountEntity,
		basketId: number,
		offerId: number,
	): Promise<boolean> {
		// Проверяем существование корзины
		const basket = await this.basketRepo.findOne({ id: basketId, account });
		if (!basket) {
			throw new NotFoundException(`Корзина с id ${basketId} не найдена`);
		}

		// Проверяем существование оффера
		const offer = await this.offerRepo.findOne(offerId);
		if (!offer) {
			throw new NotFoundException(`Товар с id ${offerId} не найден`);
		}

		// Находим все товары в корзине с данным offerId и статусом 'B.' (в корзине)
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

		// Удаляем все найденные товары
		await this.em.removeAndFlush(items);

		return true;
	}

	/**
	 * Обновляет количество товара в корзине
	 */
	async updateItemQuantity(
		account: AccountEntity,
		user: UserEntity | null,
		basketId: number,
		offerId: number,
		qty: number,
	): Promise<boolean> {
		// Проверяем существование корзины
		const basket = await this.basketRepo.findOne({ id: basketId, account });
		if (!basket) {
			throw new NotFoundException(`Корзина с id ${basketId} не найдена`);
		}

		// Проверяем существование оффера
		const offer = await this.offerRepo.findOne(offerId);
		if (!offer) {
			throw new NotFoundException(`Товар с id ${offerId} не найден`);
		}

		// Находим товар в корзине с данным offerId и статусом 'B.' (в корзине)
		const item = await this.itemRepo.findOne(
			{
				basket,
				offer,
				status: { code: 'B.' },
			},
			{ populate: ['status'] },
		);

		if (!item) {
			throw new NotFoundException(`Товар с id ${offerId} не найден в корзине ${basketId}`);
		}

		// Проверяем, изменилось ли количество
		if (item.qty === qty) {
			return true; // Количество не изменилось, возвращаем успех без обновления
		}

		// Получаем актуальные данные через calculatedOffers для проверок
		const offers = await this.offerFacade.filter({ ids: [offerId] });
		const offerData = offers[0];
		if (!offerData) throw new NotFoundException('Товар не найден');

		const offersCalculated = await this.offerCalculationService.calculatedOffers(
			[offerData],
			account,
			null,
		);
		const calculated = offersCalculated[0];
		if (!calculated) throw new Error('Не удалось рассчитать параметры предложения');

		// Проверка inSale
		if (!calculated.inSale) throw new Error('Позиция не продаётся');

		// Проверка кратности
		const multyQty = calculated.multyQty ?? 1;
		// Не учитываем кратность если количество равно rest (остатку)
		if (qty !== calculated.rest && qty % multyQty !== 0) {
			throw new Error(`Количество должно быть кратно ${multyQty}`);
		}

		// Проверка максимального количества
		if (qty > calculated.rest) {
			throw new Error(`Количество не может превышать ${calculated.rest}`);
		}

		// Обновляем количество
		item.qty = qty;
		await this.em.persistAndFlush(item);

		return true;
	}
}
