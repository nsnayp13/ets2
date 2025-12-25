import { Injectable, Logger } from '@nestjs/common';
import { PriceListEntity } from '../pricelist/price-list.entity';
import { DepartmentEntity } from '../department/department.entity';
import {
	OdataBuilderServiceALFA,
	ODATA_REPO_ALFA,
	OdataBuilderServiceKA,
	ODATA_REPO_KA,
	OdataBuilderServiceKATestPerehod,
} from './odata-builder.service';
import { Catalog_ПрайсЛистыКонтрагентов } from './odata_alfa/StandardOdataModel';
import { Catalog_ВидыЦен } from './odata_ka/StandardOdataModel';
import { WarehouseEntity } from '../alfa-avto/warehouse.entity';

export type Pricelist1CData = Catalog_ПрайсЛистыКонтрагентов;

@Injectable()
export class PricelistOdataService {
	private readonly logger = new Logger(PricelistOdataService.name);

	constructor(
		private readonly alfa: OdataBuilderServiceALFA,
		private readonly ka: OdataBuilderServiceKA,
		private readonly kaTestPerehod: OdataBuilderServiceKATestPerehod,
	) {}

	/**
	 * Создает прайс-лист в Альфа
	 */
	async createPricelist(priceList: PriceListEntity, department: DepartmentEntity): Promise<any> {
		const odataData = this.createOdataData(priceList, department);
		return this.alfa
			.getRepository(ODATA_REPO_ALFA.Catalog_ПрайсЛистыКонтрагентов)
			.create(odataData);
	}

	/**
	 * Создает прайс-лист в КА с Ref_Key из Альфа
	 */
	async createPricelistInKA(
		priceList: PriceListEntity,
		department: DepartmentEntity,
		refKey: string,
	): Promise<any> {
		const kaData = this.createKAData(priceList, department, refKey);
		return this.ka.getRepository<Catalog_ВидыЦен>(ODATA_REPO_KA.Catalog_ВидыЦен).create(kaData);
	}

	/**
	 * Формирует данные для создания в КА
	 */
	private createKAData(
		priceList: PriceListEntity,
		department: DepartmentEntity,
		refKey: string,
	): Partial<Catalog_ВидыЦен> {
		this.logger.log('Создание данных для КА:');
		this.logger.log('priceList:', {
			id: priceList.id,
			name: priceList.name,
		});
		this.logger.log('refKey:', refKey);

		// Получаем warehouse для department если нужно
		const warehouseKey =
			department.warehouse?.idref1c || '00000000-0000-0000-0000-000000000000';

		return {
			DeletionMark: false,
			Description: priceList.id.toString(),
			Идентификатор: priceList.id.toString(),
			ЕТС_НазваниеССайта: priceList.name,
			ЕТС_Склад_Key: warehouseKey,
			ВалютаЦены_Key: '8a5394a1-8486-11e1-8169-002522796989', // RUB
			ИспользоватьПриОптовойПродаже: true,
			ЦенаВключаетНДС: false,
			// Используем Ref_Key из Альфа как идентификатор для связи
			// Примечание: OData не позволяет напрямую задать Ref_Key при создании,
			// поэтому после создания нужно будет обновить через patch с refKey из Альфа
		};
	}

	/** Обновляем данные по прайсам в обоих 1С, только название, подразделение */
	async patchPriceList1c(priceList: PriceListEntity, warehouse: WarehouseEntity) {
		if (priceList.onecId) {
			await this.alfa
				.getRepository<Catalog_ПрайсЛистыКонтрагентов>(
					ODATA_REPO_ALFA.Catalog_ПрайсЛистыКонтрагентов,
				)
				.patch(priceList.onecId, {
					Description: priceList.id.toString(),
					_ЛВГ_НазваниеССайта: priceList.name,
				});

			// Определяем статус: "Действует" если status === 'Wk', иначе "НеДействует"
			const status = priceList.status === 'Wk' ? 'Действует' : 'НеДействует';

			// Получаем guid контрагента, если он есть
			const conatractorGuid = priceList.contractor?.uid1c || null;

			const kaPatchData: Partial<Catalog_ВидыЦен> & { ЕТС_Контрагент_Key?: string } = {
				Description: priceList.id.toString(),
				Идентификатор: priceList.id.toString(),
				ЕТС_НазваниеССайта: priceList.name,
				ЕТС_Склад_Key: warehouse.idref1c,
				Статус: status,
				ЦенаВключаетНДС: true,
				ИспользоватьПриОптовойПродаже: true,
				ИспользоватьПриПродаже: true,
				СпособЗаданияЦены: 'Вручную',
				Назначение: 'ИндивидуальныйДляСклада',
			};

			// Добавляем контрагента только если он есть
			if (conatractorGuid) {
				kaPatchData.ЕТС_Контрагент_Key = conatractorGuid;
			}

			await this.kaTestPerehod
				.getRepository<Catalog_ВидыЦен>(ODATA_REPO_KA.Catalog_ВидыЦен)
				.patch(priceList.onecId, kaPatchData);
		}
	}

	/**
	 * Формирует данные для отправки в 1С
	 */
	private createOdataData(
		priceList: PriceListEntity,
		department: DepartmentEntity,
	): Partial<Pricelist1CData> {
		// Логируем входные данные для отладки
		this.logger.log('Создание данных для 1С:');
		this.logger.log('priceList:', {
			id: priceList.id,
			name: priceList.name,
			coef: priceList.coef,
			deliveryDays: priceList.deliveryDays,
		});
		this.logger.log('department:', {
			id: department.id,
			title: department.title,
		});
		return {
			Owner_Key: '577ba0a5-5a9d-11e8-80f3-00155d0a0c03',
			DeletionMark: false,
			Description: priceList.id.toString(), // ID прайса из нашей БД
			Производитель_Key: '00000000-0000-0000-0000-000000000000',
			Валюта_Key: '8a5394a1-8486-11e1-8169-002522796989', // RUB
			ФайлИсточникДанных: false,
			СтрокаПодключения: '',
			Разделитель: ';',
			ИмяТаблицы: '',
			СтрокаНачалоУдалить: '0',
			СтрокаКонецУдалить: '0',
			КодоваяСтраница: 'Создано на',
			ИмяПоляЗаменяемого: '',
			ИмяПоляЗаменителя: '',
			НоменклатурнаяГруппа_Key: '00000000-0000-0000-0000-000000000000',
			ТипЦен_Key: '00000000-0000-0000-0000-000000000000',
			ОтветственноеПодразделение_Key: '00000000-0000-0000-0000-000000000000',
			СрокАктуальностиПредложений: '0',
			СрокПоставкиМинимальный: priceList.deliveryDays?.toString() || '0',
			СрокПоставкиМаксимальный: priceList.deliveryDays?.toString() || '0',
			КоэффициентПересчетаВеса: '0',
			ВидПрайсЛиста: 'ПрайсЛистПоставщика',
			БазовыйПрайсЛист_Key: '00000000-0000-0000-0000-000000000000',
			ХранитьДанныеЛокально: false,
			НеФорматироватьКлючевыеПоля: false,
			ЦенаВключаетНДС: false,
			СтавкаНДС_Key: '3c7ddaab-029a-11e9-8127-00155d0a0c03',
			_ЛВГ_НазваниеССайта: priceList.name, // name
			_ЛВГ_РегионПрайса: department.title || 'Москва',
		};
	}

	/**
	 * Формирует частичные данные для обновления в 1С (только подразделение и description)
	 */
	private createPartialOdataData(
		priceList: PriceListEntity,
		department: DepartmentEntity,
	): Partial<Pricelist1CData> {
		this.logger.log('Создание частичных данных для обновления в 1С:');
		this.logger.log('Обновляем только Description и _ЛВГ_РегионПрайса');

		return {
			Description: priceList.id.toString(), // ID прайса из нашей БД
			_ЛВГ_РегионПрайса: department.title || 'Москва', // partner.title (подразделение)
		};
	}
}
