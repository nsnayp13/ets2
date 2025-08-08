import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';

export interface Pricelist1CData {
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
	 * Создает прайс-лист в 1С через OData
	 */
	async createPricelist(data: Pricelist1CData): Promise<any> {
		const authHeader =
			'Basic ' + Buffer.from(`${this.login}:${this.password}`).toString('base64');
		const url = `${this.host}${this.entityName}?$format=json`;

		try {
			this.logger.log(`Отправка запроса на создание прайс-листа в 1С: ${url}`);
			this.logger.debug('Данные для отправки:', data);

			const response = await lastValueFrom(
				this.http.post<any>(url, data, {
					headers: {
						Authorization: authHeader,
						'Content-Type': 'application/json',
					},
				}),
			);

			this.logger.log('Прайс-лист успешно создан в 1С');
			this.logger.debug('Ответ от 1С:', response.data);

			// Проверяем, что 1С вернула успешный ответ
			if (response.status >= 200 && response.status < 300) {
				return response.data;
			} else {
				throw new Error(
					`1С вернула статус ${response.status}: ${JSON.stringify(response.data)}`,
				);
			}
		} catch (error) {
			this.logger.error('Ошибка при создании прайс-листа в 1С:', error);

			let errorMessage = 'Неизвестная ошибка';
			if (error.response) {
				this.logger.error('Ответ сервера:', error.response.data);
				this.logger.error('Статус:', error.response.status);
				errorMessage = `HTTP ${error.response.status}: ${JSON.stringify(error.response.data)}`;
			} else if (error.request) {
				this.logger.error('Нет ответа от сервера');
				errorMessage = 'Сервер 1С недоступен';
			} else {
				errorMessage = error.message;
			}

			throw new Error(`Не удалось создать прайс-лист в 1С: ${errorMessage}`);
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
}
