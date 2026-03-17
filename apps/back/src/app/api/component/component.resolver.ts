import { Query, Resolver, Args, Mutation, Int } from '@nestjs/graphql';
import { UseGuards, BadRequestException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ComponentRepository, ComponentService, ComponentFilterType } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { ComponentOutput } from './model/component.output';
import { ComponentFilterInput } from './model/component-filter.input';
import { ComponentUserRightsSaveInput } from './model/component-user-rights-save.input';
import { ComponentRoleRightsSaveInput } from './model/component-role-rights-save.input';
import { ComponentUserRightOutput } from './model/component-user-right.output';
import { ComponentOutputMapper } from './mappers/component-output.mapper';
import { ComponentCreateInput } from './model/component-create.input';
import { ComponentUpdateInput } from './model/component-update.input';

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
	 * Создание нового компонента в модуле сайта (moduleId = 5)
	 */
	@Mutation(() => ComponentOutput)
	async createComponentForModule5(
		@Args('input', { type: () => ComponentCreateInput }) input: ComponentCreateInput,
	): Promise<ComponentOutput> {
		// Явно берём поля из input (как в updateComponent), т.к. GraphQL может передать plain object
		const name = input?.name != null ? String(input.name).trim() : '';
		const title = input?.title != null ? String(input.title).trim() : null;
		const desc = input?.desc != null ? String(input.desc).trim() : null;
		if (!name) {
			throw new BadRequestException('Поле name (ключ) обязательно');
		}
		const entity = await this.componentService.createComponentForModule5({
			name,
			title: title ?? null,
			desc: desc ?? null,
		});

		// Популируем module для корректного маппинга moduleId
		await this.em.populate(entity, ['module']);

		return this.componentOutputMapper.entityToOutput(entity);
	}

	/**
	 * Обновление компонента (name, title, desc).
	 * Валидация: id обязателен (ComponentUpdateInput с class-validator).
	 */
	@Mutation(() => ComponentOutput)
	async updateComponent(
		@Args('input', { type: () => ComponentUpdateInput }) input: ComponentUpdateInput,
	): Promise<ComponentOutput> {
		const entity = await this.componentService.updateComponent({
			id: input.id,
			name: input.name,
			title: input.title,
			desc: input.desc,
		});
		await this.em.populate(entity, ['module']);
		return this.componentOutputMapper.entityToOutput(entity);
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
		return rights.map(right => ({ componentId: right.component.id }));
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
		return savedRights.map(right => ({ componentId: right.component.id }));
	}

	/**
	 * Получение прав роли на компоненты (component_role, модуль 5)
	 */
	@Query(() => [ComponentUserRightOutput])
	async roleComponentRights(
		@Args('roleId', { type: () => Int }) roleId: number,
	): Promise<ComponentUserRightOutput[]> {
		const rights = await this.componentService.getRoleComponentRights(roleId);
		return rights.map(right => ({ componentId: right.component.id }));
	}

	/**
	 * Сохранение прав роли на компоненты (component_role)
	 */
	@Mutation(() => [ComponentUserRightOutput])
	async saveRoleComponentRights(
		@Args('input') input: ComponentRoleRightsSaveInput,
	): Promise<ComponentUserRightOutput[]> {
		const savedRights = await this.componentService.saveRoleComponentRights(input);
		return savedRights.map(right => ({ componentId: right.component.id }));
	}
}
