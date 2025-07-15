import { Injectable } from '@nestjs/common';
import { EntityManager, QueryBuilder } from '@mikro-orm/postgresql';
import { AccountEntity } from './account.entity';
import { ClientEntity } from '../entity/client.entity';

@Injectable()
export class AccountQb {
	qb: QueryBuilder<AccountEntity>;

	constructor(private readonly em: EntityManager) {}

	create() {
		this.qb = this.em.createQueryBuilder(AccountEntity);
		return this;
	}

	/**
	 * Добавляет join с клиентами через новую ManyToMany связь
	 */
	withClients() {
		this.qb.leftJoinAndSelect('clients', 'client');
		return this;
	}

	/**
	 * Добавляет join с клиентами и их компаниями
	 */
	withClientsAndCompanies() {
		this.qb
			.leftJoinAndSelect('clients', 'client')
			.leftJoinAndSelect('client.company', 'company');
		return this;
	}

	/**
	 * Добавляет join с клиентами и их департаментами
	 */
	withClientsAndDepartments() {
		this.qb
			.leftJoinAndSelect('clients', 'client')
			.leftJoinAndSelect('client.department', 'department');
		return this;
	}

	/**
	 * Фильтрует аккаунты по клиенту
	 */
	byClient(client: ClientEntity) {
		this.qb.andWhere({ clients: client });
		return this;
	}

	/**
	 * Фильтрует аккаунты по ID клиента
	 */
	byClientId(clientId: number) {
		this.qb.leftJoinAndSelect('clients', 'client').andWhere({ 'client.id': clientId });
		return this;
	}

	/**
	 * Фильтрует аккаунты по email
	 */
	byEmail(email: string) {
		this.qb.andWhere({ email: { $like: `${email}%` } });
		return this;
	}

	/**
	 * Фильтрует только активные аккаунты
	 */
	active() {
		this.qb.andWhere({ active: true });
		return this;
	}

	/**
	 * Фильтрует аккаунты с включенным API
	 */
	apiEnabled() {
		this.qb.andWhere({ apiEnabled: true });
		return this;
	}
}
