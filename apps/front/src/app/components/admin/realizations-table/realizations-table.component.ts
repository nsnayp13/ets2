import {
	ApplicationRef,
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	Input,
	Output,
	TemplateRef,
	ViewChild,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Period } from '@ets/types/ts';
import { RealizationFilterInput } from '@common/back-gql/graphql';
import {
	GET_REALIZATIONS,
	GetRealizationsQueryResult,
	mapRealizationToRow,
	RealizationRow,
} from './realizations-table.graphql';
import {
	ServerDxTableAdapter,
	ServerDxTableComponent,
} from '../server-dx-table/server-dx-table.component';

type DxColumn = Record<string, unknown> & {
	dataField?: string;
	cellTpl?: TemplateRef<{ $implicit: RealizationRow }>;
};

type DxCellPreparedEvent = {
	rowType?: string;
	cellElement: HTMLElement;
	data: RealizationRow;
	column?: { cellTpl?: TemplateRef<{ $implicit: RealizationRow }> };
};
type CellHostElement = HTMLElement & {
	__ngCellViewRef?: {
		destroy: () => void;
		rootNodes: Node[];
	};
};

const REALIZATIONS_COLUMNS_BASE: DxColumn[] = [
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
	imports: [CommonModule, ServerDxTableComponent],
	templateUrl: './realizations-table.component.html',
	styleUrls: ['./realizations-table.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RealizationsTableComponent {
	@Input() filter: Partial<RealizationFilterInput> | null = null;
	@Input() tableName = 'realizations';
	@Input() showCalendar = true;
	@Input() showStateManager = true;
	@Input() period = Period.THIS_MONTH;
	@Input() showCompanyColumn = true;
	@Input() companyClickable = true;
	@Output() openClientRequest = new EventEmitter<number>();

	@ViewChild('companyTpl', { static: true }) companyTpl!: TemplateRef<{ $implicit: RealizationRow }>;
	@ViewChild(ServerDxTableComponent)
	serverTable?: ServerDxTableComponent<
		RealizationFilterInput,
		GetRealizationsQueryResult,
		RealizationRow
	>;
	private appRef = inject(ApplicationRef);

	readonly adapter: ServerDxTableAdapter<
		RealizationFilterInput,
		GetRealizationsQueryResult,
		RealizationRow
	> = {
		query: GET_REALIZATIONS,
		mapResult: data => (data.realizations ?? []).map(mapRealizationToRow),
	};

	get columns(): DxColumn[] {
		const cols = REALIZATIONS_COLUMNS_BASE.filter(
			c => this.showCompanyColumn || c.dataField !== 'clientCompanyName',
		).map(c => ({ ...c }));

		if (this.companyClickable) {
			const companyCol = cols.find(c => c.dataField === 'clientCompanyName');
			if (companyCol && this.companyTpl) companyCol.cellTpl = this.companyTpl;
		}

		return cols;
	}

	openClient(clientId: number): void {
		if (!this.companyClickable || clientId == null) return;
		this.openClientRequest.emit(clientId);
	}

	readonly dxOptions: Record<string, unknown> = {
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
		onCellPrepared: (cell: DxCellPreparedEvent) => {
			if (cell.rowType !== 'data' || !cell.column?.cellTpl) return;
			if (this.serverTable) {
				const renderCell = this.serverTable.createCellTemplateRenderer(cell.column.cellTpl);
				renderCell?.({
					rowType: cell.rowType,
					cellElement: cell.cellElement,
					data: cell.data,
					column: { cellTpl: cell.column.cellTpl as TemplateRef<{ $implicit: unknown }> },
				});
				return;
			}

			// Fallback for rare timing case when ViewChild is not ready yet.
			const container = cell.cellElement as CellHostElement;
			if (container.__ngCellViewRef) {
				container.__ngCellViewRef.destroy();
				delete container.__ngCellViewRef;
			}
			container.innerHTML = '';
			const viewRef = cell.column.cellTpl.createEmbeddedView({ $implicit: cell.data });
			this.appRef.attachView(viewRef);
			viewRef.rootNodes.forEach(node => container.appendChild(node));
			container.__ngCellViewRef = viewRef;
		},
	};
}
