import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import {
	InputWarehouseOrder,
	OutputWarehouseOrder,
	WarehouseOrderReport,
	WarehouseOrderFilter,
	OdataResponse,
} from './warehouse-order.types';
import { PeriodService } from '../utils/period.service';

@Injectable()
export class WarehouseOrderService {
	private readonly login = 'admin';
	private readonly password = '123';
	private readonly host = 'http://10.0.20.157/alfaavto_prodservis/odata/standard.odata/';

	constructor(
		private readonly http: HttpService,
		private readonly periodService: PeriodService,
	) {}

	/**
	 * Получает агрегированную статистику по приходным и расходным ордерам за период
	 */
	async getWarehouseOrderReport(
		filter: WarehouseOrderFilter & { onlyWorkDays?: boolean },
	): Promise<WarehouseOrderReport[]> {
		// Получаем приходные ордера
		const inputOrders = await this.getInputOrders(filter);

		// Получаем расходные ордера
		const outputOrders = await this.getOutputOrders(filter);

		// Агрегируем данные по дням и складам
		let result = this.aggregateOrdersByDayAndWarehouse(inputOrders, outputOrders);

		if (filter.onlyWorkDays && result.length > 0) {
			const start = new Date(filter.startDate);
			const end = new Date(filter.endDate);
			const workDays = this.periodService
				.getWorkDays(start, end)
				.map(d => d.toISOString().slice(0, 10));
			result = result.filter(item => workDays.includes(item.day));
		}
		return result;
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
	): WarehouseOrderReport[] {
		const warehouseStats = new Map<string, Map<string, any>>();

		// Обрабатываем приходные ордера
		this.processOrders(inputOrders, warehouseStats, 'input');

		// Обрабатываем расходные ордера
		this.processOrders(outputOrders, warehouseStats, 'output');

		// Преобразуем в итоговый формат
		return this.convertToReportFormat(warehouseStats);
	}

	/**
	 * Обрабатывает ордера и добавляет их в статистику
	 */
	private processOrders(
		orders: (InputWarehouseOrder | OutputWarehouseOrder)[],
		warehouseStats: Map<string, Map<string, any>>,
		orderType: 'input' | 'output',
	): void {
		for (const order of orders) {
			const date = new Date(order.Date);
			const dayKey = date.toISOString().split('T')[0];
			const hour = date.getHours();
			const warehouseName = order.СкладКомпании?.Description || 'Неизвестный склад';

			// Вычисляем общее количество товаров в ордере
			const totalQty =
				order.Товары?.reduce((sum, product) => sum + product.Количество, 0) || 0;

			// Получаем или создаем статистику для склада
			if (!warehouseStats.has(warehouseName)) {
				warehouseStats.set(warehouseName, new Map());
			}

			const warehouseData = warehouseStats.get(warehouseName);
			if (!warehouseData) continue;

			// Получаем или создаем статистику для дня
			if (!warehouseData.has(dayKey)) {
				warehouseData.set(dayKey, {
					day: dayKey,
					warehouseName,
					stat: {
						total: { qty: 0, inputQty: 0, outputQty: 0 },
						byHour: this.initializeHourlyStats(),
					},
				});
			}

			const dayData = warehouseData.get(dayKey);

			// Обновляем общую статистику
			dayData.stat.total.qty += totalQty;
			if (orderType === 'input') {
				dayData.stat.total.inputQty += totalQty;
			} else {
				dayData.stat.total.outputQty += totalQty;
			}

			// Обновляем почасовую статистику
			const hourData = dayData.stat.byHour.find(h => h.hour === hour);
			if (hourData) {
				hourData.qty += totalQty;
				if (orderType === 'input') {
					hourData.inputQty += totalQty;
				} else {
					hourData.outputQty += totalQty;
				}
			}
		}
	}

	/**
	 * Инициализирует почасовую статистику
	 */
	private initializeHourlyStats() {
		const stats = [];
		for (let hour = 0; hour < 24; hour++) {
			stats.push({
				hour,
				qty: 0,
				inputQty: 0,
				outputQty: 0,
			});
		}
		return stats;
	}

	/**
	 * Преобразует агрегированные данные в формат отчета
	 */
	private convertToReportFormat(
		warehouseStats: Map<string, Map<string, any>>,
	): WarehouseOrderReport[] {
		const result: WarehouseOrderReport[] = [];

		for (const [warehouseName, daysData] of warehouseStats) {
			for (const [dayKey, dayData] of daysData) {
				// Фильтруем часы с нулевой активностью
				const activeHours = dayData.stat.byHour.filter(
					(hour: any) => hour.qty > 0 || hour.inputQty > 0 || hour.outputQty > 0,
				);

				result.push({
					day: dayKey,
					warehouseName,
					stat: {
						total: dayData.stat.total,
						byHour: activeHours,
					},
				});
			}
		}

		// Сортируем по дате и названию склада
		return result.sort((a, b) => {
			if (a.day !== b.day) {
				return a.day.localeCompare(b.day);
			}
			return a.warehouseName.localeCompare(b.warehouseName);
		});
	}

	/**
	 * Генерирует ссылку на график QuickChart для конкретного склада за период
	 */
	async generateWarehouseChart(
		warehouseName: string,
		startDate: string,
		endDate: string,
		onlyWorkDays?: boolean,
	): Promise<string> {
		const filter: WarehouseOrderFilter & { onlyWorkDays?: boolean } = {
			startDate,
			endDate,
			onlyWorkDays,
		};

		// Получаем данные
		const report = await this.getWarehouseOrderReport(filter);

		// Фильтруем данные только для указанного склада
		const warehouseData = report.filter(item => item.warehouseName === warehouseName);

		if (warehouseData.length === 0) {
			throw new Error(`Данные для склада "${warehouseName}" не найдены`);
		}

		// Сортируем по дате
		warehouseData.sort((a, b) => a.day.localeCompare(b.day));

		// Подготавливаем данные для графика
		const labels = warehouseData.map(item => item.day);
		const inputData = warehouseData.map(item => item.stat.total.inputQty);
		const outputData = warehouseData.map(item => item.stat.total.outputQty);

		// Считаем сумму по дням
		const totalPerDay = warehouseData.map(
			item => item.stat.total.inputQty + item.stat.total.outputQty,
		);
		// Среднее
		const mean = totalPerDay.reduce((a, b) => a + b, 0) / totalPerDay.length;
		// Медиана
		const sorted = [...totalPerDay].sort((a, b) => a - b);
		const mid = Math.floor(sorted.length / 2);
		const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

		const chartConfig = {
			type: 'bar',
			data: {
				labels: labels,
				datasets: [
					{
						label: 'Расходные ордера',
						data: outputData,
						backgroundColor: 'rgb(255, 99, 132)',
						stack: 'stack1',
					},
					{
						label: 'Приходные ордера',
						data: inputData,
						backgroundColor: 'rgb(75, 192, 192)',
						stack: 'stack1',
					},
					// Линия средней
					{
						type: 'line',
						label: 'Среднее',
						data: Array(labels.length).fill(mean),
						borderColor: 'orange',
						borderWidth: 2,
						fill: false,
						pointRadius: 0,
						borderDash: [5, 5],
						order: 10,
					},
					// Линия медианы
					{
						type: 'line',
						label: 'Медиана',
						data: Array(labels.length).fill(median),
						borderColor: 'blue',
						borderWidth: 2,
						fill: false,
						pointRadius: 0,
						borderDash: [2, 2],
						order: 11,
					},
				],
			},
			options: {
				responsive: true,
				plugins: {
					title: {
						display: true,
						text: `Статистика по складу: ${warehouseName}`,
						font: {
							size: 20,
							weight: 'bold',
						},
						padding: {
							top: 10,
							bottom: 30,
						},
					},
					legend: {
						display: true,
						position: 'top',
					},
				},
				scales: {
					x: {
						stacked: true,
						title: {
							display: true,
							text: 'Дата',
						},
					},
					y: {
						stacked: true,
						beginAtZero: true,
						title: {
							display: true,
							text: 'Количество (шт.)',
						},
					},
				},
			},
		};

		const configString = JSON.stringify(chartConfig);
		const encodedConfig = encodeURIComponent(configString);
		const chartUrl = `https://quickchart.io/chart?c=${encodedConfig}&width=800&height=400&format=png`;
		return chartUrl;
	}
}
