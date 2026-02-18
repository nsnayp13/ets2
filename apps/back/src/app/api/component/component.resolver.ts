import { Query, Resolver, Args, Mutation, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ComponentRepository, ComponentService, ComponentFilterType } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { ComponentOutput } from './model/component.output';
import { ComponentFilterInput } from './model/component-filter.input';
import { ComponentUserRightsSaveInput } from './model/component-user-rights-save.input';
import { ComponentUserRightOutput } from './model/component-user-right.output';
import { ComponentOutputMapper } from './mappers/component-output.mapper';

/**
 * Component Resolver - Резолвер для работы с Component и правами пользователей
 *
 * @description GraphQL резолвер для управления компонентами и правами пользователей.
 */
@Resolver(() => ComponentOutput)
@UseGuards(AuthGuard)
export class ComponentResolver {
	constructor(
		private readonly componentRepo: ComponentRepository,
		private readonly componentService: ComponentService,
		private readonly componentOutputMapper: ComponentOutputMapper,
		private readonly em: EntityManager,
	) {}

	/**
	 * Получение списка компонентов с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа ComponentFilterInput
	 * @returns Promise<ComponentOutput[]> - Массив Output моделей
	 */
	@Query(() => [ComponentOutput])
	async components(
		@Args('filter', { nullable: true }) filter?: ComponentFilterInput,
	): Promise<ComponentOutput[]> {
		const filterType: ComponentFilterType = filter || {};
		const entities = await this.componentRepo.filter(filterType);

		// Популируем связи для маппинга
		await this.em.populate(entities, ['module']);

		return entities.map(entity => this.componentOutputMapper.entityToOutput(entity));
	}

	/**
	 * Получение прав пользователя на компоненты
	 *
	 * Возвращает только прямые права пользователя из таблицы component_user.
	 * Права через роли (component_role) не включаются, так как они управляются отдельно.
	 *
	 * @param userId - ID пользователя
	 * @returns Promise<ComponentUserRightOutput[]> - Массив прав пользователя
	 */
	@Query(() => [ComponentUserRightOutput])
	async userComponentRights(
		@Args('userId', { type: () => Int }) userId: number,
	): Promise<ComponentUserRightOutput[]> {
		const rights = await this.componentService.getUserComponentRights(userId);
		return rights.map(right => ({
			componentId: right.component.id,
			read: right.read,
			write: right.write,
		}));
	}

	/**
	 * Сохранение прав пользователя на компоненты
	 *
	 * @param input - Входные данные с userId и массивом componentRights
	 * @returns Promise<ComponentUserRightOutput[]> - Массив сохраненных прав
	 */
	@Mutation(() => [ComponentUserRightOutput])
	async saveUserComponentRights(
		@Args('input') input: ComponentUserRightsSaveInput,
	): Promise<ComponentUserRightOutput[]> {
		const savedRights = await this.componentService.saveUserComponentRights(input);
		return savedRights.map(right => ({
			componentId: right.component.id,
			read: right.read,
			write: right.write,
		}));
	}
}
