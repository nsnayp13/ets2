import { EntityRepository } from '@mikro-orm/postgresql';
import { ContractorEntity } from '../../entity/contractor.entity';
import { AccountEntity } from '../../account/account.entity';

export class ContractorRepository extends EntityRepository<ContractorEntity> {
	async findByAccount(account: AccountEntity): Promise<ContractorEntity[]> {
		return this.find({ clientContractors: { client: { clientAccounts: { account } } } });
	}

	async findByDefaultForAccount(account: AccountEntity): Promise<ContractorEntity> {
		return this.findOne({ accounts: account });
	}
}
