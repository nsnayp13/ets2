import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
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
	 */
	async createHistory(
		client: ClientEntity,
		user: UserEntity | null,
		responsible: UserEntity,
		comment?: string | null,
		flush = true,
	): Promise<ClientHistoryEntity> {
		const history = this.em.create(ClientHistoryEntity, {
			client,
			user: user || null,
			responsible,
			comment: comment || null,
		});

		this.em.persist(history);

		if (flush) {
			await this.em.flush();
		}

		return history;
	}
}
