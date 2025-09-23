import { EntityRepository } from '@mikro-orm/postgresql';
import { ClientEntity } from '../entity/client.entity';
import { AccountEntity } from '../account/account.entity';

export class ClientRepository extends EntityRepository<ClientEntity> {
	async findClientByAccount(account: AccountEntity): Promise<ClientEntity> {
		// Используем новую прямую связь через ManyToMany
		return this.findOne(
			{ clientAccounts: { account } },
			{
				populate: ['department', 'responsible'],
			},
		);
	}
}
