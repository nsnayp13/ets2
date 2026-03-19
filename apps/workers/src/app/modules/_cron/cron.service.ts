import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/postgresql';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES, BITRIX_JOBS, CoreConfig, Environments } from '@ets/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ClientResponsibleMonthHistoryService } from '@ets/service';
// import { BitrixLoyalClientsService } from '../bitrix/services/bitrix-loyal-clients.service';
// import { BitrixOrderHandlerService } from '../bitrix/services/bitrix-order-handler.service';

@Injectable()
export class CronService implements OnApplicationBootstrap {
	private logger = new Logger(CronService.name);

	constructor(
		private em: EntityManager,
		@InjectQueue(BULL_QUEUES.LOYALTY) private loyaltyQueue: Queue,
		@InjectQueue(BULL_QUEUES.OZON) private ozonQueue: Queue,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQueue: Queue,
		private clientResponsibleMonthHistoryService: ClientResponsibleMonthHistoryService,
		private coreConfig: CoreConfig,
		// private loyalClientsService: BitrixLoyalClientsService,
		// private readonly orderHandler: BitrixOrderHandlerService,
	) {}

	@CreateRequestContext()
	async onApplicationBootstrap() {
		this.logger.debug('START');
		// await this.loyalClientsService.processLoyalClients({
		// 	log: async (message: any) => await this.logger.log(message),
		// } as unknown as Job);
		//await this.clientResponsibleMonthHistoryService.updateReports();
		this.logger.debug('END');
	}

	@Cron(CronExpression.EVERY_HOUR)
	@CreateRequestContext()
	async addLoyaltyTask() {
		this.loyaltyQueue.add('ADD_ENABLE_REWARDS_TODAY', null, {
			removeOnComplete: { count: 100 },
		});
	}

	@Cron(CronExpression.EVERY_HOUR)
	@CreateRequestContext()
	async addOzonTask() {
		this.logger.debug('addOzonTask');
		this.ozonQueue.add('ADD_REWARDS_TODAY', null, {
			removeOnComplete: { count: 100 },
		});
	}

	@Cron(CronExpression.EVERY_1ST_DAY_OF_MONTH_AT_MIDNIGHT)
	@CreateRequestContext()
	async addPlans() {
		if (this.coreConfig.env !== Environments.PRODUCTION) {
			this.logger.debug('addPlans skipped: not in production environment');
			return;
		}
		await this.clientResponsibleMonthHistoryService.getData();
		await this.clientResponsibleMonthHistoryService.addPlans();
	}

	@Cron(CronExpression.EVERY_HOUR)
	@CreateRequestContext()
	async updateReports() {
		if (this.coreConfig.env !== Environments.PRODUCTION) {
			this.logger.debug('updateReports skipped: not in production environment');
			return;
		}
		await this.clientResponsibleMonthHistoryService.updateReports();
	}

	@Cron(CronExpression.EVERY_3_HOURS)
	@CreateRequestContext()
	async syncBitrixUsers() {
		try {
			this.logger.log('Starting Bitrix24 user sync...');

			// Добавляем одну задачу для синхронизации всех пользователей
			await this.bitrixQueue.add(
				BITRIX_JOBS.SYNC_USERS,
				{},
				{
					removeOnComplete: { count: 100 },
					removeOnFail: { count: 50 },
				},
			);

			this.logger.log('Successfully added sync users task to queue');
		} catch (error) {
			this.logger.error('Error in syncBitrixUsers:', error);
		}
	}

	@Cron(CronExpression.EVERY_HOUR)
	async processLoyalClients() {
		try {
			this.logger.log('Добавление задачи обработки постоянных клиентов в очередь');
			await this.bitrixQueue.add(
				BITRIX_JOBS.PROCESS_LOYAL_CLIENTS,
				{},
				{
					removeOnComplete: { count: 10 },
				},
			);
			this.logger.log('Задача обработки постоянных клиентов добавлена в очередь');
		} catch (error) {
			this.logger.error('Ошибка при добавлении задачи обработки постоянных клиентов:', error);
		}
	}

	@Cron(CronExpression.EVERY_10_MINUTES)
	async processOrders() {
		try {
			this.logger.log('Добавление задачи обработки заказов в очередь');
			await this.bitrixQueue.add(
				BITRIX_JOBS.PROCESS_ORDERS,
				{},
				{
					removeOnComplete: { count: 10 },
				},
			);
			this.logger.log('Задача обработки заказов добавлена в очередь');
		} catch (error) {
			this.logger.error('Ошибка при добавлении задачи обработки заказов:', error);
		}
	}

	@Cron(CronExpression.EVERY_MINUTE)
	async processMoves() {
		try {
			this.logger.log('Добавление задачи обработки перемещений в очередь');
			await this.bitrixQueue.add(
				BITRIX_JOBS.PROCESS_MOVES,
				{},
				{
					removeOnComplete: { count: 10 },
				},
			);
			this.logger.log('Задача обработки перемещений добавлена в очередь');
		} catch (error) {
			this.logger.error('Ошибка при добавлении задачи обработки перемещений:', error);
		}
	}

	/** ПДЗ в Bitrix: каждые 2 минуты (батч до 50 записей за запуск, см. BitrixPdzHandlerService) */
	@Cron('*/2 * * * *')
	async processPdz() {
		try {
			this.logger.log('Добавление задачи обработки ПДЗ (воронка 28) в очередь');
			await this.bitrixQueue.add(
				BITRIX_JOBS.PROCESS_PDZ,
				{},
				{
					removeOnComplete: { count: 10 },
				},
			);
			this.logger.log('Задача обработки ПДЗ добавлена в очередь');
		} catch (error) {
			this.logger.error('Ошибка при добавлении задачи обработки ПДЗ:', error);
		}
	}

	/** Обновление материализованного представления наличия: 10:00 и 16:00 */
	@Cron('0 10,16 * * *')
	@CreateRequestContext()
	async refreshOfferStockMv3() {
		try {
			this.logger.log('Refreshing materialized view offer_stock_mv_3...');
			await this.em
				.getConnection()
				.execute('REFRESH MATERIALIZED VIEW public.offer_stock_mv_3');
			this.logger.log('offer_stock_mv_3 refreshed');
		} catch (error) {
			this.logger.error('Error refreshing offer_stock_mv_3:', error);
		}
	}

	@Cron(CronExpression.EVERY_10_MINUTES)
	@CreateRequestContext()
	async attachClientsToRecentCalls() {
		try {
			this.logger.log('Starting attachClientsToRecentCalls...');

			const sixMonthsAgo = new Date();
			sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

			// Получаем callId и clientId через один SQL с DISTINCT ON для избежания дубликатов
			// Приоритет: сначала контактные лица, если не найдено - account
			// Выбираем ТОЛЬКО звонки без связи (company_department_id is null) и ищем связь либо по контактам, либо по регистрациям
			const rows: Array<{ callId: string; clientId: number | null }> = await this.em
				.getConnection()
				.execute(
					`select distinct on (c.id)
						c.id as "callId",
						COALESCE(
							cdcp.company_department_id,
							cda.company_department_id
						) as "clientId"
					from cstmr.calls c
					left join cstmr.contact_person_phone cpp on cpp.phone_number = c.phone_number
					left join cstmr.company_department_contact_person cdcp on cdcp.contact_person_id = cpp.contact_person_id
					left join cstmr.customer acc on acc.phone = c.phone_number
					left join cstmr.company_department_account cda on cda.account_id = acc.id
					where c.company_department_id is null
					  and c.dc >= ?
					  and c.phone_number is not null
					  and (
						-- Найдена связь через контактное лицо
						cdcp.company_department_id is not null
						or
						-- Найдена связь через регистрацию (account)
						cda.company_department_id is not null
					  )
					order by c.id,
						-- Приоритет: сначала контакты (0), потом account (1)
						case when cdcp.company_department_id is not null then 0 else 1 end,
						COALESCE(cdcp.company_department_id, cda.company_department_id)`,
					[sixMonthsAgo],
				);

			if (!rows.length) {
				this.logger.log('No calls found for processing');
				return;
			}

			let updated = 0;
			for (const row of rows) {
				if (!row.clientId) continue;
				// Используем raw SQL для обновления, чтобы избежать проблем с типами и отношениями
				await this.em
					.getConnection()
					.execute(`update cstmr.calls set company_department_id = ? where id = ?`, [
						row.clientId,
						row.callId,
					]);
				updated += 1;
			}

			this.logger.log(`attachClientsToRecentCalls completed. Updated: ${updated}`);
		} catch (error) {
			this.logger.error('Error in attachClientsToRecentCalls:', error);
		}
	}
}
