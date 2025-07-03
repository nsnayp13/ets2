import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository } from '@mikro-orm/postgresql';
import { DiscountBrandEntity } from '../entity/discount-brand.entity';
import { AccountEntity } from './account.entity';

@Injectable()
export class AccountDiscountService {
	constructor(
		@InjectRepository(DiscountBrandEntity)
		private discountBrandRepo: EntityRepository<DiscountBrandEntity>,
	) {}

	async getAccountDiscounts(account: AccountEntity): Promise<DiscountBrandEntity[]> {
		return this.discountBrandRepo.find(
			{ account },
			{ populate: ['discount', 'discountNew', 'brand'] },
		);
	}
}
