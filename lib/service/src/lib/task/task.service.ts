import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Transform } from 'class-transformer';
import { IsArray, IsOptional } from 'class-validator';

import { TaskEntity } from './task.entity';
import { TaskTypeEntity } from './task-type.entity';
import { HitEntity } from '../hit/hit.entity';
import { UserEntity } from '../user/user.entity';
import { ClientEntity } from '../entity/client.entity';
import { CompanyEntity } from '../entity/company.entity';
import { PartnerEntity } from '../department/partner.entity';

import { HitService } from '../hit/hit.service';
import { UserService } from '../user/user.service';
import { ProductService } from '../product/product.service';
import { ClientService } from '../client/client.service';
import { TaskQb } from './task.qb';

import { removeTZ, diffInMinutes, asMoscowDate } from '../utils/date.utils';
import { AccountEntity } from '../account/account.entity';
import { AccountRepository } from '../account/account.repository';
import { PeriodService } from '../utils/period.service';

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
		@InjectRepository(TaskEntity) private taskRepository: EntityRepository<TaskEntity>,
		@InjectRepository(TaskTypeEntity)
		private taskTypeRepository: EntityRepository<TaskTypeEntity>,
		private hitService: HitService,
		private clientService: ClientService,
		private userService: UserService,
		private productService: ProductService,
		private taskQb: TaskQb,
		private accountRepo: AccountRepository,
		private periodService: PeriodService,
	) {}

	async findByParams(params: TaskFilterParams): Promise<TaskEntity[]> {
		return (await this.taskQb.create().findByParams(params)).qb.getResult();
	}

	async findByParamsWith(params: TaskFilterParams): Promise<TaskWithClientDto[]> {
		const tasks = await this.findByParams(params);

		const customerIds: Set<number> = new Set();
		const companyIds: Set<number> = new Set();
		tasks.forEach((task: TaskEntity) => {
			if (task.entityId) {
				if (task.entityType?.id === 2) {
					customerIds.add(parseInt(task.entityId));
				} else if (task.entityType?.id === 1) {
					companyIds.add(parseInt(task.entityId));
				}
			}
		});

		const customers = await this.em
			.createQueryBuilder(ClientEntity)
			.select('*')
			.joinAndSelect('accounts', 'account')
			.joinAndSelect('company', 'company')
			.andWhere({ id: { $in: Array.from(customerIds) } })
			.getResult();

		const companies = await this.em
			.getRepository(CompanyEntity)
			.find({ id: { $in: Array.from(companyIds) } });

		const dtos: TaskWithClientDto[] = tasks.map((task: TaskEntity) => {
			let name = '';
			let companyName = '';
			if (task.entityId) {
				if (task.entityType?.id === 2) {
					const customer = customers.find(
						c => c.id === parseInt(task.entityId),
					) as ClientEntity;
					if (customer) {
						name = customer.accounts[0]?.email || '';
						companyName = customer.company.name || '';
					}
				} else if (task.entityType?.id === 1) {
					const company = companies.find(
						c => c.id === parseInt(task.entityId),
					) as CompanyEntity;
					companyName = name = company.name || '';
				}
			}

			return {
				...task,
				...{
					dateCreate: removeTZ(task.dateCreate),
					dateDeadline: task.dateDeadline && removeTZ(task.dateDeadline),
					dateWaitEnd: removeTZ(task.dateWaitEnd),
					dateClose: task.dateClose && removeTZ(task.dateClose),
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
		const diffMins = diffInMinutes(now, asMoscowDate(hit.dateCreate));
		if (diffMins >= 200) {
			return `left ${diffMins} min, date hit: ${asMoscowDate(hit.dateCreate).toString()}, date process: ${now.toString()}`;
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
		/**@description 1 company, 2 customer */
		entityTypeId = 2,
		/**@description 1 handmade, 2 auto */
		typeId: 1 | 2 = 2,
		owner: UserEntity | null = null,
	): Promise<TaskEntity | false> => {
		if (user.isFake) return false;
		const WORK_HOURS = durationHours;
		const entityType = await this.taskTypeRepo.findOneOrFail(entityTypeId);
		const department = user.partner as PartnerEntity;
		const dateWaitEnd = this.addWorkHours(department?.timezone || 0, WORK_HOURS);
		const task = new TaskEntity();
		task.user = user;
		task.owner = owner || this.userService.getRepo().getReference(37);
		task.entityId = entityId.toString();
		task.entityType = entityType;
		task.dateCreate = removeTZ(new Date());
		task.dateStart = removeTZ(new Date());
		task.dateDeadline = removeTZ(dateWaitEnd);
		task.content = content;
		task.title = title;
		task.typeId = typeId;
		task.type = type;
		task.dateWaitEnd = removeTZ(dateWaitEnd);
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
		const owner = this.userService.getRepo().getReference(37);
		const entityType = await this.taskTypeRepo.findOneOrFail(2);
		const department = account.client.department as PartnerEntity;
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
		task.dateCreate = this.utc(new Date());
		task.dateCreateTz = new Date();
		task.dateDeadlineTz = dateWaitEnd;
		task.dateStart = this.utc(new Date());
		task.dateDeadline = this.utc(dateWaitEnd);
		task.content = content;
		task.title = title;
		task.typeId = 2;
		task.type = 'brand';
		task.dateWaitEnd = this.utc(dateWaitEnd);
		return task;
	};
	utc(date: Date): Date {
		const localHours = date.getHours();
		const localMinutes = date.getMinutes();
		const localSeconds = date.getSeconds();
		const localMilliseconds = date.getMilliseconds();

		// Создаем новую дату в UTC, но с локальным временем
		const utcDate = new Date(
			Date.UTC(
				date.getFullYear(),
				date.getMonth(),
				date.getDate(),
				localHours,
				localMinutes,
				localSeconds,
				localMilliseconds,
			),
		);

		return utcDate;
	}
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
}
