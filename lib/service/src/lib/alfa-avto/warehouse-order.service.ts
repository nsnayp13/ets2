import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import { EntityManager } from '@mikro-orm/core';
import {
	InputWarehouseOrder,
	OutputWarehouseOrder,
	WarehouseOrderFilter,
	OdataResponse,
} from './warehouse-order.types';
import { PeriodService } from '../utils/period.service';
import { Product1cEntity } from '../product/product-1c.entity';

@Injectable()
export class WarehouseOrderService {
	private readonly login = 'admin';
	private readonly password = '123';
	private readonly host = 'http://10.0.20.157/alfaavto_prodservis/odata/standard.odata/';

	constructor(
		private readonly http: HttpService,
		private readonly periodService: PeriodService,
		private readonly em: EntityManager,
	) {}

	/**
	 * Получает вес товаров из базы данных по списку Номенклатура_Key
	 */
	private async getProductsWeight(nomenclatureKeys: string[]): Promise<Map<string, number>> {
		if (nomenclatureKeys.length === 0) {
			return new Map();
		}

		const product1cEntities = await this.em.find(
			Product1cEntity,
			{
				idref1c: { $in: nomenclatureKeys },
			},
			{
				populate: ['product'],
			},
		);

		const weightMap = new Map<string, number>();

		for (const product1c of product1cEntities) {
			let weight = 0;
			if (product1c.product && product1c.product.weight != null) {
				const raw = String(product1c.product.weight).trim().replace(',', '.');
				const parsed = parseFloat(raw);
				if (!isNaN(parsed)) {
					weight = parsed;
				}
			}
			weightMap.set(product1c.idref1c, weight);
		}

		return weightMap;
	}

	/**
	 * Получает агрегированную статистику по приходным и расходным ордерам за период
	 */
	async getWarehouseOrderReport(
		filter: WarehouseOrderFilter & { onlyWorkDays?: boolean },
	): Promise<any[]> {
		const { groupBy } = filter;
		// Получаем приходные ордера
		const inputOrders = await this.getInputOrders(filter);

		// Получаем расходные ордера
		const outputOrders = await this.getOutputOrders(filter);

		// Собираем все уникальные Номенклатура_Key
		const allNomenclatureKeys = new Set<string>();
		inputOrders.forEach(order => {
			order.Товары?.forEach(product => {
				allNomenclatureKeys.add(product.Номенклатура_Key);
			});
		});
		outputOrders.forEach(order => {
			order.Товары?.forEach(product => {
				allNomenclatureKeys.add(product.Номенклатура_Key);
			});
		});

		// Получаем вес товаров из базы данных
		const weightMap = await this.getProductsWeight(Array.from(allNomenclatureKeys));

		let result: any[] = [];

		if (groupBy === 'month') {
			result = this.aggregateOrdersByMonthAndWarehouse(inputOrders, outputOrders, weightMap);
		} else if (groupBy === 'day') {
			result = this.aggregateOrdersByDayAndWarehouse(inputOrders, outputOrders, weightMap);
		} else {
			result = this.aggregateOrdersByWarehouse(inputOrders, outputOrders, weightMap);
		}

		if (filter.onlyWorkDays && result.length > 0 && groupBy !== 'month' && groupBy !== null) {
			const start = new Date(filter.startDate);
			const end = new Date(filter.endDate);
			const workDays = this.periodService
				.getWorkDays(start, end)
				.map(d => d.toISOString().slice(0, 10));
			result = result.filter(item => workDays.includes(item.groupValue));
		}

		return result.map(item => ({
			groupValue: item.groupValue,
			warehouseName: item.warehouseName,
			qty: item.stat.total.qty,
			inputQty: item.stat.total.inputQty,
			outputQty: item.stat.total.outputQty,
			weight: item.stat.total.weight,
			inputWeight: item.stat.total.inputWeight,
			outputWeight: item.stat.total.outputWeight,
			qtyWeight: item.stat.total.qtyWeight,
			inputQtyWeight: item.stat.total.inputQtyWeight,
			outputQtyWeight: item.stat.total.outputQtyWeight,
			avgWeight: item.stat.total.avgWeight,
			docsQty: item.stat.total.docsQty,
			docsInputQty: item.stat.total.docsInputQty,
			docsOutputQty: item.stat.total.docsOutputQty,
		}));
	}

	/**
	 * Получает приходные ордера из API
	 */
	private async getInputOrders(filter: WarehouseOrderFilter): Promise<InputWarehouseOrder[]> {
		const query = this.buildQuery('Document_ПриходныйСкладскойОрдер', filter);
		return this.get<InputWarehouseOrder>(query);
	}

	/**
	 * Получает расходные ордера из API
	 */
	private async getOutputOrders(filter: WarehouseOrderFilter): Promise<OutputWarehouseOrder[]> {
		const query = this.buildQuery('Document_РасходныйСкладскойОрдер', filter);
		return this.get<OutputWarehouseOrder>(query);
	}

	/**
	 * Тестовый метод для проверки базового запроса без фильтров
	 */
	async testBasicQuery(): Promise<any> {
		const query = 'Document_ПриходныйСкладскойОрдер?$format=json&$top=5';

		try {
			const result = await this.get<any>(query);
			return result;
		} catch {
			return null;
		}
	}

	/**
	 * Строит OData запрос
	 */
	private buildQuery(documentType: string, filter: WarehouseOrderFilter): string {
		const query = `${documentType}?$format=json&$orderby=Date asc&$filter=Posted eq true and Date ge datetime'${filter.startDate}T00:00:00' and Date le datetime'${filter.endDate}T23:59:59'&$expand=СкладКомпании&$select=Number,Товары,Товары/Номенклатура_Key,Товары/Количество,Date,СкладКомпании/Description`;

		return query;
	}

	/**
	 * Выполняет HTTP запрос к API
	 */
	private async get<T>(path: string): Promise<T[]> {
		const authHeader =
			'Basic ' + Buffer.from(`${this.login}:${this.password}`).toString('base64');
		const fullUrl = `${this.host}/${path}`;

		try {
			const response = await lastValueFrom(
				this.http.get<OdataResponse<T>>(fullUrl, {
					headers: {
						Authorization: authHeader,
					},
				}),
			);

			return response?.data.value || [];
		} catch {
			return [];
		}
	}

	/**
	 * Агрегирует данные по дням и складам
	 */
	private aggregateOrdersByDayAndWarehouse(
		inputOrders: InputWarehouseOrder[],
		outputOrders: OutputWarehouseOrder[],
		weightMap: Map<string, number>,
	): any[] {
		const warehouseStats = new Map<string, Map<string, any>>();

		// Обрабатываем приходные ордера
		this.processOrdersWithGroup(inputOrders, warehouseStats, 'input', weightMap, 'day');

		// Обрабатываем расходные ордера
		this.processOrdersWithGroup(outputOrders, warehouseStats, 'output', weightMap, 'day');

		return this.convertToReportFormatWithGroup(warehouseStats, 'day');
	}

	private aggregateOrdersByMonthAndWarehouse(
		inputOrders: InputWarehouseOrder[],
		outputOrders: OutputWarehouseOrder[],
		weightMap: Map<string, number>,
	): any[] {
		const warehouseStats = new Map<string, Map<string, any>>();

		this.processOrdersWithGroup(inputOrders, warehouseStats, 'input', weightMap, 'month');
		this.processOrdersWithGroup(outputOrders, warehouseStats, 'output', weightMap, 'month');

		return this.convertToReportFormatWithGroup(warehouseStats, 'month');
	}

	private aggregateOrdersByWarehouse(
		inputOrders: InputWarehouseOrder[],
		outputOrders: OutputWarehouseOrder[],
		weightMap: Map<string, number>,
	): any[] {
		const warehouseStats = new Map<string, any>();

		this.processOrdersWithGroup(inputOrders, warehouseStats, 'input', weightMap, null);
		this.processOrdersWithGroup(outputOrders, warehouseStats, 'output', weightMap, null);

		return this.convertToReportFormatWithGroup(warehouseStats, null);
	}

	private processOrdersWithGroup(
		orders: (InputWarehouseOrder | OutputWarehouseOrder)[],
		warehouseStats: any,
		orderType: 'input' | 'output',
		weightMap: Map<string, number>,
		groupBy: 'month' | 'day' | null,
	): void {
		for (const order of orders) {
			const date = new Date(order.Date);
			let groupKey: string;
			if (groupBy === 'month') {
				groupKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
			} else if (groupBy === 'day') {
				groupKey = date.toISOString().split('T')[0];
			} else {
				groupKey = 'all';
			}
			const warehouseName = order.СкладКомпании?.Description || 'Неизвестный склад';

			const totalQty =
				order.Товары?.reduce((sum, product) => sum + product.Количество, 0) || 0;
			let totalQtyWeight = 0;
			let totalWeight = 0;
			order.Товары?.forEach(product => {
				const productWeight = weightMap.get(product.Номенклатура_Key) || 0;
				if (productWeight > 0) {
					totalQtyWeight += product.Количество;
				}
				totalWeight += productWeight * product.Количество;
			});

			if (groupBy) {
				if (!warehouseStats.has(warehouseName)) {
					warehouseStats.set(warehouseName, new Map());
				}
				const warehouseData = warehouseStats.get(warehouseName);
				if (!warehouseData.has(groupKey)) {
					warehouseData.set(groupKey, {
						groupValue: groupKey,
						warehouseName,
						stat: {
							total: {
								qty: 0,
								inputQty: 0,
								outputQty: 0,
								weight: 0,
								inputWeight: 0,
								outputWeight: 0,
								qtyWeight: 0,
								inputQtyWeight: 0,
								outputQtyWeight: 0,
								avgWeight: 0,
								docsQty: 0,
								docsInputQty: 0,
								docsOutputQty: 0,
							},
						},
					});
				}
				const groupData = warehouseData.get(groupKey);
				groupData.stat.total.qty += totalQty;
				groupData.stat.total.weight += totalWeight;
				groupData.stat.total.qtyWeight += totalQtyWeight;
				groupData.stat.total.docsQty += 1;
				if (orderType === 'input') {
					groupData.stat.total.inputQty += totalQty;
					groupData.stat.total.inputWeight += totalWeight;
					groupData.stat.total.inputQtyWeight += totalQtyWeight;
					groupData.stat.total.docsInputQty += 1;
				} else {
					groupData.stat.total.outputQty += totalQty;
					groupData.stat.total.outputWeight += totalWeight;
					groupData.stat.total.outputQtyWeight += totalQtyWeight;
					groupData.stat.total.docsOutputQty += 1;
				}
			} else {
				if (!warehouseStats.has(warehouseName)) {
					warehouseStats.set(warehouseName, {
						groupValue: null,
						warehouseName,
						stat: {
							total: {
								qty: 0,
								inputQty: 0,
								outputQty: 0,
								weight: 0,
								inputWeight: 0,
								outputWeight: 0,
								qtyWeight: 0,
								inputQtyWeight: 0,
								outputQtyWeight: 0,
								avgWeight: 0,
								docsQty: 0,
								docsInputQty: 0,
								docsOutputQty: 0,
							},
						},
					});
				}
				const groupData = warehouseStats.get(warehouseName);
				groupData.stat.total.qty += totalQty;
				groupData.stat.total.weight += totalWeight;
				groupData.stat.total.qtyWeight += totalQtyWeight;
				groupData.stat.total.docsQty += 1;
				if (orderType === 'input') {
					groupData.stat.total.inputQty += totalQty;
					groupData.stat.total.inputWeight += totalWeight;
					groupData.stat.total.inputQtyWeight += totalQtyWeight;
					groupData.stat.total.docsInputQty += 1;
				} else {
					groupData.stat.total.outputQty += totalQty;
					groupData.stat.total.outputWeight += totalWeight;
					groupData.stat.total.outputQtyWeight += totalQtyWeight;
					groupData.stat.total.docsOutputQty += 1;
				}
			}
		}
	}

	/**
	 * Преобразует агрегированные данные в формат отчета
	 */
	private convertToReportFormatWithGroup(
		warehouseStats: any,
		groupBy: 'month' | 'day' | null,
	): any[] {
		const result: any[] = [];
		if (groupBy) {
			for (const [_warehouseName, groupsData] of warehouseStats) {
				for (const [_groupKey, groupData] of groupsData) {
					groupData.stat.total.avgWeight =
						groupData.stat.total.qtyWeight > 0
							? Math.round(
									groupData.stat.total.weight / groupData.stat.total.qtyWeight,
								)
							: 0;
					groupData.stat.total.weight = Math.round(groupData.stat.total.weight);
					groupData.stat.total.inputWeight = Math.round(groupData.stat.total.inputWeight);
					groupData.stat.total.outputWeight = Math.round(
						groupData.stat.total.outputWeight,
					);
					result.push(groupData);
				}
			}
		} else {
			for (const [_warehouseName, groupData] of warehouseStats) {
				groupData.stat.total.avgWeight =
					groupData.stat.total.qtyWeight > 0
						? Math.round(groupData.stat.total.weight / groupData.stat.total.qtyWeight)
						: 0;
				groupData.stat.total.weight = Math.round(groupData.stat.total.weight);
				groupData.stat.total.inputWeight = Math.round(groupData.stat.total.inputWeight);
				groupData.stat.total.outputWeight = Math.round(groupData.stat.total.outputWeight);
				result.push(groupData);
			}
		}
		return result.sort((a, b) => {
			if (a.groupValue !== b.groupValue) {
				if (a.groupValue === null) return -1;
				if (b.groupValue === null) return 1;
				return a.groupValue.localeCompare(b.groupValue);
			}
			return a.warehouseName.localeCompare(b.warehouseName);
		});
	}
}
