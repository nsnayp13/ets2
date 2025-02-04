import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ClientEntity } from '../entity/client.entity';
import { AddressEntity } from '../entity/address.entity';

import { ClientQb } from './client.qb';
import { UserEntity } from '../user/user.entity';
import { ClientResponsibleMonthHistoryEntity } from './client-responsible-month-history.entity';
import { CallEntity } from '../entity/call.entity';
import { MeetingEntity } from './meeting.entity';

import { RealizationEntity } from '../testEntity/realization.entity';
import { ClientResponsibleReportResponse } from './clientResponsibleReportResponse.dto';

@Injectable()
export class ClientService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(ClientEntity) private clientRepo: EntityRepository<ClientEntity>,
		@InjectRepository(AddressEntity) private addressRepo: EntityRepository<AddressEntity>,
		@InjectRepository(ClientResponsibleMonthHistoryEntity)
		private clientResponsibleRepo: EntityRepository<ClientResponsibleMonthHistoryEntity>,
		private clientQb: ClientQb,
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

	async clientResponsibleReport(): Promise<ClientResponsibleReportResponse[]> {
		const users = await this.em.getRepository(UserEntity).find({ active: true });
		const res: ClientResponsibleReportResponse[] = [];
		const now = new Date();
		const startDate = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);

		for await (const user of users) {
			const clientsNow = await this.currentByUser(user);
			const clientsNew = await this.newByUser(user);
			const clientsFDM = await this.firstDayMonthByUser(user);
			const clientsAll = [...clientsFDM, ...clientsNew];

			const clientsHistory = await this.firstDayMonthByUserHistory(user);

			const realizationClientsNew = await this.em.getRepository(RealizationEntity).find({
				contractor: {
					clientContractors: { client: { $in: clientsNew } },
				},
				period: { $gte: startDate },
			});
			const realizationClientsNow = await this.em.getRepository(RealizationEntity).find(
				{
					contractor: {
						clientContractors: { client: { $in: clientsNow } },
					},
					period: { $gte: startDate },
				},
				{ populate: ['realizationProducts'] },
			);

			const potentialFDM = clientsFDM.reduce((a, b) => (a = a + b.potential), 0);
			const potentialNow = clientsNow.reduce((a, b) => (a = a + b.potential), 0);

			const potentialPositive = clientsAll.reduce((a, client) => {
				const potentialWas =
					clientsHistory.find(h => h.client.id === client.id)?.potential ?? 0;
				const diff = client.potential - potentialWas;
				a = a + (diff > 0 ? diff : 0);
				return a;
			}, 0);

			const potentialNegative = clientsAll.reduce((a, client) => {
				const potentialWas =
					clientsHistory.find(h => h.client.id === client.id)?.potential ?? 0;
				const diff = potentialWas - client.potential;
				a = a + (diff > 0 ? diff : 0);
				return a;
			}, 0);

			res.push({
				userId: user.id,
				userFullName: `${user.lastName} ${user.name}`,
				clientsNow: clientsNow.length,
				clientsNew: clientsNew.length,
				clientsFDM: clientsFDM.length,
				clientsNewWithPotential: clientsNew.filter(c => c.potential > 0).length,
				meetings: (await this.meetingsByClients(clientsNow, user, startDate)).length,
				callsClientsNew: (await this.callsByClients(clientsNew, user, startDate)).length,
				callsClientsFDM: (await this.callsByClients(clientsFDM, user, startDate)).length,
				realizationClientsNew: realizationClientsNew.length,
				realizationClientsNewSum: realizationClientsNew.reduce(
					(a, b) => (a = a + b.debit),
					0,
				),
				potentialPositive,
				potentialNegative,
				potentialFDM,
				potentialNow,
				potentialDiff: potentialNow - potentialFDM,
				clientsNowUnfilled:
					clientsNow.filter(client => !client?.info || client?.info?.percent < 100)
						.length ?? 0,
				potentialFill: Math.round(
					(realizationClientsNow.reduce((a, b) => (a = a + b.debit), 0) /
						clientsNow.reduce((a, b) => (a = a + b.potential), 0)) *
						100,
				),
				margin:
					(realizationClientsNow.reduce(
						(a, b) =>
							(a = a + b.realizationProducts.reduce((c, d) => (c += +d.costSum), 0)),
						0,
					) /
						realizationClientsNow.reduce(
							(a, b) =>
								(a = a + b.realizationProducts.reduce((c, d) => (c += +d.sum), 0)),
							0,
						)) *
					100,
			});
		}
		return res.filter(i => i.clientsNow > 0);
	}

	async newByUser(user: UserEntity): Promise<ClientEntity[]> {
		const clientsAtFirstDayMonth = await this.firstDayMonthByUser(user);
		const clientsNow = await this.currentByUser(user);
		const clientsNew = clientsNow.filter(
			c => !clientsAtFirstDayMonth.find(c1 => c1.id === c.id),
		);

		return clientsNew;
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
}
