import { HttpClient } from '@angular/common/http';
import {
	ApplicationRef,
	Component,
	EventEmitter,
	inject,
	Input,
	OnInit,
	Output,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { KPI_API_BASE } from '../constants';
import type {
	IManager,
	ManagerKpiCardStripGql,
	ManagerSalesPlanSnapshotGql,
	UserDataStatMonitor,
} from '../models';
import { OLD_LAYOUT_URLS } from '../constants';
import { environment } from '../../../../../../environments/environment';
import { CommonModule } from '@angular/common';
import { NumberFormatPipe } from '../number-format.pipe';
import { DxDataGridExtendedComponent } from '../../../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { KpiMetricsTableComponent } from '../kpi-metrics-table/kpi-metrics-table.component';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface StatMonitorTableRow {
	id?: number;
	company_department_id?: number;
	_key?: number;
	company_name: string;
	potential: number;
	hits: number;
	plan: number;
	fact: number;
	planDonePercent: number;
	withPlan?: string;
	status?: string;
	calls_qty: number;
	calls_duration: number;
}

@Component({
	selector: 'ets-stat-monitor-user',
	standalone: true,
	imports: [
		CommonModule,
		NumberFormatPipe,
		DxDataGridExtendedComponent,
		KpiMetricsTableComponent,
	],
	providers: [NumberFormatPipe],
	templateUrl: './stat-monitor-user.component.html',
	styles: [
		`
			.kpi-metrics-wrap {
				width: 100%;
			}
		`,
	],
})
export class StatMonitorUserComponent implements OnInit {
	@Input() data!: UserDataStatMonitor;
	@Input() users: IManager[] = [];
	@Input() tableVisible = false;
	tableVisible2 = false;
	@Output() visibleChange = new EventEmitter<{ visible: boolean; userId: number }>();

	dataTable: StatMonitorTableRow[] | null = null;
	tableLoading = false;
	private dxInstance: Any = null;

	@ViewChild('planDonePercentTpl') planDonePercentTpl!: TemplateRef<{
		$implicit: StatMonitorTableRow;
	}>;
	@ViewChild('companyNameTpl') companyNameTpl!: TemplateRef<{ $implicit: StatMonitorTableRow }>;

	private readonly app = inject(ApplicationRef);
	private readonly http = inject(HttpClient);
	private readonly numberFormat = inject(NumberFormatPipe);

	readonly avatarBase = OLD_LAYOUT_URLS.avatarBase;
	readonly scaleImage = OLD_LAYOUT_URLS.scaleImage;
	readonly arrowImage = OLD_LAYOUT_URLS.arrowImage;

	/** Верхняя KPI-полоса с бэка (`kpiCardStrip`). */
	get snapshotCard(): ManagerKpiCardStripGql | null {
		return this.data?.salesPlanSnapshot?.kpiCardStrip ?? null;
	}

	/** Снимок для раскрываемой таблицы метрик (шаблон — явный тип для strictTemplates). */
	get salesPlanSnapshotForMetrics(): ManagerSalesPlanSnapshotGql | null | undefined {
		return this.data.salesPlanSnapshot;
	}

	/** Ссылка на карточку клиента на etsgroup.ru (открывается в новой вкладке) */
	getClientLink(companyDepartmentId?: number | null): string {
		const id = companyDepartmentId ?? '';
		return `/admin/client/${id}`;
	}

	/**
	 * URL фото пользователя из photoFile.filepath. Базовый URL — env apiUrl (без /api).
	 */
	private buildPhotoUrl(filepath: string | null | undefined): string | null {
		const fp = filepath?.trim();
		if (!fp) return null;
		const base = environment.host.replace(/\/+$/, '');
		const path = fp.replace(/^\/+/, '');
		return `${base}/${path}`;
	}

	ngOnInit(): void {
		if (this.tableVisible) this.getData();
	}

	toggle(): void {
		this.tableVisible = !this.tableVisible;
		if (this.tableVisible) {
			this.getData();
		} else {
			this.dataTable = null;
		}
		this.visibleChange.emit({ visible: this.tableVisible, userId: this.data.userId });
	}

	toggle2(): void {
		this.tableVisible2 = !this.tableVisible2;
	}

	getData(): void {
		this.tableLoading = true;
		const baseUri = KPI_API_BASE;
		const userId = Number(this.data.userId);
		if (!Number.isInteger(userId) || userId < 0) {
			this.tableLoading = false;
			return;
		}
		this.http.get<StatMonitorTableRow[]>(`${baseUri}/stat-monitor/user/${userId}`).subscribe({
			next: res => {
				const list = Array.isArray(res) ? res : [];
				const temp = list.map((item, index) => {
					let percent = item.plan ? Math.round((item.fact / item.plan) * 100) : 0;
					if (percent < 0 || percent > 100 || isNaN(percent)) percent = 0;
					const callsQty = Number(item.calls_qty ?? 0);
					return {
						...item,
						planDonePercent: percent,
						_key: index,
						_callsNonZero: callsQty > 0 ? 1 : 0,
					};
				});
				this.dataTable = temp;
				this.tableLoading = false;
				this.refreshGridData();
			},
			error: () => {
				this.dataTable = [];
				this.tableLoading = false;
				this.refreshGridData();
			},
		});
	}

	onDgInstance(event: Event): void {
		const customEvent = event as CustomEvent;
		const component = customEvent?.detail?.component;
		if (!component) return;
		this.dxInstance = component;
		const cols = this.getGridColumns();
		const dx = this.dxInstance as { option: (key: string, value: unknown) => void };
		dx.option('keyExpr', '_key');
		dx.option('columns', cols);
		dx.option('grouping', { autoExpandAll: true });
		dx.option('sorting', { mode: 'multiple' });
		dx.option('summary', {
			totalItems: [
				{
					column: 'company_name',
					summaryType: 'count',
					displayFormat: '{0}',
					valueFormat: '#,###',
				},
				{
					column: 'potential',
					summaryType: 'sum',
					displayFormat: '{0}',
					valueFormat: '#,##0',
				},
				{ column: 'plan', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,##0' },
				{ column: 'fact', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,##0' },
				// Итог по колонке «Звонки (кол-во)»: число клиентов с количеством звонков > 0 (не сумма)
				{
					column: '_callsNonZero',
					summaryType: 'sum',
					showInColumn: 'calls_qty',
					displayFormat: '{0}',
					valueFormat: '#,##0',
				},
				{
					column: 'calls_duration',
					summaryType: 'sum',
					displayFormat: '{0}',
					valueFormat: '#,##0',
					customizeText: (options: { value?: number; valueText?: string }) => {
						const v = options?.value;
						const text =
							v != null && Number.isFinite(v) ? this.formatDurationTotal(v) : '';
						options.valueText = text;
						return text;
					},
				},
			],
		});
		dx.option('onCellPrepared', (cell: Any) => this.onCellPrepared(cell));
		this.refreshGridData();
	}

	/** Рендер кастомных ячеек (прогресс-бар «Выполнение») — как в client-layout */
	private onCellPrepared(cell: Any): void {
		if (cell.rowType !== 'data' || !cell.column?.cellTpl) return;
		const container = cell.cellElement;
		if (!container) return;
		container.innerHTML = '';
		const viewRef = cell.column.cellTpl.createEmbeddedView({
			$implicit: cell.data,
		});
		this.app.attachView(viewRef);
		viewRef.rootNodes.forEach((node: Any) => {
			if (node?.nodeType === Node.ELEMENT_NODE) container.appendChild(node);
		});
	}

	/** Колонки с группировкой (withPlan, status) и сортировкой по выполнению — как в etsgroup9 */
	private getGridColumns(): Record<string, unknown>[] {
		return [
			{
				dataField: 'withPlan',
				caption: 'План',
				dataType: 'string',
				groupIndex: 0,
				sortOrder: 'asc',
			},
			{
				dataField: 'status',
				caption: 'Статус',
				dataType: 'string',
				groupIndex: 1,
				sortOrder: 'asc',
			},
			{
				dataField: 'company_name',
				caption: 'Клиент',
				dataType: 'string',
				cellTpl: this.companyNameTpl,
			},
			{ dataField: 'potential', caption: 'Потенциал', dataType: 'number', format: '#,##0' },
			{ dataField: 'hits', caption: 'Пробои', dataType: 'number', format: '#,##0' },
			{ dataField: 'plan', caption: 'План', dataType: 'number', format: '#,##0' },
			{ dataField: 'fact', caption: 'Факт', dataType: 'number', format: '#,##0' },
			{
				dataField: 'planDonePercent',
				caption: 'Выполнение',
				dataType: 'number',
				sortIndex: 0,
				sortOrder: 'desc',
				cellTpl: this.planDonePercentTpl,
			},
			{
				dataField: 'calls_qty',
				caption: 'Звонки (кол-во)',
				dataType: 'number',
				format: '#,##0',
			},
			{ dataField: '_callsNonZero', visible: false },
			{
				dataField: 'calls_duration',
				caption: 'Звонки (длит.)',
				dataType: 'number',
				customizeText: (cell: { value?: number }) =>
					cell?.value != null ? this.secondstotime(cell.value) : '',
			},
		];
	}

	private refreshGridData(): void {
		if (!this.dxInstance) return;
		const data = this.dataTable ?? [];
		const dx = this.dxInstance as {
			option: (k: string, v: unknown) => void;
			repaint?: () => void;
			expandAll?: () => void;
		};
		dx.option('dataSource', data);
		dx.repaint?.();
		setTimeout(() => dx.expandAll?.(), 0);
	}

	/** Секунды → HH:MM:SS для ячеек (до 24 ч). */
	secondstotime(seconds: number): string {
		if (seconds) {
			return new Date(seconds * 1000).toISOString().substring(11, 19);
		}
		return '';
	}

	/** Секунды → "X ч Y мин Z сек" для итога (любая длительность). */
	formatDurationTotal(seconds: number): string {
		const s = Math.round(Number(seconds)) || 0;
		if (s <= 0) return '0 сек';
		const h = Math.floor(s / 3600);
		const m = Math.floor((s % 3600) / 60);
		const sec = s % 60;
		const parts: string[] = [];
		if (h) parts.push(`${h} ч`);
		if (m) parts.push(`${m} мин`);
		if (sec || parts.length === 0) parts.push(`${sec} сек`);
		return parts.join(' ');
	}

	goToCompany(_data: { data: { company_name: string } }): void {
		// Изолированный компонент: popup отключён
	}

	gotoSaleSumUser(_responsibleId: number): void {
		// Изолированный компонент: popup отключён
	}

	gotoInvoiceReceivedFalse(_responsibleId: number): void {
		// Изолированный компонент: popup отключён
	}

	gotoSaleSum(_data: StatMonitorTableRow): void {
		// Изолированный компонент: popup отключён
	}

	goToCalls(_data: { data: { company_name: string }; text: string }): void {
		// Изолированный компонент: popup отключён
	}

	/** URL аватара: photoFile.filepath из GraphQL (как в проекте), иначе fallback на старый URL по cid */
	avatarSrc(): string {
		const filepath = this.data?.manager?.photoFile?.filepath;
		const urlFromFilepath = this.buildPhotoUrl(filepath ?? undefined);
		if (urlFromFilepath) return urlFromFilepath;
		const cid = this.data?.manager?.cid ?? this.data?.userId;
		return `${this.avatarBase}/${cid}.jpg`;
	}
}
