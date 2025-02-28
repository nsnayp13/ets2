import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
	CreateRequestContext,
	EntityManager,
	EntityRepository,
	FilterQuery,
} from '@mikro-orm/postgresql';
import { ClientEntity } from '../../entity/client.entity';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ClientResponsibleMonthHistoryEntity } from './client-responsible-month-history.entity';
import { UserEntity } from '../../user/user.entity';
import { ClientResponsibleReportEntity } from './client-responsible-report.entity';
import { ClientService } from '../client.service';
import { RealizationEntity } from '../../testEntity/realization.entity';
import { ClientResponsibleReportFields } from './client-responsible.type';
import { ClientResponsibleReportResponseDto } from './client-responsible-report-response.dto';
import { UpdateLeadDto } from '../lead/dto/update-lead.dto';
import { LeadEntity } from '../lead/entities/lead.entity';
import { UpdateClientResponsibleDto } from './update-client-responsible.dto';

@Injectable()
export class ClientResponsibleMonthHistoryService {
	constructor(
		private em: EntityManager,
		@InjectRepository(ClientEntity) private clientRepo: EntityRepository<ClientEntity>,
		@InjectRepository(UserEntity) private userRepo: EntityRepository<UserEntity>,
		@InjectRepository(ClientResponsibleReportEntity)
		private reportRepo: EntityRepository<ClientResponsibleReportEntity>,
		private clientService: ClientService,
	) {}

	@Cron(CronExpression.EVERY_1ST_DAY_OF_MONTH_AT_MIDNIGHT)
	@CreateRequestContext()
	async getData() {
		const clients = await this.clientRepo.findAll();
		const period = new Date();
		period.setMonth(period.getHours() + 3);
		//const period = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);

		for await (const client of clients) {
			const model = new ClientResponsibleMonthHistoryEntity();
			model.client = client;
			model.user = client.responsible;
			model.period = period;
			model.potential = client.potential;
			this.em.persist(model);
		}
		await this.em.flush();
	}

	@Cron(CronExpression.EVERY_1ST_DAY_OF_MONTH_AT_MIDNIGHT)
	@CreateRequestContext()
	async addPlans() {
		const users = await this.userRepo.find({ active: true });
		const period = new Date();
		period.setMonth(period.getHours() + 3);

		for await (const user of users) {
			const model = new ClientResponsibleReportEntity();
			model.user = user;
			model.period = period;
			this.em.persist(model);
		}
		await this.em.flush();
	}

	@Cron(CronExpression.EVERY_HOUR)
	@CreateRequestContext()
	async updateReports() {
		const now = new Date();
		const period = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);

		const data = await this.clientResponsibleReport();

		for await (const item of data) {
			const found = await this.reportRepo.findOneOrFail({
				user: item.userId,
				period: period,
			});

			found.clientsNow = item.clientsNow;
			found.clientsNew = item.clientsNew;
			found.clientsFDM = item.clientsFDM;
			found.clientsNewWithPotential = item.clientsNewWithPotential;
			found.callsClientsNew = item.callsClientsNew;
			found.callsClientsFDM = item.callsClientsFDM;
			found.realizationClientsNew = item.realizationClientsNew;
			found.realizationClientsNewSum = item.realizationClientsNewSum;
			found.potentialPositive = item.potentialPositive;
			found.potentialNegative = item.potentialNegative;
			found.potentialFDM = item.potentialFDM;
			found.potentialNow = item.potentialNow;
			found.potentialDiff = item.potentialDiff;
			found.clientsNowUnfilled = item.clientsNowUnfilled;
			found.potentialFill = item.potentialFill;
			found.margin = item.margin;
			found.meetings = item.meetings;

			this.em.persist(found);
		}

		await this.em.flush();
	}

	findOne() {
		this.clientRepo.findOne({});
	}

	async update(
		id: number,
		dto: UpdateClientResponsibleDto,
	): Promise<ClientResponsibleReportEntity | null> {
		const entity = await this.reportRepo.findOne({ id });
		if (!entity) return null;
		this.reportRepo.assign(entity, dto);
		await this.reportRepo.getEntityManager().persistAndFlush(entity);
		return entity;
	}

	async report(period: Date | null = null): Promise<ClientResponsibleReportResponseDto[]> {
		const filter: FilterQuery<ClientResponsibleReportEntity> = {};
		if (period) {
			filter.period = period;
		}
		return (await this.reportRepo.find({ ...filter }, { populate: ['user'] })).map(i => ({
			...i,
			...{
				user: `${i.user.lastName} ${i.user.name}`,
				userId: i.user.id,
				userCustomerId: i.user.customerId,
			},
		}));
	}

	async clientResponsibleReport(): Promise<ClientResponsibleReportFields[]> {
		const users = await this.em.getRepository(UserEntity).find({ active: true });
		const res: ClientResponsibleReportFields[] = [];
		const now = new Date();
		const startDate = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);

		for await (const user of users) {
			const clientsNow = await this.clientService.currentByUser(user);
			const clientsNew = await this.clientService.newByUser(user);
			const clientsFDM = await this.clientService.firstDayMonthByUser(user);
			const clientsAll = [...clientsFDM, ...clientsNew];

			const clientsHistory = await this.clientService.firstDayMonthByUserHistory(user);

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

			const costSum =
				realizationClientsNow.reduce(
					(a, b) =>
						(a = a + b.realizationProducts.reduce((c, d) => (c += +d.costSum), 0)),
					0,
				) ?? 0;
			const realSum =
				realizationClientsNow.reduce(
					(a, b) => (a = a + b.realizationProducts.reduce((c, d) => (c += +d.sum), 0)),
					0,
				) ?? 0;

			res.push({
				userId: user.id,
				userCustomerId: user.customerId,
				// userFullName: `${user.lastName} ${user.name}`,
				clientsNow: clientsNow.length,
				clientsNew: clientsNew.length,
				clientsFDM: clientsFDM.length,
				clientsNewWithPotential: clientsNew.filter(c => c.potential > 0).length,
				meetings: (await this.clientService.meetingsByClients(clientsNow, user, startDate))
					.length,
				callsClientsNew: (
					await this.clientService.clientsWithCalls(clientsNew, user, startDate)
				).length,
				callsClientsFDM: (
					await this.clientService.clientsWithCalls(clientsFDM, user, startDate)
				).length,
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
				potentialFill:
					potentialNow > 0
						? Math.round(
								(realizationClientsNow.reduce((a, b) => (a = a + b.debit), 0) /
									potentialNow) *
									100,
							)
						: 0,
				margin: realSum > 0 ? (costSum / realSum) * 100 : 0,
			});
		}
		return res.filter(i => i.clientsNow > 0);
	}
}
