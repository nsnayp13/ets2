import { Injectable, Logger, Scope } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import {
	ContractorRepository,
	OdataBuilderServiceKA,
	OdataBuilderServiceKATestPerehod,
	ODATA_REPO_KA,
	DepartmentEntity,
	LoyaltyProductOrderEntity,
	OfferEntity,
	DiscountBrandEntity,
	ContractorEntity,
	Product1cEntity,
	PriceListEntity,
	DepartmentMapEntity,
	OrderEntity,
	ProductEntity,
	RefundRequestEntity,
	RefundRequestProductsEntity,
	UserService,
	LoyaltyService,
	ChatGptService,
} from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { BULL_JOBS_TELEGRAM, BULL_QUEUES } from '@ets/config';
import { Queue, Job } from 'bullmq';
import { OdataKA } from '@ets/service';

@Injectable({ scope: Scope.TRANSIENT })
export class Order1cService {
	private logger = new Logger(Order1cService.name);
	private ka: OdataBuilderServiceKA | OdataBuilderServiceKATestPerehod;
	private em: EntityManager;

	constructor(
		private contractorRepository: ContractorRepository,
		em: EntityManager,
		private userService: UserService,
		private loyaltyService: LoyaltyService,
		private chatGptService: ChatGptService,
		@InjectQueue(BULL_QUEUES.TELEGRAM) private telegramQueue: Queue<Job<any>>,
	) {
		this.em = em;
	}

	setKa(ka: OdataBuilderServiceKA | OdataBuilderServiceKATestPerehod) {
		this.ka = ka;
	}

	setEm(em: EntityManager) {
		this.em = em;
	}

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

	async createOrder1C(
		orderId: number,
		saveOrderToBd: boolean,
		log: (str: string) => void,
	): Promise<string> {
		const order = await this.em.getRepository(OrderEntity).findOne(
			{ id: orderId },
			{
				populate: [
					'account.branch.warehouse',
					'account.contractorDefault',
					'account.clientAccount.client.department.warehouse',
					'account.clientAccount.client.company',
					'account.clientAccount.client.responsible.section.userHead',
					'items.offer.product.product1c',
					'items.offer.product.brand.brand1c',
					'items.offer.priceList.documentOnec',
					'items.offer.priceList.department',
					'items.offer.priceList.type',
				],
			},
		);
		log(
			`OrderId: ${order.id} AccountId: ${order.account?.id} PartnerId: ${order.account?.department?.id} WarehouseId: ${order.account?.department?.warehouse?.id}`,
		);
		log(
			`Подразделение ${order.account?.department?.title} Склад: ${order.account?.department?.warehouse?.name}`,
		);
		const account = order.account;
		const user = await this.userService.findUserResponsibleByAccount(account);
		await this.em.populate(user, ['employeOnec']);

		let contractor = account.contractorDefault;
		if (!contractor) {
			log(`Дефолтный контрагент не найден`);
			contractor = (await this.contractorRepository.findByAccount(account))[0];
		}
		if (!contractor) {
			log(`Контрагент в подрпазделении не найден`);
			contractor = (await this.contractorRepository.findByCompany(account.company))[0];
		}

		if (!contractor) {
			log(
				`Контрагент для аккаунта ${account.id} не найден даже по компании, будем передавать дефолтного`,
			);
		} else {
			await this.em.populate(contractor, ['type']);
		}

		if (contractor && !contractor?.uid1c) {
			log(`У контрагента ${contractor.id} ${contractor.title} нет гуида в нашей бд`);
			throw new Error(
				`У контрагента ${contractor.id} ${contractor.title} нет гуида в нашей бд`,
			);
		}

		const GuidETS = this.ka.guidConst.organizationEts;
		const GuidContractorUnknown = 'aa8ba248-9ed0-11f0-b547-00155d6e9706';

		// TODO: Только для случаев когда у нас в бд и Альфе контрагент есть и не понятно есть ли он в КА
		let contractorData: Partial<OdataKA.Catalog_Контрагенты> = {
			Партнер_Key: '',
			Ref_Key: GuidContractorUnknown,
		};
		if (contractor) {
			contractorData = await this.findContractorOdata(contractor);
			if (!contractorData || !contractorData?.Ref_Key) {
				log(`Не нашли контрагента в КА по гуиду: ${contractor?.uid1c}`);
				throw new Error(
					`Контрагент ${contractor.id} ${contractor.title} (uid1c: ${contractor.uid1c}) не найден в 1С. Создание партнёра и контрагента отключено.`,
				);
			}
			// Закомментировано автосоздание партнёра и контрагента в 1С:
			// await this.createContractorWithPartner(contractor, log);
			// contractorData = await this.findContractorOdata(contractor);
		}

		const loyaltyOrder = await this.loyaltyService.findLoyaltyOrder(order.id);
		const department = await this.em
			.getRepository(DepartmentEntity)
			.findOne(account.department.id, { populate: ['warehouse', 'localPrice'] });

		const items: Partial<OdataKA.Document_ЗаказКлиента_Товары_RowType>[] = [];

		loyaltyOrder.map((item: LoyaltyProductOrderEntity, index) => {
			if (!department.localPrice.onecId) {
				log(
					`Код прайслиста для сувенирки не определен, прайс ${department.localPrice.id} `,
				);
				throw new Error(`Код прайслиста для сувенирки не определен`);
			}

			items.push({
				LineNumber: (index + 1).toString(),
				ВидЦены_Key: department.localPrice.onecId,
				ЕТС_АвиаПеревозка: false,
				Количество: item.qty.toString(),
				КоличествоУпаковок: item.qty.toString(),
				Сумма: (item.qty * 1).toString(),
				Цена: '1',
				Номенклатура_Key: item.loyaltyProductParam.product.product1c?.idref1c,
				СтавкаНДС_Key: 'e8f3eb81-d20f-11f0-b548-00155d6e9706',
				ВариантОбеспечения: 'НеТребуется',
				Склад_Key: department.warehouse?.uuid,
				СуммаСНДС: '1',
				ЕТС_IDСайта: `site-${item.id}`,
				ДатаОтгрузки: new Date().toISOString(),
			});
		});

		// Сортируем items по дате создания (dc) в порядке возрастания
		const sortedItems = order.items.getItems().sort((a, b) => {
			const dateA = a.dateCreate?.getTime() || 0;
			const dateB = b.dateCreate?.getTime() || 0;
			return dateA - dateB;
		});

		for await (const item of sortedItems) {
			let productKey = item.offer.product?.product1c?.idref1c;
			if (!productKey || productKey === '') {
				log(`Продукт не найден id: ${item.offer.product.id}`);
				productKey = await this.createProduct1c(item.offer, saveOrderToBd, log);
			}
			if (!department.localPrice.onecId) {
				log(
					`Гуид прайса не определен, priceList.id ${item.offer.priceList.id}, item.offer.id ${item.offer.id} `,
				);
				throw new Error(`Гуид прайса не определен`);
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

			let ВидЦены_Key = item.offer.priceList.onecId;
			if (item.offer.priceList.type.id === 5) {
				ВидЦены_Key = (await this.em.getRepository(PriceListEntity).findOne(420)).onecId;
			}

			const srokBetweenPartner = await this.em
				.getRepository(DepartmentMapEntity)
				.findOne({ from: item.offer.priceList.department, to: account.department.id });

			const srok = item.offer.priceList.deliveryDays + (srokBetweenPartner?.srok || 0);
			const date = new Date();
			date.setDate(date.getDate() + srok);

			items.push({
				LineNumber: (items.length + 1).toString(),
				ВидЦены_Key: ВидЦены_Key,
				ЕТС_АвиаПеревозка: item.avia,
				Количество: item.qty.toString(),
				КоличествоУпаковок: item.qty.toString(),
				Сумма: (item.qty * price).toString(),
				Цена: price.toString(),
				Номенклатура_Key: productKey,
				ЕТС_ПрайсВПути: priceTransferId.toString(),
				ЕТС_Guid_Перемещения: item.offer.priceList?.documentOnec?.onecId ?? '',
				ЕТС_ЗакупочнаяЦена: price.toString(),
				СтавкаНДС_Key: 'e8f3eb81-d20f-11f0-b548-00155d6e9706',
				ВариантОбеспечения: 'НеТребуется',
				Склад_Key: department.warehouse?.uuid,
				СуммаСНДС: (item.qty * price).toString(),
				ЕТС_IDСайта: `site-${item.id}`,
				ДатаОтгрузки: date.toISOString(),
				СрокПоставки: srok,
				ЕТС_СрокПоставки: srok,
			});

			log(
				`Товар OfferId ${item.offer.id} : Pricelist ${item.offer.priceList.id} ${item.offer.priceList.onecId}, Product ${item.offer.product.oem} ${productKey} srok ${srok}`,
			);
		}

		const orderOdata: Partial<OdataKA.Document_ЗаказКлиента> = {
			Number: order.id.toString(),
			Date: this.formatDateFor1C(order.dateCreate),
			Статус: 'КОбеспечению',
			Валюта_Key: this.ka.guidConst.rub,
			Контрагент_Key: contractorData.Ref_Key,
			Комментарий: order.comment,
			Партнер_Key: contractorData.Партнер_Key,
			Организация_Key: GuidETS,
			Подразделение_Key: department?.uid1c,
			Менеджер_Key: user.employeOnec?.uuid ?? this.ka.guidConst.adminUser,
			Автор: user.employeOnec?.uuid ?? this.ka.guidConst.adminUser,
			Автор_Type: 'StandardODATA.Catalog_Пользователи',
			DeletionMark: false,
			ЕТС_НомерЗаказаКлиентаНаСайте: order.id.toString(),
			ЕТС_ДатаЗаказаНаСайте: this.formatDateFor1C(order.dateCreate),
			Назначение_Key: '7e464fe3-1039-11ef-945a-00155d0a0c11',
			НалогообложениеНДС: 'ПродажаОблагаетсяНДС',
			Склад_Key: department.warehouse?.uuid,
			НеОтгружатьЧастями: false,
			ЕТС_Email: account.email,
			Товары: items,
			ЕТС_ЗагрузкаСайта: true
		};

		log(
			`Менеджер_Key: ${orderOdata.Менеджер_Key}, менеджер ${user.id} ${user.lastName} ${user.name} employeOnec?.uuid ${user.employeOnec?.uuid}`,
		);
		log(`Автор: ${orderOdata.Автор}`);
		log(
			`Контрагент_Key: ${orderOdata.Контрагент_Key}, контрагент ${contractor?.id} ${contractor?.title} uid1c ${contractor?.uid1c}`,
		);

		log(`Department ${department.id}`);
		log(`Подразделение_Key: ${department?.uid1c}, Склад_Key: ${orderOdata.Склад_Key}`);

		log(
			`Полный объект Document_ЗаказКлиента в 1С (JSON):\n${JSON.stringify(orderOdata, null, 2)}`,
		);

		const send = await this.ka
			.getRepository<OdataKA.Document_ЗаказКлиента>(ODATA_REPO_KA.Document_ЗаказКлиента)
			.create(orderOdata);
		log(`Отправили в КА`);
		await this.ka
			.getRepository<OdataKA.Document_ЗаказКлиента>(ODATA_REPO_KA.Document_ЗаказКлиента)
			.postDocument(send.Ref_Key);
		log(`Провели в КА`);
		this.logger.debug(send);

		if (saveOrderToBd) {
			order.uuid = send.Ref_Key;
			this.em.persistAndFlush(order);
		}

		return send.Ref_Key;
	}

	async createRefundRequest1C(
		refundRequestId: number,
		log: (str: string) => void,
	): Promise<string> {
		const refund = await this.em.getRepository(RefundRequestEntity).findOne(
			{ id: refundRequestId },
			{
				populate: [
					'customer.branch.warehouse',
					'customer.clientAccount.client.department.warehouse',
					'customer.clientAccount.client.company',
					'customer.clientAccount.client.responsible.section.userHead',
					'contractor',
					'reason',
					'status',
				],
			},
		);

		if (!refund) {
			throw new Error(`Возврат ${refundRequestId} не найден`);
		}

		if (refund.onecId) {
			log(`Возврат ${refund.id} уже создан в 1С КА переход: ${refund.onecId}`);
			return refund.onecId;
		}

		const account = refund.customer;
		if (!account) {
			throw new Error(`У возврата ${refund.id} не найден аккаунт клиента`);
		}

		const departmentId = account.department?.id;
		if (!departmentId) {
			throw new Error(`У аккаунта ${account.id} не найдено подразделение`);
		}

		const department = await this.em
			.getRepository(DepartmentEntity)
			.findOne(departmentId, { populate: ['warehouse'] });
		if (!department) {
			throw new Error(`Подразделение ${departmentId} не найдено`);
		}
		if (!department.uid1c) {
			throw new Error(`У подразделения ${department.id} не задан uid1c`);
		}
		if (!department.warehouse?.uuid) {
			throw new Error(`У подразделения ${department.id} не задан склад 1С`);
		}

		const contractor = refund.contractor;
		if (!contractor?.uid1c?.trim() && !contractor?.code1c?.trim()) {
			throw new Error(
				`У контрагента возврата ${contractor?.id ?? 'unknown'} нет uid1c и code1c для поиска в 1С`,
			);
		}

		const contractorData = await this.findContractorOdata(contractor);
		if (!contractorData?.Ref_Key || !contractorData?.Партнер_Key) {
			throw new Error(
				`Контрагент ${contractor.id} ${contractor.title} (uid1c: ${contractor.uid1c}, code1c: ${contractor.code1c}) не найден в 1С КА переход`,
			);
		}

		const user = await this.userService.findUserResponsibleByAccount(account);
		await this.em.populate(user, ['employeOnec']);

		const refundProducts = await this.em.find(
			RefundRequestProductsEntity,
			{ refundRequest: { id: refund.id } } as never,
			{ populate: ['product.product1c', 'product.brand.brand1c'] },
		);
		if (!refundProducts.length) {
			throw new Error(`У возврата ${refund.id} нет товарных строк`);
		}

		const items: OdataKA.Document_ЗаявкаНаВозвратТоваровОтКлиента_ВозвращаемыеТовары_RowType[] =
			[];

		for (const refundProduct of refundProducts) {
			const qty = Number(refundProduct.qty) || 0;
			if (qty <= 0) {
				continue;
			}

			let productKey = refundProduct.product?.product1c?.idref1c;
			if (!productKey) {
				log(
					`У товара ${refundProduct.product.id} нет product1c.idref1c, пробуем создать номенклатуру в КА`,
				);
				productKey = await this.createRefundProduct1c(refundProduct.product, true, log);
			}

			const price = Number(refundProduct.priceFromDocument) || 0;
			const sum = qty * price;

			items.push({
				Ref_Key: '',
				LineNumber: (items.length + 1).toString(),
				Номенклатура_Key: productKey,
				Количество: qty.toString(),
				КоличествоУпаковок: qty.toString(),
				Цена: price.toString(),
				Сумма: sum.toString(),
				СуммаСНДС: sum.toString(),
				СтавкаНДС_Key: 'e8f3eb81-d20f-11f0-b548-00155d6e9706',
				Порча: Number(refund.reason?.id) === 2,
				Отменено: false,
			} as OdataKA.Document_ЗаявкаНаВозвратТоваровОтКлиента_ВозвращаемыеТовары_RowType);
		}

		if (!items.length) {
			throw new Error(`У возврата ${refund.id} нет строк с количеством > 0`);
		}

		const refundOdata: Partial<OdataKA.Document_ЗаявкаНаВозвратТоваровОтКлиента> = {
			Number: refund.id.toString(),
			Date: this.formatDateFor1C(refund.dateCreate ?? new Date()),
			DeletionMark: false,
			Posted: false,
			Контрагент_Key: contractorData.Ref_Key,
			Партнер_Key: contractorData.Партнер_Key,
			Организация_Key: this.ka.guidConst.organizationEts,
			Подразделение_Key: department.uid1c,
			Склад_Key: department.warehouse.uuid,
			Валюта_Key: this.ka.guidConst.rub,
			Менеджер_Key: user.employeOnec?.uuid ?? this.ka.guidConst.adminUser,
			Автор: user.employeOnec?.uuid ?? this.ka.guidConst.adminUser,
			Автор_Type: 'StandardODATA.Catalog_Пользователи',
			Комментарий: this.buildRefundComment(refund),
			ДополнительнаяИнформация: `Возврат с сайта #${refund.id}`,
			ВозвратПорчи: Number(refund.reason?.id) === 2,
			ВозвращаемыеТовары: items,
		};

		log(
			`Полный объект Document_ЗаявкаНаВозвратТоваровОтКлиента (JSON):\n${JSON.stringify(
				refundOdata,
				null,
				2,
			)}`,
		);

		const send = await this.ka
			.getRepository<OdataKA.Document_ЗаявкаНаВозвратТоваровОтКлиента>(
				ODATA_REPO_KA.Document_ЗаявкаНаВозвратТоваровОтКлиента,
			)
			.create(refundOdata);

		refund.onecId = send.Ref_Key;
		await this.em.persistAndFlush(refund);
		log(`Создали документ возврата в КА переход: ${send.Ref_Key}`);

		return send.Ref_Key;
	}

	async createTransferOrder1C(orderId: number, log: (str: string) => void): Promise<string> {
		const order = await this.em.getRepository(OrderEntity).findOne(
			{ id: orderId },
			{
				populate: [
					'account.branch.warehouse',
					'account.contractorDefault',
					'account.clientAccount.client.company',
					'account.clientAccount.client.responsible.section.userHead',
					'items.offer.product.product1c',
					'items.offer.product.brand.brand1c',
					'items.offer.priceList.department',
					'items.offer.priceList.department.warehouse',
					'items.offer.priceList.type',
				],
			},
		);

		if (!order) {
			throw new Error(`Заказ ${orderId} не найден`);
		}

		const companyId = Number(
			order.account?.clientAccount?.client?.company?.id ?? order.account?.company?.id ?? 0,
		);
		if (companyId !== 39402) {
			log(`Компания ${companyId} не требует создания заказа на перемещение, пропускаем`);
			return 'SKIPPED';
		}

		const account = order.account;
		if (!account?.department) {
			throw new Error(`У аккаунта ${account.id} не задано подразделение`);
		}

		const department = await this.em
			.getRepository(DepartmentEntity)
			.findOne(account.department.id, { populate: ['warehouse'] });

		if (!department) {
			throw new Error(`Подразделение ${account.department.id} не найдено`);
		}

		if (!department.uid1c) {
			throw new Error(`У подразделения ${department.id} нет uid1c`);
		}

		if (!department.warehouse?.uuid) {
			throw new Error(`У склада подразделения ${department.id} нет GUID`);
		}

		const user = await this.userService.findUserResponsibleByAccount(account);
		await this.em.populate(user, ['employeOnec']);

		const sortedItems = order.items.getItems().sort((a, b) => {
			const dateA = a.dateCreate?.getTime() || 0;
			const dateB = b.dateCreate?.getTime() || 0;
			return dateA - dateB;
		});

		if (!sortedItems.length) {
			throw new Error(`Заказ ${order.id} не содержит товаров`);
		}

		const sourceWarehouseGuid =
			sortedItems.find(item => item.offer?.priceList?.department?.warehouse?.uuid)?.offer
				?.priceList?.department?.warehouse?.uuid ?? department.warehouse.uuid;

		type TransferItemPayload = Pick<
			OdataKA.Document_ЗаказНаПеремещение_Товары_RowType,
			| 'LineNumber'
			| 'Количество'
			| 'КоличествоУпаковок'
			| 'Номенклатура_Key'
			| 'ВариантОбеспечения'
			| 'НачалоОтгрузки'
		>;
		const items: TransferItemPayload[] = [];
		for await (const item of sortedItems) {
			let productKey = item.offer.product?.product1c?.idref1c;
			if (!productKey || productKey === '') {
				log(`Продукт не найден id: ${item.offer.product.id}, создаем`);
				productKey = await this.createProduct1c(item.offer, false, log);
			}

			items.push({
				LineNumber: (items.length + 1).toString(),
				Количество: item.qty.toString(),
				КоличествоУпаковок: item.qty.toString(),
				Номенклатура_Key: productKey,
				ВариантОбеспечения: 'Отгрузить',
				НачалоОтгрузки: this.formatDateFor1C(new Date()),
			});
		}

		const transferOrder: Partial<OdataKA.Document_ЗаказНаПеремещение> = {
			Number: null,
			Date: this.formatDateFor1C(order.dateCreate),
			Организация_Key: this.ka.guidConst.organizationEts,
			Подразделение_Key: department.uid1c,
			СкладПолучатель_Key: department.warehouse.uuid,
			СкладОтправитель_Key: sourceWarehouseGuid,
			Ответственный_Key: user.employeOnec?.uuid ?? this.ka.guidConst.adminUser,
			Автор_Key: user.employeOnec?.uuid ?? this.ka.guidConst.adminUser,
			Комментарий: order.comment,
			DeletionMark: false,
			Товары: items as unknown as OdataKA.Document_ЗаказНаПеремещение_Товары_RowType[],
		};

		log(
			`Создаем заказ на перемещение для заказа ${order.id}. Подразделение ${department.id}, склад ${department.warehouse.uuid}`,
		);

		const repo = this.ka.getRepository<OdataKA.Document_ЗаказНаПеремещение>(
			ODATA_REPO_KA.Document_ЗаказНаПеремещение,
		);
		const created = await repo.create(transferOrder);
		log(`Заказ на перемещение создан Ref_Key: ${created.Ref_Key}`);

		await repo.postDocument(created.Ref_Key);
		log(`Заказ на перемещение проведен Ref_Key: ${created.Ref_Key}`);

		return created.Ref_Key;
	}

	private async findContractorOdata(
		contractor: ContractorEntity,
	): Promise<Partial<OdataKA.Catalog_Контрагенты>> {
		const repo = this.ka.getRepository<OdataKA.Catalog_Контрагенты>(
			ODATA_REPO_KA.Catalog_Контрагенты,
		);
		const uid = contractor.uid1c?.trim();
		if (uid) {
			const byRef = (
				await repo.findBy({ Ref_Key: uid }, { select: ['Ref_Key', 'Партнер_Key'] }).getResults()
			)[0];
			if (byRef?.Партнер_Key) {
				return byRef;
			}
		}
		/** В КА наш `code1c` — поле `КодАльфа` (не стандартный `Code`). */
		const code = contractor.code1c?.trim();
		if (code) {
			const byCodeAlfa = (
				await repo
					.findBy({ КодАльфа: code } as Record<string, string>, {
						select: ['Ref_Key', 'Партнер_Key'],
					})
					.getResults()
			)[0];
			if (byCodeAlfa) {
				return byCodeAlfa;
			}
		}
		return {};
	}

	private async findProduct1c(offer: OfferEntity, log: (str: string) => void) {
		log(`Ищем товар в КА по oem: ${offer.product.oem}`);
		return (
			(
				await this.ka
					.getRepository<OdataKA.Catalog_Номенклатура>(ODATA_REPO_KA.Catalog_Номенклатура)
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

	private async findProduct1cByProduct(
		product: ProductEntity,
		log: (str: string) => void,
	): Promise<string | false> {
		log(`Ищем товар возврата в КА по oem: ${product.oem}`);
		return (
			(
				await this.ka
					.getRepository<OdataKA.Catalog_Номенклатура>(ODATA_REPO_KA.Catalog_Номенклатура)
					.findBy(
						{
							Артикул: product.oem,
							Производитель_Key: product.brand?.brand1c?.idref1c,
						},
						{ select: ['Ref_Key'] },
					)
					.getResults()
			)[0]?.Ref_Key ?? false
		);
	}

	private async createContractorWithPartner(
		contractor: ContractorEntity,
		log: (str: string) => void,
	): Promise<string> {
		log(`Создаем партнера и контрагента: ${contractor.title}`);
		const partnerKey = await this.createPartner(contractor, log);
		const contractorKey = await this.createContractor(contractor, partnerKey, log);
		return contractorKey;
	}

	private async createPartner(contractor: ContractorEntity, log: (str: string) => void) {
		log(`Создаем партнера: ${contractor.title}`);
		const data: Partial<OdataKA.Catalog_Партнеры> = {
			Description: contractor.title,
			НаименованиеПолное: contractor.fullName,
		};
		const send = await this.ka
			.getRepository<OdataKA.Catalog_Партнеры>(ODATA_REPO_KA.Catalog_Партнеры)
			.create(data);
		log(`Код созданного партнера: ${send.Ref_Key}`);
		return send.Ref_Key;
	}

	private async createContractor(
		contractor: ContractorEntity,
		partnerGuid: string,
		log: (str: string) => void,
	) {
		log(`Создаем контрагента: ${contractor.title}`);

		const data: Partial<OdataKA.Catalog_Контрагенты> = {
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
		const send = await this.ka
			.getRepository<OdataKA.Catalog_Контрагенты>(ODATA_REPO_KA.Catalog_Контрагенты)
			.create(data);
		log(`Код созданного контрагента: ${send.Ref_Key}`);
		return send.Ref_Key;
	}

	/**
	 * Очищает наименование товара через ChatGPT
	 * @param originalName - оригинальное наименование товара
	 * @returns очищенное наименование (максимум 5 слов, на русском языке, без технических параметров)
	 */
	private async cleanProductName(
		originalName: string,
		log: (str: string) => void,
	): Promise<string> {
		try {
			log(`Очищаем наименование товара через ChatGPT: "${originalName}"`);

			const messages = [
				{
					role: 'system' as const,
					content: `Ты помощник для очистки наименований товаров. Твоя задача:
1. Перевести наименование на русский язык (если нужно)
2. Убрать все технические параметры, размеры, коды, номера
3. Оставить только основное название товара
4. Максимум 5 слов
5. Вернуть только очищенное наименование без дополнительных комментариев

Примеры:
"BOSCH 0 001 106 123 Spark Plug" → "Свеча зажигания Bosch"
"MANN-FILTER HU 7008 z Oil Filter" → "Масляный фильтр Mann"
"CONTITECH 6PK 1195 Serpentine Belt" → "Ремень генератора Contitech"`,
				},
				{
					role: 'user' as const,
					content: `Очисти это наименование товара и верни только его без ковычек и комментариев: "${originalName}"`,
				},
			];

			const cleanedName = await this.chatGptService.sendMessage(messages, {
				temperature: 0.1,
				max_tokens: 50,
			});

			const result = cleanedName.trim();
			log(`Очищенное наименование: "${result}"`);
			this.telegramQueue.add(BULL_JOBS_TELEGRAM.ORDER_1C_CREATE_FAIL, {
				userId: 5,
				content: `Чистим название товара в КА origin:${originalName} , clean: ${result}`,
			});
			return result;
		} catch (error) {
			log(
				`Ошибка при очистке наименования через ChatGPT: ${error.message}. Используем оригинальное наименование.`,
			);

			return originalName;
		}
	}

	private async createProduct1c(
		offer: OfferEntity,
		saveToBd: boolean,
		log: (str: string) => void,
	) {
		if (offer.product.brand?.brand1c.idref1c) {
			const foundKey = await this.findProduct1c(offer, log);

			this.logger.debug('FOUNDKEY PRODUCT', foundKey);

			if (foundKey) {
				return foundKey;
			}
			log(`Создаем товар oem: ${offer.product.oem}`);

			// Очищаем наименование товара через ChatGPT
			const originalName = offer.product.name ?? offer.name;
			if (!originalName || originalName.trim() === '') {
				throw new Error(
					`Нельзя создать товар без наименования. Product ID: ${offer.product.id}, OEM: ${offer.product.oem}`,
				);
			}
			const cleanedName = await this.cleanProductName(originalName, log);

			const productData: Partial<OdataKA.Catalog_Номенклатура> = {
				Parent_Key: '8db1d30f-cdb5-11ee-9458-00155d0a0c11',
				Description: `${offer.product.brand.code} ${offer.product.oem} ${cleanedName}`,
				Артикул: offer.product.oem,
				ВидНоменклатуры_Key: '4804b56b-848a-11e1-8169-002522796989',
				Производитель_Key: offer.product.brand?.brand1c.idref1c,
				СтавкаНДС_Key: 'e8f3eb81-d20f-11f0-b548-00155d6e9706',
				СтранаПроисхождения_Key: 'f8af8bca-cd75-11ee-9458-00155d0a0c11',
				ЕдиницаИзмерения_Key: '0827ffe4-ccba-11ee-9457-00155d0a0c11',
				НаборУпаковок_Key: '1732e0d4-c530-11ef-b545-00155d6e9706',
				НаименованиеПолное: cleanedName,
				Качество: '',
				ИспользоватьУпаковки: true,
				ИспользованиеХарактеристик: 'НеИспользовать',
				ВестиУчетПоГТД: true,
				ОсобенностьУчета: '',
			};
			const send = await this.ka
				.getRepository<OdataKA.Catalog_Номенклатура>(ODATA_REPO_KA.Catalog_Номенклатура)
				.create(productData);

			if (send.Ref_Key && saveToBd) {
				const product = offer.product;
				const product1c = new Product1cEntity();
				product1c.product = product;
				product1c.idref1c = send.Ref_Key;
				product1c.code1c = '';
				product1c.name1c = cleanedName;
				await this.em.persistAndFlush(product1c);
			}

			return send.Ref_Key;
		} else {
			throw new Error(`Brand ${offer.product.brand.code} has no idrref`);
		}
	}

	private async createRefundProduct1c(
		product: ProductEntity,
		saveToBd: boolean,
		log: (str: string) => void,
	): Promise<string> {
		if (!product.brand?.brand1c?.idref1c) {
			throw new Error(`Brand ${product.brand.code} has no idrref`);
		}

		const foundKey = await this.findProduct1cByProduct(product, log);
		if (foundKey) {
			return foundKey;
		}

		const originalName = product.name?.trim() || product.oem;
		const cleanedName = await this.cleanProductName(originalName, log);

		const productData: Partial<OdataKA.Catalog_Номенклатура> = {
			Parent_Key: '8db1d30f-cdb5-11ee-9458-00155d0a0c11',
			Description: `${product.brand.code} ${product.oem} ${cleanedName}`,
			Артикул: product.oem,
			ВидНоменклатуры_Key: '4804b56b-848a-11e1-8169-002522796989',
			Производитель_Key: product.brand.brand1c.idref1c,
			СтавкаНДС_Key: 'e8f3eb81-d20f-11f0-b548-00155d6e9706',
			СтранаПроисхождения_Key: 'f8af8bca-cd75-11ee-9458-00155d0a0c11',
			ЕдиницаИзмерения_Key: '0827ffe4-ccba-11ee-9457-00155d0a0c11',
			НаборУпаковок_Key: '1732e0d4-c530-11ef-b545-00155d6e9706',
			НаименованиеПолное: cleanedName,
			Качество: '',
			ИспользоватьУпаковки: true,
			ИспользованиеХарактеристик: 'НеИспользовать',
			ВестиУчетПоГТД: true,
			ОсобенностьУчета: '',
		};

		const send = await this.ka
			.getRepository<OdataKA.Catalog_Номенклатура>(ODATA_REPO_KA.Catalog_Номенклатура)
			.create(productData);

		if (send.Ref_Key && saveToBd) {
			const product1c = new Product1cEntity();
			product1c.product = product;
			product1c.idref1c = send.Ref_Key;
			product1c.code1c = '';
			product1c.name1c = cleanedName;
			await this.em.persistAndFlush(product1c);
		}

		return send.Ref_Key;
	}

	private buildRefundComment(refund: RefundRequestEntity): string {
		const parts = [
			`Возврат с сайта #${refund.id}`,
			refund.documentNumber ? `Документ: ${refund.documentNumber}` : null,
			refund.contactFullName ? `Контакт: ${refund.contactFullName}` : null,
			refund.reason?.name ? `Причина: ${refund.reason.name}` : null,
		].filter(Boolean);

		return parts.join('. ');
	}
}
