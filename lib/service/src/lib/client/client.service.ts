import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, EntityRepository, raw } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ClientEntity } from '../entity/client.entity';
import { AddressEntity } from '../entity/address.entity';
import { ClientQb } from './client.qb';
import { UserEntity } from '../user/user.entity';
import { ClientResponsibleMonthHistoryEntity } from './client-responsible-report/client-responsible-month-history.entity';
import { CallEntity } from '../call/call.entity';
import { MeetingEntity } from './meeting.entity';
import { RealizationEntity } from '../realization/realization.entity';
import { RealizationService } from '../realization/realization.service';
import { ClientFilterInterface } from './client.interface';
import { AccountEntity } from '../account/account.entity';
import { PartnerEntity } from '../department/partner.entity';

@Injectable()
export class ClientService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(ClientEntity) private clientRepo: EntityRepository<ClientEntity>,
		@InjectRepository(AddressEntity) private addressRepo: EntityRepository<AddressEntity>,
		@InjectRepository(ClientResponsibleMonthHistoryEntity)
		private clientResponsibleRepo: EntityRepository<ClientResponsibleMonthHistoryEntity>,
		private clientQb: ClientQb,
		private realizationService: RealizationService,
	) {}

	getRepo(): EntityRepository<ClientEntity> {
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

	/**
	 * Получает первого клиента для аккаунта (для обратной совместимости)
	 */
	async getFirstClientByAccount(account: AccountEntity): Promise<ClientEntity | null> {
		const accountWithClient = await this.em.findOne(AccountEntity, account.id, {
			populate: [
				'clientAccount',
				'clientAccount.client',
				'clientAccount.client.department',
				'clientAccount.client.responsible',
			],
		});
		return accountWithClient?.client || null;
	}

	/**
	 * Получает всех клиентов для аккаунта
	 */
	async getAllClientsByAccount(account: AccountEntity): Promise<ClientEntity[]> {
		const accountWithClient = await this.em.findOne(AccountEntity, account.id, {
			populate: [
				'clientAccount',
				'clientAccount.client',
				'clientAccount.client.department',
				'clientAccount.client.responsible',
			],
		});
		return accountWithClient?.client ? [accountWithClient.client] : [];
	}

	async getDepartmentByAccount(account: AccountEntity): Promise<PartnerEntity> {
		const client = await this.getClientByAccount(account);
		if (client) {
			return client.department;
		}
		return null;
	}
	/**@deprecated moved to userservice */
	async getResponsibleByAccount(account: AccountEntity): Promise<UserEntity> {
		const client = await this.getClientByAccount(account);
		if (client) {
			return client.responsible;
		}
	}

	async getCompanyDepartment(account: AccountEntity): Promise<ClientEntity | null> {
		const client = await this.getClientByAccount(account);
		return client || null;
	}

	async getAddresses(client: ClientEntity): Promise<AddressEntity[]> {
		return this.addressRepo.find({ clientAddress: { client } });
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

	clientsWithCalls(clients: ClientEntity[], user: UserEntity, period: Date) {
		return this.em
			.getRepository(ClientEntity)
			.find({ $in: clients, calls: { user: user, dateCreate: { $gte: period } } });
	}

	async filter(filter: ClientFilterInterface): Promise<ClientEntity[]> {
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

	async filterSaleSum(filter: ClientFilterInterface): Promise<ClientEntity[]> {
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

	async findWithFilters(filters: {
		ids?: number[];
		departmentIds?: number[];
		responsibleIds?: number[];
	}): Promise<ClientEntity[]> {
		const qb = this.em.createQueryBuilder(ClientEntity, 'client');

		if (filters.ids?.length) {
			qb.andWhere({ id: { $in: filters.ids } });
		}

		if (filters.departmentIds?.length) {
			qb.andWhere({ department: { id: { $in: filters.departmentIds } } });
		}

		if (filters.responsibleIds?.length) {
			qb.andWhere({ responsible: { id: { $in: filters.responsibleIds } } });
		}

		return qb.getResult();
	}
}
