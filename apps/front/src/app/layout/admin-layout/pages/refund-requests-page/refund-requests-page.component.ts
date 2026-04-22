import {
	ApplicationRef,
	ChangeDetectionStrategy,
	Component,
	TemplateRef,
	ViewChild,
	inject,
} from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { BehaviorSubject, forkJoin } from 'rxjs';
import { Period } from '@ets/types/ts';
import { DxDataGridExtendedComponent } from '../../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import {
	ADMIN_REFUND_REQUESTS,
	AdminRefundRequestRow,
	AdminRefundRequestsQueryResult,
} from './refund-requests-page.graphql';
import { RefundRequestDetailComponent } from '../../../site-layout/pages/refund-detail-page/refund-request-detail.component';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const ADMIN_REFUND_REQUEST_STATUS_IDS = [2, 4, 8];

function refundQualitySubtypeGridLabel(v: string | null | undefined): string {
	if (v == null || v === '') {
		return '';
	}
	const s = String(v).toUpperCase();
	if (s.includes('BEFORE')) {
		return 'До установки';
	}
	if (s.includes('AFTER')) {
		return 'После установки';
	}
	return '';
}

function refundDeliverToWarehouseGridLabel(v: boolean | null | undefined): string {
	if (v === true) {
		return 'Везём на склад';
	}
	if (v === false) {
		return 'Не везём';
	}
	return '';
}

const REFUND_COLUMNS: Any[] = [
	{
		dataField: 'dateCreate',
		caption: 'Дата создания',
		dataType: 'date',
		format: 'dd.MM.yyyy',
		visible: true,
		sortOrder: 'desc',
		sortIndex: 0,
	},
	{ dataField: 'id', caption: 'ID возврата', dataType: 'number', visible: true, width: 110 },
	{ dataField: 'status.name', caption: 'Статус', dataType: 'string', visible: true },
	{
		name: 'deliverToWarehouseDisplay',
		caption: 'Везти на склад или нет',
		dataType: 'string',
		visible: true,
		width: 170,
		calculateCellValue: (row: Any) =>
			refundDeliverToWarehouseGridLabel(row?.deliverToWarehouse),
	},
	{
		dataField: 'responsible.shortName',
		caption: 'Ответственный',
		dataType: 'string',
		visible: true,
	},
	{ dataField: 'documentNumber', caption: 'Номер документа', dataType: 'string', visible: true },
	{
		dataField: 'documentDate',
		caption: 'Дата документа',
		dataType: 'date',
		format: 'dd.MM.yyyy',
		visible: true,
	},
	{ dataField: 'contractor.title', caption: 'Контрагент', dataType: 'string', visible: true },
	{ dataField: 'brand.name', caption: 'Производитель', dataType: 'string', visible: true },
	{ dataField: 'contactFullName', caption: 'Контактное лицо', dataType: 'string', visible: true },
	{ dataField: 'reason.name', caption: 'Причина', dataType: 'string', visible: true },
	{
		name: 'qualitySubtypeDisplay',
		caption: 'Качество: до / после установки',
		dataType: 'string',
		visible: true,
		width: 200,
		calculateCellValue: (row: Any) => refundQualitySubtypeGridLabel(row?.qualitySubtype),
	},
	{ dataField: 'qty', caption: 'Кол-во', dataType: 'number', visible: true },
	{
		dataField: 'sumTotal',
		caption: 'Сумма',
		dataType: 'number',
		format: { type: 'fixedPoint', precision: 2 },
		visible: true,
	},
	{
		dataField: 'actionOpen',
		caption: '',
		dataType: 'string',
		visible: true,
		allowFiltering: false,
		allowSorting: false,
		width: 150,
	},
];

function getRefundGridSummary(): Any {
	return {
		totalItems: [
			{
				name: 'totalsText',
				summaryType: 'custom',
				showInColumn: 'dateCreate',
				displayFormat: '{0}',
			},
		],
		calculateCustomSummary: (options: Any) => {
			if (options.name !== 'totalsText') return;
			if (options.summaryProcess === 'start') {
				options.totalValue = {
					recordsCount: 0,
					qtyTotal: 0,
					sumTotal: 0,
					qualitySum: 0,
					noNeedSum: 0,
				};
				return;
			}
			if (options.summaryProcess === 'calculate') {
				const row = (options.value ?? options.data) as Any;
				const reason = String(row?.reason?.name ?? '').toLowerCase();
				const qty = Number(row?.qty) || 0;
				const lineSum = Number(row?.sumTotal) || 0;
				options.totalValue.recordsCount += 1;
				options.totalValue.qtyTotal += qty;
				options.totalValue.sumTotal += lineSum;
				if (reason.includes('качеств')) options.totalValue.qualitySum += lineSum;
				if (reason.includes('нет потреб')) options.totalValue.noNeedSum += lineSum;
				return;
			}
			if (options.summaryProcess === 'finalize') {
				const total = options.totalValue as {
					recordsCount: number;
					qtyTotal: number;
					sumTotal: number;
					qualitySum: number;
					noNeedSum: number;
				};
				options.totalValue =
					`Итого: сумма всего ${total.sumTotal.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, ` +
					`По качеству: ${total.qualitySum.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, ` +
					`Нет потребности: ${total.noNeedSum.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, ` +
					`Колво всего записей: ${total.recordsCount.toLocaleString('ru-RU')}, ` +
					`Колво - штук: ${total.qtyTotal.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
			}
		},
	};
}

@Component({
	selector: 'ets-refund-requests-page',
	standalone: true,
	imports: [AsyncPipe, DxDataGridExtendedComponent],
	templateUrl: './refund-requests-page.component.html',
	styleUrls: ['./refund-requests-page.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RefundRequestsPageComponent {
	@ViewChild('viewLinkTpl', { static: true }) viewLinkTpl!: TemplateRef<Any>;

	private readonly appRef = inject(ApplicationRef);
	private readonly apollo = inject(Apollo);
	private readonly popupDynamicLayout = inject(PopupDynamicLayoutService);

	readonly periodHint = Period.LAST_6_MONTHS;
	readonly loading$ = new BehaviorSubject<boolean>(false);
	readonly data$ = new BehaviorSubject<Any[]>([]);

	private dxInstance: Any = null;

	getDefaultPeriod(): [Date, Date] {
		const now = new Date();
		const from = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0);
		const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
		return [from, to];
	}

	loadData(period: [Date, Date] | null): void {
		this.loading$.next(true);
		const actualPeriod = period ?? this.getDefaultPeriod();
		const periodVariables: {
			filter: { dateCreate: [string, string] };
		} = {
			filter: {
				dateCreate: [actualPeriod[0].toISOString(), actualPeriod[1].toISOString()],
			},
		};
		const statusVariables: {
			filter: { statusIds: number[] };
		} = {
			filter: {
				statusIds: ADMIN_REFUND_REQUEST_STATUS_IDS,
			},
		};
		forkJoin({
			periodRows: this.apollo.query<AdminRefundRequestsQueryResult>({
				query: ADMIN_REFUND_REQUESTS,
				variables: periodVariables,
				fetchPolicy: 'network-only',
			}),
			statusRows: this.apollo.query<AdminRefundRequestsQueryResult>({
				query: ADMIN_REFUND_REQUESTS,
				variables: statusVariables,
				fetchPolicy: 'network-only',
			}),
		}).subscribe({
			next: ({ periodRows, statusRows }) => {
				const mergedRows = [
					...(periodRows.data?.refundRequests ?? []),
					...(statusRows.data?.refundRequests ?? []),
				];
				const uniqueRows = Array.from(
					new Map(
						mergedRows.map(
							row => [row.id, row] satisfies [number, AdminRefundRequestRow],
						),
					).values(),
				);
				this.data$.next(
					uniqueRows.map((row: AdminRefundRequestRow) => ({ ...row, _raw: row })),
				);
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

	onPeriodChange(period: [Date, Date] | null): void {
		if (!period || period.length !== 2) return;
		this.loadData(period);
	}

	get columns(): Any[] {
		const base = [...REFUND_COLUMNS];
		const actionCol = base.find(c => c.dataField === 'actionOpen');
		if (actionCol && this.viewLinkTpl) {
			actionCol.cellTpl = this.viewLinkTpl;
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
				summary: getRefundGridSummary(),
				onCellPrepared: (cell: Any) => {
					const container = cell.cellElement;
					if (!container || cell.rowType !== 'data') return;
					if (cell.column?.cellTpl) {
						container.innerHTML = '';
						const viewRef = cell.column.cellTpl.createEmbeddedView({
							$implicit: cell.data?._raw ?? cell.data,
						});
						this.appRef.attachView(viewRef);
						viewRef.rootNodes.forEach((node: Any) => container.appendChild(node));
					}
				},
			});
			this.data$.subscribe(data => dx.option('dataSource', data));
			this.loadData(this.getDefaultPeriod());
		}, 0);
	}

	openRefund(row: AdminRefundRequestRow | Any): void {
		const key = row?.uuid ? String(row.uuid) : null;
		if (!key) return;
		this.popupDynamicLayout.addPopup(
			RefundRequestDetailComponent,
			{
				title: `Возврат #${row?.id ?? ''}`,
				hideOnOutsideClick: false,
				resizeEnabled: true,
				width: '1100px',
				height: '90vh',
			},
			{ uuid: String(key), mode: 'manager' },
		);
	}
}
