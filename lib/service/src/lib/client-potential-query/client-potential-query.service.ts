import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ClientPotentialQueryEntity } from './client-potential-query.entity';
import { ClientPotentialQueryRepository } from './client-potential-query.repository';
import {
	ClientPotentialQueryCreateType,
	ClientPotentialQueryUpdateType,
	ClientPotentialQueryFilterType,
} from './client-potential-query.types';
import { ClientEntity } from '../entity/client.entity';
import { UserEntity } from '../user/user.entity';

/**
 * ClientPotentialQuery Service
 *
 * @description Сервис для работы с запросами потенциального объема компании.
 * Оркестрирует бизнес-логику между Repository и внешним миром.
 */
@Injectable()
export class ClientPotentialQueryService {
	constructor(
		private readonly em: EntityManager,
		private readonly repository: ClientPotentialQueryRepository,
	) {}

	/**
	 * Фильтрация запросов с валидацией (для GraphQL API)
	 *
	 * @param filter - Фильтр типа ClientPotentialQueryFilterType
	 * @returns Promise<ClientPotentialQueryEntity[]> - Массив Entity
	 */
	async filter(filter: ClientPotentialQueryFilterType): Promise<ClientPotentialQueryEntity[]> {
		return this.repository.filter(filter);
	}

	/**
	 * Создание нового запроса (для GraphQL API)
	 *
	 * @param data - Данные для создания запроса
	 * @returns Promise<ClientPotentialQueryEntity> - Созданный запрос
	 */
	async createQuery(data: ClientPotentialQueryCreateType): Promise<ClientPotentialQueryEntity> {
		const query = new ClientPotentialQueryEntity();

		query.companyDepartment = await this.em.findOneOrFail(ClientEntity, {
			id: data.companyDepartmentId,
		});
		query.value = data.value;
		query.user = await this.em.findOneOrFail(UserEntity, { id: data.userId });
		query.accepted = data.accepted ?? null;
		query.dateCreate = new Date();

		if (data.acceptedUserId !== undefined && data.acceptedUserId !== null) {
			query.acceptedUser = await this.em.findOneOrFail(UserEntity, {
				id: data.acceptedUserId,
			});
		}

		if (data.acceptedDate !== undefined && data.acceptedDate !== null) {
			query.acceptedDate = data.acceptedDate;
		}

		await this.em.persistAndFlush(query);
		return query;
	}

	/**
	 * Обновление запроса (для GraphQL API)
	 *
	 * @param data - Данные для обновления запроса
	 * @returns Promise<ClientPotentialQueryEntity> - Обновленный запрос
	 */
	async updateQuery(data: ClientPotentialQueryUpdateType): Promise<ClientPotentialQueryEntity> {
		const query = await this.repository.findById(data.id);
		if (!query) {
			throw new Error(`ClientPotentialQuery with id ${data.id} not found`);
		}

		if (data.companyDepartmentId !== undefined) {
			query.companyDepartment = await this.em.findOneOrFail(ClientEntity, {
				id: data.companyDepartmentId,
			});
		}

		if (data.value !== undefined) {
			query.value = data.value;
		}

		if (data.userId !== undefined) {
			query.user = await this.em.findOneOrFail(UserEntity, { id: data.userId });
		}

		if (data.accepted !== undefined) {
			query.accepted = data.accepted ?? null;
		}

		if (data.acceptedUserId !== undefined) {
			if (data.acceptedUserId === null) {
				query.acceptedUser = undefined;
			} else {
				query.acceptedUser = await this.em.findOneOrFail(UserEntity, {
					id: data.acceptedUserId,
				});
			}
		}

		if (data.acceptedDate !== undefined) {
			query.acceptedDate = data.acceptedDate ?? undefined;
		}

		await this.em.persistAndFlush(query);
		return query;
	}

	/**
	 * Удаление запроса (для GraphQL API)
	 *
	 * @param id - ID запроса
	 * @returns Promise<void>
	 */
	async deleteQuery(id: number): Promise<void> {
		const query = await this.repository.findById(id);
		if (!query) {
			throw new Error(`ClientPotentialQuery with id ${id} not found`);
		}

		await this.em.removeAndFlush(query);
	}
}
