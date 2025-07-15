import { EntityRepository } from '@mikro-orm/postgresql';
import { AccountEntity } from './account.entity';

export class AccountRepository extends EntityRepository<AccountEntity> {
	async findByIdWithClient(id: number): Promise<AccountEntity | null> {
		return this.findOne(
			{ id },
			{
				populate: [
					'clientAccounts',
					'clientAccounts.client',
					'clientAccounts.client.department',
					'branch',
				],
			},
		);
	}
}
