import { Query, Resolver, Args, ResolveField, Parent, Mutation } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import {
	CallRepository,
	CallService,
	CallProviderEntity,
	ClientEntity,
	UserEntity,
	UserRepository,
} from '@ets/service';
import { CallOutput } from './model/call.output';
import { CallFilterInput } from './model/call-filter.input';
import { CallOutputMapper } from './mappers/call-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { UserOutput } from '../users/model/user.output';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { ClientOutput } from '../client/model/client.output';
import { ClientOutputMapper } from '../client/mappers/client-output.mapper';
import { CallProviderOutput } from '../calls/call-provider/call-provider.output';
import { CallUpdateInput } from './model/call-update.input';
import { UserCtx } from '../../decorators/context.decorator';
import { AuthGuard } from '../../guards/auth.guard';

/**
 * Call Resolver - Резолвер для работы с Call
 *
 * @description GraphQL резолвер для управления Call. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 */
@Resolver(() => CallOutput)
@UseGuards(AuthGuard)
export class CallResolver {
	constructor(
		private readonly callService: CallService,
		private readonly callRepo: CallRepository,
		private readonly userRepository: UserRepository,
		private readonly callOutputMapper: CallOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly clientOutputMapper: ClientOutputMapper,
	) {}

	/**
	 * Получение списка Call с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа CallFilterInput
	 * @returns Promise<CallOutput[]> - Массив Output моделей
	 */
	@Query(() => [CallOutput])
	async calls(
		@Args('filter', { type: () => CallFilterInput, nullable: true }) filter?: CallFilterInput,
	): Promise<CallOutput[]> {
		const { user, period: rawPeriod, ...rest } = filter ?? {};
		let serviceFilter = { ...rest } as Parameters<CallRepository['filter']>[0];
		// Нормализуем period: из переменных GraphQL могут прийти строки (ISO) — приводим к Date
		if (rawPeriod && Array.isArray(rawPeriod) && rawPeriod.length >= 2) {
			const from = rawPeriod[0];
			const to = rawPeriod[1];
			serviceFilter.period = [
				typeof from === 'string' ? new Date(from) : from,
				typeof to === 'string' ? new Date(to) : to,
			];
		}
		if (user) {
			const users = await this.userRepository.filter(user);
			const resolvedIds = users.map(u => u.id);
			serviceFilter.userIds =
				rest.userIds?.length ? [...new Set([...rest.userIds, ...resolvedIds])] : resolvedIds;
		}
		const entities = await this.callRepo.filter(serviceFilter);
		const list = Array.isArray(entities) ? entities : [];
		return list.map(entity => this.callOutputMapper.entityToOutput(entity));
	}

	/**
	 * Получение последних 10 звонков пользователя без привязанного клиента
	 *
	 * @param user - Текущий пользователь из контекста
	 * @returns Promise<CallOutput[]> - Массив последних 10 звонков
	 */
	@Query(() => [CallOutput])
	async myRecentCallsWithoutClient(@UserCtx() user: UserEntity | null): Promise<CallOutput[]> {
		if (!user || !user.id) {
			return [];
		}

		const filter: CallFilterInput = {
			userIds: [user.id],
			clientIdNull: true,
			limit: 10,
		};
		const entities = await this.callRepo.filter(filter);
		return entities.map(entity => this.callOutputMapper.entityToOutput(entity));
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async user(@Parent() parent: CallOutput): Promise<UserOutput | null> {
		if (!parent.userId) return null;
		const loader = this.fkDataLoader.create<UserEntity>(UserEntity);
		const entity = await loader.load(parent.userId as any);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => ClientOutput, { nullable: true })
	async client(@Parent() parent: CallOutput): Promise<ClientOutput | null> {
		if (!parent.clientId) return null;
		const loader = this.fkDataLoader.create<ClientEntity>(ClientEntity);
		const entity = await loader.load(parent.clientId as any);
		return entity ? this.clientOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => CallProviderOutput, { nullable: true })
	async provider(@Parent() parent: CallOutput): Promise<CallProviderOutput | null> {
		if (parent.providerId == null) return null;
		const loader = this.fkDataLoader.create<CallProviderEntity>(CallProviderEntity);
		const entity = await loader.load(parent.providerId);
		return entity ? { id: entity.id, name: entity.name ?? undefined } : null;
	}

	@Mutation(() => CallOutput)
	async callUpdate(
		@Args('input', { type: () => CallUpdateInput }) input: CallUpdateInput,
	): Promise<CallOutput> {
		const entity = await this.callRepo.findById(input.id);
		if (!entity) {
			throw new Error(`Call with id ${input.id} not found`);
		}

		entity.transcribe = input.transcribe ?? null;
		await this.callRepo.getEntityManager().persistAndFlush(entity);

		return this.callOutputMapper.entityToOutput(entity);
	}
}
