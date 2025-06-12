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
import { OfferService } from '../offer/offer.service';

@Injectable()
export class BasketService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(BasketEntity) private basketRepo: EntityRepository<BasketEntity>,
		private readonly offerQb: OfferQb,
		private readonly offerService: OfferService,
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

		const offers = await this.offerQb
			.create()
			.filter({ basketIds: baskets.map(b => b.id) })
			.qb.getResult();

		const calculatedOffersPromises = baskets.map(basket =>
			this.offerService.calculatedOffers(offers, account, basket),
		);
		const calculatedOffersResults = await Promise.all(calculatedOffersPromises);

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
}
