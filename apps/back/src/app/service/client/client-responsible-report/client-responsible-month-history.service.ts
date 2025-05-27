import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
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
import { RealizationEntity } from '../../realization/realization.entity';
import { ClientResponsibleReportFields } from './client-responsible.type';
import { ClientResponsibleReportResponseDto } from './client-responsible-report-response.dto';
import { UpdateLeadDto } from '../lead/dto/update-lead.dto';
import { LeadEntity } from '../lead/entities/lead.entity';
import { UpdateClientResponsibleDto } from './update-client-responsible.dto';
import { ManagerService } from '../../user/manager.service';

@Injectable()
export class ClientResponsibleMonthHistoryService implements OnApplicationBootstrap {
	private logger = new Logger(ClientResponsibleMonthHistoryService.name);

	constructor(
		private em: EntityManager,
		@InjectRepository(ClientEntity) private clientRepo: EntityRepository<ClientEntity>,
		@InjectRepository(UserEntity) private userRepo: EntityRepository<UserEntity>,
		@InjectRepository(ClientResponsibleReportEntity)
		private reportRepo: EntityRepository<ClientResponsibleReportEntity>,
		private clientService: ClientService,
		private managerService: ManagerService,
	) {}

	@Cron(CronExpression.EVERY_1ST_DAY_OF_MONTH_AT_MIDNIGHT)
	@CreateRequestContext()
	async getData() {
		const now = new Date();
		const period = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);

		const clients = await this.clientRepo.findAll();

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
		const now = new Date();
		const period = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);
		const users = await this.userRepo.find({
			active: true,
			department: { parent: { id: { $in: [3, 15] } } },
		});

		for await (const user of users) {
			const exist = await this.em
				.getRepository(ClientResponsibleReportEntity)
				.findOne({ period, user });

			if (!exist) {
				const model = new ClientResponsibleReportEntity();
				model.user = user;
				model.period = period;
				this.em.persist(model);
			}
		}
		await this.em.flush();
	}

	onApplicationBootstrap(): any {
		//this.addPlans();
		//this.updateReports();
	}

	@Cron(CronExpression.EVERY_HOUR)
	@CreateRequestContext()
	async updateReports() {
		const now = new Date();
		const period = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);

		const getCl = (plan: number) => {
			let clientsNewPlan = 40;
			let realizationClientsNewPlan = 8;
			if (plan >= 6000000 && plan < 9000000) {
				clientsNewPlan = 25;
				realizationClientsNewPlan = 5;
			} else if (plan >= 9000000 && plan < 10000000) {
				clientsNewPlan = 20;
				realizationClientsNewPlan = 4;
			} else if (plan >= 10000000 && plan < 13000000) {
				clientsNewPlan = 15;
				realizationClientsNewPlan = 3;
			} else if (plan >= 13000000 && plan < 15000000) {
				clientsNewPlan = 10;
				realizationClientsNewPlan = 2;
			} else if (plan >= 15000000 && plan < 18000000) {
				clientsNewPlan = 5;
				realizationClientsNewPlan = 2;
			} else if (plan >= 18000000 && plan < 20000000) {
				clientsNewPlan = 5;
				realizationClientsNewPlan = 1;
			} else if (plan >= 20000000) {
				clientsNewPlan = 3;
				realizationClientsNewPlan = 1;
			}

			return {
				clientsNewPlan,
				potentialPositivePlan: clientsNewPlan * 100000,
				realizationClientsNewPlan,
				realizationClientsNewSumPlan: realizationClientsNewPlan * 100000,
			};
		};

		const plans = await this.managerService.getPlans(
			`${period.getFullYear()}-${(period.getMonth() + 1).toString().padStart(2, '0')}-01`,
		);
		// this.logger.debug(plans);
		const data = await this.clientResponsibleReport();

		for await (const item of data) {
			const plan = plans.find(i => i.user_id === item.userId);
			const a = getCl(plan ? plan?.plan : 0);

			// this.logger.debug(item.userId, plan);

			const found = await this.reportRepo.findOne({
				user: item.userId,
				period: period,
			});

			if (found) {
				found.clientsNow = item.clientsNow;
				found.clientsNew = item.clientsNew;
				found.clientsFDM = item.clientsFDM;
				found.clientsNewWithPotential = item.clientsNewWithPotential;
				found.callsClientsNew = item.callsClientsNew;
				found.callsClientsFDM = item.callsClientsFDM;
				found.realizationClientsNew = item.realizationClientsNew;
				found.realizationClientsNewSum = item.realizationClientsNewSum;
				found.realizationClientsNowSum = item.realizationClientsNowSum;
				found.potentialPositive = item.potentialPositive;
				found.potentialNegative = item.potentialNegative;
				found.potentialFDM = item.potentialFDM;
				found.potentialNow = item.potentialNow;
				found.potentialDiff = item.potentialDiff;
				found.clientsNowUnfilled = item.clientsNow - item.clientsNowUnfilled;
				found.potentialFill = item.potentialFill;
				found.margin = item.margin;
				found.meetings = item.meetings;

				found.callsClientsFDMPlan = item.clientsFDM;
				found.marginPlan = 40;
				found.potentialFillPlan = 50;
				found.clientsNewPlan = a.clientsNewPlan;
				found.realizationClientsNewPlan = a.realizationClientsNewPlan;
				found.potentialPositivePlan = a.potentialPositivePlan;
				found.realizationClientsNewSumPlan = a.realizationClientsNewSumPlan;
				found.clientsNowUnfilledPlan = item.clientsNow;
				found.plan = plan ? plan?.plan : 0;

				this.em.persist(found);
			}
		}

		await this.em.flush();
		// this.logger.debug('END');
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

		const perc = (plan: number, fact: number) => {
			const p = plan > 0 ? Math.round((fact / plan) * 100) : 0;
			return p < 130 ? p : 130;
		};

		const percTable = (keys: string[], item: any) => {
			const l = keys
				.map(k => (item[k + 'Plan'] > 0 ? item[k + 'Off'] : null))
				.filter(i => i !== null);
			return Math.round(l.reduce((acc, item) => (acc += item), 0) / l.length);
		};

		const items = await this.reportRepo.find({ ...filter }, { populate: ['user'] });
		const users = await this.userRepo.find({
			department: { parent: { id: { $in: [3, 15] } } },
		});

		return items
			.filter(i => users.find(u => u.id === i.user.id))
			.map(i => {
				(i as any) = {
					...i,
					...{
						callsClientsFDMOff: perc(i.callsClientsFDMPlan, i.callsClientsFDM),
						clientsNewOff: perc(i.clientsNewPlan, i.clientsNew),
						meetingsOff: perc(i.meetingsPlan, i.meetings),
						realizationClientsNewOff: perc(
							i.realizationClientsNewPlan,
							i.realizationClientsNew,
						),
						realizationClientsNewSumOff: perc(
							i.realizationClientsNewSumPlan,
							i.realizationClientsNewSum,
						),
						potentialPositiveOff: perc(i.potentialPositivePlan, i.potentialPositive),
						potentialNegativeOff: i.potentialNegative === 0 ? 100 : 0,
						clientsNowUnfilledOff: perc(i.clientsNowUnfilledPlan, i.clientsNowUnfilled),
						potentialFillOff: perc(i.potentialFillPlan, i.potentialFill),
						marginOff: perc(i.marginPlan, i.margin),

						user: `${i.user.lastName} ${i.user.name}`,
						userId: i.user.id,
						userCustomerId: i.user.customerId,
					},
				};
				(i as any) = {
					...i,
					...{
						callsOff: percTable(['clientsNew', 'callsClientsFDM', 'meetings'], i),
						fillsOff: percTable(
							[
								'potentialPositive',
								'potentialNegative',
								'potentialFill',
								'clientsNowUnfilled',
							],
							i,
						),
						sellsOff: percTable(
							['realizationClientsNew', 'realizationClientsNewSum', 'margin'],
							i,
						),
					},
				};
				return i as unknown as ClientResponsibleReportResponseDto;
			});
		//.filter(i => i.clientsNow > 0);
	}

	async clientResponsibleReport(): Promise<ClientResponsibleReportFields[]> {
		const users = await this.em
			.getRepository(UserEntity)
			.find({ active: true }, { populate: ['departmentsHead'] });
		const res: ClientResponsibleReportFields[] = [];
		const now = new Date();
		const startDate = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);

		for await (const user of users) {
			const clientsNow = await this.clientService.currentByUser(user);
			const clientsNew = await this.clientService.newByUser(user);
			const clientsFDM = await this.clientService.firstDayMonthByUser(user);
			const clientsAll = [...clientsFDM, ...clientsNew];
			const clientsRemoved = await this.clientService.removeByUser(user);

			const clientsHistory = await this.clientService.firstDayMonthByUserHistory(user);

			const realizationClientsNew = await this.em.getRepository(RealizationEntity).find({
				contractor: {
					clientContractors: { client: { $in: clientsNew } },
				},
				period: { $gte: startDate },
			});

			const сlientsNewRealization = await this.em.getRepository(ClientEntity).find({
				$in: clientsNew,
				clientContractors: {
					contractor: {
						realizations: { period: { $gte: startDate } },
					},
				},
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

			let potentialNegative = clientsAll.reduce((a, client) => {
				const potentialWas =
					clientsHistory.find(h => h.client.id === client.id)?.potential ?? 0;
				const diff = potentialWas - client.potential;
				a = a + (diff < 0 ? +diff : 0);
				return a;
			}, 0);

			potentialNegative =
				potentialNegative +
				clientsRemoved.reduce((a, client) => {
					const potentialWas =
						clientsHistory.find(h => h.client.id === client.id)?.potential ?? 0;
					a = a + (potentialWas > 0 ? potentialWas : 0);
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

			//if (user?.departmentsHead?.length === 0) {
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
				realizationClientsNew: сlientsNewRealization.length,
				realizationClientsNewSum: realizationClientsNew.reduce(
					(a, b) => (a = a + b.debit),
					0,
				),
				realizationClientsNowSum: realizationClientsNow.reduce(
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
				margin: Math.round(realSum > 0 ? (realSum / costSum) * 100 - 100 : 0),
			});
			//}
		}
		return res.filter(i => i.clientsNow > 0);
	}
}
