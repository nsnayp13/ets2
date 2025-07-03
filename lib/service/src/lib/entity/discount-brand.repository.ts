import { EntityRepository, Loaded } from '@mikro-orm/postgresql';
import { DiscountBrandEntity } from './discount-brand.entity';
import { AccountEntity } from '../account/account.entity';

export class DiscountBrandRepository extends EntityRepository<DiscountBrandEntity> {
	async getAccountDiscounts(
		account: AccountEntity,
	): Promise<Loaded<DiscountBrandEntity, 'brand' | 'discount' | 'discountNew', '*', never>[]> {
		return this.find(
			{ account, active: true },
			{ populate: ['discount', 'discountNew', 'brand'] },
		);
	}
}
