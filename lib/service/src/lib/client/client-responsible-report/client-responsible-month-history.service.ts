import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { EntityManager, EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { ClientEntity } from '../../entity/client.entity';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ClientResponsibleMonthHistoryEntity } from './client-responsible-month-history.entity';
import { UserEntity } from '../../user/user.entity';
import { ClientResponsibleReportEntity } from './client-responsible-report.entity';
import { ClientService } from '../client.service';
import { RealizationEntity } from '../../realization/realization.entity';
import { ClientResponsibleReportFields } from './client-responsible.type';
import { ManagerService } from '../../user/manager.service';
import { ClientHistoryEntity } from '../client-history.entity';
import {
	ClientResponsibleReportResponseInterface,
	UpdateClientResponsibleInterface,
} from '../client.interface';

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

	async addPlans() {
		const now = new Date();
		const period = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);
		const users = await this.userRepo.find({
			active: true,
			section: { parent: { id: { $in: [3, 15] } } },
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

	async updateReports() {
		const now = new Date();
		const period = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);

		const getCl = (plan: number) => {
			let clientsNewPlan = 40;
			let realizationClientsNewPlan = 8;
			let callsClientsFDMPlan = 10;

			// Новая логика согласно таблице планов: планы по новым клиентам и планы продаж по новым клиентам
			// callsClientsFDMPlan устанавливается равным плану по новым клиентам
			if (plan >= 20000000) {
				// от 20 млн: планы по новым клиентам = 2, планы продаж = 1
				clientsNewPlan = 2;
				realizationClientsNewPlan = 1;
				callsClientsFDMPlan = 2;
			} else if (plan >= 10000000) {
				// от 10 до 20 млн: планы по новым клиентам = 3, планы продаж = 1
				clientsNewPlan = 3;
				realizationClientsNewPlan = 1;
				callsClientsFDMPlan = 3;
			} else if (plan >= 5000000) {
				// от 5 до 10 млн: планы по новым клиентам = 5, планы продаж = 2
				clientsNewPlan = 5;
				realizationClientsNewPlan = 2;
				callsClientsFDMPlan = 5;
			} else if (plan >= 1000000) {
				// от 1 до 5 млн: планы по новым клиентам = 10, планы продаж = 3
				clientsNewPlan = 10;
				realizationClientsNewPlan = 3;
				callsClientsFDMPlan = 10;
			}
			// Если план < 1 млн, используются значения по умолчанию

			return {
				clientsNewPlan,
				potentialPositivePlan: clientsNewPlan * 100000,
				realizationClientsNewPlan,
				realizationClientsNewSumPlan: realizationClientsNewPlan * 100000,
				callsClientsFDMPlan,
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

				found.callsClientsFDMPlan = a.callsClientsFDMPlan;
				found.meetingsPlan = 5;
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
		dto: UpdateClientResponsibleInterface,
	): Promise<ClientResponsibleReportEntity | null> {
		const entity = await this.reportRepo.findOne({ id });
		if (!entity) return null;
		this.reportRepo.assign(entity, dto);
		await this.reportRepo.getEntityManager().persistAndFlush(entity);
		return entity;
	}

	async report(period: Date | null = null): Promise<ClientResponsibleReportResponseInterface[]> {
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
			section: { parent: { id: { $in: [3, 15] } } },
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
						userCustomerId: i.user.account?.id,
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
				return i as unknown as ClientResponsibleReportResponseInterface;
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

			// Получаем все продажи за текущий месяц
			const realizationClientsNow = await this.em.getRepository(RealizationEntity).find(
				{
					contractor: {
						clientContractors: { client: { $in: clientsNow } },
					},
					period: { $gte: startDate },
				},
				{ populate: ['realizationProducts'] },
			);

			// Получаем продажи новым клиентам
			const realizationClientsNew = await this.em.getRepository(RealizationEntity).find({
				contractor: {
					clientContractors: { client: { $in: clientsNew } },
				},
				period: { $gte: startDate },
			});

			// Получаем продажи старым клиентам (clientsFDM)
			const realizationClientsFDM = await this.em.getRepository(RealizationEntity).find({
				contractor: {
					clientContractors: { client: { $in: clientsFDM } },
				},
				period: { $gte: startDate },
			});

			// Для старых клиентов проверяем первые продажи
			const clientHistoryRepo = this.em.getRepository(ClientHistoryEntity);
			const realizationClientsFDMFirstSales = [];

			for (const client of clientsFDM) {
				// Находим когда менеджер стал ответственным за клиента (последняя запись)
				const lastHistoryRecord = await clientHistoryRepo.findOne(
					{
						client: client.id,
						responsible: user.id,
					},
					{
						orderBy: { dateCreate: 'DESC' },
						populate: ['client', 'responsible'],
					},
				);

				let becameResponsibleDate: Date;

				if (lastHistoryRecord) {
					// Берем дату последней записи
					becameResponsibleDate = lastHistoryRecord.dateCreate;
				} else {
					// Если истории нет - считаем 3 месяца назад
					becameResponsibleDate = new Date(
						now.getFullYear(),
						now.getMonth() - 3,
						1,
						3,
						0,
						0,
						0,
					);
				}

				// Проверяем, были ли продажи с момента назначения до начала текущего месяца
				const salesBeforeCurrentMonth = await this.em
					.getRepository(RealizationEntity)
					.find({
						contractor: {
							clientContractors: { client: client.id },
						},
						period: {
							$gte: becameResponsibleDate,
							$lt: startDate,
						},
					});

				// Если продаж не было, засчитываем продажи текущего месяца
				if (salesBeforeCurrentMonth.length === 0) {
					const currentMonthSales = realizationClientsFDM.filter(r =>
						r.contractor.clientContractors
							.getItems()
							.some(cc => cc.client.id === client.id),
					);
					realizationClientsFDMFirstSales.push(...currentMonthSales);
				}
			}

			const сlientsNewRealization = await this.em.getRepository(ClientEntity).find({
				$in: clientsNew,
				clientContractors: {
					contractor: {
						realizations: { period: { $gte: startDate } },
					},
				},
			});

			// Рассчитываем промежуточные суммы для избежания дублирования
			const realizationClientsNewSum = realizationClientsNew.reduce(
				(a, b) => (a = a + b.debit),
				0,
			);
			const realizationClientsFDMFirstSalesSum = realizationClientsFDMFirstSales.reduce(
				(a, b) => (a = a + b.debit),
				0,
			);
			const totalRealizationSum = realizationClientsNow.reduce(
				(a, b) => (a = a + b.debit),
				0,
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
				userCustomerId: user.account?.id,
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
				// realizationClientsNewSum = продажи новым клиентам + первые продажи старым клиентам
				realizationClientsNewSum:
					realizationClientsNewSum + realizationClientsFDMFirstSalesSum,
				// realizationClientsNowSum = общая сумма всех продаж - realizationClientsNewSum
				realizationClientsNowSum:
					totalRealizationSum -
					(realizationClientsNewSum + realizationClientsFDMFirstSalesSum),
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
