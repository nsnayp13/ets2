import { EntityRepository } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Injectable } from '@nestjs/common';
import { BasketEntity } from './basket.entity';
import { AccountEntity } from '../account/account.entity';
import { BasketModel } from './basket.model';
import { ItemModel } from './item.model';
import { ItemEntity } from './item.entity';
import { OfferQb } from '../offer/offer.qb';
import { OfferCalculationService } from '../offer/offer-calculation.service';
import { OfferEntity } from '../offer/offer.entity';
import { NotFoundException } from '@nestjs/common';
import { ItemStatusEntity } from './item-status.entity';
import { HitEntity } from '../hit/hit.entity';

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
		private readonly offerQb: OfferQb,
		private readonly offerCalculationService: OfferCalculationService,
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

	async findAllForAccount(account: AccountEntity): Promise<BasketModel[]> {
		const baskets = await this.basketRepo.find(
			{
				account,
				visible: true,
			},
			{
				populate: ['items', 'items.offer'],
			},
		);

		return baskets.map(basket => this.mapBasketToModel(basket));
	}

	async findOneForAccount(id: number, account: AccountEntity): Promise<BasketModel | null> {
		const basket = await this.basketRepo.findOne(
			{
				id,
				account,
				visible: true,
			},
			{
				populate: ['items', 'items.offer'],
			},
		);

		if (!basket) {
			return null;
		}

		return this.mapBasketToModel(basket);
	}

	private async getCalculatedOffersForBasket(
		basket: BasketEntity,
		account: AccountEntity,
	): Promise<import('../offer/offer-calculated.type').OfferCalculatedType[]> {
		const offers = await this.offerQb
			.create()
			.filter({ basketIds: [basket.id] })
			.qb.getResult();

		const offerIds = offers.map(o => o.id);
		const productIds = offers.map(o => o.product.id);

		const [itemsBasket, specialPriceProducts, rivalPrices] = await Promise.all([
			offerIds.length
				? this.itemRepo.find(
						{
							basket,
							offer: { id: { $in: offerIds } },
							status: { code: 'B.' },
						},
						{ populate: ['offer'] },
					)
				: [],
			this.offerRepo.find(
				{
					id: { $in: offerIds },
				},
				{ populate: ['product'] },
			),
			this.offerRepo.find(
				{
					product: { id: { $in: productIds } },
				},
				{ populate: ['product', 'priceList'] },
			),
		]);

		return this.offerCalculationService.calculatedOffers(
			offers,
			account,
			basket,
			itemsBasket,
			rivalPrices,
			specialPriceProducts,
		);
	}

	async getBaskets(account: AccountEntity): Promise<BasketModel[]> {
		const baskets = await this.basketRepo.find(
			{
				account,
				visible: true,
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
}
