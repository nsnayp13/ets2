import { Query, Resolver, Args, Mutation, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { UserCtx } from '../../decorators/context.decorator';
import {
	TaskRepository,
	TaskService,
	TaskCommentRepository,
	TaskCommentEntity,
	TaskEntity,
	UserEntity,
} from '@ets/service';
import { TaskOutput } from './model/task.output';
import { TaskCommentOutput } from './model/task-comment.output';
import { TaskFilterInput } from './model/task-filter.input';
import { TaskCreateInput } from './model/task-create.input';
import { TaskCreateForClientsInput } from './model/task-create-for-clients.input';
import { TaskUpdateInput } from './model/task-update.input';
import { TaskOutputMapper } from './mappers/task-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { TaskClientNameDataLoader } from './loaders/task-client-name.loader';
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
		private readonly taskCommentRepo: TaskCommentRepository,
		private readonly em: EntityManager,
		private readonly taskOutputMapper: TaskOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly taskClientNameDataLoader: TaskClientNameDataLoader,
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
	 * Создание задач: на каждую сущность (company/account/client) — своя задача с одним контентом;
	 * если сущностей нет — одна задача без связи. ownerId = UserCtx, userId = передан явно или по client.responsible (только при только clientIds и responsibleForClient).
	 */
	@Mutation(() => [TaskOutput])
	async createTasksForClients(
		@Args('input') input: TaskCreateForClientsInput,
		@UserCtx() user: UserEntity,
	): Promise<TaskOutput[]> {
		const companyIds = input.companyIds ?? [];
		const accountIds = input.accountIds ?? [];
		const clientIds = input.clientIds ?? [];
		const entities = await this.taskService.createTasksForClients({
			ownerId: user.id,
			companyIds,
			accountIds,
			clientIds,
			title: input.title,
			shortDescription: input.shortDescription ?? null,
			content: input.content ?? null,
			dateDeadline: input.dateDeadline ?? null,
			responsibleForClient: input.responsibleForClient ?? true,
			userId: input.userId ?? null,
		});
		return entities.map(e => this.taskOutputMapper.entityToOutput(e));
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

	/** ownerId → User через FK DataLoader (батчинг по ownerId). */
	@ResolveField(() => UserOutput, { nullable: true })
	async owner(@Parent() parent: TaskOutput): Promise<UserOutput | null> {
		if (!parent.ownerId) return null;
		const loader = this.fkDataLoader.create<UserEntity>(UserEntity);
		const entity = await loader.load(parent.ownerId as any);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}

	/** userId → User через FK DataLoader (батчинг по userId). */
	@ResolveField(() => UserOutput)
	async user(@Parent() parent: TaskOutput): Promise<UserOutput | null> {
		if (!parent.userId) return null;
		const loader = this.fkDataLoader.create<UserEntity>(UserEntity);
		const entity = await loader.load(parent.userId as any);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}

	/** clientName по entityTypeId: 1=Company (company.name), 2=Account (account.email), 3=Client (client.company.name). */
	@ResolveField(() => String, { nullable: true })
	async clientName(@Parent() parent: TaskOutput): Promise<string | null> {
		const key = this.taskClientNameDataLoader.key(
			parent.entityTypeId ?? undefined,
			parent.entityId ?? undefined,
		);
		return key ? this.taskClientNameDataLoader.load(key) : null;
	}

	/** Комментарии к задаче (по образцу siteapi getTask/comments). */
	@ResolveField(() => [TaskCommentOutput])
	async comments(@Parent() parent: TaskOutput): Promise<TaskCommentOutput[]> {
		const list = await this.taskCommentRepo.findByTaskId(parent.id);
		return list.map(e => this.entityToCommentOutput(e));
	}

	/** Создание комментария к задаче (по образцу siteapi postComment). */
	@Mutation(() => TaskCommentOutput)
	async createTaskComment(
		@Args('taskId', { type: () => String }) taskId: string,
		@Args('text', { type: () => String }) text: string,
		@UserCtx() user: UserEntity,
	): Promise<TaskCommentOutput> {
		const comment = this.em.create(TaskCommentEntity, {
			task: this.em.getReference(TaskEntity, taskId),
			user: this.em.getReference(UserEntity, user.id),
			text: text.trim() || undefined,
		});
		await this.em.persistAndFlush(comment);
		return this.entityToCommentOutput(comment);
	}

	private entityToCommentOutput(e: TaskCommentEntity): TaskCommentOutput {
		return {
			id: String(e.id),
			taskId: e.task.id,
			userId: e.user.id,
			text: e.text ?? null,
			dateCreate: e.dateCreate,
		};
	}
}
