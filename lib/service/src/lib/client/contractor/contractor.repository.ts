import { EntityRepository } from '@mikro-orm/postgresql';
import { ContractorEntity } from '../../entity/contractor.entity';
import { AccountEntity } from '../../account/account.entity';
import { CompanyEntity } from '../../entity/company.entity';

export class ContractorRepository extends EntityRepository<ContractorEntity> {
	async findByAccount(account: AccountEntity): Promise<ContractorEntity[]> {
		return this.find({ clientContractors: { client: { clientAccounts: { account } } } });
	}

	async findByCompany(company: CompanyEntity): Promise<ContractorEntity[]> {
		return this.find({ clientContractors: { client: { company } } });
	}

	async findByDefaultForAccount(account: AccountEntity): Promise<ContractorEntity> {
		return this.findOne({ accounts: account });
	}

	/**
	 * Поиск контрагентов по ИНН или названию
	 *
	 * @param searchQuery - Поисковый запрос (ИНН или название)
	 * @returns Массив найденных контрагентов
	 */
	async searchByInnAndTitle(searchQuery: string): Promise<ContractorEntity[]> {
		if (!searchQuery || searchQuery.trim().length === 0) {
			return [];
		}

		const query = searchQuery.trim();

		return this.find({
			$or: [{ inn: { $ilike: `%${query}%` } }, { title: { $ilike: `%${query}%` } }],
		});
	}
}
