import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { Transform } from 'class-transformer';
import { IsArray, IsOptional } from 'class-validator';

import { TaskEntity } from './task.entity';
import { TaskTypeEntity } from './task-type.entity';
import { TaskRepository } from './task.repository';
import { TaskCreateType, TaskUpdateType, TaskFilterType } from './task.types';
import { HitEntity } from '../hit/hit.entity';
import { UserEntity } from '../user/user.entity';
import { ClientEntity } from '../entity/client.entity';
import { CompanyEntity } from '../entity/company.entity';
import { DepartmentEntity } from '../department/department.entity';

import { HitService } from '../hit/hit.service';
import { ProductService } from '../product/product.service';
import { ClientService } from '../client/client.service';
import { TaskQb } from './task.qb';

import { diffInMinutes } from '../utils/date.utils';
import { AccountEntity } from '../account/account.entity';
import { AccountRepository } from '../account/account.repository';
import { PeriodService } from '../utils/period.service';
import { UserRepository } from '../user/user.repository';

export class TaskFilterParams {
	@Transform(({ value }) =>
		value
			.toString()
			.split(',')
			.map((el: string) => new Date(el)),
	)
	@IsArray()
	@IsOptional()
	period?: Date[];
}

export type TaskWithClientDto = TaskEntity & {
	client?: { name: string; companyName: string; entityId: string; entityTypeId: number };
};

/** Сервис постановки задач */
@Injectable()
export class TaskService {
	public taskRepo = this.em.getRepository(TaskEntity);
	public taskTypeRepo = this.em.getRepository(TaskTypeEntity);

	constructor(
		private readonly em: EntityManager,
		private readonly taskRepository: TaskRepository,
		private hitService: HitService,
		private clientService: ClientService,
		private userRepo: UserRepository,
		private productService: ProductService,
		private taskQb: TaskQb,
		private accountRepo: AccountRepository,
		private periodService: PeriodService,
	) {}

	async findByParams(params: TaskFilterParams): Promise<TaskEntity[]> {
		return (await this.taskQb.create().findByParams(params)).qb.getResult();
	}

	/** entityTypeId: 1 = Company, 2 = Account, 3 = Client */
	async findByParamsWith(params: TaskFilterParams): Promise<TaskWithClientDto[]> {
		const ENTITY_TYPE_COMPANY = 1;
		const ENTITY_TYPE_ACCOUNT = 2;
		const ENTITY_TYPE_CLIENT = 3;

		const tasks = await this.findByParams(params);

		const companyIds: Set<number> = new Set();
		const accountIds: Set<number> = new Set();
		const clientIds: Set<number> = new Set();
		tasks.forEach((task: TaskEntity) => {
			if (task.entityId) {
				const id = parseInt(task.entityId, 10);
				if (Number.isNaN(id)) return;
				if (task.entityType?.id === ENTITY_TYPE_COMPANY) companyIds.add(id);
				else if (task.entityType?.id === ENTITY_TYPE_ACCOUNT) accountIds.add(id);
				else if (task.entityType?.id === ENTITY_TYPE_CLIENT) clientIds.add(id);
			}
		});

		const companies = await this.em
			.getRepository(CompanyEntity)
			.find({ id: { $in: Array.from(companyIds) } });

		const accounts = await this.em.find(
			AccountEntity,
			{ id: { $in: Array.from(accountIds) } },
			{ populate: ['clientAccount', 'clientAccount.client', 'clientAccount.client.company'] },
		);

		const clients = await this.em.find(
			ClientEntity,
			{ id: { $in: Array.from(clientIds) } },
			{ populate: ['clientAccounts', 'clientAccounts.account', 'company'] },
		);

		const companyMap = new Map(companies.map(c => [c.id, c]));
		const accountMap = new Map(accounts.map(a => [a.id, a]));
		const clientMap = new Map(clients.map(c => [c.id, c]));

		const dtos: TaskWithClientDto[] = tasks.map((task: TaskEntity) => {
			let name = '';
			let companyName = '';
			if (task.entityId) {
				const id = parseInt(task.entityId, 10);
				if (task.entityType?.id === ENTITY_TYPE_COMPANY) {
					const company = companyMap.get(id);
					if (company) companyName = name = company.name || '';
				} else if (task.entityType?.id === ENTITY_TYPE_ACCOUNT) {
					const account = accountMap.get(id);
					if (account) {
						name = account.email || '';
						companyName = account.company?.name ?? '';
					}
				} else if (task.entityType?.id === ENTITY_TYPE_CLIENT) {
					const client = clientMap.get(id);
					if (client) {
						const firstAccount = client.clientAccounts.isInitialized()
							? client.clientAccounts.getItems()[0]?.account
							: undefined;
						name = firstAccount?.email || '';
						companyName = client.company?.name || '';
					}
				}
			}

			return {
				...task,
				...{
					dateCreate: task.dateCreate,
					dateDeadline: task.dateDeadline && task.dateDeadline,
					dateWaitEnd: task.dateWaitEnd,
					dateClose: task.dateClose && task.dateClose,
					client: {
						name,
						companyName,
						entityId: task.entityId as unknown as string,
						entityTypeId: task.entityType?.id as unknown as number,
					},
				},
			};
		});

		return dtos;
	}

	isCommonHitTaskMatch = async (hit: HitEntity): Promise<boolean> => {
		if ((!hit.text || hit.text !== '') && !hit.user) return false;
		const account = hit.account;
		const client = await this.clientService.getClientByAccount(account);
		if (!client) return false;

		const entityType = await this.taskTypeRepo.findOneOrFail(2);
		const period = new Date();
		period.setHours(period.getHours() - 6);

		const haveTaskBefore = await this.taskRepo.count({
			$and: [
				{ entityId: account.id.toString() },
				{ entityType },
				{ dateCreate: { $gte: period } },
			],
		});

		if (haveTaskBefore === 0) return true;

		return false;
	};

	/**
	 * Создать задачу по пробою из наличия
	 * Лучшее предложение и проверка на спец группы номенклатур
	 */
	processHitStock = async (hit: HitEntity): Promise<TaskEntity | false | string> => {
		let task: TaskEntity | undefined;
		const now = new Date();
		const diffMins = diffInMinutes(now, hit.dateCreate);
		if (diffMins >= 200) {
			return `left ${diffMins} min, date hit: ${hit.dateCreate.toString()}, date process: ${now.toString()}`;
		}
		const processProductSpecialGroup = await this.processProductSpecialGroup(hit);
		const processHitBestOffer = await this.processHitBestOffer(hit);

		if (processProductSpecialGroup) {
			task = processProductSpecialGroup as TaskEntity;
		} else if (processHitBestOffer) {
			task = processHitBestOffer as TaskEntity;
		}

		if (task && task.user && task.user.isFake) {
			return false;
		}

		if (task) {
			const taskEntity = await this.em.create(TaskEntity, task);
			await this.em.persistAndFlush(taskEntity);
			return task;
		}
		return false;
	};

	create = async (
		title: string,
		content: string,
		user: UserEntity,
		entityId: number | string,
		/** @description string type or key, only for simple select */
		type: string,
		durationHours = 2,
		/** @description entityTypeId: 1 = Company, 2 = Account, 3 = Client */
		entityTypeId = 2,
		/**@description 1 handmade, 2 auto */
		typeId: 1 | 2 = 2,
		owner: UserEntity | null = null,
	): Promise<TaskEntity | false> => {
		if (user.isFake) return false;
		const WORK_HOURS = durationHours;
		const entityType = await this.taskTypeRepo.findOneOrFail(entityTypeId);
		const department = user.department as DepartmentEntity;
		const dateWaitEnd = this.addWorkHours(department?.timezone || 0, WORK_HOURS);
		const task = new TaskEntity();
		task.user = user;
		task.owner = owner || this.userRepo.getReference(37);
		task.entityId = entityId.toString();
		task.entityType = entityType;
		task.dateCreate = new Date();
		task.dateStart = new Date();
		task.dateDeadline = dateWaitEnd;
		task.content = content;
		task.title = title;
		task.typeId = typeId;
		task.type = type;
		task.dateWaitEnd = dateWaitEnd;
		return task;
	};

	/** Создать объект задача с общими свойствами для задач пробоев */
	private createHitTask = async (
		accountRes: AccountEntity,
		hit: HitEntity,
		title: string,
		content = '',
	): Promise<TaskEntity | false> => {
		const account = await this.accountRepo.findByIdWithClient(accountRes.id);
		const responsible = account.client.responsible as UserEntity;
		if (responsible.isFake) return false;
		const WORK_HOURS = 2 * 60;
		content =
			content +
			`Посмотреть пробои за сегодня, позвонить клиенту. \n<a href="http://old.etsgroup.ru/admin/hitdeal?hit_id=${hit.id}"  target="_blank">Посмотреть пробои</a>`;
		const owner = this.userRepo.getReference(37);
		const entityType = await this.taskTypeRepo.findOneOrFail(2);
		const department = account.client.department as DepartmentEntity;
		const dateWaitEnd = this.periodService.addWorkingMinutes(
			WORK_HOURS,
			new Date(),
			department?.timezone + 3,
		); //this.addWorkHours(department?.timezone || 0, WORK_HOURS);
		const task = new TaskEntity();
		task.user = responsible;
		task.owner = owner;
		task.entityId = account.id.toString();
		task.entityType = entityType;
		task.dateCreate = new Date();
		task.dateCreateTz = new Date();
		task.dateDeadlineTz = dateWaitEnd;
		task.dateStart = new Date();
		task.dateDeadline = dateWaitEnd;
		task.content = content;
		task.title = title;
		task.typeId = 2;
		task.type = 'brand';
		task.dateWaitEnd = dateWaitEnd;
		return task;
	};

	/** Задача пробоя по спец группе */
	processProductSpecialGroup = async (hit: HitEntity): Promise<TaskEntity | false> => {
		if (!hit.text || hit.text === '' || hit.user) return false;
		const account = hit.account;

		// Получаем данные о наличии продукта
		const productStock = await this.hitService.getProductStock(hit);
		const groupIsSale = await this.productService.getSpecialGroupIsSale();
		const groupStar = await this.productService.getSpecialGroupStar();
		const hitOffersStock = await this.hitService.getHitOfferStock(hit);

		// Проверяем условия для создания задачи по спец группе
		if (productStock.length > 0 && hitOffersStock.length > 0) {
			// Проверяем, есть ли товары в спец группах
			const hasIsSaleProduct = productStock.some(
				offer => offer.product.productType?.id === groupIsSale.id,
			);
			const hasStarProduct = productStock.some(
				offer => offer.product.productType?.id === groupStar.id,
			);

			if (hasIsSaleProduct || hasStarProduct) {
				// Проверяем, не было ли задач за последние 6 часов
				const entityType = await this.taskTypeRepo.findOneOrFail(2);
				const period = new Date();
				period.setHours(period.getHours() - 6);

				const haveTaskBefore = await this.taskRepo.count({
					$and: [
						{ entityId: account.id.toString() },
						{ entityType },
						{ dateCreate: { $gte: period } },
					],
				});

				const responsible = account.client.responsible as UserEntity;
				if (responsible.isFake) return false;

				if (haveTaskBefore === 0) {
					const task = await this.createHitTask(account, hit, 'Пробой спец группы');
					return task;
				}
			}
		}

		return false;
	};

	/** Задача для пробоя. Условия:
	 * Запросил сам клиент
	 * Есть текст запроса
	 * В наличии, более суммы, бренд
	 * Учетка находится связана с компанией (без компании не может пробивать)
	 * Не было задач за последние 6 часов
	 */
	processHitBestOffer = async (hit: HitEntity): Promise<TaskEntity | false> => {
		if (!hit.text || hit.text === '' || hit.user) return false;
		const entityType = await this.taskTypeRepo.findOneOrFail(2);
		const bestOffer = await this.hitService.getBestHitOffer(hit);
		const account = await this.accountRepo.findByIdWithClient(hit.account.id);

		if (bestOffer && account) {
			const bestOfferTaskMatch = await this.hitService.bestOfferTaskMatch(bestOffer);
			const comDep = await this.clientService.getCompanyDepartment(account);

			if (comDep && bestOfferTaskMatch) {
				const period = new Date();
				period.setHours(period.getHours() - 6);

				const haveTaskBefore = await this.taskRepo.count({
					$and: [
						{ entityId: account.id.toString() },
						{ entityType },
						{ dateCreate: { $gte: period } },
					],
				});

				const responsible = account.client.responsible as UserEntity;
				if (responsible.isFake) return false;

				if (haveTaskBefore === 0 && bestOfferTaskMatch) {
					const task = await this.createHitTask(account, hit, 'Пробой наличия');
					return task;
				}
			}
		}
		return false;
	};

	/** Утилита для добавления рабочих часов */
	private addWorkHours(timezone: number, hours: number): Date {
		const now = new Date();
		now.setHours(now.getHours() + hours);
		return now;
	}

	/**
	 * Создание новой задачи (для GraphQL API)
	 *
	 * @param data - Данные для создания задачи
	 * @returns Promise<TaskEntity> - Созданная задача
	 */
	async createTask(data: TaskCreateType): Promise<TaskEntity> {
		const user = await this.em.findOneOrFail(UserEntity, { id: data.userId });

		const task = new TaskEntity();
		task.user = user;
		task.title = data.title;
		task.typeId = data.typeId;
		task.dateStart = data.dateStart;
		task.dateWaitEnd = data.dateWaitEnd;
		task.dateCreate = new Date();

		if (data.ownerId !== undefined && data.ownerId !== null) {
			task.owner = await this.em.findOneOrFail(UserEntity, { id: data.ownerId });
		}

		if (data.entityTypeId !== undefined && data.entityTypeId !== null) {
			task.entityType = await this.em.findOneOrFail(TaskTypeEntity, {
				id: data.entityTypeId,
			});
		}

		if (data.entityId !== undefined && data.entityId !== null) {
			task.entityId = data.entityId;
		}

		if (data.shortDescription !== undefined) {
			task.shortDescription = data.shortDescription;
		}

		if (data.content !== undefined) {
			task.content = data.content;
		}

		if (data.dateDeadline !== undefined) {
			task.dateDeadline = data.dateDeadline;
		}

		if (data.dateClose !== undefined) {
			task.dateClose = data.dateClose;
		}

		if (data.groupId !== undefined) {
			task.groupId = data.groupId;
		}

		if (data.priorityId !== undefined) {
			task.priorityId = data.priorityId;
		}

		if (data.forEveryClient !== undefined) {
			task.forEveryClient = data.forEveryClient;
		}

		if (data.type !== undefined) {
			task.type = data.type;
		}

		await this.em.persistAndFlush(task);
		return task;
	}

	/**
	 * Создание задач: ownerId = UserCtx; userId = передан явно или по client.responsible.id (только если только clientIds и responsibleForClient).
	 * На каждую сущность (company/account/client) — своя задача с одним контентом; если сущностей нет — одна задача без связи.
	 */
	async createTasksForClients(params: {
		ownerId: number;
		companyIds: number[];
		accountIds: number[];
		clientIds?: number[];
		title: string;
		shortDescription?: string | null;
		content?: string | null;
		dateDeadline?: Date | null;
		responsibleForClient: boolean;
		userId?: number | null;
	}): Promise<TaskEntity[]> {
		const {
			ownerId,
			companyIds = [],
			accountIds = [],
			clientIds = [],
			title,
			shortDescription,
			content,
			dateDeadline,
			responsibleForClient,
			userId,
		} = params;

		const hasEntities =
			companyIds.length > 0 || accountIds.length > 0 || clientIds.length > 0;
		const hasCompanyOrAccount = companyIds.length > 0 || accountIds.length > 0;
		const onlyClients = clientIds.length > 0 && !hasCompanyOrAccount;

		if (hasCompanyOrAccount && (userId == null || userId === undefined)) {
			throw new Error('userId обязателен при выборе компании или аккаунта');
		}
		if (onlyClients && !responsibleForClient && (userId == null || userId === undefined)) {
			throw new Error('userId обязателен, когда ответственный не по клиенту');
		}
		if (!hasEntities && (userId == null || userId === undefined)) {
			throw new Error('userId обязателен для задачи без связи с сущностью');
		}

		const dateStart = new Date();
		const dateWaitEnd = dateDeadline ?? new Date(dateStart.getTime() + 2 * 60 * 60 * 1000);
		// entityTypeId: 1 = Company, 2 = Account, 3 = Client
		const entityTypeCompany = 1;
		const entityTypeAccount = 2;
		const entityTypeClient = 3;
		const assignedUser =
			userId != null ? await this.em.findOne(UserEntity, userId) : null;
		const tasks: TaskEntity[] = [];

		const basePayload = {
			ownerId,
			title,
			shortDescription: shortDescription ?? null,
			content: content ?? null,
			typeId: 1,
			dateStart,
			dateDeadline: dateDeadline ?? undefined,
			dateWaitEnd,
		};

		// Нет сущностей — одна задача без связи (без entityTypeId/entityId)
		if (!hasEntities) {
			if (!assignedUser) {
				throw new Error('Укажите ответственного (userId) для задачи без связи');
			}
			const entity = await this.createTask({
				...basePayload,
				userId: assignedUser.id,
			});
			tasks.push(entity);
			return tasks;
		}

		// Задачи по компаниям — всегда явный userId
		if (companyIds.length > 0) {
			if (!assignedUser) {
				throw new Error('Укажите ответственного для задач по компаниям');
			}
			for (const companyId of companyIds) {
				const entity = await this.createTask({
					...basePayload,
					userId: assignedUser.id,
					entityTypeId: entityTypeCompany,
					entityId: String(companyId),
				});
				tasks.push(entity);
			}
		}

		// Задачи по аккаунтам — всегда явный userId
		if (accountIds.length > 0) {
			if (!assignedUser) {
				throw new Error('Укажите ответственного для задач по аккаунтам');
			}
			for (const accountId of accountIds) {
				const entity = await this.createTask({
					...basePayload,
					userId: assignedUser.id,
					entityTypeId: entityTypeAccount,
					entityId: String(accountId),
				});
				tasks.push(entity);
			}
		}

		// Задачи по клиентам: только при только clientIds и responsibleForClient — userId по client.responsible.id
		if (clientIds.length > 0) {
			const useClientResponsible = onlyClients && responsibleForClient;

			if (useClientResponsible) {
				const clients = await this.em.find(
					ClientEntity,
					{ id: { $in: clientIds } },
					{ populate: ['responsible'] },
				);
				const clientMap = new Map(clients.map(c => [c.id, c]));
				for (const clientId of clientIds) {
					const client = clientMap.get(clientId);
					if (!client) {
						throw new Error(`Клиент с id ${clientId} не найден`);
					}
					const responsible = client.responsible;
					const isResponsibleValid =
						responsible && !responsible.isFake && responsible.active;
					const user = isResponsibleValid ? responsible : assignedUser;
					if (!user) {
						throw new Error(
							`Не найден ответственный для клиента ${clientId} и userId не передан`,
						);
					}
					const entity = await this.createTask({
						...basePayload,
						userId: user.id,
						entityTypeId: entityTypeClient,
						entityId: String(clientId),
					});
					tasks.push(entity);
				}
			} else {
				if (!assignedUser) {
					throw new Error('Укажите ответственного для задач по клиентам');
				}
				for (const clientId of clientIds) {
					const entity = await this.createTask({
						...basePayload,
						userId: assignedUser.id,
						entityTypeId: entityTypeClient,
						entityId: String(clientId),
					});
					tasks.push(entity);
				}
			}
		}

		return tasks;
	}

	/**
	 * Фильтрация задач с валидацией (для GraphQL API)
	 *
	 * @param filter - Фильтр типа TaskFilterType
	 * @returns Promise<TaskEntity[]> - Массив Entity
	 * @throws Error если фильтр пустой или не содержит критериев
	 */
	async filter(filter: TaskFilterType): Promise<TaskEntity[]> {
		// Защита от загрузки всех записей: требуем хотя бы один критерий фильтрации
		const hasFilter = !!(
			filter.ids?.length ||
			filter.userIds?.length ||
			filter.ownerIds?.length ||
			filter.entityTypeIds?.length ||
			filter.entityIds?.length ||
			filter.typeIds?.length ||
			filter.priorityIds?.length ||
			filter.dateStart ||
			filter.dateDeadline ||
			filter.dateClose ||
			filter.closed === true ||
			filter.closed === false ||
			filter.typeNull === true ||
			filter.period
		);

		if (!hasFilter) {
			throw new Error(
				'Фильтр обязателен для запроса задач. Укажите хотя бы один критерий фильтрации (ids, userIds, period и т.д.)',
			);
		}

		return this.taskRepository.filter(filter);
	}

	/**
	 * Обновление задачи (для GraphQL API)
	 *
	 * @param data - Данные для обновления задачи
	 * @returns Promise<TaskEntity> - Обновленная задача
	 */
	async updateTask(data: TaskUpdateType): Promise<TaskEntity> {
		const task = await this.taskRepository.findById(data.id);
		if (!task) {
			throw new Error(`Task with id ${data.id} not found`);
		}

		if (data.userId !== undefined) {
			task.user = await this.em.findOneOrFail(UserEntity, { id: data.userId });
		}

		if (data.ownerId !== undefined) {
			if (data.ownerId === null) {
				task.owner = undefined;
			} else {
				task.owner = await this.em.findOneOrFail(UserEntity, { id: data.ownerId });
			}
		}

		if (data.entityTypeId !== undefined) {
			if (data.entityTypeId === null) {
				task.entityType = undefined;
			} else {
				task.entityType = await this.em.findOneOrFail(TaskTypeEntity, {
					id: data.entityTypeId,
				});
			}
		}

		if (data.entityId !== undefined) {
			task.entityId = data.entityId;
		}

		if (data.title !== undefined) {
			task.title = data.title;
		}

		if (data.shortDescription !== undefined) {
			task.shortDescription = data.shortDescription;
		}

		if (data.content !== undefined) {
			task.content = data.content;
		}

		if (data.typeId !== undefined) {
			task.typeId = data.typeId;
		}

		if (data.dateStart !== undefined) {
			task.dateStart = data.dateStart;
		}

		if (data.dateDeadline !== undefined) {
			task.dateDeadline = data.dateDeadline;
		}

		if (data.dateClose !== undefined) {
			task.dateClose = data.dateClose;
		}

		if (data.dateWaitEnd !== undefined) {
			task.dateWaitEnd = data.dateWaitEnd;
		}

		if (data.groupId !== undefined) {
			task.groupId = data.groupId;
		}

		if (data.priorityId !== undefined) {
			task.priorityId = data.priorityId;
		}

		if (data.forEveryClient !== undefined) {
			task.forEveryClient = data.forEveryClient;
		}

		if (data.type !== undefined) {
			task.type = data.type;
		}

		await this.em.persistAndFlush(task);
		return task;
	}

	/**
	 * Удаление задачи (для GraphQL API)
	 *
	 * @param id - ID задачи
	 * @returns Promise<void>
	 */
	async deleteTask(id: string): Promise<void> {
		const task = await this.taskRepository.findById(id);
		if (!task) {
			throw new Error(`Task with id ${id} not found`);
		}

		await this.em.removeAndFlush(task);
	}
}
