import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext } from '@mikro-orm/core';
import {
	OdataRegisterResponseDto,
	OdataService,
	OfferEntity,
	OutboxTaskEntity,
	OutboxTaskRepository,
	OutboxTaskService,
	Product1cEntity,
	WarehouseEntity,
} from '@ets/service';
import { Process } from '@nestjs/bull';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { PROCESS_NAMES } from './enums/process-names.enum';

interface ResultItem {
	taskId: number;
	identityJson: object;
	offerId: number;
	warehouseId: number;
	productId: number;
	warehouseName: string;
	quantityBalance: number;
	reserveBalance: number;
	sumBalance: number;
}

interface BalanceData {
	quantityBalance: number;
	reserveBalance: number;
	sumBalance: number;
}

@Processor(BULL_QUEUES.ONE_S)
export class OneSProcessor extends WorkerHost {
	private logger = new Logger(OneSProcessor.name);

	constructor(
		private em: EntityManager,
		private outboxTaskService: OutboxTaskService,
		private OdataService: OdataService,
		@InjectQueue(BULL_QUEUES.ONE_S) private oneSQueue: Queue,
		@InjectRepository(OutboxTaskEntity)
		private outboxTaskRepository: OutboxTaskRepository,
		@InjectRepository(Product1cEntity)
		private product1cRepository: EntityRepository<Product1cEntity>,

		@InjectRepository(WarehouseEntity)
		private warehouseRepository: EntityRepository<WarehouseEntity>,

		@InjectRepository(OfferEntity)
		private offerRepository: EntityRepository<OfferEntity>,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job<any, any, string>): Promise<any> {
		switch (job.name) {
			case PROCESS_NAMES.ADD_REGISTER_TASKS:
				return this.handleAddRegisterTasks(job);
			case PROCESS_NAMES.GET_NEW_TASKS:
				return this.makeProcessedTasks(job);
			case PROCESS_NAMES.GET_PROCESS_TASKS:
				return this.makeDoneTasks(job);
			default:
				this.logger.error(`Unknown job name: ${job.name}`);
				throw new Error(`Unsupported job type: ${job.name}`);
		}
	}

	@CreateRequestContext()
	@Process({ name: PROCESS_NAMES.ADD_REGISTER_TASKS, concurrency: 1 })
	async handleAddRegisterTasks(job: Job): Promise<{ success: boolean; count: number }> {
		const jobId = job.id;
		const startTime = Date.now();
		this.logger.log(startTime);
		this.logger.warn(`[Job ${jobId}, ${job.name}] Starting register synchronization`);

		try {
			// 2. Получаем последнюю дату записи
			const lastDate = await this.outboxTaskService.getLastDateOfTask();

			// 3. Получаем данные из OData
			const records = await this.OdataService.getRegisterRecords(lastDate);

			this.logger.log(`[Job ${jobId}] Received ${records.length} records from OData`);

			// 4. Создаем задачи
			if (records.length > 0) {
				await this.createOutboxTasks(jobId, records);
				this.logger.log(`[Job ${jobId}] Created ${records.length} outbox tasks`);
			} else {
				this.logger.log(`[Job ${jobId}] No new records found`);
			}

			const duration = Date.now() - startTime;
			this.logger.log(`[Job ${jobId}] Synchronization completed in ${duration}ms`);
			return { success: true, count: records.length };
		} catch (error) {
			const duration = Date.now() - startTime;
			this.logger.error(
				`[Job ${jobId}] Failed after ${duration}ms: ${error.message}`,
				error.stack,
			);
			throw error;
		}
	}

	@CreateRequestContext()
	@Process({ name: PROCESS_NAMES.GET_NEW_TASKS, concurrency: 1 })
	async makeProcessedTasks(job: Job) {
		const tasks = await this.outboxTaskRepository.getIdsAndIdentityJsonsOfNewTasks();
		if (tasks.length === 0) {
			return;
		}

		const taskIds = tasks.map(t => t.id);
		await this.outboxTaskRepository.markAsProcessing(taskIds);
		await this.oneSQueue.add(
			PROCESS_NAMES.GET_PROCESS_TASKS,
			{ payload: tasks },
			{
				removeOnComplete: 100,
				removeOnFail: 50,
			},
		);

		return { processed: tasks.length };
	}

	@CreateRequestContext()
	@Process({ name: PROCESS_NAMES.GET_PROCESS_TASKS, concurrency: 1 })
	async makeDoneTasks(
		job: Job<{ payload: { id: number; identityJson: object }[] }>,
	): Promise<ResultItem[]> {
		this.logger.warn(`[${job.id}] TASKS DONE STARTED`);
		const jobId = job.id;
		const tasks = job.data.payload;
		const results: ResultItem[] = [];

		// Собираем все GUID для пакетной загрузки
		const nomenclatureGuids: string[] = [];
		const warehouseGuids: string[] = [];
		const balanceRequests: { nomenclatureKey: string; warehouseKey: string }[] = [];

		for (const task of tasks) {
			try {
				const nomenclatureGuid = task.identityJson['Номенклатура_Key'];
				const warehouseGuid = task.identityJson['СкладКомпании_Key'];

				if (nomenclatureGuid && warehouseGuid) {
					nomenclatureGuids.push(nomenclatureGuid);
					warehouseGuids.push(warehouseGuid);
					balanceRequests.push({
						nomenclatureKey: nomenclatureGuid,
						warehouseKey: warehouseGuid,
					});
				} else {
					this.logger.warn(`Invalid identityJson for task ${task.id}`);
				}
			} catch (error) {
				this.logger.error(
					`Error parsing identityJson for task ${task.id}: ${error.message}`,
				);
			}
		}

		// Пакетно загружаем все связанные сущности
		const [products1c, warehouses] = await Promise.all([
			this.product1cRepository.find(
				{ idref1c: { $in: nomenclatureGuids } },
				{ populate: ['product'] },
			),
			this.warehouseRepository.find(
				{ idref1c: { $in: warehouseGuids } },
				{
					populate: ['department', 'department.localPrice'],
					fields: ['id', 'name', 'idref1c', 'department.id', 'department.localPrice.id'],
				},
			),
		]);

		const productMap = new Map(products1c.map(p => [p.idref1c, p]));
		const warehouseMap = new Map(warehouses.map(w => [w.idref1c, w]));

		// 5. Получение данных баланса из OData
		let balances: Record<string, BalanceData> = {};
		try {
			if (balanceRequests.length > 0) {
				balances = await this.OdataService.getBalancesForItems(balanceRequests);
				this.logger.log(
					`[${jobId}] Received balances for ${Object.keys(balances).length} items`,
				);
			}
		} catch (error) {
			this.logger.error(`[${jobId}] Failed to get balances: ${error.message}`);
			// Продолжаем обработку без балансов
		}

		for (const task of tasks) {
			try {
				const nomenclatureGuid = task.identityJson['Номенклатура_Key'];
				const warehouseGuid = task.identityJson['СкладКомпании_Key'];

				// Получение данных о балансе
				const balanceKey = `${nomenclatureGuid}_${warehouseGuid}`;
				const balanceData = balances[balanceKey] || {
					quantityBalance: null,
					reserveBalance: null,
					sumBalance: null,
				};

				const product1c = productMap.get(nomenclatureGuid);
				const warehouse = warehouseMap.get(warehouseGuid);

				if (!product1c || !product1c.product) {
					this.logger.warn(
						`Product not found for GUID: ${nomenclatureGuid} (task ${task.id})`,
					);
					continue;
				}

				if (!warehouse || !warehouse.department) {
					this.logger.warn(
						`Warehouse not found for GUID: ${warehouseGuid} (task ${task.id})`,
					);
					continue;
				}

				const partner = warehouse.department;
				if (!partner.localPrice) {
					this.logger.warn(`Partner ${partner.id} has no localPrice (task ${task.id})`);
					continue;
				}

				// Ищем офер
				const offer = await this.offerRepository.findOne(
					{
						product: product1c.product,
						priceList: partner.localPrice,
					},
					{
						fields: ['id'],
						populate: ['product', 'priceList'],
					},
				);

				if (!offer) {
					this.logger.warn(
						`Offer not found for product ${product1c.product.id} and price ${partner.localPrice.id} (task ${task.id})`,
					);
					continue;
				}

				results.push({
					taskId: task.id,
					identityJson: task.identityJson,
					offerId: offer.id,
					warehouseId: warehouse.id,
					productId: product1c.product.id,
					warehouseName: warehouse.name,
					quantityBalance: balanceData.quantityBalance,
					reserveBalance: balanceData.reserveBalance,
					sumBalance: balanceData.sumBalance,
				});
			} catch (error) {
				this.logger.error(`Error processing task ${task.id}: ${error.message}`);
			}
		}

		const taskIds = tasks.map(t => t.id);
		await this.outboxTaskRepository.markAsDone(taskIds);

		this.logger.log(`Processed ${tasks.length} tasks, found ${results.length} valid results`);
		return results;
	}

	private async createOutboxTasks(
		jobId: string,
		records: OdataRegisterResponseDto[],
	): Promise<void> {
		const batchSize = 100;
		let createdCount = 0;
		let errorCount = 0;

		this.logger.debug(`[Job ${jobId}] Creating tasks in batches of ${batchSize}`);

		for (let i = 0; i < records.length; i += batchSize) {
			const batch = records.slice(i, i + batchSize);
			const batchNumber = Math.floor(i / batchSize) + 1;

			try {
				const tasks = batch.map(record => ({
					name: `AccumulationRegister_ОстаткиТоваровКомпании`,
					dateCreate: new Date(record.dateCreate),
					identityJson: record.identityJson,
				}));

				await this.outboxTaskService.createBatch(tasks);
				createdCount += batch.length;
				this.logger.debug(
					`[Job ${jobId}] Batch ${batchNumber} saved (${batch.length} tasks)`,
				);
			} catch (batchError) {
				errorCount += batch.length;
				this.logger.error(
					`[Job ${jobId}] Batch ${batchNumber} failed: ${batchError.message}`,
				);

				// Индивидуальное сохранение для проблемного батча
				await this.saveTasksIndividually(batch, jobId);
			}
		}

		// Итоговый отчет
		this.logger.log(`[Job ${jobId}] Tasks created: ${createdCount}, errors: ${errorCount}`);
	}

	private async saveTasksIndividually(
		records: OdataRegisterResponseDto[],
		jobId: string,
	): Promise<void> {
		for (const [index, record] of records.entries()) {
			try {
				await this.outboxTaskService.createOutboxTask(
					`AccumulationRegister_ОстаткиТоваровКомпании`,
					new Date(record.dateCreate),
					record.identityJson,
				);
			} catch (error) {
				this.logger.error(
					`[Job ${jobId}] Failed to create task for record ${record} (index ${index}): ${error.message}`,
				);
			}
		}
	}
}
