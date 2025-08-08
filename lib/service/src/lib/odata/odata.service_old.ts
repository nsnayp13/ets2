// import { HttpException, Injectable, Logger } from '@nestjs/common';
// import { HttpService } from '@nestjs/axios';
// import { catchError, firstValueFrom } from 'rxjs';
// import {
// 	Catalog_ДоговорыКонтрагентов,
// 	Catalog_Номенклатура,
// 	Document_ЗаказКлиента,
// } from '../../../../../odata/StandardOdataModel';
// import { isObject } from '@nestjs/common/utils/shared.utils';
//
// type DotPrefix<T extends string> = T extends '' ? '' : `.${T}`;
// type Prefix<T extends string> = `${T}`;
//
// type DepthLevels = 0 | 1 | 2; // Ограничение уровней вложенности
//
// type IncrementDepth<T extends DepthLevels> = T extends 0 ? 1 : T extends 1 ? 2 : never;
//
// type NestedKeys<T, Depth extends DepthLevels = 0> = Depth extends 2 // Проверка на максимальную глубину вложенности
// 	? ''
// 	: T extends object
// 		? T extends Array<infer U> // Проверка на массив
// 			? `${Prefix<NestedKeys<U, IncrementDepth<Depth>>>}` // Теперь возвращаем ключи как 'books.name'
// 			: {
// 					// Изменено: убрали лишнюю проверку, теперь мы просто используем ключи объекта
// 					[K in keyof T]: `${K & string}${DotPrefix<NestedKeys<T[K], IncrementDepth<Depth>>>}`;
// 				}[keyof T]
// 		: '';
// // eslint-disable-next-line @typescript-eslint/ban-types
// export type iOdataEntity<T> = Function & {
// 	prototype: T;
// };
//
// export enum ODATA_REPO {
// 	Document_ЗаказКлиента = 'Document_ЗаказКлиента',
// 	Catalog_ДоговорыКонтрагентов = 'Catalog_ДоговорыКонтрагентов',
// 	Catalog_Номенклатура = 'Catalog_Номенклатура',
// 	Catalog_Контрагенты = 'Catalog_Контрагенты',
// }
//
// @Injectable()
// export class OdataService {
// 	guidConst = {
// 		organizationEts: 'e6a2139b-ebb5-11e7-80e4-00155d0a0c03',
// 		rub: '74e2f18f-ccb9-11ee-9457-00155d0a0c11',
// 	};
//
// 	constructor(private httpService: HttpService) {}
//
// 	getRepository<T>(name: ODATA_REPO): OdataRepository<T> {
// 		return new OdataRepository<T>(name, this.httpService);
// 	}
// }
//
// @Injectable()
// export class OdataRepository<T> {
// 	private logger = new Logger(OdataRepository.name);
// 	private filter: Set<string> = new Set();
// 	private expandKeys: Set<string> = new Set();
// 	private selectKeys: Set<string> = new Set();
// 	private readonly auth = {
// 		username: 'admin',
// 		password: '123',
// 	};
// 	private readonly format = 'json';
// 	private urlConnection = `http://10.0.20.157/ka_test_www/odata/standard.odata/`;
//
// 	constructor(
// 		private name: ODATA_REPO,
// 		private httpService: HttpService,
// 	) {}
//
// 	findBy(filter: Partial<T>, options: { select: Array<NestedKeys<T>> } | null = null): this {
// 		Object.keys(filter).map(k => {
// 			if (isObject(filter[k])) {
// 				const keys = Object.keys(filter[k]);
// 				keys.map(key =>
// 					this.filter.add(
// 						`${k}/${key} eq ${k.toString().endsWith('_Key') ? 'guid' : ''}'${filter[k][key]}'`,
// 					),
// 				);
// 			} else {
// 				this.filter.add(
// 					`${k} eq ${k.toString().endsWith('_Key') ? 'guid' : ''}'${filter[k]}'`,
// 				);
// 			}
// 		});
//
// 		if (options && options.select) {
// 			options.select.map(k => {
// 				const key = k.toString().replace('.', '/');
// 				this.selectKeys.add(key);
// 			});
//
// 			const expands = Array.from(this.selectKeys).filter(key => key.toString().includes('/'));
// 			expands.map(key => {
// 				const path = key.split('/');
// 				if (path.length == 2) {
// 					this.expandKeys.add(path[0]);
// 				}
// 			});
// 		}
// 		return this;
// 	}
//
// 	async create(data: Partial<T>) {
// 		const url = `${this.urlConnection}${this.name}?$format=${this.format}`;
// 		return (await firstValueFrom(this.httpService.post<any>(url, data, { auth: this.auth })))
// 			.data;
// 	}
//
// 	async getResults() {
// 		let url = `${this.urlConnection}${this.name}?$format=${this.format}`;
// 		if (this.filter.size > 0) {
// 			url += `&$filter=${Array.from(this.filter).join(' and ')}`;
// 		}
// 		if (this.expandKeys.size > 0) {
// 			url += `&$expand=${Array.from(this.expandKeys).join(',')}`;
// 		}
// 		if (this.selectKeys.size > 0) {
// 			url += `&$select=${Array.from(this.selectKeys).join(',')}`;
// 		}
// 		this.logger.debug(url);
// 		return (
// 			await firstValueFrom(
// 				this.httpService.get<{ value: Partial<T>[] }>(url, { auth: this.auth }),
// 			)
// 		).data.value;
// 	}
// }
//
// //
// // @Injectable()
// // export class OdataService<T> {
// //   private logger = new Logger(OdataService.name)
// //   private readonly auth = {
// //     username: 'admin',
// //     password: '123'
// //   }
// //   private readonly format = 'json'
// //   name = 'Document_ЗаказКлиента';
// //
// //   constructor(private httpService: HttpService) {
// //
// //   }
// //
// //   private urlConnection = `http://10.0.20.157/ka_www/odata/standard.odata/`
// //   private expandKeys: Set<string> = new Set();
// //   private selectKeys: Set<string> = new Set()
// //
// //
// //   getRepository(repoName: ODATA_REPO): OdataRepository<T> {
// //
// //     return new OdataRepository<T>()
// //
// //   }
// //
// //
// //   async sendGet() {
// //
// //     const url = `${this.urlConnection}${this.name}?$format=${this.format}&$top=1&$expand=${Array.from(this.expandKeys).join(',')}&$select=${Array.from(this.selectKeys).join(',')}`
// //     this.logger.debug(url)
// //     return await firstValueFrom(this.httpService.get(url,
// //       {
// //         auth: this.auth
// //       }
// //     ))
// //   }
// //
// //   async find(guid: string) {
// //     const url = `${this.urlConnection}${this.name}(guid'${guid}')?$format=${this.format}`
// //     this.logger.debug(url)
// //     return await firstValueFrom(this.httpService.get(url, {auth: this.auth}))
// //   }
// //
// //   /** @description childFieldNameKey like Контрагент_Key */
// //   async findByChildGuid(childFieldNameKey: string, guid: string) {
// //     const url = `${this.urlConnection}${this.name}?$format=${this.format}&$filter=${childFieldNameKey} eq guid'${guid}'`
// //     this.logger.debug(url)
// //     return await firstValueFrom(this.httpService.get(url, {auth: this.auth}))
// //   }
// //
// //   async create(data: Partial<T>) {
// //     const url = `${this.urlConnection}${this.name}?$format=${this.format}`
// //     this.logger.debug(url)
// //     return await firstValueFrom(this.httpService.post(url, data,
// //       {
// //         auth: this.auth
// //       }
// //     ))
// //   }
// //
// //   // private hasProperty(key: keyof T) {
// //   //   return (Object.keys({} as T) as (keyof T)[]).find(key) ? true : false
// //   // }
// //
// //
// //   select(keys: Array<NestedKeys<T>>): this {
// //
// //
// //     keys.map(k => {
// //       const key = k.toString().replace('.', '/');
// //       this.selectKeys.add(key)
// //     })
// //
// //     const expands = Array.from(this.selectKeys).filter(key => key.toString().includes('/'));
// //     expands.map(key => {
// //       const path = key.split('/')
// //       if (path.length == 2) {
// //         this.expandKeys.add(path[0])
// //       }
// //     })
// //
// //
// //     return this
// //   }
// //
// //   getSelect() {
// //     return Array.from(this.selectKeys)
// //   }
// // }
//
// //Поиск по вложенному guid вроде Показать договоры контрагента
// //http://10.0.20.157/ka_test_www/odata/standard.odata/Catalog_ДоговорыКонтрагентов?$format=json&&$filter=Контрагент_Key eq guid'e1ee0c8f-99fd-11e7-80d4-00155d0a0c03'
// // Тут пример сразу по двум ключам
// //http://10.0.20.157/ka_test_www/odata/standard.odata/Catalog_%D0%94%D0%BE%D0%B3%D0%BE%D0%B2%D0%BE%D1%80%D1%8B%D0%9A%D0%BE%D0%BD%D1%82%D1%80%D0%B0%D0%B3%D0%B5%D0%BD%D1%82%D0%BE%D0%B2?$format=json&$filter=%D0%9A%D0%BE%D0%BD%D1%82%D1%80%D0%B0%D0%B3%D0%B5%D0%BD%D1%82_Key%20eq%20guid%27e1ee0c8f-99fd-11e7-80d4-00155d0a0c03%27%20and%20%D0%9E%D1%80%D0%B3%D0%B0%D0%BD%D0%B8%D0%B7%D0%B0%D1%86%D0%B8%D1%8F_Key%20eq%20guid%27e6a2139b-ebb5-11e7-80e4-00155d0a0c03%27&$expand=%D0%9A%D0%BE%D0%BD%D1%82%D1%80%D0%B0%D0%B3%D0%B5%D0%BD%D1%82
