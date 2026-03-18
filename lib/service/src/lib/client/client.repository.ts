import { EntityRepository } from '@mikro-orm/postgresql';
import { ClientEntity } from '../entity/client.entity';
import { AccountEntity } from '../account/account.entity';
import { ClientFilterInterface } from './client.interface';

/**
 * Client Repository - Репозиторий для работы с ClientEntity
 *
 * @description Отвечает за поиск entity и возвращает чистые Entity БЕЗ связей.
 * Следует архитектурным принципам:
 * - Метод filter() принимает ClientFilterInterface
 * - Возвращает Entity[] БЕЗ populate
 * - Контекст вызова (Service/DataLoader) решает, какие связи популировать
 */
export class ClientRepository extends EntityRepository<ClientEntity> {
	/**
	 * Фильтрация клиентов
	 *
	 * @description Возвращает чистые Entity БЕЗ связей.
	 * Populate делается в контексте вызова (Service, DataLoader, Resolver).
	 *
	 * @param filter - ClientFilterInterface с опциональными полями для фильтрации
	 * @returns Promise<ClientEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: ClientFilterInterface): Promise<ClientEntity[]> {
		const qb = this.createQueryBuilder('client');

		// Фильтр по ID клиентов
		if (filter.ids?.length) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		// Фильтр по компаниям
		if (filter.companyIds?.length) {
			qb.andWhere({ company: { id: { $in: filter.companyIds } } });
		}

		// Поиск по названию компании (ILIKE)
		if (filter.companyName != null && filter.companyName.trim() !== '') {
			const term = filter.companyName.trim();
			qb.andWhere({ company: { name: { $ilike: `%${term}%` } } });
		}

		// Фильтр по отделам
		if (filter.departmentIds?.length) {
			qb.andWhere({ department: { id: { $in: filter.departmentIds } } });
		}

		// Фильтр по ответственным
		if (filter.responsibleIds?.length) {
			qb.andWhere({ responsible: { id: { $in: filter.responsibleIds } } });
		}

		// Фильтр по аккаунтам (через clientAccounts)
		if (filter.accountIds?.length) {
			qb.andWhere({ clientAccounts: { account: { id: { $in: filter.accountIds } } } });
		}

		// Фильтр по createdAt (период)
		if (filter.createdAt && filter.createdAt.length === 2) {
			const [from, to] = filter.createdAt;
			if (from && to) {
				qb.andWhere({ createdAt: { $gte: from, $lte: to } });
			} else if (from) {
				qb.andWhere({ createdAt: { $gte: from } });
			} else if (to) {
				qb.andWhere({ createdAt: { $lte: to } });
			}
		}

		// Фильтр по лояльности: только клиенты, у чьей компании loyalty.enabled = true
		if (filter.loyalty?.enabled === true) {
			qb.andWhere({ company: { loyalty: { enabled: true } } });
		}

		// Фильтр по Ozon: только клиенты, у которых есть контакт с утверждённым BonusPerson (approved = true)
		if (filter.ozon?.enabled === true) {
			qb.andWhere({
				clientContacts: {
					contact: {
						bonusPerson: { approved: true },
					},
				},
			});
		}

		// ✅ Возвращаем Entity БЕЗ populate
		return qb.getResultList();
	}

	async findClientByAccount(account: AccountEntity): Promise<ClientEntity> {
		// Используем новую прямую связь через ManyToMany
		return this.findOne(
			{ clientAccounts: { account } },
			{
				populate: ['department', 'responsible'],
			},
		);
	}

	/**
	 * Находит клиента по dealId через JSONB запрос
	 *
	 * @description Возвращает чистую Entity БЕЗ связей.
	 * Populate делается в контексте вызова (Service, DataLoader, Resolver).
	 *
	 * @param dealId - ID сделки в Bitrix
	 * @returns Promise<ClientEntity | null> - Найденный клиент или null
	 */
	async findByDealId(dealId: string): Promise<ClientEntity | null> {
		// Используем raw SQL для точного поиска в JSONB
		const result = await this.createQueryBuilder('client')
			.where(`client.bitrix->>'dealId' = ?`, [dealId])
			.getSingleResult();

		return result || null;
	}
}
