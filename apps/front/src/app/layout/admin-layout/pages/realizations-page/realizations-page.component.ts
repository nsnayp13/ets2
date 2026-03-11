import {
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	inject,
	OnInit,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { BehaviorSubject } from 'rxjs';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ClientPanelComponent } from '../../../../components/admin/client-panel/client-panel.component';
import { DxDataGridExtendedComponent } from '../../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { Period, periodToDate } from '@ets/types/ts';
import {
	GET_REALIZATIONS,
	GetRealizationsQueryResult,
	mapRealizationToRow,
	RealizationRow,
} from './realizations-page.graphql';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const REALIZATIONS_COLUMNS_BASE: Any[] = [
	{ dataField: 'clientCompanyName', caption: 'Компания' },
	{ dataField: 'id', caption: 'ID', dataType: 'number' },
	{ dataField: 'period', caption: 'Дата', dataType: 'datetime' },
	{
		dataField: 'debit',
		caption: 'Сумма',
		dataType: 'number',
		format: 'currency',
	},
	{
		dataField: 'cost',
		caption: 'Себестоимость',
		dataType: 'number',
		format: 'currency',
	},
	{
		dataField: 'debitPaid',
		caption: 'Сумма оплаченных',
		dataType: 'number',
		format: 'currency',
		calculateCellValue: (row: RealizationRow) => (row.isPaid ? row.debit : 0),
	},
	{ dataField: 'isPaid', caption: 'Оплачено', dataType: 'boolean' },
	{ dataField: 'docName', caption: 'Документ' },
	{ dataField: 'datePayment', caption: 'Дата оплаты', dataType: 'datetime' },
	{ dataField: 'departmentTitle', caption: 'Подразделение' },
	{ dataField: 'authorName', caption: 'Автор' },
	{ dataField: 'contractorTitle', caption: 'Контрагент' },
];

@Component({
	selector: 'ets-realizations-page',
	standalone: true,
	imports: [CommonModule, DxDataGridExtendedComponent],
	templateUrl: './realizations-page.component.html',
	styleUrls: ['./realizations-page.component.css'],
	
})
export class RealizationsPageComponent implements OnInit {
	@ViewChild('companyTpl', { static: true }) companyTpl!: TemplateRef<Any>;

	private apollo = inject(Apollo);
	private cdr = inject(ChangeDetectorRef);
	private appRef = inject(ApplicationRef);
	private popupDynamicLayout = inject(PopupDynamicLayoutService);

	period = Period.THIS_MONTH;
	currentPeriod: [Date, Date] = this.getDefaultPeriod();

	realizationsData: RealizationRow[] = [];
	realizationsData$ = new BehaviorSubject<RealizationRow[]>([]);
	loading = true;
	private dxInstance: Any = null;

	get columns(): Any[] {
		const cols = REALIZATIONS_COLUMNS_BASE.map(c => ({ ...c }));
		const companyCol = cols.find(c => c.dataField === 'clientCompanyName');
		if (companyCol && this.companyTpl) companyCol.cellTpl = this.companyTpl;
		return cols;
	}

	readonly tableName = 'realizations';

	/** Открыть панель клиента в попапе (вызывается из шаблона ячейки). */
	openClient(clientId: number): void {
		this.openClientDialog(clientId);
	}

	openClientDialog(clientId: number): void {
		if (clientId == null) return;
		this.popupDynamicLayout.addPopup(ClientPanelComponent, {
			hideOnOutsideClick: false,
			resizeEnabled: true,
			shading: false,
			width: '1000px',
			height: '90vh',
		}, { clientId });
	}

	private getDefaultPeriod(): [Date, Date] {
		const dates = periodToDate(Period.THIS_MONTH);
		const start = new Date(dates[0]);
		start.setHours(0, 0, 0, 0);
		const end = new Date(dates[1]);
		end.setHours(23, 59, 59, 999);
		return [start, end];
	}

	ngOnInit(): void {
		this.loadRealizations();
	}

	onPeriodChange(period: [Date, Date] | null): void {
		this.currentPeriod = period ?? this.getDefaultPeriod();
		this.loadRealizations();
	}

	refreshRealizations = (period: [Date, Date] | null): void => {
		this.currentPeriod = period ?? this.currentPeriod;
		this.loadRealizations();
	};

	loadRealizations(): void {
		this.loading = true;
		this.cdr.markForCheck();

		const [from, to] = this.currentPeriod;
		const filter: { period: [string, string] } = {
			period: [from.toISOString(), to.toISOString()],
		};

		this.apollo
			.query<GetRealizationsQueryResult>({
				query: GET_REALIZATIONS,
				variables: { filter },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const list = result.data?.realizations ?? [];
					this.realizationsData = list.map(mapRealizationToRow);
					this.loading = false;
					this.cdr.markForCheck();
					// Обновляем dataSource в следующем тике, чтобы CD успел передать loading в грид до contentReady
					setTimeout(() => this.realizationsData$.next(this.realizationsData), 0);
				},
				error: () => {
					this.realizationsData = [];
					this.loading = false;
					this.cdr.markForCheck();
					setTimeout(() => this.realizationsData$.next([]), 0);
				},
			});
	}

	onDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		this.dxInstance = dx;

		setTimeout(() => {
			dx.option({
				columns: this.columns,
				dataSource: this.realizationsData$.value,
				keyExpr: 'id',
				showColumnHeaders: true,
				filterRow: { visible: true },
				searchPanel: { visible: true, placeholder: 'Поиск...' },
				headerFilter: { visible: true },
				summary: {
					totalItems: [
						{
							column: 'id',
							summaryType: 'count',
							showInColumn: 'id',
							displayFormat: 'Кол-во: {0}',
							valueFormat: '#,###',
						},
						{
							column: 'debit',
							summaryType: 'sum',
							showInColumn: 'debit',
							displayFormat: '{0}',
							valueFormat: 'currency',
						},
						{
							column: 'cost',
							summaryType: 'sum',
							showInColumn: 'cost',
							displayFormat: '{0}',
							valueFormat: 'currency',
						},
						{
							column: 'debitPaid',
							summaryType: 'sum',
							showInColumn: 'debitPaid',
							displayFormat: '{0}',
							valueFormat: 'currency',
						},
					],
				},
				onCellPrepared: (cell: Any) => {
					if (cell.rowType === 'data' && cell.column?.cellTpl) {
						const container = cell.cellElement;
						container.innerHTML = '';
						const viewRef = cell.column.cellTpl.createEmbeddedView({
							$implicit: cell.data,
						});
						this.appRef.attachView(viewRef);
						viewRef.rootNodes.forEach((node: Any) => container.appendChild(node));
					}
				},
			});
			this.realizationsData$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}
}
