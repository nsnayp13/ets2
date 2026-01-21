import { Query, Resolver, Args, Mutation } from '@nestjs/graphql';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { EntityManager } from '@mikro-orm/postgresql';
import { BULL_QUEUES } from '@ets/config';
import { ClientAnalysService } from '@ets/service';
import { ClientAnalysOutput } from './model/client-analys.output';
import { ClientAnalysFilterInput } from './model/client-analys-filter.input';
import { ClientAnalysCreateInput } from './model/client-analys-create.input';
import { ClientAnalysOutputMapper } from './mappers/client-analys-output.mapper';

/**
 * ClientAnalys Resolver - Резолвер для работы с ClientAnalys
 *
 * @description GraphQL резолвер для управления анализом клиентов.
 */
@Resolver(() => ClientAnalysOutput)
export class ClientAnalysResolver {
	constructor(
		private readonly clientAnalysService: ClientAnalysService,
		private readonly clientAnalysOutputMapper: ClientAnalysOutputMapper,
		private readonly em: EntityManager,
		@InjectQueue(BULL_QUEUES.CLIENT_ANALYS) private readonly clientAnalysQueue: Queue,
	) {}

	/**
	 * Получение списка анализов с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа ClientAnalysFilterInput
	 * @returns Promise<ClientAnalysOutput[]> - Массив Output моделей
	 */
	@Query(() => [ClientAnalysOutput])
	async clientAnalyses(
		@Args('filter', { type: () => ClientAnalysFilterInput, nullable: true })
		filter?: ClientAnalysFilterInput,
	): Promise<ClientAnalysOutput[]> {
		const entities = await this.clientAnalysService.filter(filter);
		// Популируем связь client для маппера
		if (entities.length > 0) {
			await this.em.populate(entities, ['client']);
		}
		return this.clientAnalysOutputMapper.entitiesToOutputs(entities);
	}

	/**
	 * Создание нового анализа клиента
	 *
	 * @param input - Данные для создания анализа
	 * @returns Promise<ClientAnalysOutput> - Созданный анализ
	 */
	@Mutation(() => ClientAnalysOutput)
	async createClientAnalys(
		@Args('input', { type: () => ClientAnalysCreateInput }) input: ClientAnalysCreateInput,
	): Promise<ClientAnalysOutput> {
		// Создаем запись в БД
		const entity = await this.clientAnalysService.create(input);

		// Ставим задачу в очередь Bull
		await this.clientAnalysQueue.add('CLIENT_ANALYS', {
			clientAnalysId: entity.id,
		});

		// Популируем связь client для маппера
		await this.em.populate(entity, ['client']);

		return this.clientAnalysOutputMapper.entityToOutput(entity);
	}
}
