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
import { NgxEchartsModule } from 'ngx-echarts';
import type { BarSeriesOption } from 'echarts/charts';
import type { GridComponentOption, TooltipComponentOption } from 'echarts/components';
import type { ComposeOption } from 'echarts/core';
import { Apollo, gql } from 'apollo-angular';
import {
	GroupBy,
	type RealizationSummaryFilterInput,
	type SaleSummary,
} from '@common/back-gql/graphql';
import { Card } from 'primeng/card';
import { SelectButtonModule } from 'primeng/selectbutton';
import { Select } from 'primeng/select';
import { LoggerService } from '../../../../core/services/logger.service';

interface SalesSummaryResponse {
	summary: SaleSummary[];
}

type SalesSummaryChartOption = ComposeOption<
	BarSeriesOption | GridComponentOption | TooltipComponentOption
>;

@Component({
	selector: 'ets-sales-summary-widget',
	standalone: true,
	imports: [CommonModule, FormsModule, NgxEchartsModule, Card, SelectButtonModule, Select],
	templateUrl: './sales-summary-widget.component.html',
	styleUrls: ['./sales-summary-widget.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalesSummaryWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);

	// Входные параметры компонента (как в address-create-form)
	readonly componentProps = input<{ id?: number; clientId?: number } | undefined>(undefined);

	totalSum = signal<number>(0); // Отображаемая сумма (зависит от выбранного периода)
	currentMonthSum = signal<number>(0); // Сумма за текущий месяц
	yearSum = signal<number>(0); // Сумма за весь год
	isLoading = signal<boolean>(true);

	// Опции для SelectButton (выбор бренда)
	stateOptions = [
		{ label: 'Все бренды', value: 'all' },
		{ label: 'Wirksam', value: 'wirksam' },
	];

	// Опции для SelectButton (выбор периода)
	periodOptions = [
		{ label: 'за год', value: 'year' },
		{ label: 'в этом месяце', value: 'month' },
	];

	// Выбранное значение бренда (model для двустороннего связывания с ngModel)
	value = model<string>('all');

	// Выбранный период (месяц или год) - по умолчанию год
	selectedPeriod = model<string>('year');

	// ID бренда Wirksam
	private readonly WIRKSAM_BRAND_ID = 344903;

	// Флаги для предотвращения бесконечных запросов
	private _isLoadingData = false;
	private _lastLoadedBrand: string | undefined;
	private _lastLoadedPeriod: string | undefined;
	private _lastLoadedClientId: number | undefined;

	// Эффект для перезапроса данных при изменении выбора бренда или периода
	// Инициализируем в контексте инъекции (как поле класса)
	private readonly dataChangeEffect = effect(() => {
		const selectedBrand = this.value();
		const selectedPeriod = this.selectedPeriod();
		const props = this.componentProps();
		const clientId = props?.clientId ?? props?.id;

		// Проверяем, изменились ли параметры загрузки
		const brandChanged = this._lastLoadedBrand !== selectedBrand;
		const periodChanged = this._lastLoadedPeriod !== selectedPeriod;
		const clientIdChanged = this._lastLoadedClientId !== clientId;

		// Загружаем данные только если параметры изменились и нет активного запроса
		if ((brandChanged || periodChanged || clientIdChanged) && !this._isLoadingData) {
			this.loadData(selectedBrand, selectedPeriod);
		}
	});

	chartOptions: SalesSummaryChartOption = {
		grid: { left: 0, right: 0, top: 10, bottom: 20, containLabel: true },
		xAxis: {
			type: 'category',
			data: [],
			axisLabel: { fontSize: 10, rotate: 40 },
		},
		yAxis: {
			type: 'value',
			axisLabel: { fontSize: 10 },
		},
		series: [
			{
				type: 'bar',
				data: [],
				itemStyle: {
					color: '#38bdf8',
				},
				barWidth: '60%',
			},
		],
		tooltip: {
			trigger: 'axis',
			valueFormatter: (value: unknown) => `${value} ₽`,
		},
	};

	private loadData(selectedBrand: string, selectedPeriod: string): void {
		// Предотвращаем параллельные запросы
		if (this._isLoadingData) {
			return;
		}

		const props = this.componentProps();
		const clientId = props?.clientId ?? props?.id;

		// Обновляем флаги перед загрузкой
		this._isLoadingData = true;
		this._lastLoadedBrand = selectedBrand;
		this._lastLoadedPeriod = selectedPeriod;
		this._lastLoadedClientId = clientId;
		const now = new Date();

		// Определяем период в зависимости от выбранного значения
		let periodStart: Date;
		let periodEnd: Date;

		if (selectedPeriod === 'month') {
			// Период: текущий месяц
			periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
			periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
		} else {
			// Период: текущий год (с 1 января по 31 декабря)
			periodStart = new Date(now.getFullYear(), 0, 1);
			periodEnd = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
		}

		const filter: RealizationSummaryFilterInput = {
			// Фильтр по периоду (месяц или год)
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

					// Метки строим по месяцу (формат: "2025-01", "2025-02" и т.д.)
					const labels = summary.map(s => {
						if (s.month) {
							// Преобразуем месяц в читаемый формат
							const date = new Date(s.month);
							return date.toLocaleDateString('ru-RU', {
								month: 'short',
								year: 'numeric',
							});
						}
						return '—';
					});
					const values = summary.map(s => s.sum ?? 0);

					// Вычисляем сумму за период
					const calculatedSum = values.reduce((acc, v) => acc + v, 0);

					if (selectedPeriod === 'month') {
						// Если выбран месяц - это и есть сумма за текущий месяц
						this.currentMonthSum.set(calculatedSum);
						this.totalSum.set(calculatedSum);
					} else {
						// Если выбран год - вычисляем сумму за весь год и за текущий месяц
						this.yearSum.set(calculatedSum);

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
						this.totalSum.set(calculatedSum);
					}

					this.chartOptions = {
						...this.chartOptions,
						xAxis: { ...this.chartOptions.xAxis, data: labels },
						series: [
							{
								...(Array.isArray(this.chartOptions.series) &&
								this.chartOptions.series[0]
									? this.chartOptions.series[0]
									: { type: 'bar' }),
								data: values,
							},
						],
					};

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
}

const GET_SALES_SUMMARY = gql`
	query GetSalesSummary($filter: RealizationSummaryFilterInput!) {
		summary(filter: $filter) {
			month
			sum
		}
	}
`;
