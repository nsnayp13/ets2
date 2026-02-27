import { EntityRepository, raw } from '@mikro-orm/postgresql';
import { AccountEntity } from './account.entity';
import { AccountFilterInterface } from './account.interface';

export class AccountRepository extends EntityRepository<AccountEntity> {
	/**
	 * Поиск аккаунтов по ID (частичное совпадение)
	 *
	 * @param query - Строка для поиска по ID
	 * @returns QueryBuilder для дальнейшего построения запроса
	 */
	async search(query: string) {
		return this.createQueryBuilder('account').where(raw(`account.id::text LIKE '${query}%'`));
	}

	/**
	 * Поиск аккаунта по ID
	 *
	 * @param id - ID аккаунта
	 * @returns Promise<AccountEntity | null> - Найденный аккаунт или null
	 */
	async findById(id: number): Promise<AccountEntity | null> {
		return this.findOne({ id });
	}

	async findByIdWithClient(id: number): Promise<AccountEntity | null> {
		return this.findOne(
			{ id },
			{
				populate: [
					'clientAccount',
					'clientAccount.client',
					'clientAccount.client.department',
					'clientAccount.client.company',
					'branch',
					'discountType',
				],
			},
		);
	}

	async filter(filter: AccountFilterInterface): Promise<AccountEntity[]> {
		const qb = this.createQueryBuilder();

		// Фильтр по ID аккаунтов
		if (filter.ids && filter.ids.length > 0) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		// Фильтр по компаниям (через клиентов)
		if (filter.companyIds && filter.companyIds.length > 0) {
			qb.andWhere({
				clientAccount: {
					client: {
						company: {
							id: { $in: filter.companyIds },
						},
					},
				},
			});
		}

		// Фильтр по клиентам
		if (filter.clientIds && filter.clientIds.length > 0) {
			qb.andWhere({
				clientAccount: {
					client: {
						id: { $in: filter.clientIds },
					},
				},
			});
		}

		// Фильтр по активности
		if (filter.active !== undefined) {
			qb.andWhere({ active: filter.active });
		}

		// Фильтр по email (частичное совпадение)
		if (filter.email) {
			qb.andWhere({ email: { $like: `%${filter.email}%` } });
		}

		// Фильтр по email (точное совпадение)
		if (filter.emailExact) {
			qb.andWhere({ email: filter.emailExact });
		}

		return await qb.getResult();
	}
}
