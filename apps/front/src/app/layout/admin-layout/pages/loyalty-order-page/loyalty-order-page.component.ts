import { ChangeDetectionStrategy, Component, inject, TemplateRef, ViewChild } from '@angular/core';
import { ApplicationRef } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { AsyncPipe } from '@angular/common';
import { BehaviorSubject } from 'rxjs';
import { DxDataGridExtendedComponent } from '../../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ClientPanelComponent } from '../../../../components/admin/client-panel/client-panel.component';
import {
	LOYALTY_REPORT_ORDER_STAT,
	LoyaltyOrderStatRow,
	LoyaltyReportOrderStatQueryResult,
} from './loyalty-order-page.graphql';
import { Period } from '@ets/types/ts';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const LOYALTY_ORDER_COLUMNS_BASE: Any[] = [
	{
		dataField: 'company.name',
		caption: 'Компания название',
		dataType: 'string',
		visible: true,
	},
	{
		dataField: 'responsible.shortName',
		caption: 'Ответственный',
		dataType: 'string',
		visible: true,
	},
	{
		dataField: 'department.title',
		caption: 'Подразделение',
		dataType: 'string',
		visible: true,
	},
	{
		dataField: 'order.id',
		caption: 'Заказ',
		dataType: 'number',
		visible: true,
	},
	{
		dataField: 'order.dateCreate',
		caption: 'Дата заказа',
		dataType: 'datetime',
		visible: true,
	},
	{
		dataField: 'order.sumWirksam',
		caption: 'Сумма Wirksam',
		dataType: 'number',
		format: 'currency',
		visible: true,
	},
	{
		dataField: 'order.basketProgramMinSum',
		caption: 'Минимальная сумма корзины Wirksam',
		dataType: 'number',
		format: 'currency',
		visible: true,
	},
	{
		dataField: 'loyaltyProductParam.name',
		caption: 'Наименование',
		dataType: 'string',
		visible: true,
	},
	{
		dataField: 'loyaltyProductParam.param',
		caption: 'Параметр',
		dataType: 'string',
		visible: true,
	},
	{
		dataField: 'qty',
		caption: 'Количество',
		dataType: 'number',
		visible: true,
	},
	{
		dataField: 'price',
		caption: 'Списано в баллах',
		dataType: 'number',
		visible: true,
	},
	{
		dataField: 'currentPrice',
		caption: 'Текущая цена в баллах',
		dataType: 'number',
		visible: true,
	},
	{
		dataField: 'type',
		caption: 'Тип акции',
		dataType: 'string',
		visible: true,
		calculateCellValue: (row: Any) => (row?.type === 1 ? 'За баллы' : 'От суммы Wirksam'),
	},
	{ dataField: 'id', caption: 'id', dataType: 'number', visible: false },
];

/** Итоги внизу таблицы: сумма qty, кол-во позиций, от суммы Wirksam шт, за баллы шт, кол-во компаний. */
function getLoyaltyOrderSummary(): Any {
	return {
		calculateCustomSummary(options: Any) {
			if (options.name === 'SumWirksamCount') {
				if (options.summaryProcess === 'start') options.totalValue = 0;
				if (options.summaryProcess === 'calculate') {
					const raw = options.value?._raw ?? options.value;
					options.totalValue += raw?.type === 1 ? Number(raw?.qty) || 0 : 0;
				}
			} else if (options.name === 'LoyaltyCount') {
				if (options.summaryProcess === 'start') options.totalValue = 0;
				if (options.summaryProcess === 'calculate') {
					const raw = options.value?._raw ?? options.value;
					options.totalValue += raw?.type === 2 ? Number(raw?.qty) || 0 : 0;
				}
			}
		},
		totalItems: [
			{
				column: 'qty',
				summaryType: 'sum',
				showInColumn: 'qty',
				displayFormat: 'Штук кол-во: {0}',
			},
			{
				column: 'qty',
				summaryType: 'count',
				showInColumn: 'qty',
				displayFormat: 'Позиций кол-во: {0}',
			},
			{
				summaryType: 'custom',
				name: 'SumWirksamCount',
				showInColumn: 'type',
				displayFormat: 'От суммы Wirksam шт: {0}',
			},
			{
				summaryType: 'custom',
				name: 'LoyaltyCount',
				showInColumn: 'type',
				displayFormat: 'За баллы шт: {0}',
			},
			{
				column: 'company.name',
				summaryType: 'count',
				showInColumn: 'company.name',
				displayFormat: '{0}',
			},
		],
	};
}

@Component({
	selector: 'ets-loyalty-order-page',
	standalone: true,
	imports: [AsyncPipe, DxDataGridExtendedComponent],
	templateUrl: './loyalty-order-page.component.html',
	styleUrls: ['./loyalty-order-page.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoyaltyOrderPageComponent {
	@ViewChild('companyNameTpl', { static: true }) companyNameTpl!: TemplateRef<Any>;

	private appRef = inject(ApplicationRef);
	private apollo = inject(Apollo);
	private popupDynamicLayout = inject(PopupDynamicLayoutService);

	/** Данные таблицы (плоский массив для DX: вложенные объекты развёрнуты в плоские поля). */
	loyaltyOrderData$ = new BehaviorSubject<Any[]>([]);
	loading$ = new BehaviorSubject<boolean>(false);

	/** Экземпляр DX-грида. */
	private dxInstance: Any = null;

	/** Подсказка периода по умолчанию для календаря (текущий месяц). */
	readonly periodHint = Period.THIS_MONTH;

	/** Период по умолчанию: текущий месяц. */
	getDefaultPeriod(): [Date, Date] {
		const now = new Date();
		const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
		const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
		return [start, end];
	}

	/** Преобразует ответ GraphQL в строки для DataGrid с вложенными объектами (company, responsible, department, order, loyaltyProductParam) для корректного отображения в колонках. */
	flattenRows(rows: LoyaltyOrderStatRow[]): Any[] {
		return rows.map(row => {
			const order = {
				id: row.orderId,
				dateCreate: row.orderDateCreate,
				sumWirksam: row.orderSumWirksam,
				basketProgramMinSum: row.basketProgramMinSum,
			};
			const company = {
				id: row.company?.id ?? row.companyId,
				name: row.company?.name ?? '',
			};
			const responsible = {
				id: row.responsible?.id ?? row.responsibleId,
				shortName: row.responsible?.shortName ?? '',
			};
			const department = {
				id: row.department?.id ?? row.departmentId,
				title: row.department?.title ?? '',
			};
			const loyaltyProductParam = {
				id: row.loyaltyProductParam?.id ?? row.loyaltyProductParamId,
				name: row.loyaltyProductParam?.name ?? '',
				param: row.loyaltyProductParam?.param ?? '',
			};
			return {
				id: row.id,
				price: row.price,
				currentPrice: row.currentPrice,
				qty: row.qty,
				type: row.type,
				company,
				responsible,
				department,
				order,
				loyaltyProductParam,
				_raw: row,
			};
		});
	}

	loadData(period: [Date, Date] | null): void {
		if (!period || period.length !== 2) {
			this.loyaltyOrderData$.next([]);
			this.loading$.next(false);
			return;
		}
		this.loading$.next(true);
		const periodStr: [string, string] = [
			period[0].toISOString().slice(0, 10),
			period[1].toISOString().slice(0, 10),
		];
		this.apollo
			.query<LoyaltyReportOrderStatQueryResult>({
				query: LOYALTY_REPORT_ORDER_STAT,
				variables: { period: periodStr },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: res => {
					const list = res.data?.loyaltyReportOrderStat ?? [];
					this.loyaltyOrderData$.next(this.flattenRows(list));
					this.loading$.next(false);
				},
				error: () => {
					this.loyaltyOrderData$.next([]);
					this.loading$.next(false);
				},
			});
	}

	/** Callback для кнопки «Обновить»: при отсутствии периода берём период по умолчанию. */
	refreshCallback = (period: [Date, Date] | null): void => {
		this.loadData(period ?? this.getDefaultPeriod());
	};

	/** При смене периода в календаре — сразу запрашиваем данные (без нажатия «Обновить»). */
	onPeriodChange(dates: [Date, Date] | null): void {
		if (dates && dates.length === 2) {
			this.loadData(dates);
		}
	}

	/** Колонки с шаблоном для названия компании (ссылка). */
	get loyaltyOrderColumns(): Any[] {
		const base = [...LOYALTY_ORDER_COLUMNS_BASE];
		const companyCol = base.find(c => c.dataField === 'company.name');
		if (companyCol && this.companyNameTpl) {
			companyCol.cellTpl = this.companyNameTpl;
		}
		return base;
	}

	onDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		this.dxInstance = dx;
		setTimeout(() => {
			dx.option({
				toolbar: { visible: true },
				columns: this.loyaltyOrderColumns,
				dataSource: this.loyaltyOrderData$.value,
				keyExpr: 'id',
				groupPanel: { visible: false },
				summary: getLoyaltyOrderSummary(),
				onCellPrepared: (cell: Any) => {
					const container = cell.cellElement;
					if (!container || cell.rowType !== 'data') return;
					if (cell.column?.cellTpl) {
						container.innerHTML = '';
						const viewRef = cell.column.cellTpl.createEmbeddedView({
							$implicit: cell.data?._raw ?? cell.data,
							displayValue: cell.displayValue ?? cell.value,
							value: cell.value,
							rowType: cell.rowType,
							data: cell.data?._raw ?? cell.data,
						});
						this.appRef.attachView(viewRef);
						viewRef.rootNodes.forEach((node: Any) => container.appendChild(node));
					}
				},
			});
			this.loyaltyOrderData$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}

	/** Открыть попап компании по клику на название. */
	openCompanyPopup(data: LoyaltyOrderStatRow | Any): void {
		const companyId = data?.company?.id ?? data?.companyId ?? data?.['company.id'];
		if (companyId == null) return;
		this.popupDynamicLayout.addPopup(
			ClientPanelComponent,
			{
				title: `Компания ${data?.company?.name ?? data?.['company.name'] ?? ''}`,
				hideOnOutsideClick: false,
				resizeEnabled: true,
				width: '1000px',
				height: '90vh',
			},
			{ companyId: Number(companyId) },
		);
	}
}
