import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { ClientHistoryEntity } from './client-history.entity';
import { ClientEntity } from '../entity/client.entity';
import { UserEntity } from '../user/user.entity';

@Injectable()
export class ClientHistoryService {
	constructor(private readonly em: EntityManager) {}

	/**
	 * Создание записи в истории при изменении ответственного
	 *
	 * @param client - Клиент, у которого изменился ответственный
	 * @param user - Пользователь, который выполнил изменение (из UserCtx)
	 * @param responsible - Новый ответственный (новый client.responsible)
	 * @param comment - Опциональный комментарий
	 * @param flush - Флаг, нужно ли выполнять flush (по умолчанию true)
	 * @param entityManager - Опциональный EntityManager для использования (если не указан, используется инжектированный)
	 */
	async createHistory(
		client: ClientEntity,
		user: UserEntity | null,
		responsible: UserEntity,
		comment?: string | null,
		flush = true,
		entityManager?: EntityManager,
	): Promise<ClientHistoryEntity> {
		const em = entityManager || this.em;

		const history = em.create(ClientHistoryEntity, {
			client,
			user: user || null,
			responsible,
			comment: comment || null,
		});

		em.persist(history);

		if (flush) {
			await em.flush();
		}

		return history;
	}
}
