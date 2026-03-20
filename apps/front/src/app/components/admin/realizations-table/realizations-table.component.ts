import {
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	EventEmitter,
	Input,
	OnChanges,
	OnInit,
	Output,
	SimpleChanges,
	TemplateRef,
	ViewChild,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { BehaviorSubject } from 'rxjs';
import { DxDataGridExtendedComponent } from '../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { Period, periodToDate } from '@ets/types/ts';
import { RealizationFilterInput } from '@common/back-gql/graphql';
import {
	GET_REALIZATIONS,
	GetRealizationsQueryResult,
	mapRealizationToRow,
	RealizationRow,
} from './realizations-table.graphql';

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
	selector: 'ets-realizations-table',
	standalone: true,
	imports: [CommonModule, DxDataGridExtendedComponent],
	templateUrl: './realizations-table.component.html',
	styleUrls: ['./realizations-table.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RealizationsTableComponent implements OnInit, OnChanges {
	@Input() filter: Partial<RealizationFilterInput> | null = null;
	@Input() tableName = 'realizations';
	@Input() showCalendar = true;
	@Input() showStateManager = true;
	@Input() period = Period.THIS_MONTH;
	@Input() showCompanyColumn = true;
	@Input() companyClickable = true;
	@Output() openClientRequest = new EventEmitter<number>();

	@ViewChild('companyTpl', { static: true }) companyTpl!: TemplateRef<Any>;

	private apollo = inject(Apollo);
	private cdr = inject(ChangeDetectorRef);
	private appRef = inject(ApplicationRef);
	currentPeriod: [Date, Date] = this.getDefaultPeriod();
	realizationsData: RealizationRow[] = [];
	realizationsData$ = new BehaviorSubject<RealizationRow[]>([]);
	loading = true;

	get columns(): Any[] {
		const cols = REALIZATIONS_COLUMNS_BASE.filter(
			c => this.showCompanyColumn || c.dataField !== 'clientCompanyName',
		).map(c => ({ ...c }));

		if (this.companyClickable) {
			const companyCol = cols.find(c => c.dataField === 'clientCompanyName');
			if (companyCol && this.companyTpl) companyCol.cellTpl = this.companyTpl;
		}

		return cols;
	}

	ngOnInit(): void {
		this.loadRealizations();
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['filter'] && !changes['filter'].firstChange) {
			this.loadRealizations();
		}
	}

	openClient(clientId: number): void {
		if (!this.companyClickable || clientId == null) return;
		this.openClientRequest.emit(clientId);
	}

	onPeriodChange(period: [Date, Date] | null): void {
		this.currentPeriod = period ?? this.getDefaultPeriod();
		this.loadRealizations();
	}

	refreshRealizations = (period: [Date, Date] | null): void => {
		this.currentPeriod = period ?? this.currentPeriod;
		this.loadRealizations();
	};

	private getDefaultPeriod(): [Date, Date] {
		const dates = periodToDate(Period.THIS_MONTH);
		const start = new Date(dates[0]);
		start.setHours(0, 0, 0, 0);
		const end = new Date(dates[1]);
		end.setHours(23, 59, 59, 999);
		return [start, end];
	}

	private loadRealizations(): void {
		this.loading = true;
		this.cdr.markForCheck();

		const [from, to] = this.currentPeriod;
		const filter: Partial<RealizationFilterInput> = {
			...(this.filter ?? {}),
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
