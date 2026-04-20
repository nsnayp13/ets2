import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity } from '@ets/service';

/**
 * DataLoader: accountId → id пользователя client.responsible (менеджер клиента аккаунта).
 */
@Injectable({ scope: Scope.REQUEST })
export class AccountClientResponsibleIdDataLoader {
	private loader: DataLoader<number, number | null>;

	constructor(private readonly em: EntityManager) {
		this.loader = new DataLoader<number, number | null>(async (accountIds: readonly number[]) => {
			if (!accountIds.length) return [];

			const rows = await this.em
				.createQueryBuilder(AccountEntity, 'a')
				.select(['a.id as aid', 'responsible.id as rid'])
				.leftJoin('a.clientAccount', 'ca')
				.leftJoin('ca.client', 'client')
				.leftJoin('client.responsible', 'responsible')
				.where({ 'a.id': { $in: [...accountIds] } })
				.execute<Array<{ aid: number | string; rid: number | string | null }>>();

			const map = new Map<number, number | null>();
			for (const row of rows) {
				const rid = row.rid == null ? null : Number(row.rid);
				map.set(Number(row.aid), rid);
			}
			return accountIds.map(id => map.get(id) ?? null);
		});
	}

	byAccountId() {
		return this.loader;
	}
}
