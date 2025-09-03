import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Process } from '@nestjs/bull';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { CreateRequestContext, wrap } from '@mikro-orm/core';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Product1cEntity, OdataService, OutboxTaskRepository } from '@ets/service';
import { OfferEntity, OutboxTaskEntity } from '@ets/service';
import { WarehouseEntity } from '@ets/service';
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

@Processor(BULL_QUEUES.ONE_S_OFFERS_PROCESSING)
export class OneSOffersProcessor extends WorkerHost {
	private logger = new Logger(OneSOffersProcessor.name);

	constructor(
		private em: EntityManager,
		private odataService: OdataService,
		@InjectRepository(Product1cEntity)
		private product1cRepository: EntityRepository<Product1cEntity>,
		@InjectRepository(WarehouseEntity)
		private warehouseRepository: EntityRepository<WarehouseEntity>,
		@InjectRepository(OfferEntity)
		private offerRepository: EntityRepository<OfferEntity>,
		@InjectRepository(OutboxTaskEntity)
		private outboxTaskRepository: OutboxTaskRepository,
	) {
		super();
	}

	@CreateRequestContext()
	@Process({ name: PROCESS_NAMES.PROCESS_OFFERS, concurrency: 1 })
	async process(job: Job<{ task: { id: number; identityJson: object } }>): Promise<ResultItem> {
		const { task } = job.data;

		try {
			const nomenclatureGuid = task.identityJson['Номенклатура_Key'];
			const warehouseGuid = task.identityJson['СкладКомпании_Key'];

			// 1. Поиск товара
			const product1c = await this.product1cRepository.findOne(
				{ idref1c: nomenclatureGuid },
				{ populate: ['product'] },
			);

			if (!product1c || !product1c.product) {
				throw new Error(`Product not found for GUID: ${nomenclatureGuid}`);
			}

			// 2. Поиск склада
			const warehouse = await this.warehouseRepository.findOne(
				{ idref1c: warehouseGuid },
				{ populate: ['department', 'department.localPrice'] },
			);

			if (!warehouse || !warehouse.department) {
				throw new Error(`Warehouse not found for GUID: ${warehouseGuid}`);
			}

			// 3. Определение склада для ценообразования через partner.warehouse
			await this.em.populate(warehouse, [
				'department',
				'department.localPrice',
				'partners',
				'partners.localPrice',
				'partners.warehouse',
				'partners.warehouse.department',
				'partners.warehouse.department.localPrice',
			]);
			const pricingPartner = warehouse.partners.getItems()[0] ?? warehouse.department;
			const pricingWarehouse = pricingPartner?.warehouse ?? warehouse;
			if (!wrap(pricingWarehouse).isInitialized()) {
				await wrap(pricingWarehouse).init();
			}
			const priceList = pricingPartner?.localPrice ?? pricingWarehouse.department?.localPrice;

			// Поиск оффера по прайс-листу департамента выбранного склада
			const offer = priceList
				? await this.offerRepository.findOne({ product: product1c.product, priceList })
				: null;

			if (!offer) {
				throw new Error(
					`Offer not found for product ${product1c.product.id}: no price list resolved (warehouse ${pricingWarehouse.id})`,
				);
			}

			// 4. Получение баланса
			const balances = await this.odataService.getBalancesForItems([
				{ nomenclatureKey: nomenclatureGuid, warehouseKey: warehouseGuid },
			]);

			const balanceKey = `${nomenclatureGuid}_${warehouseGuid}`;
			const balanceData = balances[balanceKey] || {
				quantityBalance: null,
				reserveBalance: null,
				sumBalance: null,
			};

			// 5. Обновление остатков и актуальности оффера
			const quantityBalance =
				typeof balanceData.quantityBalance === 'number' ? balanceData.quantityBalance : 0;
			const reserveBalance =
				typeof balanceData.reserveBalance === 'number' ? balanceData.reserveBalance : 0;
			const rest = quantityBalance - reserveBalance;
			offer.rest = rest;
			offer.isActual = rest > 0;
			await this.em.flush();

			// 6. Отмечаем задачу как выполненную
			await this.outboxTaskRepository.markAsDone([task.id]);

			return {
				taskId: task.id,
				identityJson: task.identityJson,
				offerId: offer.id,
				warehouseId: pricingWarehouse.id,
				productId: product1c.product.id,
				warehouseName: pricingWarehouse.name ?? warehouse.name,
				quantityBalance: balanceData.quantityBalance,
				reserveBalance: balanceData.reserveBalance,
				sumBalance: balanceData.sumBalance,
			};
		} catch (error) {
			this.logger.error(`Failed to process task ${task.id}: ${error.message}`);
			await this.outboxTaskRepository.markAsDone([task.id]);
			throw error; // Перебрасываем ошибку для обработки в очереди
		}
	}
}
