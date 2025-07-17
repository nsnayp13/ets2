import { EntityRepository } from '@mikro-orm/postgresql';
import { AccountEntity } from './account.entity';

export class AccountRepository extends EntityRepository<AccountEntity> {
	async findByIdWithClient(id: number): Promise<AccountEntity | null> {
		return this.findOne(
			{ id },
			{
				populate: [
					'clientAccount',
					'clientAccount.client',
					'clientAccount.client.department',
					'branch',
				],
			},
		);
	}
}
