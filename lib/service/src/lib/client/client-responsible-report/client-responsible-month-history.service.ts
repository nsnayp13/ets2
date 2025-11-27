import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { EntityManager, EntityRepository, FilterQuery, raw } from '@mikro-orm/postgresql';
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
import { CallEntity } from '../../call/call.entity';
import { MeetingEntity } from '../meeting.entity';
import { ClientInfoEntity } from '../client-info.entity';
import {
	ClientResponsibleReportResponseInterface,
	UpdateClientResponsibleInterface,
} from '../client.interface';
import { RealizationService } from '../../realization/realization.service';
import { PeriodService } from '../../utils/period.service';
import { Period } from '@ets/types/ts';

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
		private realizationService: RealizationService,
		private periodService: PeriodService,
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

	/**
	 * Обновляет отчеты по ответственным менеджерам за текущий месяц.
	 * Рассчитывает фактические показатели и устанавливает плановые значения.
	 *
	 * @description
	 * Метод выполняет следующие действия:
	 * 1. Получает планы менеджеров на текущий месяц
	 * 2. Рассчитывает фактические показатели через clientResponsibleReport()
	 * 3. Устанавливает плановые значения на основе общего плана менеджера
	 * 4. Сохраняет данные в ClientResponsibleReportEntity
	 *
	 * @description Показатели расчета:
	 *
	 * БАЗОВАЯ СТАТИСТИКА:
	 * - clientsNow: Количество текущих клиентов менеджера (все клиенты, за которых он отвечает)
	 * - clientsNew: Количество новых клиентов (появились с начала месяца)
	 * - clientsFDM: Количество клиентов на 1-е число месяца (First Day of Month)
	 * - clientsNewWithPotential: Количество новых клиентов с потенциалом > 0
	 *
	 * АКТИВНОСТЬ:
	 * - callsClientsNew: Количество новых клиентов, которым были сделаны звонки за месяц
	 * - callsClientsFDM: Количество клиентов на 1-е число, которым были сделаны звонки за месяц
	 * - meetings: Количество встреч с текущими клиентами за месяц
	 *
	 * ПРОДАЖИ:
	 * - realizationClientsNew: Количество уникальных клиентов из realizationClientsNewSum
	 *   (новые клиенты с продажами + старые клиенты с первыми продажами)
	 * - realizationClientsNewSum: Сумма продаж новым клиентам + первые продажи старым клиентам
	 *   (старым клиентам, у которых не было продаж с момента назначения менеджера до начала месяца)
	 * - realizationClientsNowSum: Сумма продаж текущим клиентам минус realizationClientsNewSum
	 *
	 * ПОТЕНЦИАЛ:
	 * - potentialFDM: Сумма потенциалов всех клиентов на 1-е число месяца
	 * - potentialNow: Сумма потенциалов всех текущих клиентов
	 * - potentialDiff: Разница между текущим и начальным потенциалом (potentialNow - potentialFDM)
	 * - potentialPositive: Положительный потенциал (сейчас всегда 0, не рассчитывается)
	 * - potentialNegative: Отрицательный потенциал (сейчас всегда 0, не рассчитывается)
	 * - potentialFill: Процент заполнения потенциала = (сумма всех продаж / potentialNow) * 100%
	 *
	 * КАЧЕСТВО ДАННЫХ:
	 * - clientsNowUnfilled: Количество текущих клиентов с незаполненной информацией
	 *   (нет info или info.percent < 100)
	 *
	 * ФИНАНСЫ:
	 * - margin: Маржа в процентах = (сумма продаж / себестоимость) * 100 - 100
	 *
	 * @description Плановые показатели (зависят от общего плана менеджера):
	 *
	 * ПЛАНЫ ПО НОВЫМ КЛИЕНТАМ:
	 * - План ≥ 20 млн: clientsNewPlan = 2, realizationClientsNewPlan = 1
	 * - План ≥ 10 млн: clientsNewPlan = 3, realizationClientsNewPlan = 1
	 * - План ≥ 5 млн: clientsNewPlan = 5, realizationClientsNewPlan = 2
	 * - План ≥ 1 млн: clientsNewPlan = 10, realizationClientsNewPlan = 3
	 * - План < 1 млн: clientsNewPlan = 40, realizationClientsNewPlan = 8 (по умолчанию)
	 *
	 * ПЛАНЫ ПО СУММАМ:
	 * - potentialPositivePlan = clientsNewPlan * 100,000
	 * - realizationClientsNewSumPlan = realizationClientsNewPlan * 100,000
	 *
	 * ФИКСИРОВАННЫЕ ПЛАНЫ:
	 * - callsClientsFDMPlan = clientsFDM (равен количеству клиентов на 1-е число)
	 * - meetingsPlan = 5
	 * - marginPlan = 40%
	 * - potentialFillPlan = 50%
	 * - clientsNowUnfilledPlan = clientsNow (равен количеству текущих клиентов)
	 *
	 * @returns {Promise<void>}
	 */
	async updateReports() {
		this.logger.log('Начало обновления отчетов по ответственным менеджерам');
		// Очищаем кэш EntityManager для избежания проблем с обновлением связанных сущностей
		await this.em.clear();
		const now = new Date();
		const period = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);

		const getCl = (plan: number) => {
			let clientsNewPlan = 40;
			let realizationClientsNewPlan = 8;

			// Новая логика согласно таблице планов: планы по новым клиентам и планы продаж по новым клиентам
			if (plan >= 20000000) {
				// от 20 млн: планы по новым клиентам = 2, планы продаж = 1
				clientsNewPlan = 2;
				realizationClientsNewPlan = 1;
			} else if (plan >= 10000000) {
				// от 10 до 20 млн: планы по новым клиентам = 3, планы продаж = 1
				clientsNewPlan = 3;
				realizationClientsNewPlan = 1;
			} else if (plan >= 5000000) {
				// от 5 до 10 млн: планы по новым клиентам = 5, планы продаж = 2
				clientsNewPlan = 5;
				realizationClientsNewPlan = 2;
			} else if (plan >= 1000000) {
				// от 1 до 5 млн: планы по новым клиентам = 10, планы продаж = 3
				clientsNewPlan = 10;
				realizationClientsNewPlan = 3;
			}
			// Если план < 1 млн, используются значения по умолчанию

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
		await this.em.clear();
		for await (const item of data) {
			const plan = plans.find(i => i.user_id === item.userId);
			const a = getCl(plan ? plan?.plan : 0);

			// this.logger.debug(item.userId, plan);

			const found = await this.reportRepo.findOne({
				user: item.userId,
				period: period,
			});

			if (found) {
				// Основные поля (нужные)
				found.clientsNew = item.clientsNew;
				found.clientsFDM = item.clientsFDM;
				found.callsClientsFDM = item.callsClientsFDM;
				found.realizationClientsNew = item.realizationClientsNew;
				found.realizationClientsNewSum = item.realizationClientsNewSum;
				found.margin = item.margin;
				found.meetings = item.meetings;

				// Планы (нужные)
				found.clientsNewPlan = a.clientsNewPlan;
				found.callsClientsFDMPlan = item.clientsNow; // План равен количеству текущих клиентов
				found.meetingsPlan = 5;
				found.marginPlan = 40;
				found.realizationClientsNewPlan = a.realizationClientsNewPlan;
				found.realizationClientsNewSumPlan = a.realizationClientsNewSumPlan;
				found.plan = plan ? plan?.plan : 0;

				// Остальные поля (для обратной совместимости, но не используются)
				found.clientsNow = item.clientsNow;
				found.clientsNewWithPotential = item.clientsNewWithPotential ?? 0;
				found.callsClientsNew = 0; // Не используется
				found.realizationClientsNowSum = item.realizationClientsNowSum;
				found.potentialPositive = item.potentialPositive ?? 0;
				found.potentialNegative = item.potentialNegative ?? 0;
				found.potentialFDM = item.potentialFDM ?? 0;
				found.potentialNow = item.potentialNow ?? 0;
				found.potentialDiff = 0; // Не используется
				found.clientsNowUnfilled = item.clientsNowUnfilled ?? 0;
				found.potentialFill = item.potentialFill ?? 0;
				found.potentialPositivePlan = a.potentialPositivePlan;
				found.clientsNowUnfilledPlan = item.clientsNow; // План = общее количество клиентов

				this.em.persist(found);
			}
		}

		await this.em.flush();
		this.logger.log('Завершение обновления отчетов по ответственным менеджерам');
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

	/**
	 * Рассчитывает фактические показатели отчетов по ответственным менеджерам за текущий месяц.
	 * Оптимизированная версия на Query Builder с использованием агрегатных функций.
	 *
	 * @returns {Promise<ClientResponsibleReportFields[]>} Массив показателей по каждому менеджеру
	 */
	async clientResponsibleReport(): Promise<ClientResponsibleReportFields[]> {
		const res: ClientResponsibleReportFields[] = [];
		const now = new Date();
		// Получаем даты текущего месяца через periodService
		const [startDate, endDate] = this.periodService.toDate(Period.THIS_MONTH);

		const startDateOnly = new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0, 0);

		// Дефолтная дата - 6 месяцев назад (если дата назначения не найдена)
		const defaultBecameResponsibleDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
		defaultBecameResponsibleDate.setHours(0, 0, 0, 0);

		// Получаем только ID активных пользователей с lastName для логирования (исключаем фейковых)
		const users = await this.em
			.createQueryBuilder(UserEntity, 'u')
			.select(['u.id', 'u.account', 'u.lastName'])
			.where({ active: true, isFake: false })
			.getResult();

		for (const user of users) {
			const userId = user.id;
			this.logger.debug(`Обработка пользователя ID: ${userId}`);

			// 1. Получаем ID клиентов для дальнейших запросов
			const clientsNowIds = await this.em
				.createQueryBuilder(ClientEntity, 'c')
				.select('c.id')
				.where({ responsible: userId })
				.getResult();

			// Получаем ID клиентов на 1-е число из таблицы истории
			// Используем строковое сравнение даты для корректной работы с типом date в БД (без timezone)
			const clientsFDMIdsRawQ = this.em
				.createQueryBuilder(ClientResponsibleMonthHistoryEntity, 'h')
				.select(raw('h.client_id'))
				.where({
					user: userId,
					period: raw(`DATE '${startDateOnly.toISOString()}'`),
				});

			this.logger.log(clientsFDMIdsRawQ.getFormattedQuery());
			const clientsFDMIdsRaw = await clientsFDMIdsRawQ.execute();

			const clientsNowIdArray = clientsNowIds.map(c => c.id);
			// Извлекаем client_id из результатов запроса (поле называется 'client')
			const clientsFDMIdArray = (clientsFDMIdsRaw as any[])
				.map((h: any) => Number(h.client))
				.filter((id: number) => id > 0);

			// Если нет клиентов, пропускаем
			if (clientsNowIdArray.length === 0) {
				continue;
			}

			// Базовые счетчики для отчетности
			const clientsNowCount = clientsNowIdArray.length;
			const clientsFDMCount = clientsFDMIdArray.length;

			// Новые клиенты - те что есть в clientsNow, но НЕТ в clientsFDM (реально новые)
			// Если истории нет (clientsFDMCount === 0), все текущие клиенты считаются новыми
			const clientsNewIds = clientsNowIdArray.filter(id => !clientsFDMIdArray.includes(id));
			const clientsNewCount = clientsNewIds.length;

			// Логируем информацию по каждому менеджеру
			const lastName = user.lastName || 'Без фамилии';
			this.logger.log(
				`Менеджер: ${lastName} (ID: ${userId}) | На 1-е число: ${clientsFDMCount} | Текущих: ${clientsNowCount} | Новых: ${clientsNewCount}`,
			);

			// 3. Звонки клиентам на 1-е число (clientsCallFDM) - COUNT DISTINCT клиентов с звонками
			// Считаем количество уникальных клиентов из clientsFDM, которым были сделаны звонки
			const callsClientsFDMCount =
				clientsNowIdArray.length > 0
					? await this.em
							.createQueryBuilder(CallEntity, 'call')
							.select(raw('COUNT(DISTINCT call.company_department_id) as count'))
							.where({
								duration: { $gt: 0 },
								dateCreate: { $gte: startDate },
								client: { $in: clientsNowIdArray },
							})
							.execute()
							.then((r: any[]) => Number(r[0]?.count || 0))
					: 0;

			// 4. Встречи - COUNT
			// Встречи считаются по ответственному за клиента (client.responsible), а не по автору встречи
			// Используется дата встречи (date), а не дата создания (dateCreate)
			// Встречи не зависят от текущих клиентов или клиентов на 1-е число - независимый запрос
			const meetingsCount = await this.em
				.createQueryBuilder(MeetingEntity, 'm')
				.join('m.client', 'client')
				.count()
				.where({
					'client.responsible': userId,
					date: { $gte: startDate, $lte: endDate },
				})
				.getCount();

			// 5. Продажи новым клиентам - SUM и COUNT DISTINCT через JOIN
			// Логика: Если клиента на менеджере не было в начале месяца и была продажа в текущем месяце - засчитываем продажу
			// clientsNewIds - это клиенты, которых не было на 1-е число месяца
			// Запрос фильтрует только продажи в текущем месяце, поэтому автоматически засчитываются только те новые клиенты, у которых есть продажи
			let realizationClientsNewSum = 0;
			let realizationClientsNewCount = 0;
			const newClientsCompanyIds: number[] = [];

			if (clientsNewIds.length > 0) {
				const newSalesResult = await this.em
					.createQueryBuilder(RealizationEntity, 'r')
					.select([
						raw('COALESCE(SUM(r.debit), 0) as sum'),
						raw('COUNT(DISTINCT cc.company_department_id) as clients_count'),
					])
					.join('r.contractor', 'contractor')
					.join('contractor.clientContractors', 'cc')
					.where({
						'cc.client': { $in: clientsNewIds },
						period: { $gte: startDate, $lte: endDate },
					})
					.execute();

				const result = newSalesResult[0] as any;
				realizationClientsNewSum = Number(result?.sum || 0);
				realizationClientsNewCount = Number(result?.clients_count || 0);

				// Получаем company_id новых клиентов с продажами
				const newClientsWithSales = await this.em
					.createQueryBuilder(RealizationEntity, 'r')
					.select(raw('DISTINCT company.id as company_id'))
					.join('r.contractor', 'contractor')
					.join('contractor.clientContractors', 'cc')
					.join('cc.client', 'client')
					.join('client.company', 'company')
					.where({
						'cc.client': { $in: clientsNewIds },
						period: { $gte: startDate, $lte: endDate },
					})
					.execute();

				newClientsCompanyIds.push(
					...(newClientsWithSales as any[]).map((item: any) => Number(item.company_id)),
				);
			}

			// 6. Первые продажи старым клиентам (clientsFDM)
			// Логика:
			// - Если клиент был в начале месяца (clientsFDM):
			//   1. Ищем дату назначения текущего менеджера ответственным за контрагента
			//   2. Если дата есть: проверяем продажи от даты назначения до начала месяца
			//      - Если не было продаж до начала месяца И есть продажи в текущем месяце - засчитываем
			//   3. Если даты нет: используем 6 месяцев назад, проверяем продажи за последние 6 месяцев до начала месяца
			//      - Если не было продаж за 6 месяцев до начала месяца И есть продажи в текущем месяце - засчитываем
			// - Все остальное не засчитываем
			let realizationClientsFDMFirstSalesSum = 0;
			let realizationClientsFDMFirstSalesCount = 0;
			const oldClientsFirstSalesCompanyIds: number[] = [];

			if (clientsFDMIdArray.length > 0) {
				// Получаем даты назначения для каждого клиента из clientsFDM
				const becameResponsibleDates = await this.em
					.createQueryBuilder(ClientHistoryEntity, 'ch')
					.select([
						raw('ch.company_department_id as client_id'),
						raw('MAX(ch.date_create) as maxDate'),
					])
					.where({
						client: { $in: clientsFDMIdArray },
						responsible: userId,
					})
					.groupBy(raw('ch.company_department_id'))
					.execute();

				// Создаем мапу: clientId -> дата назначения (или null если нет)
				const clientBecameDateMap = new Map<number, Date | null>();
				for (const clientId of clientsFDMIdArray) {
					const historyRecord = (becameResponsibleDates as any[]).find(
						(hr: any) => Number(hr.client_id) === clientId,
					);
					clientBecameDateMap.set(
						clientId,
						historyRecord?.maxDate ? new Date(historyRecord.maxDate) : null,
					);
				}

				// Для каждого клиента проверяем условия для зачета первых продаж
				const clientsWithFirstSales: number[] = [];

				for (const clientId of clientsFDMIdArray) {
					const becameDate = clientBecameDateMap.get(clientId);

					// Определяем дату начала проверки:
					// - Если дата назначения есть - используем её
					// - Если даты нет - используем 6 месяцев назад
					const checkStartDate = becameDate || defaultBecameResponsibleDate;

					// Проверяем наличие продаж до начала месяца (от даты назначения/6 месяцев назад до начала месяца)
					const hasSalesBefore = await this.em
						.createQueryBuilder(RealizationEntity, 'r')
						.count()
						.join('r.contractor', 'contractor')
						.join('contractor.clientContractors', 'cc')
						.where({
							'cc.client': clientId,
							period: {
								$gte: checkStartDate,
								$lt: startDate,
							},
						})
						.getCount();

					// Если продаж до начала месяца не было, проверяем наличие продаж в текущем месяце
					if (hasSalesBefore === 0) {
						const hasSalesInCurrentMonth = await this.em
							.createQueryBuilder(RealizationEntity, 'r')
							.count()
							.join('r.contractor', 'contractor')
							.join('contractor.clientContractors', 'cc')
							.where({
								'cc.client': clientId,
								period: {
									$gte: startDate,
									$lte: endDate,
								},
							})
							.getCount();

						// Засчитываем только если есть продажи в текущем месяце
						if (hasSalesInCurrentMonth > 0) {
							clientsWithFirstSales.push(clientId);
						}
					}
				}

				// Считаем сумму и количество первых продаж
				if (clientsWithFirstSales.length > 0) {
					const firstSalesResult = await this.em
						.createQueryBuilder(RealizationEntity, 'r')
						.select([
							raw('COALESCE(SUM(r.debit), 0) as sum'),
							raw('COUNT(DISTINCT cc.company_department_id) as clients_count'),
						])
						.join('r.contractor', 'contractor')
						.join('contractor.clientContractors', 'cc')
						.where({
							'cc.client': { $in: clientsWithFirstSales },
							period: { $gte: startDate, $lte: endDate },
						})
						.execute();

					const firstResult = firstSalesResult[0] as any;
					realizationClientsFDMFirstSalesSum = Number(firstResult?.sum || 0);
					realizationClientsFDMFirstSalesCount = Number(firstResult?.clients_count || 0);

					// Получаем company_id старых клиентов с первыми продажами
					const oldClientsWithFirstSales = await this.em
						.createQueryBuilder(RealizationEntity, 'r')
						.select(raw('DISTINCT company.id as company_id'))
						.join('r.contractor', 'contractor')
						.join('contractor.clientContractors', 'cc')
						.join('cc.client', 'client')
						.join('client.company', 'company')
						.where({
							'cc.client': { $in: clientsWithFirstSales },
							period: { $gte: startDate, $lte: endDate },
						})
						.execute();

					oldClientsFirstSalesCompanyIds.push(
						...(oldClientsWithFirstSales as any[]).map((item: any) =>
							Number(item.company_id),
						),
					);
				}
			}

			// Итоговые показатели по новым клиентам (включая первые продажи старым)
			// Складываем продажи новых клиентов и первые продажи старых клиентов в одно поле
			realizationClientsNewSum += realizationClientsFDMFirstSalesSum;
			realizationClientsNewCount += realizationClientsFDMFirstSalesCount;

			// Объединяем companyId всех клиентов с первыми продажами (новые + старые)
			const allFirstSalesCompanyIds = [
				...newClientsCompanyIds,
				...oldClientsFirstSalesCompanyIds,
			];
			if (allFirstSalesCompanyIds.length > 0) {
				this.logger.log(
					`Менеджер: ${lastName} (ID: ${userId}) | Клиенты с первыми продажами (companyId): [${allFirstSalesCompanyIds.join(', ')}]`,
				);
			}

			// 7. Общая сумма всех продаж текущим клиентам
			const totalRealizationSum =
				clientsNowIdArray.length > 0
					? await this.em
							.createQueryBuilder(RealizationEntity, 'r')
							.select(raw('COALESCE(SUM(r.debit), 0) as sum'))
							.join('r.contractor', 'contractor')
							.join('contractor.clientContractors', 'cc')
							.where({
								'cc.client': { $in: clientsNowIdArray },
								period: { $gte: startDate, $lte: endDate },
							})
							.execute()
							.then((r: any[]) => Number(r[0]?.sum || 0))
					: 0;

			// 8. Margin - удержание наценки свыше 40%
			// Считаем все продажи по автору (менеджеру) в текущем месяце, независимо от клиента
			let margin = 0;
			const summaryResult = await this.realizationService.summary({
				authorIds: [userId],
				period: [startDate, endDate],
			});

			if (summaryResult && summaryResult.length > 0) {
				margin = summaryResult[0].margin || 0;
			}

			// 9. Потенциалы - считаем только процент заполнения (potentialFill)
			// Сумма потенциалов текущих клиентов (по ответственному менеджеру)
			const potentialNow = await this.em
				.createQueryBuilder(ClientEntity, 'c')
				.select(raw('COALESCE(SUM(c.potential), 0) as sum'))
				.where({ responsible: userId })
				.execute()
				.then((r: any[]) => Number(r[0]?.sum || 0));

			// Сумма продаж по автору за месяц (author_id = userId, не по ответственному!)
			// Это все продажи, где пользователь является автором, независимо от клиента
			const salesByAuthorSum = await this.em
				.createQueryBuilder(RealizationEntity, 'r')
				.select(raw('COALESCE(SUM(r.debit), 0) as sum'))
				.where({
					author: userId,
					period: { $gte: startDate, $lte: endDate },
				})
				.execute()
				.then((r: any[]) => Number(r[0]?.sum || 0));

			// Процент заполнения потенциала: (продажи автора за месяц / потенциал текущих клиентов) * 100
			const potentialFill =
				potentialNow > 0 ? Math.round((salesByAuthorSum / potentialNow) * 100) : 0;

			// potentialFDM не нужен для расчета, но оставляем для обратной совместимости
			const potentialFDM = await this.em
				.createQueryBuilder(ClientResponsibleMonthHistoryEntity, 'h')
				.select(raw('COALESCE(SUM(h.potential), 0) as sum'))
				.where({ user: userId, period: startDate })
				.execute()
				.then((r: any[]) => Number(r[0]?.sum || 0));

			// Заполнение карточек клиентов
			// План = общее количество текущих клиентов (clientsNow)
			// Факт = количество текущих клиентов с заполнением >= 90%
			const clientsNowFilledCount =
				clientsNowIdArray.length > 0
					? await this.em
							.createQueryBuilder(ClientInfoEntity, 'info')
							.count()
							.join('info.client', 'c')
							.where({
								'c.id': { $in: clientsNowIdArray }, // Только текущие клиенты
								'info.percent': { $gte: 90 }, // Процент заполнения >= 90
							})
							.getCount()
					: 0;

			res.push({
				userId,
				userCustomerId: user.account?.id || null,
				clientsNow: clientsNowCount,
				clientsNew: clientsNewCount,
				clientsFDM: clientsFDMCount,
				clientsNewWithPotential: 0, // Не используется, можно убрать
				callsClientsNew: 0, // Не используется
				callsClientsFDM: callsClientsFDMCount,
				realizationClientsNew: realizationClientsNewCount,
				realizationClientsNewSum: realizationClientsNewSum,
				realizationClientsNowSum: totalRealizationSum - realizationClientsNewSum,
				potentialPositive: 0, // Не используется
				potentialNegative: 0, // Не используется
				potentialFDM,
				potentialNow,
				potentialDiff: 0, // Не используется
				clientsNowUnfilled: clientsNowFilledCount, // Количество клиентов с заполнением >= 90%
				potentialFill, // Процент заполнения: (продажи автора / потенциал текущих клиентов) * 100
				margin,
				meetings: meetingsCount,
			});
		}

		return res.filter(i => i.clientsNow > 0);
	}
}
