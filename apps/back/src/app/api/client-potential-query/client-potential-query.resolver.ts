import { Query, Resolver, Args, Mutation, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { UserCtx } from '../../decorators/context.decorator';
import {
	ClientPotentialQueryRepository,
	ClientPotentialQueryService,
	UserEntity,
	ClientEntity,
} from '@ets/service';
import { ClientPotentialQueryOutput } from './model/client-potential-query.output';
import { ClientPotentialQueryFilterInput } from './model/client-potential-query-filter.input';
import { ClientPotentialQueryCreateInput } from './model/client-potential-query-create.input';
import { ClientPotentialQueryUpdateInput } from './model/client-potential-query-update.input';
import { ClientPotentialQueryOutputMapper } from './mappers/client-potential-query-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { UserOutput } from '../users/model/user.output';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { ClientOutput } from '../client/model/client.output';
import { ClientOutputMapper } from '../client/mappers/client-output.mapper';

/**
 * ClientPotentialQuery Resolver - Резолвер для работы с ClientPotentialQuery
 *
 * @description GraphQL резолвер для управления запросами потенциального объема компании. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 */
@Resolver(() => ClientPotentialQueryOutput)
@UseGuards(AuthGuard)
export class ClientPotentialQueryResolver {
	constructor(
		private readonly clientPotentialQueryService: ClientPotentialQueryService,
		private readonly clientPotentialQueryRepo: ClientPotentialQueryRepository,
		private readonly clientPotentialQueryOutputMapper: ClientPotentialQueryOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly clientOutputMapper: ClientOutputMapper,
	) {}

	/**
	 * Получение списка ClientPotentialQuery с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа ClientPotentialQueryFilterInput
	 * @returns Promise<ClientPotentialQueryOutput[]> - Массив Output моделей
	 */
	@Query(() => [ClientPotentialQueryOutput])
	async clientPotentialQueries(
		@Args('filter', { type: () => ClientPotentialQueryFilterInput, nullable: true })
		filter?: ClientPotentialQueryFilterInput,
	): Promise<ClientPotentialQueryOutput[]> {
		if (!filter) {
			throw new Error(
				'Фильтр обязателен для запроса. Укажите хотя бы один критерий фильтрации (ids, companyDepartmentIds, userIds и т.д.)',
			);
		}

		const entities = await this.clientPotentialQueryService.filter(filter);
		return entities.map(entity => this.clientPotentialQueryOutputMapper.entityToOutput(entity));
	}

	/**
	 * Получение одного запроса по ID
	 *
	 * @param id - ID запроса
	 * @returns Promise<ClientPotentialQueryOutput | null> - Output модель или null
	 */
	@Query(() => ClientPotentialQueryOutput, { nullable: true })
	async clientPotentialQuery(
		@Args('id', { type: () => Number }) id: number,
	): Promise<ClientPotentialQueryOutput | null> {
		const entity = await this.clientPotentialQueryRepo.findById(id);
		return entity ? this.clientPotentialQueryOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Создание нового запроса
	 *
	 * @param input - Input модель для создания запроса
	 * @param user - Пользователь из контекста
	 * @returns Promise<ClientPotentialQueryOutput> - Созданная Output модель
	 */
	@Mutation(() => ClientPotentialQueryOutput)
	async createClientPotentialQuery(
		@Args('input') input: ClientPotentialQueryCreateInput,
		@UserCtx() user: UserEntity,
	): Promise<ClientPotentialQueryOutput> {
		// Передаем userId из контекста
		const entity = await this.clientPotentialQueryService.createQuery({
			...input,
			userId: user.id,
		});
		return this.clientPotentialQueryOutputMapper.entityToOutput(entity);
	}

	/**
	 * Обновление запроса
	 *
	 * @param input - Input модель для обновления запроса
	 * @param user - Пользователь из контекста
	 * @returns Promise<ClientPotentialQueryOutput> - Обновленная Output модель
	 */
	@Mutation(() => ClientPotentialQueryOutput)
	async updateClientPotentialQuery(
		@Args('input') input: ClientPotentialQueryUpdateInput,
		@UserCtx() user: UserEntity,
	): Promise<ClientPotentialQueryOutput> {
		// Передаем userId из контекста для безопасности
		const entity = await this.clientPotentialQueryService.updateQuery({
			...input,
			userId: user.id,
		});
		return this.clientPotentialQueryOutputMapper.entityToOutput(entity);
	}

	/**
	 * Удаление запроса
	 *
	 * @param id - ID запроса
	 * @returns Promise<boolean> - true если удалено успешно
	 */
	@Mutation(() => Boolean)
	async deleteClientPotentialQuery(
		@Args('id', { type: () => Number }) id: number,
	): Promise<boolean> {
		await this.clientPotentialQueryService.deleteQuery(id);
		return true;
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async user(@Parent() parent: ClientPotentialQueryOutput): Promise<UserOutput | null> {
		if (!parent.userId) return null;
		const loader = this.fkDataLoader.create<UserEntity>(UserEntity);
		const entity = await loader.load(parent.userId);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async acceptedUser(@Parent() parent: ClientPotentialQueryOutput): Promise<UserOutput | null> {
		if (!parent.acceptedUserId) return null;
		const loader = this.fkDataLoader.create<UserEntity>(UserEntity);
		const entity = await loader.load(parent.acceptedUserId);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => ClientOutput, { nullable: true })
	async companyDepartment(
		@Parent() parent: ClientPotentialQueryOutput,
	): Promise<ClientOutput | null> {
		if (!parent.companyDepartmentId) return null;
		const loader = this.fkDataLoader.create<ClientEntity>(ClientEntity);
		const entity = await loader.load(parent.companyDepartmentId);
		return entity ? this.clientOutputMapper.entityToOutput(entity) : null;
	}
}
