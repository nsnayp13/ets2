import {
	ChangeDetectionStrategy,
	Component,
	inject,
	OnInit,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { ApplicationRef } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { AsyncPipe } from '@angular/common';
import { BehaviorSubject } from 'rxjs';
import { DxDataGridExtendedComponent } from '../../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ClientPanelComponent } from '../../../../components/admin/client-panel/client-panel.component';
import {
	CLIENTS_OZON_SUMMARY,
	ClientOzonSummaryRow,
	ClientsOzonSummaryQueryResult,
} from './ozon-summary-page.graphql';
import { Period } from '@ets/types/ts';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const OZON_SUMMARY_COLUMNS: Any[] = [
	{ dataField: 'company.name', caption: 'Компания', dataType: 'string', visible: true },
	{
		dataField: 'responsible.shortName',
		caption: 'Ответственный',
		dataType: 'string',
		visible: true,
	},
	{ dataField: 'department.title', caption: 'Подразделение', dataType: 'string', visible: true },
	{
		dataField: 'problem',
		caption: 'Проблема',
		dataType: 'string',
		visible: true,
		calculateCellValue: (row: Any) => {
			const contractors = row?.contractors ?? [];
			const names = [
				...new Set(
					(contractors as Any[]).map((c: Any) => c?.statusDebt?.name).filter(Boolean),
				),
			];
			return names.length ? names.join(', ') : '';
		},
	},
	{
		dataField: 'ozonSummary.allAccrued',
		caption: 'Всего начислено',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'ozonSummary.allSpent',
		caption: 'Всего списано',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'ozonSummary.accruedForPeriod',
		caption: 'Начислено за период',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'ozonSummary.spentForPeriod',
		caption: 'Списано за период',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'ozonSummary.freeRemainder',
		caption: 'Свободный остаток',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'ozonSummary.pointsToBurn',
		caption: 'Сумма сгорания',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'ozonSummary.freeRemainderAfterBurn',
		caption: 'Свободный остаток после сгорания',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{ dataField: 'id', caption: 'id', dataType: 'number', visible: false },
];

/** Итоги: количество клиентов и суммы по колонкам Ozon (одна строка = один клиент, без группировки). */
function getOzonSummaryGridSummary(): Any {
	return {
		totalItems: [
			{
				column: 'company.name',
				summaryType: 'count',
				showInColumn: 'company.name',
				displayFormat: 'Клиентов: {0}',
				valueFormat: '#,###',
			},
			{
				column: 'ozonSummary.allAccrued',
				summaryType: 'sum',
				showInColumn: 'ozonSummary.allAccrued',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				column: 'ozonSummary.allSpent',
				summaryType: 'sum',
				showInColumn: 'ozonSummary.allSpent',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				column: 'ozonSummary.accruedForPeriod',
				summaryType: 'sum',
				showInColumn: 'ozonSummary.accruedForPeriod',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				column: 'ozonSummary.spentForPeriod',
				summaryType: 'sum',
				showInColumn: 'ozonSummary.spentForPeriod',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				column: 'ozonSummary.freeRemainder',
				summaryType: 'sum',
				showInColumn: 'ozonSummary.freeRemainder',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				column: 'ozonSummary.pointsToBurn',
				summaryType: 'sum',
				showInColumn: 'ozonSummary.pointsToBurn',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				column: 'ozonSummary.freeRemainderAfterBurn',
				summaryType: 'sum',
				showInColumn: 'ozonSummary.freeRemainderAfterBurn',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
		],
	};
}

@Component({
	selector: 'ets-ozon-summary-page',
	standalone: true,
	imports: [AsyncPipe, DxDataGridExtendedComponent],
	templateUrl: './ozon-summary-page.component.html',
	styleUrls: ['./ozon-summary-page.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OzonSummaryPageComponent implements OnInit {
	@ViewChild('companyNameTpl', { static: true }) companyNameTpl!: TemplateRef<Any>;

	private appRef = inject(ApplicationRef);
	private apollo = inject(Apollo);
	private popupDynamicLayout = inject(PopupDynamicLayoutService);

	data$ = new BehaviorSubject<Any[]>([]);
	loading$ = new BehaviorSubject<boolean>(false);
	private dxInstance: Any = null;

	readonly periodHint = Period.THIS_MONTH;

	getDefaultPeriod(): [Date, Date] {
		const now = new Date();
		const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
		const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
		return [start, end];
	}

	ngOnInit(): void {
		this.loadData(this.getDefaultPeriod());
	}

	flattenRows(rows: ClientOzonSummaryRow[]): Any[] {
		return rows.map(row => ({
			id: row.id,
			companyId: row.companyId,
			company: row.company ?? { id: 0, name: '' },
			responsible: row.responsible ?? { id: 0, shortName: '' },
			department: row.department ?? { id: 0, title: '' },
			contractors: row.contractors ?? [],
			ozonSummary: row.ozonSummary ?? {
				allAccrued: 0,
				allSpent: 0,
				accruedForPeriod: 0,
				spentForPeriod: 0,
				freeRemainder: 0,
				pointsToBurn: 0,
				freeRemainderAfterBurn: 0,
			},
			_raw: row,
		}));
	}

	loadData(period: [Date, Date] | null): void {
		this.loading$.next(true);
		const variables: { period?: [string, string] } = {};
		if (period && period.length === 2) {
			variables.period = [period[0].toISOString(), period[1].toISOString()];
		}
		this.apollo
			.query<ClientsOzonSummaryQueryResult>({
				query: CLIENTS_OZON_SUMMARY,
				variables: Object.keys(variables).length ? variables : undefined,
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: res => {
					const list = res.data?.clients ?? [];
					this.data$.next(this.flattenRows(list));
					this.loading$.next(false);
				},
				error: () => {
					this.data$.next([]);
					this.loading$.next(false);
				},
			});
	}

	refreshCallback = (period: [Date, Date] | null): void => {
		this.loadData(period ?? this.getDefaultPeriod());
	};

	onPeriodChange(dates: [Date, Date] | null): void {
		if (dates && dates.length === 2) {
			this.loadData(dates);
		}
	}

	get columns(): Any[] {
		const base = [...OZON_SUMMARY_COLUMNS];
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
				columns: this.columns,
				dataSource: this.data$.value,
				keyExpr: 'id',
				groupPanel: { visible: false },
				summary: getOzonSummaryGridSummary(),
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
			this.data$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}

	openCompanyPopup(data: ClientOzonSummaryRow | Any): void {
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
