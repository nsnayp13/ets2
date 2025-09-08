import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';

// import {
// 	Catalog_ДоговорыКонтрагентов,
// 	Catalog_Контрагенты,
// 	Catalog_Контрагенты_ДополнительныеРеквизиты_RowType,
// 	Catalog_Контрагенты_ИсторияКПП_RowType,
// 	Catalog_Контрагенты_ИсторияНаименований_RowType,
// 	Catalog_Контрагенты_КонтактнаяИнформация_RowType,
// 	Catalog_Номенклатура,
// 	Catalog_Партнеры,
// 	Catalog_СтраныМира,
// 	Document_ЗаказКлиента,
// } from '../../../../odata/StandardOdataModel';
// import { CustomerService, ItemEntity, ODATA_REPO, OdataService, OrderEntity } from '@ets/service';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { BULL_JOBS_TELEGRAM, BULL_QUEUES } from '@ets/config';
import { Job, Queue } from 'bullmq';
import { numberFormat, OrderEntity } from '@ets/service';

// export class OdataContractors {
//   Ref_Key?: string;
//   Predefined: boolean | null;
//   PredefinedDataName: string | null;
//   DataVersion: string | null;
//   Description: string | null;
//   DeletionMark: boolean | null;
//   НаименованиеПолное: string | null;
//   ОбособленноеПодразделение: boolean | null;
//   ЮридическоеФизическоеЛицо: string | null;
//   СтранаРегистрации_Key: string | null;
//   ГоловнойКонтрагент_Key: string | null;
//   ИНН: string | null;
//   КПП: string | null;
//   ДополнительнаяИнформация: string | null;
//   Партнер_Key: string | null;
//   ЮрФизЛицо: string | null;
//   НДСПоСтавкам4и2: boolean | null;
//   КодПоОКПО: string | null;
//   РегистрационныйНомер: string | null;
//   НалоговыйНомер: string | null;
//   НаименованиеМеждународное: string | null;
//   НаименованиеВТранскрипции: string | null;
//   КонтактнаяИнформация: Array<Catalog_Контрагенты_КонтактнаяИнформация_RowType>;
//   ДополнительныеРеквизиты: Array<Catalog_Контрагенты_ДополнительныеРеквизиты_RowType>;
//   ИсторияКПП: Array<Catalog_Контрагенты_ИсторияКПП_RowType>;
//   ИсторияНаименований: Array<Catalog_Контрагенты_ИсторияНаименований_RowType>;
//   СтранаРегистрации: Catalog_СтраныМира | null | DeferredContent;
//   ГоловнойКонтрагент: Catalog_Контрагенты | null | DeferredContent;
//   Партнер: Catalog_Партнеры | null | DeferredContent;
// }

type OrderCreateEvent = {
	type: 'create';
	domain: 'order';
	payload: {
		id: number;
	};
};

@Processor(BULL_QUEUES.ORDERS)
export class OrderProcessor extends WorkerHost {
	private logger = new Logger(OrderProcessor.name);

	constructor(
		//private orderOdata: OdataService,
		// private customerService: CustomerService,
		@InjectQueue(BULL_QUEUES.TELEGRAM) private telegramQueue: Queue<Job<any>>,
		private em: EntityManager,
	) {
		super();
	}
	@CreateRequestContext()
	process(job: Job<any>): Promise<any> {
		switch (job.name) {
			case 'ORDER':
				return this.processOrder(job);
			default:
				throw new Error(`Unknown job type: ${job.name}`);
		}
	}

	async processOrder(job: Job<OrderCreateEvent>): Promise<any> {
		const order = await this.em.getRepository(OrderEntity).findOne(job.data.payload.id, {
			populate: [
				'account.clientAccount.client.company',
				'account.clientAccount.client.responsible.department.userHead',
				'items',
			],
		});

		const receiverIds: Set<number> = new Set();
		const responsible = order.account.clientAccount.client.responsible;
		const company = order.account.clientAccount.client.company;
		const totalSum = order.items.reduce((acc, item) => acc + item.price * item.qty, 0);
		const headUser = responsible?.department?.userHead;

		receiverIds.add(5);
		receiverIds.add(responsible.id);
		if (headUser) receiverIds.add(headUser.id);

		const link = encodeURI(
			'https://etsgroup.ru/admin/layout/OrderTable?fullScreen=true&componentParams=' +
				JSON.stringify({ server: { id: order.id }, suggestType: 'MONTH3', stateId: 157 }),
		);
		const content = `✅ Заказ на сумму ${numberFormat(totalSum)} ₽ от ${company?.name}${
			responsible ? ', ' + responsible?.lastName + ' ' + responsible?.name : ''
		} \n <a href="${link}">посмотреть детали</a>`;

		for await (const userId of Array.from(receiverIds)) {
			await this.telegramQueue.add(BULL_JOBS_TELEGRAM.TELEGRAM_ORDER_NOTIFICATION, {
				userId,
				content,
			});
		}
	}

	// @CreateRequestContext()
	// async createOrder() {
	// 	return;
	//
	// 	const order = await this.em
	// 		.getRepository(OrderEntity)
	// 		.findOne(368314, { populate: ['items.offer.product.brand', 'account'] });
	// 	const account = order.account;
	// 	const user = await this.customerService.findUserResponsible(account);
	// 	const contractor = await this.customerService.findContractorDefault(account);
	//
	// 	const GuidETS = this.orderOdata.guidConst.organizationEts;
	// 	// const GuidContractor = 'e1ee0c8f-99fd-11e7-80d4-00155d0a0c03'
	//
	// 	const contractorOdata = (
	// 		await this.orderOdata
	// 			.getRepository<Catalog_Контрагенты>(ODATA_REPO.Catalog_Контрагенты)
	// 			.findBy(
	// 				{ НалоговыйНомер: contractor.code1c },
	// 				{ select: ['Ref_Key', 'Партнер_Key'] },
	// 			)
	// 			.getResults()
	// 	)[0];
	//
	// 	this.logger.debug(contractorOdata);
	//
	// 	//return
	//
	// 	const contractKey = (
	// 		await this.orderOdata
	// 			.getRepository<Catalog_ДоговорыКонтрагентов>(
	// 				ODATA_REPO.Catalog_ДоговорыКонтрагентов,
	// 			)
	// 			.findBy(
	// 				{ Организация_Key: GuidETS, Контрагент_Key: contractorOdata.Ref_Key },
	// 				{ select: ['Ref_Key'] },
	// 			)
	// 			.getResults()
	// 	)[0].Ref_Key;
	//
	// 	const orderItems: { item: Item; refKey: string }[] = [];
	//
	// 	const goodKeys = await Promise.all(
	// 		order.items.map(async (item: Item) => {
	// 			const p = item.offer.product;
	//
	// 			let refKey = '';
	//
	// 			const req = await this.orderOdata
	// 				.getRepository<Catalog_Номенклатура>(ODATA_REPO.Catalog_Номенклатура)
	// 				.findBy(
	// 					{ Артикул: p.oem, Производитель: { Description: p.brand.code } as any },
	// 					{ select: ['Ref_Key'] },
	// 				)
	// 				.getResults();
	//
	// 			if (req[0]) {
	// 				refKey = req[0].Ref_Key;
	// 			}
	//
	// 			orderItems.push({ item, refKey });
	//
	// 			return refKey;
	// 		}),
	// 	);
	//
	// 	//this.logger.debug(orderItems)
	//
	// 	// customer.findDefaultContractor
	// 	// customer.findResponsible
	// 	// Найти договор в 1с
	// 	// Найти все номенклатуры
	// 	// Создать номенклатуру
	//
	// 	const orderOdata: Partial<Document_ЗаказКлиента> = {
	// 		Date: '2024-10-09T17:10:00',
	// 		Валюта_Key: this.orderOdata.guidConst.rub,
	// 		Контрагент_Key: contractorOdata.Ref_Key,
	// 		Партнер_Key: contractorOdata.Партнер_Key,
	// 		Договор_Key: contractKey,
	// 		DeletionMark: false,
	// 		ЕТС_НомерЗаказаКлиентаНаСайте: order.id.toString(),
	// 		ЕТС_ДатаЗаказаНаСайте: '2024-10-09T17:40:00',
	// 		//Автор: "74e2f18f-ccb9-11ee-9457-00155d0a0c11",
	// 		Назначение_Key: '7e464fe3-1039-11ef-945a-00155d0a0c11',
	// 		НалогообложениеНДС: 'ПродажаОблагаетсяНДС',
	// 		Склад_Key: '0b7f4e55-13d6-4432-9352-5c8d7d84e50e',
	// 		Товары: orderItems
	// 			.filter(item => item.refKey !== '')
	// 			.map((item, index) => ({
	// 				LineNumber: index + 1,
	// 				ВидЦены_Key: '80f75d74-5a6f-11e8-80f3-00155d0a0c03',
	// 				ЕТС_АвиаПеревозка: false,
	// 				ЕТС_ЗакупочнаяЦена: 0,
	// 				//ЕТС_Поставщик: "0b7f4e55-13d6-4432-9352-5c8d7d84e50e",
	// 				Количество: item.item.qty,
	// 				КоличествоУпаковок: item.item.qty,
	// 				Сумма: item.item.qty * item.item.price,
	// 				Цена: item.item.price,
	// 				Номенклатура_Key: item.refKey,
	// 			})) as any[],
	// 	};
	// 	this.logger.debug(orderOdata);
	// 	const send = await this.orderOdata
	// 		.getRepository<Document_ЗаказКлиента>(ODATA_REPO.Document_ЗаказКлиента)
	// 		.create(orderOdata);
	//
	// 	this.logger.debug(send);
	// }
}
