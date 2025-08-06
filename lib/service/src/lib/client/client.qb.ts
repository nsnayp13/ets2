import { Injectable } from '@nestjs/common';
import { EntityManager, QueryBuilder } from '@mikro-orm/postgresql';
import { ClientEntity } from '../entity/client.entity';
import { AccountEntity } from '../account/account.entity';

@Injectable()
export class ClientQb {
	qb: QueryBuilder<ClientEntity>;

	constructor(private readonly em: EntityManager) {}

	create() {
		this.qb = this.em.createQueryBuilder(ClientEntity);
		return this;
	}

	/**
	 * Добавляет join с аккаунтами через новую ManyToMany связь
	 */
	withAccounts() {
		this.qb.leftJoinAndSelect('clientAccounts', 'clientAccount');
		return this;
	}

	/**
	 * Фильтрует клиентов по аккаунту
	 */
	byAccount(account: AccountEntity) {
		this.qb.andWhere({ clientAccounts: account });
		return this;
	}

	/**
	 * Фильтрует клиентов по email аккаунта
	 */
	byAccountEmail(email: string) {
		this.qb
			.leftJoinAndSelect('clientAccounts', 'clientAccount')
			.andWhere({ 'clientAccount.account.email': { $like: `${email}%` } });
		return this;
	}

	noRealizationPeriod(period: { start: Date; end: Date }) {
		const qb = this.em.createQueryBuilder(ClientEntity, 'client');

		return qb
			.select('id')
			.leftJoin('client.clientContractors', 'clientContractors')
			.leftJoin('clientContractors.contractor', 'contractor')
			.leftJoin('contractor.realizations', 'realizations', {
				period: {
					$gte: period.start,
					$lte: period.end,
				},
			})
			.groupBy('id')
			.having('count(realizations.id)=0');

		//.andWhere('realizations.id is null')
	}

	hasRealizationPeriod(period: { start: Date; end: Date }) {
		const qb = this.em.createQueryBuilder(ClientEntity, 'client');

		return qb
			.select('id')
			.leftJoin('client.clientContractors', 'clientContractors')
			.leftJoin('clientContractors.contractor', 'contractor')
			.leftJoin('contractor.realizations', 'realizations2', {
				period: {
					$gte: period.start,
					$lte: period.end,
				},
			})
			.groupBy('id')
			.having('count(realizations2.id)>0');
	}

	withCompany(): QueryBuilder<ClientEntity> {
		return this.em
			.createQueryBuilder(ClientEntity, 'client')
			.leftJoinAndSelect('client.company', 'company');
	}
}
