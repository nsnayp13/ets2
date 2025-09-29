import { InjectQueue, Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import {
	ContractorRepository,
	OdataBuilderService,
	ODATA_REPO,
	PartnerEntity,
	LoyaltyProductOrderEntity,
	OfferEntity,
	DiscountBrandEntity,
	ContractorEntity,
	Product1cEntity,
} from '@ets/service';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { BULL_JOBS_TELEGRAM, BULL_QUEUES } from '@ets/config';
import { Job, Queue } from 'bullmq';
import { OrderEntity, UserService, LoyaltyService } from '@ets/service';
import {
	Catalog_ВидыЦен,
	Catalog_Контрагенты,
	Catalog_Номенклатура,
	Catalog_Партнеры,
	Document_ЗаказКлиента,
} from 'odata/StandardOdataModel';

@Processor(BULL_QUEUES.ORDERS_1C)
export class Order1cProcessor extends WorkerHost {
	private logger = new Logger(Order1cProcessor.name);

	/**
	 * Форматирует Date в формат ISO 8601 для 1C
	 * @param date - дата для форматирования
	 * @returns строка в формате '2024-10-09T17:40:00'
	 */
	private formatDateFor1C(date: Date): string {
		const d = new Date(date);
		d.setHours(d.getHours() + 3);
		return d.toISOString().slice(0, 19);
	}

	constructor(
		private odataBuilderService: OdataBuilderService,
		private userService: UserService,
		@InjectQueue(BULL_QUEUES.ORDERS_1C) private order1cQueue: Queue<Job<any>>,
		@InjectQueue(BULL_QUEUES.TELEGRAM) private telegramQueue: Queue<Job<any>>,
		private contractorRepository: ContractorRepository,
		private em: EntityManager,
		private loyaltyService: LoyaltyService,
	) {
		super();
	}

	@CreateRequestContext()
	process(job: Job<any>): Promise<any> {
		switch (job.name) {
			case 'ORDER_1C_CREATE':
				return this.createOrder1C(job);
			default:
				throw new Error(`Unknown job type: ${job.name}`);
		}
	}

	@CreateRequestContext()
	async createOrder1C(job: Job<{ id: number }>) {
		const order = await this.em.getRepository(OrderEntity).findOne(
			{ id: job.data.id },
			{
				populate: [
					'account.contractorDefault',
					'account.clientAccount.client.department',
					'account.clientAccount.client.company',
					'account.clientAccount.client.responsible.department.userHead',
					'items.offer.product.product1c',
					'items.offer.product.brand.brand1c',
					'items.offer.priceList.documentOnec',
					'items.offer.priceList.type',
				],
			},
		);
		//this.logger.debug(order);

		const account = order.account;
		const user = await this.userService.findUserResponsibleByAccount(account);
		await this.em.populate(user, ['employeOnec']);

		// this.logger.debug(user.id, user.employeOnec.id, user.employeOnec.uuid);
		// return;

		let contractor = account.contractorDefault;
		if (!contractor) {
			contractor = (await this.contractorRepository.findByAccount(account))[0];
		}
		if (!contractor.uid1c) {
			throw new Error(
				`Контрагента ${contractor.id} нет ни в альфе ни в КА. В базе есть а гуида нет.`,
			);
		}

		await this.em.populate(contractor, ['type']);

		//this.logger.debug(contractor);

		const GuidETS = this.odataBuilderService.guidConst.organizationEts;
		// const GuidContractor = 'e1ee0c8f-99fd-11e7-80d4-00155d0a0c03'

		// TODO: Только для случаев когда у нас в бд и Альфе контрагент есть и не понятно есть ли он в КА

		let contractorData = await this.findContractorOdata(contractor);
		if (!contractorData && !contractorData?.Ref_Key) {
			this.createContractorWithPartner(contractor);
		}
		contractorData = await this.findContractorOdata(contractor);

		// TODO либо кешить, либо хранить все у нас в базе
		const pricelistsData = await this.odataBuilderService
			.getRepository<Catalog_ВидыЦен>(ODATA_REPO.Catalog_ВидыЦен)
			.findAll({ select: ['Ref_Key', 'Идентификатор', 'ЕТС_Склад_Key'] })
			.getResults();

		const loyaltyOrder = await this.loyaltyService.findLoyaltyOrder(order.id);
		const department = await this.em
			.getRepository(PartnerEntity)
			.findOne(account.department.id, { populate: ['warehouse', 'localPrice'] });

		const items = [];

		loyaltyOrder.map((item: LoyaltyProductOrderEntity, index) =>
			items.push({
				LineNumber: index + 1,
				ВидЦены_Key: pricelistsData.find(
					pricelist => pricelist.Идентификатор === department.localPrice.id.toString(),
				)?.Ref_Key,
				ЕТС_АвиаПеревозка: false,
				Количество: item.qty,
				КоличествоУпаковок: item.qty,
				Сумма: item.qty * 1,
				Цена: 1,
				Номенклатура_Key: item.loyaltyProductParam.product.product1c?.idref1c,
				СтавкаНДС_Key: '41c6271e-ccba-11ee-9457-00155d0a0c11',
				ВариантОбеспечения: 'НеТребуется',
				Склад_Key: department.warehouse?.uuid,
				СуммаСНДС: 1,
				ЕТС_IDСайта: `site-${item.id}`,
			}),
		);

		for await (const item of order.items) {
			let productKey = item.offer.product.product1c?.idref1c;
			if (!productKey || productKey === '') {
				productKey = await this.createProduct1c(item.offer);
			}

			let price = item.price;
			const dbb = await this.em
				.getRepository(DiscountBrandEntity)
				.findOne(
					{ account, brand: item.offer.product.brand, active: true },
					{ populate: ['discountNew'] },
				);

			if (dbb && dbb.discountNew) {
				price = Math.round(price * dbb.discountNew.coef);
			}

			const priceTransferId =
				item.offer.priceList.type.id === 5
					? item.offer.priceList.id.toString().padStart(9, '0')
					: '';

			items.push({
				LineNumber: items.length + 1,
				ВидЦены_Key: pricelistsData.find(
					pricelist => pricelist.Идентификатор === item.offer.priceList.id.toString(),
				)?.Ref_Key,
				ЕТС_АвиаПеревозка: item.avia,
				Количество: item.qty,
				КоличествоУпаковок: item.qty,
				Сумма: item.qty * price,
				Цена: price,
				Номенклатура_Key: productKey,
				ЕТС_ПрайсВПути: priceTransferId,
				ЕТС_Guid_Перемещения: item.offer.priceList?.documentOnec?.onecId ?? '',
				ЕТС_ЗакупочнаяЦена: price,
				СтавкаНДС_Key: '41c6271e-ccba-11ee-9457-00155d0a0c11',
				ВариантОбеспечения: 'НеТребуется',
				Склад_Key: department.warehouse?.uuid,
				СуммаСНДС: item.qty * price,
				ЕТС_IDСайта: `site-${item.id}`,
			});
		}
		this.logger.debug(` user.employeOnec?.uuid  ${user.employeOnec?.uuid}`);
		const orderOdata: Partial<Document_ЗаказКлиента> = {
			Number: order.id.toString(),
			Date: this.formatDateFor1C(order.dateCreate),
			Валюта_Key: this.odataBuilderService.guidConst.rub,
			Контрагент_Key: contractor.uid1c,
			Комментарий: order.comment,
			Партнер_Key: contractorData.Партнер_Key,
			Организация_Key: GuidETS,
			Подразделение_Key: department?.uid1c,
			Менеджер_Key: user.employeOnec?.uuid ?? this.odataBuilderService.guidConst.adminUser,
			DeletionMark: false,
			ЕТС_НомерЗаказаКлиентаНаСайте: order.id.toString(),
			ЕТС_ДатаЗаказаНаСайте: this.formatDateFor1C(order.dateCreate),
			Назначение_Key: '7e464fe3-1039-11ef-945a-00155d0a0c11',
			НалогообложениеНДС: 'ПродажаОблагаетсяНДС',
			Склад_Key: department.warehouse?.uuid,
			Товары: items,
		};
		this.logger.debug(orderOdata);

		job.log(`orderOdata: ${JSON.stringify(orderOdata)}`);

		const send = await this.odataBuilderService
			.getRepository<Document_ЗаказКлиента>(ODATA_REPO.Document_ЗаказКлиента)
			.create(orderOdata);

		job.log(`result: ${JSON.stringify(send)}`);

		await this.odataBuilderService
			.getRepository<Document_ЗаказКлиента>(ODATA_REPO.Document_ЗаказКлиента)
			.postDocument(send.Ref_Key);

		this.logger.debug(send);

		order.uuid = send.Ref_Key;
		this.em.persistAndFlush(order);

		return send.Ref_Key;
	}

	async findContractorOdata(contractor: ContractorEntity): Promise<Partial<Catalog_Контрагенты>> {
		const contractorOdata = (
			await this.odataBuilderService
				.getRepository<Catalog_Контрагенты>(ODATA_REPO.Catalog_Контрагенты)
				.findBy({ Ref_Key: contractor.uid1c }, { select: ['Ref_Key', 'Партнер_Key'] })
				.getResults()
		)[0];
		return contractorOdata;
	}

	async findProduct1c(offer: OfferEntity) {
		// TODO по именованию
		return (
			(
				await this.odataBuilderService
					.getRepository<Catalog_Номенклатура>(ODATA_REPO.Catalog_Номенклатура)
					.findBy(
						{
							Артикул: offer.product.oem,
							Производитель_Key: offer.product.brand?.brand1c.idref1c,
						},
						{ select: ['Ref_Key'] },
					)
					.getResults()
			)[0]?.Ref_Key ?? false
		);
	}

	async createContractorWithPartner(contractor: ContractorEntity): Promise<string> {
		const partnerKey = await this.createPartner(contractor);
		const contractorKey = await this.createContractor(contractor, partnerKey);
		return contractorKey;
	}

	async createPartner(contractor: ContractorEntity) {
		const data: Partial<Catalog_Партнеры> = {
			НаименованиеПолное: contractor.title,
		};
		const send = await this.odataBuilderService
			.getRepository<Catalog_Партнеры>(ODATA_REPO.Catalog_Партнеры)
			.create(data);

		return send.Ref_Key;
	}

	// ИП -2, ЮР-1, физ -3

	async createContractor(contractor: ContractorEntity, partnerGuid: string) {
		const data: Partial<Catalog_Контрагенты> = {
			Ref_Key: contractor.uid1c,
			Description: contractor.title,
			НаименованиеПолное: contractor.fullName,
			НалоговыйНомер: contractor.code1c,
			КодАльфа: contractor.code1c,
			ЮридическоеФизическоеЛицо:
				contractor.type.id === 1 ? 'ЮридическоеЛицо' : 'ФизическоеЛицо',
			ИНН: contractor.inn,
			КПП: contractor.kpp,

			Партнер_Key: partnerGuid,
			ЮрФизЛицо:
				contractor.type.id === 1
					? 'ЮрЛицо'
					: contractor.type.id === 2
						? 'ИндивидуальныйПредприниматель'
						: 'ФизЛицо',
		};
		const send = await this.odataBuilderService
			.getRepository<Catalog_Контрагенты>(ODATA_REPO.Catalog_Контрагенты)
			.create(data);
		return send.Ref_Key;
	}

	async createProduct1c(offer: OfferEntity) {
		if (offer.product.brand?.brand1c.idref1c) {
			const foundKey = await this.findProduct1c(offer);

			this.logger.debug('FOUNDKEY PRODUCT', foundKey);

			if (foundKey) {
				return foundKey;
			}
			const productData: Partial<Catalog_Номенклатура> = {
				Parent_Key: '8db1d30f-cdb5-11ee-9458-00155d0a0c11',
				Description: `${offer.product.brand.code} ${offer.product.oem} ${offer.product.name ?? offer.name}`,
				Артикул: offer.product.oem,
				ВидНоменклатуры_Key: '4804b56b-848a-11e1-8169-002522796989',
				Производитель_Key: offer.product.brand?.brand1c.idref1c,
				СтавкаНДС_Key: '41c6271e-ccba-11ee-9457-00155d0a0c11',
				СтранаПроисхождения_Key: 'f8af8bca-cd75-11ee-9458-00155d0a0c11',
				ЕдиницаИзмерения_Key: '0827ffe4-ccba-11ee-9457-00155d0a0c11',
				НаборУпаковок_Key: '1732e0d4-c530-11ef-b545-00155d6e9706',
				НаименованиеПолное: offer.product.name ?? offer.name,
				Качество: '',
				ИспользоватьУпаковки: true,
				ИспользованиеХарактеристик: 'НеИспользовать',
				ВестиУчетПоГТД: true,
				ОсобенностьУчета: '',
			};
			const send = await this.odataBuilderService
				.getRepository<Catalog_Номенклатура>(ODATA_REPO.Catalog_Номенклатура)
				.create(productData);

			if (send.Ref_Key) {
				const product = offer.product;
				const product1c = new Product1cEntity();
				product1c.product = product;
				product1c.idref1c = send.Ref_Key;
				await this.em.persistAndFlush(product1c);
			}

			return send.Ref_Key;
		} else {
			throw new Error(`Brand ${offer.product.brand.code} has no idrref`);
		}
	}

	@OnWorkerEvent('failed')
	async onFailed(job: Job<any>, error: Error): Promise<void> {
		if (
			(job.opts.attempts && job.attemptsMade >= job.opts.attempts) ||
			!job.opts?.attempts ||
			job.opts.attempts === 0
		) {
			this.telegramQueue.add(BULL_JOBS_TELEGRAM.ORDER_1C_CREATE_FAIL, {
				userId: 5,
				content: `Ошибка при создании заказа ${job.data.id}: ${error.message}`,
			});
		}
	}
}
