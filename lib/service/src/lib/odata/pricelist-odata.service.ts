import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import { PriceListEntity } from '../pricelist/price-list.entity';
import { PartnerEntity } from '../department/partner.entity';

export interface Pricelist1CData {
	Ref_Key?: string; // Для ответов от 1С
	DeletionMark: boolean;
	Owner_Key: string;
	Description: string;
	Производитель_Key: string;
	Валюта_Key: string;
	ФайлИсточникДанных: boolean;
	СтрокаПодключения: string;
	Разделитель: string;
	ИмяТаблицы: string;
	СтрокаНачалоУдалить: string;
	СтрокаКонецУдалить: string;
	КодоваяСтраница: string;
	ИмяПоляЗаменяемого: string;
	ИмяПоляЗаменителя: string;
	НоменклатурнаяГруппа_Key: string;
	ТипЦен_Key: string;
	ОтветственноеПодразделение_Key: string;
	СрокАктуальностиПредложений: string;
	СрокПоставкиМинимальный: string;
	СрокПоставкиМаксимальный: string;
	КоэффициентПересчетаВеса: number;
	ВидПрайсЛиста: string;
	БазовыйПрайсЛист_Key: string;
	ХранитьДанныеЛокально: boolean;
	НеФорматироватьКлючевыеПоля: boolean;
	ЦенаВключаетНДС: boolean;
	СтавкаНДС_Key: string;
	_ЛВГ_НазваниеССайта: string;
	_ЛВГ_РегионПрайса: string;
}

interface OdataResponse<T> {
	'odata.metadata': string;
	value: T[];
}

@Injectable()
export class PricelistOdataService {
	private readonly logger = new Logger(PricelistOdataService.name);
	private readonly login = 'admin';
	private readonly password = '123';
	private readonly host = 'http://10.0.20.157/alfaavto_prodservis/odata/standard.odata/';
	private readonly entityName = 'Catalog_ПрайсЛистыКонтрагентов';

	constructor(private readonly http: HttpService) {}

	/**
	 * Создает прайс-лист в 1С
	 */
	async createPricelist(priceList: PriceListEntity, partner: PartnerEntity): Promise<any> {
		const odataData = this.createOdataData(priceList, partner);
		return this.createPricelistData(odataData);
	}

	/**
	 * Создает прайс-лист в 1С (принимает данные)
	 */
	private async createPricelistData(odataData: Pricelist1CData): Promise<any> {
		const authHeader =
			'Basic ' + Buffer.from(`${this.login}:${this.password}`).toString('base64');

		try {
			this.logger.log('Отправка запроса на создание прайс-листа в 1С');
			this.logger.log('URL:', `${this.host}${this.entityName}`);
			this.logger.log('Отправляемые данные:', JSON.stringify(odataData, null, 2));

			const response = await lastValueFrom(
				this.http.post<OdataResponse<any>>(`${this.host}${this.entityName}`, odataData, {
					headers: {
						Authorization: authHeader,
						'Content-Type': 'application/json',
					},
				}),
			);

			this.logger.log('Прайс-лист успешно создан в 1С:', response.data);
			return response.data;
		} catch (error) {
			this.logger.error('Ошибка при создании прайс-листа в 1С:', error);

			// Детальная информация об ошибке
			if (error.response) {
				this.logger.error('Статус ответа:', error.response.status);
				this.logger.error('Данные ответа:', JSON.stringify(error.response.data, null, 2));
				this.logger.error('Заголовки ответа:', error.response.headers);
			} else if (error.request) {
				this.logger.error('Запрос был отправлен, но ответ не получен:', error.request);
			} else {
				this.logger.error('Ошибка при настройке запроса:', error.message);
			}

			// Логируем отправляемые данные для отладки
			this.logger.error('Отправляемые данные:', JSON.stringify(odataData, null, 2));

			throw new Error(`Не удалось создать прайс-лист в 1С: ${error.message}`);
		}
	}

	/**
	 * Получает прайс-лист из 1С по коду
	 */
	async getPricelistByCode(code: string): Promise<Pricelist1CData | null> {
		const authHeader =
			'Basic ' + Buffer.from(`${this.login}:${this.password}`).toString('base64');
		const url = `${this.host}${this.entityName}?$format=json&$filter=Code eq '${code}'`;

		try {
			this.logger.log(`Поиск прайс-листа по коду: ${code}`);

			const response = await lastValueFrom(
				this.http.get<OdataResponse<Pricelist1CData>>(url, {
					headers: {
						Authorization: authHeader,
					},
				}),
			);

			const pricelists = response.data.value;
			if (pricelists.length > 0) {
				this.logger.log(`Найден прайс-лист с кодом ${code}`);
				return pricelists[0];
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

	/**
	 * Обновляет прайс-лист в 1С
	 */
	async updatePricelist(refKey: string, data: Partial<Pricelist1CData>): Promise<any> {
		const authHeader =
			'Basic ' + Buffer.from(`${this.login}:${this.password}`).toString('base64');
		const url = `${this.host}${this.entityName}(guid'${refKey}')?$format=json`;

		try {
			this.logger.log(`Обновление прайс-листа в 1С: ${refKey}`);

			const response = await lastValueFrom(
				this.http.patch<any>(url, data, {
					headers: {
						Authorization: authHeader,
						'Content-Type': 'application/json',
					},
				}),
			);

			this.logger.log('Прайс-лист успешно обновлен в 1С');
			return response.data;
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
		const authHeader =
			'Basic ' + Buffer.from(`${this.login}:${this.password}`).toString('base64');
		const url = `${this.host}${this.entityName}?$format=json&$filter=DeletionMark eq false`;

		try {
			this.logger.log('Получение всех прайс-листов из 1С');

			const response = await lastValueFrom(
				this.http.get<OdataResponse<Pricelist1CData>>(url, {
					headers: {
						Authorization: authHeader,
					},
				}),
			);

			this.logger.log(`Получено ${response.data.value.length} прайс-листов из 1С`);
			return response.data.value;
		} catch (error) {
			this.logger.error('Ошибка при получении прайс-листов из 1С:', error);
			throw new Error(`Не удалось получить прайс-листы из 1С: ${error.message}`);
		}
	}

	/**
	 * Формирует данные для отправки в 1С
	 */
	private createOdataData(priceList: PriceListEntity, partner: PartnerEntity): Pricelist1CData {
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
			КоэффициентПересчетаВеса: 0,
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
}
