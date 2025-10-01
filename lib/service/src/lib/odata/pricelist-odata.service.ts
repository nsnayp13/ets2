import { Injectable, Logger } from '@nestjs/common';
import { PriceListEntity } from '../pricelist/price-list.entity';
import { PartnerEntity } from '../department/partner.entity';
import {
	OdataBuilderServiceALFA,
	ODATA_REPO_ALFA,
	OdataBuilderServiceKA,
	ODATA_REPO_KA,
} from './odata-builder.service';
import { Catalog_ПрайсЛистыКонтрагентов } from './odata_alfa/StandardOdataModel';
import { Catalog_ВидыЦен } from './odata_ka/StandardOdataModel';

export type Pricelist1CData = Catalog_ПрайсЛистыКонтрагентов;

@Injectable()
export class PricelistOdataService {
	private readonly logger = new Logger(PricelistOdataService.name);

	constructor(
		private readonly alfa: OdataBuilderServiceALFA,
		private readonly ka: OdataBuilderServiceKA,
	) {}

	/**
	 * Создает прайс-лист в 1С
	 */
	async createPricelist(priceList: PriceListEntity, partner: PartnerEntity): Promise<any> {
		const odataData = this.createOdataData(priceList, partner);
		return this.alfa
			.getRepository(ODATA_REPO_ALFA.Catalog_ПрайсЛистыКонтрагентов)
			.create(odataData);
	}

	/**
	 * Получает прайс-лист из 1С по коду
	 */
	async getPricelistByCode(code: string): Promise<Pricelist1CData | null> {
		try {
			this.logger.log(`Поиск прайс-листа по коду: ${code}`);

			const pricelists = await this.alfa
				.getRepository(ODATA_REPO_ALFA.Catalog_ПрайсЛистыКонтрагентов)
				.findBy({ Code: code })
				.getResults();

			if (pricelists.length > 0) {
				this.logger.log(`Найден прайс-лист с кодом ${code}`);
				return pricelists[0] as Pricelist1CData;
			}

			this.logger.log(`Прайс-лист с кодом ${code} не найден`);
			return null;
		} catch (error) {
			this.logger.error('Ошибка при поиске прайс-листа в 1С:', error);
			throw new Error(`Не удалось найти прайс-лист в 1С: ${error.message}`);
		}
	}

	/**
	 * Обновляет прайс-лист в 1С по коду (сначала находит по коду, затем обновляет по Ref_Key)
	 */
	async updatePricelistByCode(
		code: string,
		priceList: PriceListEntity,
		partner: PartnerEntity,
	): Promise<any> {
		// Сначала находим прайс-лист по коду
		const existingPricelist = await this.getPricelistByCode(code);
		if (!existingPricelist) {
			throw new Error(`Прайс-лист с кодом ${code} не найден в 1С`);
		}

		// Обновляем по Ref_Key
		const odataData = this.createOdataData(priceList, partner);
		return this.updatePricelist(existingPricelist.Ref_Key, odataData);
	}

	/** Обновляем данные по прайсам в обоих 1С, только название, подразделение */
	async patchPriceList1c(pricelist: PriceListEntity) {
		if (pricelist.onecId) {
			await this.alfa
				.getRepository<Catalog_ПрайсЛистыКонтрагентов>(
					ODATA_REPO_ALFA.Catalog_ПрайсЛистыКонтрагентов,
				)
				.patch(pricelist.onecId, {
					Description: pricelist.id.toString(),
					_ЛВГ_НазваниеССайта: pricelist.name,
				});
			await this.ka
				.getRepository<Catalog_ВидыЦен>(ODATA_REPO_KA.Catalog_ВидыЦен)
				.patch(pricelist.onecId, {
					Description: pricelist.id.toString(),
					Идентификатор: pricelist.id.toString(),
					ЕТС_НазваниеССайта: pricelist.name,
				});
		}
	}

	/**
	 * Частично обновляет прайс-лист в 1С только полями подразделение и description
	 */
	async updatePricelistPartialByCode(
		code: string,
		priceList: PriceListEntity,
		partner: PartnerEntity,
	): Promise<any> {
		// Сначала находим прайс-лист по коду
		const existingPricelist = await this.getPricelistByCode(code);
		if (!existingPricelist) {
			throw new Error(`Прайс-лист с кодом ${code} не найден в 1С`);
		}

		// Обновляем только нужные поля
		const partialOdataData = this.createPartialOdataData(priceList, partner);
		return this.updatePricelist(existingPricelist.Ref_Key, partialOdataData);
	}

	/**
	 * Обновляет прайс-лист в 1С
	 */
	async updatePricelist(refKey: string, data: Partial<Pricelist1CData>): Promise<any> {
		try {
			this.logger.log(`Обновление прайс-листа в 1С: ${refKey}`);

			const result = await this.alfa
				.getRepository(ODATA_REPO_ALFA.Catalog_ПрайсЛистыКонтрагентов)
				.patch(refKey, data);

			this.logger.log('Прайс-лист успешно обновлен в 1С');
			return result;
		} catch (error) {
			this.logger.error('Ошибка при обновлении прайс-листа в 1С:', error);
			throw new Error(`Не удалось обновить прайс-лист в 1С: ${error.message}`);
		}
	}

	/**
	 * Удаляет прайс-лист в 1С (устанавливает DeletionMark = true)
	 */
	async deletePricelist(refKey: string): Promise<any> {
		return this.updatePricelist(refKey, { DeletionMark: true });
	}

	/**
	 * Получает все прайс-листы из 1С
	 */
	async getAllPricelists(): Promise<Pricelist1CData[]> {
		try {
			this.logger.log('Получение всех прайс-листов из 1С');

			const pricelists = await this.alfa
				.getRepository(ODATA_REPO_ALFA.Catalog_ПрайсЛистыКонтрагентов)
				.findBy({ DeletionMark: false })
				.getResults();

			this.logger.log(`Получено ${pricelists.length} прайс-листов из 1С`);
			return pricelists as Pricelist1CData[];
		} catch (error) {
			this.logger.error('Ошибка при получении прайс-листов из 1С:', error);
			throw new Error(`Не удалось получить прайс-листы из 1С: ${error.message}`);
		}
	}

	/**
	 * Формирует данные для отправки в 1С
	 */
	private createOdataData(
		priceList: PriceListEntity,
		partner: PartnerEntity,
	): Partial<Pricelist1CData> {
		// Логируем входные данные для отладки
		this.logger.log('Создание данных для 1С:');
		this.logger.log('priceList:', {
			id: priceList.id,
			name: priceList.name,
			coef: priceList.coef,
			deliveryDays: priceList.deliveryDays,
		});
		this.logger.log('partner:', {
			id: partner.id,
			title: partner.title,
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
			_ЛВГ_РегионПрайса: partner.title || 'Москва', // partner.title
		};
	}

	/**
	 * Формирует частичные данные для обновления в 1С (только подразделение и description)
	 */
	private createPartialOdataData(
		priceList: PriceListEntity,
		partner: PartnerEntity,
	): Partial<Pricelist1CData> {
		this.logger.log('Создание частичных данных для обновления в 1С:');
		this.logger.log('Обновляем только Description и _ЛВГ_РегионПрайса');

		return {
			Description: priceList.id.toString(), // ID прайса из нашей БД
			_ЛВГ_РегионПрайса: partner.title || 'Москва', // partner.title (подразделение)
		};
	}
}
