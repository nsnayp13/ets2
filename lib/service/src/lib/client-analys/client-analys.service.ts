import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ClientAnalysEntity, ClientAnalysStatus } from './client-analys.entity';
import { ClientAnalysRepository } from './client-analys.repository';
import {
	ClientAnalysCreateType,
	ClientAnalysUpdateType,
	ClientAnalysFilterType,
} from './client-analys.types';

@Injectable()
export class ClientAnalysService {
	private readonly logger = new Logger(ClientAnalysService.name);

	constructor(private readonly em: EntityManager) {}

	/**
	 * Получить репозиторий ClientAnalys
	 */
	private get repo(): ClientAnalysRepository {
		return this.em.getRepository(ClientAnalysEntity);
	}

	/**
	 * Создать новый анализ клиента
	 *
	 * @param data - Данные для создания анализа
	 * @returns Promise<ClientAnalysEntity> - Созданный анализ
	 */
	async create(data: ClientAnalysCreateType): Promise<ClientAnalysEntity> {
		const entity = this.repo.create({
			client: this.em.getReference('ClientEntity', data.clientId),
			status: ClientAnalysStatus.PENDING,
		});

		await this.em.persistAndFlush(entity);
		this.logger.log(`Created client analysis: id=${entity.id}, clientId=${data.clientId}`);

		return entity;
	}

	/**
	 * Обновить анализ клиента
	 *
	 * @param data - Данные для обновления анализа
	 * @returns Promise<ClientAnalysEntity> - Обновленный анализ
	 */
	async update(data: ClientAnalysUpdateType): Promise<ClientAnalysEntity> {
		const entity = await this.repo.findById(data.id);
		if (!entity) {
			throw new Error(`ClientAnalys with id ${data.id} not found`);
		}

		if (data.status !== undefined) {
			entity.status = data.status;
		}
		if (data.result !== undefined) {
			entity.result = data.result;
		}
		if (data.scope !== undefined) {
			entity.scope = data.scope;
		}

		entity.updatedAt = new Date();
		await this.em.persistAndFlush(entity);

		this.logger.log(`Updated client analysis: id=${entity.id}, status=${entity.status}`);

		return entity;
	}

	/**
	 * Фильтрация анализов клиентов
	 *
	 * @param filter - Фильтр для поиска
	 * @returns Promise<ClientAnalysEntity[]> - Список анализов
	 */
	async filter(filter?: ClientAnalysFilterType): Promise<ClientAnalysEntity[]> {
		return this.repo.filter(filter);
	}

	/**
	 * Найти анализ по ID
	 *
	 * @param id - ID анализа
	 * @returns Promise<ClientAnalysEntity | null> - Найденный анализ или null
	 */
	async findById(id: number): Promise<ClientAnalysEntity | null> {
		return this.repo.findById(id);
	}

	/**
	 * Найти анализы по клиенту
	 *
	 * @param clientId - ID клиента
	 * @returns Promise<ClientAnalysEntity[]> - Список анализов
	 */
	async findByClient(clientId: number): Promise<ClientAnalysEntity[]> {
		return this.repo.findByClient(clientId);
	}
}
