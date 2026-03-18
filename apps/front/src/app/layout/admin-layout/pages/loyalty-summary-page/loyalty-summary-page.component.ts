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
	CLIENTS_LOYALTY_SUMMARY,
	ClientLoyaltySummaryRow,
	ClientsLoyaltySummaryQueryResult,
} from './loyalty-summary-page.graphql';
import { Period } from '@ets/types/ts';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const LOYALTY_SUMMARY_COLUMNS: Any[] = [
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
		dataField: 'loyaltySummary.allAccrued',
		caption: 'Всего начислено',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'loyaltySummary.allSpent',
		caption: 'Всего списано',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'loyaltySummary.accruedForPeriod',
		caption: 'Начислено за период',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'loyaltySummary.spentForPeriod',
		caption: 'Списано за период',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'loyaltySummary.freeRemainder',
		caption: 'Свободный остаток',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'loyaltySummary.pointsToBurn',
		caption: 'Сумма сгорания',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{
		dataField: 'loyaltySummary.freeRemainderAfterBurn',
		caption: 'Свободный остаток после сгорания',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 0 },
		visible: true,
	},
	{ dataField: 'id', caption: 'id', dataType: 'number', visible: false },
	// Скрытая колонка «строка» — для custom group summary (DX в группах передаёт options.value только при указанном column)
	{
		dataField: '_row',
		caption: '',
		visible: false,
		allowGrouping: false,
		calculateCellValue: (row: Any) => row,
	},
];

/** Состояние для custom summary: уникальные компании и суммы по одному разу на компанию. */
interface LoyaltySummaryState {
	companyIds: Set<number>;
	allAccrued: number;
	allSpent: number;
	accruedForPeriod: number;
	spentForPeriod: number;
	freeRemainder: number;
	pointsToBurn: number;
	freeRemainderAfterBurn: number;
}

const CUSTOM_NAMES = {
	count: 'uniqueCompanyCount',
	allAccrued: 'sumAllAccruedByCompany',
	allSpent: 'sumAllSpentByCompany',
	accruedForPeriod: 'sumAccruedForPeriodByCompany',
	spentForPeriod: 'sumSpentForPeriodByCompany',
	freeRemainder: 'sumFreeRemainderByCompany',
	pointsToBurn: 'sumPointsToBurnByCompany',
	freeRemainderAfterBurn: 'sumFreeRemainderAfterBurnByCompany',
} as const;

/** Итоги по компаниям: кол-во уникальных компаний и суммы лояльности (по одному разу на companyId). Custom summary для total и для групп. */
function getLoyaltySummaryGridSummary(): Any {
	const stateByName: Record<string, LoyaltySummaryState> = {};
	function getState(name: string): LoyaltySummaryState {
		if (!stateByName[name]) {
			stateByName[name] = {
				companyIds: new Set(),
				allAccrued: 0,
				allSpent: 0,
				accruedForPeriod: 0,
				spentForPeriod: 0,
				freeRemainder: 0,
				pointsToBurn: 0,
				freeRemainderAfterBurn: 0,
			};
		}
		return stateByName[name];
	}
	return {
		calculateCustomSummary(options: Any) {
			const row = options.value ?? options.data;
			if (options.summaryProcess === 'start') {
				const s = getState(options.name);
				s.companyIds.clear();
				s.allAccrued =
					s.allSpent =
					s.accruedForPeriod =
					s.spentForPeriod =
					s.freeRemainder =
					s.pointsToBurn =
					s.freeRemainderAfterBurn =
						0;
				return;
			}
			if (options.summaryProcess === 'calculate' && row && typeof row === 'object') {
				const companyId = row.companyId ?? row.company?.id;
				if (companyId == null) return;
				const s = getState(options.name);
				if (!s.companyIds.has(companyId)) {
					s.companyIds.add(companyId);
					const ls = row.loyaltySummary ?? {};
					s.allAccrued += Number(ls.allAccrued) || 0;
					s.allSpent += Number(ls.allSpent) || 0;
					s.accruedForPeriod += Number(ls.accruedForPeriod) || 0;
					s.spentForPeriod += Number(ls.spentForPeriod) || 0;
					s.freeRemainder += Number(ls.freeRemainder) || 0;
					s.pointsToBurn += Number(ls.pointsToBurn) || 0;
					s.freeRemainderAfterBurn += Number(ls.freeRemainderAfterBurn) || 0;
				}
				return;
			}
			if (options.summaryProcess === 'finalize') {
				const s = getState(options.name);
				if (options.name === CUSTOM_NAMES.count) {
					options.totalValue = s.companyIds.size;
				} else if (options.name === CUSTOM_NAMES.allAccrued) {
					options.totalValue = s.allAccrued;
				} else if (options.name === CUSTOM_NAMES.allSpent) {
					options.totalValue = s.allSpent;
				} else if (options.name === CUSTOM_NAMES.accruedForPeriod) {
					options.totalValue = s.accruedForPeriod;
				} else if (options.name === CUSTOM_NAMES.spentForPeriod) {
					options.totalValue = s.spentForPeriod;
				} else if (options.name === CUSTOM_NAMES.freeRemainder) {
					options.totalValue = s.freeRemainder;
				} else if (options.name === CUSTOM_NAMES.pointsToBurn) {
					options.totalValue = s.pointsToBurn;
				} else if (options.name === CUSTOM_NAMES.freeRemainderAfterBurn) {
					options.totalValue = s.freeRemainderAfterBurn;
				}
			}
		},
		totalItems: [
			{
				summaryType: 'custom',
				name: CUSTOM_NAMES.count,
				showInColumn: 'company.name',
				displayFormat: 'Клиентов: {0}',
				valueFormat: '#,###',
			},
			{
				summaryType: 'custom',
				name: CUSTOM_NAMES.allAccrued,
				showInColumn: 'loyaltySummary.allAccrued',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				summaryType: 'custom',
				name: CUSTOM_NAMES.allSpent,
				showInColumn: 'loyaltySummary.allSpent',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				summaryType: 'custom',
				name: CUSTOM_NAMES.accruedForPeriod,
				showInColumn: 'loyaltySummary.accruedForPeriod',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				summaryType: 'custom',
				name: CUSTOM_NAMES.spentForPeriod,
				showInColumn: 'loyaltySummary.spentForPeriod',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				summaryType: 'custom',
				name: CUSTOM_NAMES.freeRemainder,
				showInColumn: 'loyaltySummary.freeRemainder',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				summaryType: 'custom',
				name: CUSTOM_NAMES.pointsToBurn,
				showInColumn: 'loyaltySummary.pointsToBurn',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
			{
				summaryType: 'custom',
				name: CUSTOM_NAMES.freeRemainderAfterBurn,
				showInColumn: 'loyaltySummary.freeRemainderAfterBurn',
				displayFormat: '{0}',
				valueFormat: '#,##0',
			},
		],
		groupItems: [
			{
				column: '_row',
				summaryType: 'custom',
				name: CUSTOM_NAMES.count,
				showInColumn: 'company.name',
				displayFormat: '{0}',
				valueFormat: '#,###',
				showInGroupFooter: true,
				alignByColumn: true,
			},
			{
				column: '_row',
				summaryType: 'custom',
				name: CUSTOM_NAMES.allAccrued,
				showInColumn: 'loyaltySummary.allAccrued',
				displayFormat: '{0}',
				valueFormat: '#,##0',
				showInGroupFooter: true,
				alignByColumn: true,
			},
			{
				column: '_row',
				summaryType: 'custom',
				name: CUSTOM_NAMES.allSpent,
				showInColumn: 'loyaltySummary.allSpent',
				displayFormat: '{0}',
				valueFormat: '#,##0',
				showInGroupFooter: true,
				alignByColumn: true,
			},
			{
				column: '_row',
				summaryType: 'custom',
				name: CUSTOM_NAMES.accruedForPeriod,
				showInColumn: 'loyaltySummary.accruedForPeriod',
				displayFormat: '{0}',
				valueFormat: '#,##0',
				showInGroupFooter: true,
				alignByColumn: true,
			},
			{
				column: '_row',
				summaryType: 'custom',
				name: CUSTOM_NAMES.spentForPeriod,
				showInColumn: 'loyaltySummary.spentForPeriod',
				displayFormat: '{0}',
				valueFormat: '#,##0',
				showInGroupFooter: true,
				alignByColumn: true,
			},
			{
				column: '_row',
				summaryType: 'custom',
				name: CUSTOM_NAMES.freeRemainder,
				showInColumn: 'loyaltySummary.freeRemainder',
				displayFormat: '{0}',
				valueFormat: '#,##0',
				showInGroupFooter: true,
				alignByColumn: true,
			},
			{
				column: '_row',
				summaryType: 'custom',
				name: CUSTOM_NAMES.pointsToBurn,
				showInColumn: 'loyaltySummary.pointsToBurn',
				displayFormat: '{0}',
				valueFormat: '#,##0',
				showInGroupFooter: true,
				alignByColumn: true,
			},
			{
				column: '_row',
				summaryType: 'custom',
				name: CUSTOM_NAMES.freeRemainderAfterBurn,
				showInColumn: 'loyaltySummary.freeRemainderAfterBurn',
				displayFormat: '{0}',
				valueFormat: '#,##0',
				showInGroupFooter: true,
				alignByColumn: true,
			},
		],
	};
}

@Component({
	selector: 'ets-loyalty-summary-page',
	standalone: true,
	imports: [AsyncPipe, DxDataGridExtendedComponent],
	templateUrl: './loyalty-summary-page.component.html',
	styleUrls: ['./loyalty-summary-page.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoyaltySummaryPageComponent implements OnInit {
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

	/** Строки — по клиентам; показатели лояльности общие на компанию. Итоги считаются в custom summary по companyId. */
	flattenRows(rows: ClientLoyaltySummaryRow[]): Any[] {
		return rows.map(row => ({
			id: row.id,
			companyId: row.companyId,
			company: row.company ?? { id: 0, name: '' },
			responsible: row.responsible ?? { id: 0, shortName: '' },
			department: row.department ?? { id: 0, title: '' },
			contractors: row.contractors ?? [],
			loyaltySummary: row.loyaltySummary ?? {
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
			.query<ClientsLoyaltySummaryQueryResult>({
				query: CLIENTS_LOYALTY_SUMMARY,
				variables: Object.keys(variables).length ? variables : undefined,
				fetchPolicy: 'network-only', // при «Обновить» и смене периода всегда запрос на бэкенд, не из кэша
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

	/** Обновить данные: при клике «Обновить» всегда отправляем запрос (если период не передан — берём период по умолчанию) */
	refreshCallback = (period: [Date, Date] | null): void => {
		this.loadData(period ?? this.getDefaultPeriod());
	};

	onPeriodChange(dates: [Date, Date] | null): void {
		if (dates && dates.length === 2) {
			this.loadData(dates);
		}
	}

	get columns(): Any[] {
		const base = [...LOYALTY_SUMMARY_COLUMNS];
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
				groupPanel: { visible: true },
				summary: getLoyaltySummaryGridSummary(),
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

	openCompanyPopup(data: ClientLoyaltySummaryRow | Any): void {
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
