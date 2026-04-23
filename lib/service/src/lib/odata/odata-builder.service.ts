import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

import { isObject } from '@nestjs/common/utils/shared.utils';
import { CoreConfig } from '@ets/config';

type DotPrefix<T extends string> = T extends '' ? '' : `.${T}`;
type Prefix<T extends string> = `${T}`;

type DepthLevels = 0 | 1 | 2; // Ограничение уровней вложенности

type IncrementDepth<T extends DepthLevels> = T extends 0 ? 1 : T extends 1 ? 2 : never;

/** Опции выборки полей в `findBy` / `findAll` OData-репозитория. */
export type OdataRepositorySelectOptions<T> = {
	select: Array<NestedKeys<T>>;
	/**
	 * По умолчанию true: для сегментов `$select` вида `ТЧ/Поле` дополнительно добавляется `$expand=ТЧ`.
	 * Для ряда справочников 1С (например `Catalog_КонтактныеЛицаПартнеров`) корректен только `$select` с
	 * `РолиКонтактногоЛица/РольКонтактногоЛица_Key` без `$expand` — передайте `false`.
	 */
	addExpandForNestedSelect?: boolean;
};

type NestedKeys<T, Depth extends DepthLevels = 0> = Depth extends 2 // Проверка на максимальную глубину вложенности
	? ''
	: T extends object
		? T extends Array<infer U> // Проверка на массив
			? `${Prefix<NestedKeys<U, IncrementDepth<Depth>>>}` // Теперь возвращаем ключи как 'books.name'
			: {
					// Изменено: убрали лишнюю проверку, теперь мы просто используем ключи объекта
					[K in keyof T]: `${K & string}${DotPrefix<NestedKeys<T[K], IncrementDepth<Depth>>>}`;
				}[keyof T]
		: '';
export type iOdataEntity<T> = new (...args: any[]) => T;

export enum OdataSource {
	KA = 'ka',
	/** Второй endpoint KA (боевой каталог `ka_www`): база URL = ONEC_ODATA_URL_KA_WWW; значение enum — только идентификатор источника, не путь из 1С. */
	KA_WWW = 'ka_www',
	ALFA = 'alfa',
	KA_TEST_PEREHOD = 'ka_test_perehod',
}

// Репозитории для KA версии 1С
export enum ODATA_REPO_KA {
	Document_ЗаказКлиента = 'Document_ЗаказКлиента',
	Document_ЗаказНаПеремещение = 'Document_ЗаказНаПеремещение',
	Document_ЗаявкаНаВозвратТоваровОтКлиента = 'Document_ЗаявкаНаВозвратТоваровОтКлиента',
	Catalog_ДоговорыКонтрагентов = 'Catalog_ДоговорыКонтрагентов',
	Catalog_Номенклатура = 'Catalog_Номенклатура',
	Catalog_Контрагенты = 'Catalog_Контрагенты',
	Catalog_ВидыЦен = 'Catalog_ВидыЦен',
	Catalog_Партнеры = 'Catalog_Партнеры',
}

// Репозитории для ALFA версии 1С
export enum ODATA_REPO_ALFA {
	Document_ЗаказКлиента = 'Document_ЗаказКлиента',
	Catalog_ДоговорыКонтрагентов = 'Catalog_ДоговорыКонтрагентов',
	Catalog_Номенклатура = 'Catalog_Номенклатура',
	Catalog_Контрагенты = 'Catalog_Контрагенты',
	Catalog_ВидыЦен = 'Catalog_ВидыЦен',
	Catalog_Партнеры = 'Catalog_Партнеры',
	Catalog_ПрайсЛистыКонтрагентов = 'Catalog_ПрайсЛистыКонтрагентов',
}

// Базовый класс (не используется напрямую)
export abstract class OdataBuilderService {
	abstract guidConst: {
		organizationEts: string;
		rub: string;
		adminUser: string;
	};

	constructor(
		protected httpService: HttpService,
		protected readonly coreConfig: CoreConfig,
		protected readonly source: OdataSource,
	) {}

	// Абстрактный метод - должен быть реализован в дочерних классах
	abstract getRepository<T>(name: any): OdataRepository<T>;
}

// Типизированные версии OdataBuilderService для каждой версии 1С
@Injectable()
export class OdataBuilderServiceKA extends OdataBuilderService {
	guidConst = {
		organizationEts: 'e6a2139b-ebb5-11e7-80e4-00155d0a0c03', // KA версия
		rub: '74e2f18f-ccb9-11ee-9457-00155d0a0c11', // KA версия
		adminUser: '95e1f4c6-cf50-11ee-9458-00155d0a0c11', // KA версия
	};

	constructor(httpService: HttpService, coreConfig: CoreConfig) {
		super(httpService, coreConfig, OdataSource.KA);
	}

	// Переопределяем общий метод с типизацией для KA версии
	getRepository<T>(name: ODATA_REPO_KA): OdataRepository<T> {
		return new OdataRepository<T>(name, this.httpService, this.coreConfig, this.source);
	}
}

@Injectable()
export class OdataBuilderServiceALFA extends OdataBuilderService {
	guidConst = {
		organizationEts: 'ALFA_ORGANIZATION_GUID', // TODO: заменить на реальный GUID для ALFA
		rub: 'ALFA_RUB_GUID', // TODO: заменить на реальный GUID для ALFA
		adminUser: 'ALFA_ADMIN_USER_GUID', // TODO: заменить на реальный GUID для ALFA
	};

	constructor(httpService: HttpService, coreConfig: CoreConfig) {
		super(httpService, coreConfig, OdataSource.ALFA);
	}

	// Переопределяем общий метод с типизацией для ALFA версии
	getRepository<T>(name: ODATA_REPO_ALFA): OdataRepository<T> {
		return new OdataRepository<T>(name, this.httpService, this.coreConfig, this.source);
	}
}

@Injectable()
export class OdataBuilderServiceKATestPerehod extends OdataBuilderService {
	guidConst = {
		organizationEts: 'e6a2139b-ebb5-11e7-80e4-00155d0a0c03', // те же GUID что и в KA
		rub: '74e2f18f-ccb9-11ee-9457-00155d0a0c11',
		adminUser: '95e1f4c6-cf50-11ee-9458-00155d0a0c11',
	};

	constructor(httpService: HttpService, coreConfig: CoreConfig) {
		super(httpService, coreConfig, OdataSource.KA_TEST_PEREHOD);
	}

	// Переопределяем общий метод с типизацией для KA_TEST_PEREHOD версии
	getRepository<T>(name: ODATA_REPO_KA): OdataRepository<T> {
		return new OdataRepository<T>(name, this.httpService, this.coreConfig, this.source);
	}
}

/** OData к боевой базе `ka_www` (см. ONEC_ODATA_URL_KA_WWW); для возвратов и сопоставления с продуктивными GUID. */
@Injectable()
export class OdataBuilderServiceKAWww extends OdataBuilderService {
	guidConst = {
		organizationEts: 'e6a2139b-ebb5-11e7-80e4-00155d0a0c03',
		rub: '74e2f18f-ccb9-11ee-9457-00155d0a0c11',
		adminUser: '95e1f4c6-cf50-11ee-9458-00155d0a0c11',
	};

	constructor(httpService: HttpService, coreConfig: CoreConfig) {
		super(httpService, coreConfig, OdataSource.KA_WWW);
	}

	getRepository<T>(name: ODATA_REPO_KA): OdataRepository<T> {
		return new OdataRepository<T>(name, this.httpService, this.coreConfig, this.source);
	}
}

@Injectable()
export class OdataRepository<T> {
	private logger = new Logger(OdataRepository.name);
	private filter: Set<string> = new Set();
	private expandKeys: Set<string> = new Set();
	private selectKeys: Set<string> = new Set();
	private readonly auth = {
		username: 'admin',
		password: '123',
	};
	private readonly format = 'json';
	private urlConnection: string;

	constructor(
		private name: string,
		private httpService: HttpService,
		private readonly coreConfig: CoreConfig,
		private readonly source: OdataSource,
	) {
		// Определяем URL в зависимости от источника
		this.urlConnection = this.getUrlBySource(source);
	}

	private getUrlBySource(source: OdataSource): string {
		switch (source) {
			case OdataSource.KA:
				return this.coreConfig.ONEC_ODATA_URL_KA;
			case OdataSource.KA_WWW: {
				const url = this.coreConfig.ONEC_ODATA_URL_KA_WWW?.trim();
				return url || this.coreConfig.ONEC_ODATA_URL_KA;
			}
			case OdataSource.KA_TEST_PEREHOD:
				return this.coreConfig.ONEC_ODATA_URL_KA_TEST_PEREHOD;
			case OdataSource.ALFA:
				return this.coreConfig.ONEC_ODATA_URL_ALFA;
			default:
				throw new Error(`Неизвестный источник данных: ${source}`);
		}
	}

	/**
	 * Сырое условие OData (фрагмент для `$filter`, без URL-кодирования).
	 * Склеивается с остальными через ` and ` вместе с полями из `findBy`.
	 */
	addFilterExpression(expr: string): this {
		const trimmed = String(expr ?? '').trim();
		if (trimmed) {
			this.filter.add(trimmed);
		}
		return this;
	}

	/** Явный `$expand` (имена навигаций через запятую в URL). */
	addExpandField(fieldName: string): this {
		const t = String(fieldName ?? '').trim();
		if (t) {
			this.expandKeys.add(t);
		}
		return this;
	}

	findBy(filter: Partial<T>, options: OdataRepositorySelectOptions<T> | null = null): this {
		Object.keys(filter).map(k => {
			if (isObject(filter[k])) {
				const keys = Object.keys(filter[k]);
				keys.map(key =>
					this.filter.add(
						`${k}/${key} eq ${k.toString().endsWith('_Key') ? 'guid' : ''}'${filter[k][key]}'`,
					),
				);
			} else {
				this.filter.add(
					`${k} eq ${k.toString().endsWith('_Key') ? 'guid' : ''}'${filter[k]}'`,
				);
			}
		});

		if (options && options.select) {
			options.select.map(k => {
				const key = k.toString().replace('.', '/');
				this.selectKeys.add(key);
			});

			const addExpand = options.addExpandForNestedSelect !== false;
			if (addExpand) {
				const expands = Array.from(this.selectKeys).filter(key => key.toString().includes('/'));
				expands.map(key => {
					const path = key.split('/');
					if (path.length == 2) {
						this.expandKeys.add(path[0]);
					}
				});
			}
		}
		return this;
	}

	findAll(options: OdataRepositorySelectOptions<T> | null = null): this {
		if (options && options.select) {
			options.select.map(k => {
				const key = k.toString().replace('.', '/');
				this.selectKeys.add(key);
			});

			const addExpand = options.addExpandForNestedSelect !== false;
			if (addExpand) {
				const expands = Array.from(this.selectKeys).filter(key => key.toString().includes('/'));
				expands.map(key => {
					const path = key.split('/');
					if (path.length == 2) {
						this.expandKeys.add(path[0]);
					}
				});
			}
		}
		return this;
	}

	// При перезаписи Ref_KEY для некоторых справочников требуется заголовок 1C_OData-DataLoadMode: true
	async create(data: Partial<T>): Promise<Partial<T>> {
		const url = `${this.urlConnection}${this.name}?$format=${this.format}`;
		try {
			const response = await firstValueFrom(
				this.httpService.post<Partial<T>>(url, data, { auth: this.auth }),
			);
			return response.data;
		} catch (error) {
			let errorMsg = `Ошибка при создании записи через OData: ${error?.message || error}`;
			// Проверяем, есть ли специфичный формат ошибки OData
			if (error?.response?.data && error.response.data['odata.error']) {
				const odataError = error.response.data['odata.error'];
				const code = odataError.code || '';
				const message = odataError.message?.value || odataError.message || '';
				errorMsg = `OData error (code: ${code}): ${message}`;
				this.logger.error(errorMsg);
				throw new Error(errorMsg);
			} else {
				this.logger.error(errorMsg);
				throw error;
			}
		}
	}

	/**
	 * Частичное обновление записи по Ref_Key
	 * @param refKey - Ref_Key записи для обновления
	 * @param data - данные для частичного обновления
	 * @returns Promise с результатом обновления
	 */
	async patch(refKey: string, data: Partial<T>): Promise<Partial<T>> {
		const url = `${this.urlConnection}${this.name}(guid'${refKey}')?$format=${this.format}`;
		try {
			this.logger.debug(`Частичное обновление записи: ${url}`);
			const response = await firstValueFrom(
				this.httpService.patch<Partial<T>>(url, data, { auth: this.auth }),
			);
			return response.data;
		} catch (error) {
			let errorMsg = `Ошибка при частичном обновлении записи через OData: ${error?.message || error}`;
			// Проверяем, есть ли специфичный формат ошибки OData
			if (error?.response?.data && error.response.data['odata.error']) {
				const odataError = error.response.data['odata.error'];
				const code = odataError.code || '';
				const message = odataError.message?.value || odataError.message || '';
				errorMsg = `OData error (code: ${code}): ${message}`;
				this.logger.error(errorMsg);
				throw new Error(errorMsg);
			} else {
				this.logger.error(errorMsg);
				throw error;
			}
		}
	}

	/**
	 * Проведение документа по GUID
	 * @param guid - GUID документа для проведения
	 * @returns Promise с результатом проведения
	 */
	async postDocument(guid: string): Promise<Partial<T>> {
		const url = `${this.urlConnection}${this.name}(guid'${guid}')/Post?PostingModeOperational=false&$format=${this.format}`;
		try {
			this.logger.debug(`Проведение документа: ${url}`);
			const response = await firstValueFrom(
				this.httpService.post<Partial<T>>(url, {}, { auth: this.auth }),
			);
			return response.data;
		} catch (error) {
			let errorMsg = `Ошибка при проведении документа через OData: ${error?.message || error}`;
			// Проверяем, есть ли специфичный формат ошибки OData
			if (error?.response?.data && error.response.data['odata.error']) {
				const odataError = error.response.data['odata.error'];
				const code = odataError.code || '';
				const message = odataError.message?.value || odataError.message || '';
				errorMsg = `OData error (code: ${code}): ${message}`;
				this.logger.error(errorMsg);
				throw new Error(errorMsg);
			} else {
				this.logger.error(errorMsg);
				throw error;
			}
		}
	}

	/**
	 * Получение одной записи по Ref_Key
	 * @param refKey - Ref_Key записи для получения
	 * @returns Promise с найденной записью или null
	 */
	async findOne(refKey: string): Promise<Partial<T> | null> {
		const url = `${this.urlConnection}${this.name}(guid'${refKey}')?$format=${this.format}`;
		try {
			this.logger.debug(`Получение записи: ${url}`);
			const response = await firstValueFrom(
				this.httpService.get<Partial<T>>(url, { auth: this.auth }),
			);
			return response.data;
		} catch (error) {
			// Если запись не найдена (404), возвращаем null
			if (error?.response?.status === 404) {
				this.logger.debug(`Запись с Ref_Key ${refKey} не найдена`);
				return null;
			}

			let errorMsg = `Ошибка при получении записи через OData: ${error?.message || error}`;
			// Проверяем, есть ли специфичный формат ошибки OData
			if (error?.response?.data && error.response.data['odata.error']) {
				const odataError = error.response.data['odata.error'];
				const code = odataError.code || '';
				const message = odataError.message?.value || odataError.message || '';
				errorMsg = `OData error (code: ${code}): ${message}`;
				this.logger.error(errorMsg);
				throw new Error(errorMsg);
			} else {
				this.logger.error(errorMsg);
				throw error;
			}
		}
	}

	/**
	 * Строки табличной части / навигации документа: Entity(guid'…')/ИмяТЧ — без $expand на одиночной сущности.
	 * @param expand — необязательный OData $expand (например номенклатура в строке реализации).
	 */
	async getCollectionByNavigation(
		refKey: string,
		navigation: string,
		expand?: string,
	): Promise<any[]> {
		const expandPart =
			expand && expand.trim() !== '' ? `&$expand=${encodeURIComponent(expand.trim())}` : '';
		const url = `${this.urlConnection}${this.name}(guid'${refKey}')/${navigation}?$format=${this.format}${expandPart}`;
		try {
			this.logger.debug(`OData навигация: ${url}`);
			const response = await firstValueFrom(
				this.httpService.get<unknown>(url, { auth: this.auth }),
			);
			const data = response.data as Record<string, unknown> | unknown[] | null | undefined;
			if (Array.isArray(data)) {
				return data;
			}
			if (data && Array.isArray((data as { value?: unknown[] }).value)) {
				return (data as { value: any[] }).value;
			}
			return [];
		} catch (error) {
			if (error?.response?.status === 404) {
				this.logger.debug(`Навигация ${navigation} для ${refKey}: пусто (404)`);
				return [];
			}
			let errorMsg = `Ошибка OData (навигация ${navigation}): ${error?.message || error}`;
			if (error?.response?.data && error.response.data['odata.error']) {
				const odataError = error.response.data['odata.error'];
				const code = odataError.code || '';
				const message = odataError.message?.value || odataError.message || '';
				errorMsg = `OData error (code: ${code}): ${message}`;
				this.logger.error(errorMsg);
				throw new Error(errorMsg);
			}
			this.logger.error(errorMsg);
			throw error;
		}
	}

	private buildListRequestUrl(): string {
		let url = `${this.urlConnection}${this.name}?$format=${this.format}`;
		if (this.filter.size > 0) {
			url += `&$filter=${encodeURIComponent(Array.from(this.filter).join(' and '))}`;
		}
		if (this.expandKeys.size > 0) {
			url += `&$expand=${encodeURIComponent(Array.from(this.expandKeys).join(','))}`;
		}
		if (this.selectKeys.size > 0) {
			url += `&$select=${encodeURIComponent(Array.from(this.selectKeys).join(','))}`;
		}
		return url;
	}

	/**
	 * После `getResults` / `getResultsPaginated` сбрасываем накопленные `findBy`/`findAll`/`addFilterExpression`,
	 * иначе повторный вызов на том же экземпляре склеивает условия в один `$filter` (Ref_Key and КодАльфа и т.д.).
	 */
	private clearListQueryState(): void {
		this.filter.clear();
		this.selectKeys.clear();
		this.expandKeys.clear();
	}

	async getResults(): Promise<Partial<T>[]> {
		const url = this.buildListRequestUrl();
		this.logger.debug(url);
		try {
			return (
				await firstValueFrom(
					this.httpService.get<{ value: Partial<T>[] }>(url, { auth: this.auth }),
				)
			).data.value;
		} finally {
			this.clearListQueryState();
		}
	}

	/** Все страницы выборки (`@odata.nextLink`), тот же `$filter`/`$select`, что у `getResults`. */
	async getResultsPaginated(): Promise<Partial<T>[]> {
		const acc: Partial<T>[] = [];
		let url: string | null = this.buildListRequestUrl();
		this.logger.debug(`getResultsPaginated (first): ${url}`);
		try {
			while (url) {
				const resp = await firstValueFrom(
					this.httpService.get<{
						value?: Partial<T>[];
						['@odata.nextLink']?: string;
					}>(url, { auth: this.auth }),
				);
				const chunk = resp.data.value ?? [];
				acc.push(...chunk);
				const next = resp.data['@odata.nextLink'];
				if (!next || chunk.length === 0) {
					break;
				}
				if (/^https?:\/\//i.test(next)) {
					url = next;
				} else {
					try {
						url = new URL(next, this.urlConnection).href;
					} catch {
						this.logger.warn(`getResultsPaginated: некорректный @odata.nextLink: ${next}`);
						break;
					}
				}
			}
			return acc;
		} finally {
			this.clearListQueryState();
		}
	}
}

//Поиск по вложенному guid вроде Показать договоры контрагента
//http://10.0.20.157/ka_test_www/odata/standard.odata/Catalog_ДоговорыКонтрагентов?$format=json&&$filter=Контрагент_Key eq guid'e1ee0c8f-99fd-11e7-80d4-00155d0a0c03'
// Тут пример сразу по двум ключам
//http://10.0.20.157/ka_test_www/odata/standard.odata/Catalog_%D0%94%D0%BE%D0%B3%D0%BE%D0%B2%D0%BE%D1%80%D1%8B%D0%9A%D0%BE%D0%BD%D1%82%D1%80%D0%B0%D0%B3%D0%B5%D0%BD%D1%82%D0%BE%D0%B2?$format=json&$filter=%D0%9A%D0%BE%D0%BD%D1%82%D1%80%D0%B0%D0%B3%D0%B5%D0%BD%D1%82_Key%20eq%20guid%27e1ee0c8f-99fd-11e7-80d4-00155d0a0c03%27%20and%20%D0%9E%D1%80%D0%B3%D0%B0%D0%BD%D0%B8%D0%B7%D0%B0%D1%86%D0%B8%D1%8F_Key%20eq%20guid%27e6a2139b-ebb5-11e7-80e4-00155d0a0c03%27&$expand=%D0%9A%D0%BE%D0%BD%D1%82%D1%80%D0%B0%D0%B3%D0%B5%D0%BD%D1%82
