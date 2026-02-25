import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity, ClientEntity, CompanyEntity } from '@ets/service';

/** entityTypeId: 1 = Company (company.name), 2 = Account (account.email), 3 = Client (client.company.name) */
const ENTITY_TYPE_COMPANY = 1;
const ENTITY_TYPE_ACCOUNT = 2;
const ENTITY_TYPE_CLIENT = 3;

/**
 * Task ClientName DataLoader — батчинг по (entityTypeId, entityId) → clientName (company.name или account.email).
 */
@Injectable({ scope: Scope.REQUEST })
export class TaskClientNameDataLoader {
	private loader: DataLoader<string, string | null>;

	constructor(private em: EntityManager) {
		this.loader = new DataLoader<string, string | null>(async (keys: readonly string[]) => {
			const companyIds: number[] = [];
			const accountIds: number[] = [];
			const clientIds: number[] = [];

			keys.forEach(key => {
				const [typeStr, idStr] = key.split(':');
				const typeId = parseInt(typeStr, 10);
				const id = parseInt(idStr, 10);
				if (Number.isNaN(id)) return;
				if (typeId === ENTITY_TYPE_COMPANY) companyIds.push(id);
				else if (typeId === ENTITY_TYPE_ACCOUNT) accountIds.push(id);
				else if (typeId === ENTITY_TYPE_CLIENT) clientIds.push(id);
			});

			const result: (string | null)[] = new Array(keys.length).fill(null);

			if (companyIds.length > 0) {
				const companies = await this.em.find(CompanyEntity, {
					id: { $in: [...new Set(companyIds)] },
				});
				// id может прийти из БД как number или string (bigint) — нормализуем к number для ключа Map
				const companyMap = new Map(
					companies.map(c => [Number(c.id), c.name ?? null]),
				);
				keys.forEach((key, index) => {
					const [typeStr, idStr] = key.split(':');
					if (parseInt(typeStr, 10) === ENTITY_TYPE_COMPANY) {
						const id = parseInt(idStr, 10);
						if (!Number.isNaN(id)) {
							result[index] = companyMap.get(id) ?? null;
						}
					}
				});
			}

			if (accountIds.length > 0) {
				const accounts = await this.em.find(AccountEntity, {
					id: { $in: [...new Set(accountIds)] },
				});
				const accountMap = new Map(
					accounts.map(a => [Number(a.id), a.email ?? null]),
				);
				keys.forEach((key, index) => {
					const [typeStr, idStr] = key.split(':');
					if (parseInt(typeStr, 10) === ENTITY_TYPE_ACCOUNT) {
						const id = parseInt(idStr, 10);
						if (!Number.isNaN(id)) {
							result[index] = accountMap.get(id) ?? null;
						}
					}
				});
			}

			if (clientIds.length > 0) {
				const clients = await this.em.find(ClientEntity, {
					id: { $in: [...new Set(clientIds)] },
				}, { populate: ['company'] });
				const clientNameMap = new Map(
					clients.map(c => [Number(c.id), c.company?.name ?? null]),
				);
				keys.forEach((key, index) => {
					const [typeStr, idStr] = key.split(':');
					if (parseInt(typeStr, 10) === ENTITY_TYPE_CLIENT) {
						const id = parseInt(idStr, 10);
						if (!Number.isNaN(id)) {
							result[index] = clientNameMap.get(id) ?? null;
						}
					}
				});
			}

			return result;
		});
	}

	/** Ключ для батчевой загрузки: "entityTypeId:entityId". */
	key(entityTypeId: number | null | undefined, entityId: string | number | null | undefined): string | null {
		if (entityTypeId == null || entityId == null || entityId === '') return null;
		return `${entityTypeId}:${entityId}`;
	}

	load(key: string | null): Promise<string | null> {
		if (key == null) return Promise.resolve(null);
		return this.loader.load(key);
	}
}
