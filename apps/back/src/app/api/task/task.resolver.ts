import { Query, Resolver, Args, Mutation, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { UserCtx } from '../../decorators/context.decorator';
import { TaskRepository, TaskService, UserEntity } from '@ets/service';
import { TaskOutput } from './model/task.output';
import { TaskFilterInput } from './model/task-filter.input';
import { TaskCreateInput } from './model/task-create.input';
import { TaskUpdateInput } from './model/task-update.input';
import { TaskOutputMapper } from './mappers/task-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { UserOutput } from '../users/model/user.output';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';

/**
 * Task Resolver - Резолвер для работы с Task
 *
 * @description GraphQL резолвер для управления Task. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 */
@Resolver(() => TaskOutput)
@UseGuards(AuthGuard)
export class TaskResolver {
	constructor(
		private readonly taskService: TaskService,
		private readonly taskRepo: TaskRepository,
		private readonly taskOutputMapper: TaskOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly userOutputMapper: UserOutputMapper,
	) {}

	/**
	 * Получение списка Task с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа TaskFilterInput
	 * @returns Promise<TaskOutput[]> - Массив Output моделей
	 */
	@Query(() => [TaskOutput])
	async tasks(
		@Args('filter', { type: () => TaskFilterInput, nullable: true })
		filter?: TaskFilterInput,
	): Promise<TaskOutput[]> {
		if (!filter) {
			throw new Error(
				'Фильтр обязателен для запроса задач. Укажите хотя бы один критерий фильтрации (ids, userIds, period и т.д.)',
			);
		}

		const entities = await this.taskService.filter(filter);
		return entities.map(entity => this.taskOutputMapper.entityToOutput(entity));
	}

	/**
	 * Получение одной задачи по ID
	 *
	 * @param id - ID задачи
	 * @returns Promise<TaskOutput | null> - Output модель или null
	 */
	@Query(() => TaskOutput, { nullable: true })
	async task(@Args('id', { type: () => String }) id: string): Promise<TaskOutput | null> {
		const entity = await this.taskRepo.findById(id);
		return entity ? this.taskOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Создание новой задачи
	 *
	 * @param input - Input модель для создания задачи
	 * @param user - Пользователь из контекста
	 * @returns Promise<TaskOutput> - Созданная Output модель
	 */
	@Mutation(() => TaskOutput)
	async createTask(
		@Args('input') input: TaskCreateInput,
		@UserCtx() user: UserEntity,
	): Promise<TaskOutput> {
		// Передаем userId из контекста
		const entity = await this.taskService.createTask({ ...input, userId: user.id });
		return this.taskOutputMapper.entityToOutput(entity);
	}

	/**
	 * Обновление задачи
	 *
	 * @param input - Input модель для обновления задачи
	 * @param user - Пользователь из контекста
	 * @returns Promise<TaskOutput> - Обновленная Output модель
	 */
	@Mutation(() => TaskOutput)
	async updateTask(
		@Args('input') input: TaskUpdateInput,
		@UserCtx() user: UserEntity,
	): Promise<TaskOutput> {
		// Передаем userId из контекста для безопасности
		const entity = await this.taskService.updateTask({ ...input, userId: user.id });
		return this.taskOutputMapper.entityToOutput(entity);
	}

	/**
	 * Удаление задачи
	 *
	 * @param id - ID задачи
	 * @returns Promise<boolean> - true если удалено успешно
	 */
	@Mutation(() => Boolean)
	async deleteTask(@Args('id', { type: () => String }) id: string): Promise<boolean> {
		await this.taskService.deleteTask(id);
		return true;
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async owner(@Parent() parent: TaskOutput): Promise<UserOutput | null> {
		if (!parent.ownerId) return null;
		const loader = this.fkDataLoader.create<UserEntity>(UserEntity);
		const entity = await loader.load(parent.ownerId as any);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => UserOutput)
	async user(@Parent() parent: TaskOutput): Promise<UserOutput | null> {
		if (!parent.userId) return null;
		const loader = this.fkDataLoader.create<UserEntity>(UserEntity);
		const entity = await loader.load(parent.userId as any);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}
}
