import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { ClientEntity } from '../entity/client.entity';
import { ClientRepository } from './client.repository';
import { AddressRepository } from '../entity/address.repository';
import { ClientQb } from './client.qb';
import { UserEntity } from '../user/user.entity';
import { ClientResponsibleMonthHistoryEntity } from './client-responsible-report/client-responsible-month-history.entity';
import { ClientResponsibleMonthHistoryRepository } from './client-responsible-report/client-responsible-month-history.repository';
import { CallEntity } from '../call/call.entity';
import { MeetingEntity } from './meeting.entity';
import { RealizationEntity } from '../realization/realization.entity';
import { RealizationService } from '../realization/realization.service';
import {
	ClientFilterWithSaleInterface,
	ClientCreateType,
	ClientUpdateType,
	ClientPatchType,
	ClientID,
} from './client.interface';
import { ClientInfoEntity } from './client-info.entity';
import { AccountEntity } from '../account/account.entity';
import { DepartmentEntity } from '../department/department.entity';
import { CompanyEntity } from '../entity/company.entity';

@Injectable()
export class ClientService {
	constructor(
		private readonly em: EntityManager,
		private clientRepo: ClientRepository,
		private addressRepo: AddressRepository,
		private clientResponsibleRepo: ClientResponsibleMonthHistoryRepository,
		private clientQb: ClientQb,
		private realizationService: RealizationService,
	) {}

	getRepo(): ClientRepository {
		return this.clientRepo;
	}

	async findOne(id: number): Promise<ClientEntity> {
		const client = await this.clientRepo.findOne(id);
		if (!client) {
			throw new NotFoundException(`client by id ${id} not found`);
		}
		return client;
	}

	/**@deprecated moved to repository */
	async getClientByAccount(account: AccountEntity): Promise<ClientEntity> {
		// Используем новую прямую связь через ManyToMany
		return this.clientRepo.findOne(
			{ clientAccounts: { account } },
			{
				populate: ['department', 'responsible'],
			},
		);
	}

	async getCompanyDepartment(account: AccountEntity): Promise<ClientEntity | null> {
		const client = await this.getClientByAccount(account);
		return client || null;
	}

	/* Возвращает список клиентов, которые не покупали (реализации) за период, */
	async noRealizationPeriod(period: { start: Date; end: Date }) {
		const qb = this.clientQb.create().noRealizationPeriod(period);
		return qb.getResult();
	}

	async hasRealizationPeriod(period: { start: Date; end: Date }) {
		const qb = this.clientQb.create().hasRealizationPeriod(period);
		return qb.getResult();
	}

	async currentByUser(user: UserEntity): Promise<ClientEntity[]> {
		return this.clientRepo.find(
			{
				responsible: user,
			},
			{ populate: ['info'] },
		);
	}

	async firstDayMonthByUserHistory(
		user: UserEntity,
	): Promise<ClientResponsibleMonthHistoryEntity[]> {
		const now = new Date();
		const startDate = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);
		return await this.clientResponsibleRepo.find(
			{
				user,
				period: startDate,
			},
			{ populate: ['client'] },
		);
	}

	async firstDayMonthByUser(user: UserEntity): Promise<ClientEntity[]> {
		const now = new Date();
		const startDate = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);
		return (
			await this.clientResponsibleRepo.find(
				{
					user,
					period: startDate,
				},
				{ populate: ['client'] },
			)
		).map(row => row.client);
	}

	async newByUser(user: UserEntity): Promise<ClientEntity[]> {
		const clientsAtFirstDayMonth = await this.firstDayMonthByUser(user);
		const clientsNow = await this.currentByUser(user);
		const clientsNew = clientsNow.filter(
			c => !clientsAtFirstDayMonth.find(c1 => c1.id === c.id),
		);

		return clientsNew;
	}

	async removeByUser(user: UserEntity): Promise<ClientEntity[]> {
		const clientsAtFirstDayMonth = await this.firstDayMonthByUser(user);
		const clientsNow = await this.currentByUser(user);
		const clientsRemoved = clientsAtFirstDayMonth.filter(
			c => !clientsNow.find(c1 => c1.id === c.id),
		);

		return clientsRemoved;
	}

	async callsByClients(
		clients: ClientEntity[],
		user: UserEntity,
		period: Date,
	): Promise<CallEntity[]> {
		return this.em
			.getRepository(CallEntity)
			.find({ user, dateCreate: { $gte: period }, client: { $in: clients } });
	}

	async meetingsByClients(
		clients: ClientEntity[],
		user: UserEntity,
		period: Date,
	): Promise<MeetingEntity[]> {
		return this.em
			.getRepository(MeetingEntity)
			.find({ user, dateCreate: { $gte: period }, client: { $in: clients } });
	}

	async clientsWithCalls(
		clients: ClientEntity[],
		user: UserEntity,
		period: Date,
	): Promise<ClientEntity[]> {
		if (!clients.length) {
			return [];
		}

		return this.em.getRepository(ClientEntity).find({
			id: { $in: clients.map(client => client.id) },
			calls: { user, dateCreate: { $gte: period } },
		});
	}

	async filter(filter: ClientFilterWithSaleInterface): Promise<ClientEntity[]> {
		const qb = this.em.createQueryBuilder(ClientEntity, 'client');

		if (filter.id) {
			qb.andWhere({ id: filter.id });
		}

		if (filter.withSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withSale);
			qb.andWhere({ clientContractors: { contractor: { realizations: realQb } } });
		}

		if (filter.withoutSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withoutSale);
			qb.andWhere(
				raw([
					`not exists (${this.em
						.createQueryBuilder(RealizationEntity)
						.where({
							...{
								contractor: {
									clientContractors: { client: { id: raw('client.id') } },
								},
								...(realQb as any),
							},
						})
						.getKnexQuery()})`,
				]),
			);
		}

		return qb.getResult();
	}

	async filterSaleSum(filter: ClientFilterWithSaleInterface): Promise<ClientEntity[]> {
		const qb = this.em.createQueryBuilder(ClientEntity, 'client');

		if (filter.id) {
			qb.andWhere({ id: filter.id });
		}

		if (filter.withSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withSale);
			qb.andWhere({ clientContractors: { contractor: { realizations: realQb } } })
				.addSelect(['id', raw('sum(r2.sum)')])
				.groupBy('id');
		}

		if (filter.withoutSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withoutSale);
			qb.andWhere(
				raw([
					`not exists (${this.em
						.createQueryBuilder(RealizationEntity)
						.where({
							...{
								contractor: {
									clientContractors: { client: { id: raw('client.id') } },
								},
								...(realQb as any),
							},
						})
						.getKnexQuery()})`,
				]),
			);
		}

		return qb.getResult();
	}

	async findAll(withCompany = false): Promise<ClientEntity[]> {
		if (withCompany) {
			return this.clientRepo.findAll({
				populate: ['company'],
			});
		}
		return this.clientRepo.findAll();
	}

	async findByCompanyIds(companyIds: number[]): Promise<ClientEntity[]> {
		return this.clientRepo.find(
			{ company: { id: { $in: companyIds } } },
			{ populate: ['company'] },
		);
	}

	async create(dto: ClientCreateType): Promise<ClientEntity> {
		const company = await this.em.findOne(CompanyEntity, dto.companyId);
		if (!company) {
			throw new NotFoundException(`Company with ID ${dto.companyId} not found`);
		}

		const department = await this.em.findOne(DepartmentEntity, dto.departmentId);
		if (!department) {
			throw new NotFoundException(`Department with ID ${dto.departmentId} not found`);
		}

		const responsible = await this.em.findOne(UserEntity, dto.responsibleId);
		if (!responsible) {
			throw new NotFoundException(`User with ID ${dto.responsibleId} not found`);
		}

		const client = this.clientRepo.create({
			company,
			department,
			responsible,
			potential: dto.potential ?? null,
		});

		await this.em.persistAndFlush(client);
		return client;
	}

	async update(id: ClientID, dto: ClientUpdateType): Promise<ClientEntity> {
		const client = await this.findOne(id);

		if (dto.companyId !== undefined) {
			const company = await this.em.findOne(CompanyEntity, dto.companyId);
			if (!company) {
				throw new NotFoundException(`Company with ID ${dto.companyId} not found`);
			}
			client.company = company;
		}

		if (dto.departmentId !== undefined) {
			const department = await this.em.findOne(DepartmentEntity, dto.departmentId);
			if (!department) {
				throw new NotFoundException(`Department with ID ${dto.departmentId} not found`);
			}
			client.department = department;
		}

		if (dto.responsibleId !== undefined) {
			const responsible = await this.em.findOne(UserEntity, dto.responsibleId);
			if (!responsible) {
				throw new NotFoundException(`User with ID ${dto.responsibleId} not found`);
			}
			client.responsible = responsible;
		}

		if (dto.potential !== undefined) {
			client.potential = dto.potential;
		}

		await this.em.persistAndFlush(client);
		return client;
	}

	async patch(id: ClientID, dto: ClientPatchType): Promise<ClientEntity> {
		const client = await this.findOne(id);

		if (dto.companyId !== undefined) {
			const company = await this.em.findOne(CompanyEntity, dto.companyId);
			if (!company) {
				throw new NotFoundException(`Company with ID ${dto.companyId} not found`);
			}
			client.company = company;
		}

		if (dto.departmentId !== undefined) {
			const department = await this.em.findOne(DepartmentEntity, dto.departmentId);
			if (!department) {
				throw new NotFoundException(`Department with ID ${dto.departmentId} not found`);
			}
			client.department = department;
		}

		if (dto.responsibleId !== undefined) {
			const responsible = await this.em.findOne(UserEntity, dto.responsibleId);
			if (!responsible) {
				throw new NotFoundException(`User with ID ${dto.responsibleId} not found`);
			}
			client.responsible = responsible;
		}

		if (dto.potential !== undefined) {
			client.potential = dto.potential;
		}

		// Обновление info через ClientInfoEntity
		if (dto.info !== undefined) {
			let clientInfo = await this.em.findOne(ClientInfoEntity, { client });

			if (!clientInfo) {
				clientInfo = this.em.create(ClientInfoEntity, {
					client,
					info: typeof dto.info === 'string' ? dto.info : JSON.stringify(dto.info),
					percent: 0, // TODO: calculate percent if needed
				});
			} else {
				clientInfo.info =
					typeof dto.info === 'string' ? dto.info : JSON.stringify(dto.info);
			}

			await this.em.persist(clientInfo);
		}

		await this.em.persistAndFlush(client);
		return client;
	}

	// async delete(id: ClientID): Promise<boolean> {
	// 	const client = await this.clientRepo.findOne(id);
	// 	if (!client) {
	// 		return false;
	// 	}
	// 	await this.em.removeAndFlush(client);
	// 	return true;
	// }
}
