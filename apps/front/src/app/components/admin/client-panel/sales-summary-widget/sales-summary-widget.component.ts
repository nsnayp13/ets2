import {
	ChangeDetectionStrategy,
	Component,
	effect,
	inject,
	input,
	model,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
// Закомментирован импорт для графика
// import { NgxEchartsModule } from 'ngx-echarts';
// import type { BarSeriesOption } from 'echarts/charts';
// import type { GridComponentOption, TooltipComponentOption } from 'echarts/components';
// import type { ComposeOption } from 'echarts/core';
import { Apollo, gql } from 'apollo-angular';
import {
	GroupBy,
	type RealizationSummaryFilterInput,
	type SaleSummary,
} from '@common/back-gql/graphql';
import { Card } from 'primeng/card';
import { SelectButtonModule } from 'primeng/selectbutton';
import { Select } from 'primeng/select';
import { TooltipModule } from 'primeng/tooltip';
import { LoggerService } from '../../../../core/services/logger.service';

interface SalesSummaryResponse {
	summary: SaleSummary[];
}

interface MappedMonthData {
	month: string;
	sum: number;
	height: number;
	date: Date;
	isMax?: boolean;
}

// Закомментирован тип для графика
// type SalesSummaryChartOption = ComposeOption<
// 	BarSeriesOption | GridComponentOption | TooltipComponentOption
// >;

@Component({
	selector: 'ets-sales-summary-widget',
	standalone: true,
	imports: [CommonModule, FormsModule, Card, SelectButtonModule, Select, TooltipModule], // Убран NgxEchartsModule
	templateUrl: './sales-summary-widget.component.html',
	styleUrls: ['./sales-summary-widget.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalesSummaryWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);

	// Входные параметры компонента (как в address-create-form)
	readonly componentProps = input<{ id?: number; clientId?: number } | undefined>(undefined);

	currentMonthSum = signal<number>(0); // Сумма за текущий месяц
	yearSum = signal<number>(0); // Сумма за год (последние 12 месяцев)
	isLoading = signal<boolean>(true);
	mappedMonthData = signal<MappedMonthData[]>([]); // Данные для отображения столбцов
	clientCreatedAt = signal<Date | null>(null); // Дата создания клиента

	// Опции для SelectButton (выбор бренда)
	stateOptions = [
		{ label: 'Все бренды', value: 'all' },
		{ label: 'Wirksam', value: 'wirksam' },
	];

	// Выбранное значение бренда (model для двустороннего связывания с ngModel)
	value = model<string>('all');

	// ID бренда Wirksam
	private readonly WIRKSAM_BRAND_ID = 344903;

	// Флаги для предотвращения бесконечных запросов
	private _isLoadingData = false;
	private _lastLoadedBrand: string | undefined;
	private _lastLoadedClientId: number | undefined;

	// Эффект для перезапроса данных при изменении выбора бренда
	// Инициализируем в контексте инъекции (как поле класса)
	private readonly dataChangeEffect = effect(() => {
		const selectedBrand = this.value();
		const props = this.componentProps();
		const clientId = props?.clientId ?? props?.id;

		// Проверяем, изменились ли параметры загрузки
		const brandChanged = this._lastLoadedBrand !== selectedBrand;
		const clientIdChanged = this._lastLoadedClientId !== clientId;

		// Загружаем данные только если параметры изменились и нет активного запроса
		if ((brandChanged || clientIdChanged) && !this._isLoadingData) {
			this.loadData(selectedBrand);
		}
	});

	// Закомментированы опции графика
	// chartOptions: SalesSummaryChartOption = {
	// 	grid: { left: 0, right: 0, top: 10, bottom: 20, containLabel: true },
	// 	xAxis: {
	// 		type: 'category',
	// 		data: [],
	// 		axisLabel: { fontSize: 10, rotate: 40 },
	// 	},
	// 	yAxis: {
	// 		type: 'value',
	// 		axisLabel: { fontSize: 10 },
	// 	},
	// 	series: [
	// 		{
	// 			type: 'bar',
	// 			data: [],
	// 			itemStyle: {
	// 				color: '#38bdf8',
	// 			},
	// 			barWidth: '60%',
	// 		},
	// 	],
	// 	tooltip: {
	// 		trigger: 'axis',
	// 		valueFormatter: (value: unknown) => `${value} ₽`,
	// 	},
	// };

	private async loadClientCreatedAt(clientId: number): Promise<Date | null> {
		try {
			const result = await this.apollo
				.query<{ client: { id: number; createdAt: Date } | null }>({
					query: GET_CLIENT_CREATED_AT,
					variables: { id: clientId },
					fetchPolicy: 'cache-first',
				})
				.toPromise();

			return result?.data?.client?.createdAt ? new Date(result.data.client.createdAt) : null;
		} catch {
			return null;
		}
	}

	private loadData(selectedBrand: string): void {
		// Предотвращаем параллельные запросы
		if (this._isLoadingData) {
			return;
		}

		const props = this.componentProps();
		const clientId = props?.clientId ?? props?.id;

		// Обновляем флаги перед загрузкой
		this._isLoadingData = true;
		this._lastLoadedBrand = selectedBrand;
		this._lastLoadedClientId = clientId;
		const now = new Date();

		// Загружаем дату создания клиента и затем данные продаж
		this.loadClientCreatedAt(clientId ?? 0).then(createdAt => {
			if (createdAt) {
				this.clientCreatedAt.set(createdAt);
			}

			// Период: от даты создания клиента или максимум 12 месяцев назад (всегда за год)
			const endOfCurrentMonth = new Date(
				now.getFullYear(),
				now.getMonth() + 1,
				0,
				23,
				59,
				59,
				999,
			);
			const periodEnd = endOfCurrentMonth;

			// Вычисляем начало периода: от даты создания клиента или максимум 12 месяцев назад
			const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
			const maxMonthsBack = 12; // Максимум 12 месяцев
			const maxPeriodStart = new Date(
				startOfCurrentMonth.getFullYear(),
				startOfCurrentMonth.getMonth() - (maxMonthsBack - 1), // -11 потому что включаем текущий месяц
				1,
			);

			let periodStart: Date;
			if (createdAt && createdAt > maxPeriodStart) {
				// Используем дату создания клиента, если она позже чем 12 месяцев назад
				periodStart = new Date(createdAt.getFullYear(), createdAt.getMonth(), 1);
			} else {
				// Используем максимум 12 месяцев назад
				periodStart = maxPeriodStart;
			}

			this.loadSalesData(periodStart, periodEnd, selectedBrand, clientId);
		});
	}

	private loadSalesData(
		periodStart: Date,
		periodEnd: Date,
		selectedBrand: string,
		clientId: number | undefined,
	): void {
		const filter: RealizationSummaryFilterInput = {
			// Фильтр по периоду (текущий месяц или последние 13 месяцев)
			period: [periodStart.toISOString(), periodEnd.toISOString()],
			// Группировка по месяцу (как в примере)
			groupBy: [GroupBy.Month],
			// Фильтр по клиенту (clientIds)
			...(clientId != null ? { clientIds: [clientId] } : {}),
			// Фильтр по бренду (если выбран конкретный бренд)
			...(selectedBrand === 'wirksam' ? { brandIds: [this.WIRKSAM_BRAND_ID] } : {}),
		};

		this.isLoading.set(true);

		this.apollo
			.query<SalesSummaryResponse>({
				query: GET_SALES_SUMMARY,
				variables: { filter },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const summary = result.data?.summary ?? [];

					const values = summary.map(s => s.sum ?? 0);

					// Вычисляем сумму за весь период (год)
					const calculatedYearSum = values.reduce((acc, v) => acc + v, 0);
					this.yearSum.set(calculatedYearSum);

					// Вычисляем сумму за текущий месяц
					const now = new Date();
					const currentMonth = now.getMonth();
					const currentYear = now.getFullYear();
					const calculatedCurrentMonthSum = summary
						.filter(s => {
							if (!s.month) return false;
							const date = new Date(s.month);
							return (
								date.getMonth() === currentMonth &&
								date.getFullYear() === currentYear
							);
						})
						.reduce((acc, s) => acc + (s.sum ?? 0), 0);

					this.currentMonthSum.set(calculatedCurrentMonthSum);

					// Закомментирован код для графика
					// this.chartOptions = {
					// 	...this.chartOptions,
					// 	xAxis: { ...this.chartOptions.xAxis, data: labels },
					// 	series: [
					// 		{
					// 			...(Array.isArray(this.chartOptions.series) &&
					// 			this.chartOptions.series[0]
					// 				? this.chartOptions.series[0]
					// 				: { type: 'bar' }),
					// 			data: values,
					// 		},
					// 	],
					// };

					// Обрабатываем данные для HTML столбцов с учетом даты создания клиента
					const filledData = this.fillMissingMonths(summary, periodStart, periodEnd);
					const mappedData = this.mapData(filledData);
					this.mappedMonthData.set(mappedData);

					this.isLoading.set(false);
					this._isLoadingData = false;
				},
				error: (error: unknown) => {
					this.logger.error('[SalesSummaryWidget] GraphQL Error:', error);
					this.isLoading.set(false);
					this._isLoadingData = false;
				},
			});
	}

	/**
	 * Заполняет недостающие месяцы нулевыми значениями
	 * Начинает с даты создания клиента или максимум 12 месяцев назад
	 */
	fillMissingMonths(
		data: SaleSummary[],
		periodStart: Date,
		periodEnd: Date,
	): Array<{ month: string; sum: number }> {
		const allMonths: Array<{ month: string; sum: number }> = [];
		const tempDate = new Date(periodStart);

		// Ограничиваем максимум 12 месяцами
		const maxMonths = 12;
		let monthCount = 0;

		while (tempDate <= periodEnd && monthCount < maxMonths) {
			const year = tempDate.getFullYear();
			const month = (tempDate.getMonth() + 1).toString().padStart(2, '0');
			const monthStr = `${year}-${month}-01`;

			allMonths.push({
				month: monthStr,
				sum: 0,
			});

			tempDate.setMonth(tempDate.getMonth() + 1);
			monthCount++;
		}

		const dataMap = new Map<string, number>();
		data.forEach(item => {
			if (item.month) {
				dataMap.set(item.month, item.sum ?? 0);
			}
		});

		const result = allMonths.map(monthData => {
			const sum = dataMap.get(monthData.month) ?? 0;
			return { ...monthData, sum };
		});

		return result;
	}

	/**
	 * Преобразует данные для отображения столбцов
	 */
	mapData(data: Array<{ month: string; sum: number }>): MappedMonthData[] {
		const maxValue = data.reduce((acc, curr) => (curr.sum > acc ? curr.sum : acc), 0);

		const mappedData: MappedMonthData[] = data.map(item => ({
			month: item.month,
			sum: item.sum,
			height: maxValue > 0 ? Math.round((item.sum / maxValue) * 100) : 0,
			date: new Date(item.month),
			isMax: false,
		}));

		if (maxValue > 0) {
			const maxIndex = mappedData.findIndex(i => i.sum === maxValue);
			if (maxIndex >= 0) {
				mappedData[maxIndex].isMax = true;
			}
		}

		return mappedData;
	}

	/**
	 * Получает название месяца для отображения
	 */
	getLabel(date: Date | string): string {
		const months = [
			'янв',
			'фев',
			'мар',
			'апр',
			'май',
			'июн',
			'июл',
			'авг',
			'сен',
			'окт',
			'ноя',
			'дек',
		];
		const d = typeof date === 'string' ? new Date(date) : date;
		return months[d.getMonth()] + ' ' + d.getFullYear();
	}

	/**
	 * Получает текст для tooltip столбца
	 */
	getTooltipText(column: MappedMonthData): string {
		return `${this.getLabel(column.date)}, ${column.sum.toLocaleString('ru-RU')} ₽`;
	}
}

const GET_SALES_SUMMARY = gql`
	query GetSalesSummary($filter: RealizationSummaryFilterInput!) {
		summary(filter: $filter) {
			month
			sum
		}
	}
`;

const GET_CLIENT_CREATED_AT = gql`
	query GetClientCreatedAt($id: Int!) {
		client(id: $id) {
			id
			createdAt
		}
	}
`;
