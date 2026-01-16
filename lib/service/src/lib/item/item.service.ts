import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository } from '@mikro-orm/postgresql';
import { ItemEntity } from './item.entity';
import { BasketEntity } from '../order/basket.entity';

@Injectable()
export class ItemService {
	constructor(
		@InjectRepository(ItemEntity)
		private readonly itemRepo: EntityRepository<ItemEntity>,
	) {}

	/**
	 * Получить все items, добавленные в basket с определёнными offerIds и статусом 'B.'
	 */
	async getItemsInBasketByOfferIds(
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
			{ populate: ['offer', 'hit'] },
		);
	}
}
