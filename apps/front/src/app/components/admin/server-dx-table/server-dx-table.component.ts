import {
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	Input,
	OnChanges,
	OnDestroy,
	OnInit,
	SimpleChanges,
	TemplateRef,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { DocumentNode } from 'graphql';
import { BehaviorSubject, Subscription } from 'rxjs';
import { Period, periodToDate } from '@ets/types/ts';
import { DxDataGridExtendedComponent } from '../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';

type DxOptions = Record<string, unknown>;
type DxGridInstance = {
	option: (nameOrOptions: string | Record<string, unknown>, value?: unknown) => void;
};
type DxGridEvent = CustomEvent<{ component?: unknown }>;
type DxCellPreparedEvent = {
	rowType?: string;
	cellElement: HTMLElement;
	data: unknown;
	column?: { cellTpl?: TemplateRef<{ $implicit: unknown }> };
};
type CellHostElement = HTMLElement & {
	__ngCellViewRef?: {
		destroy: () => void;
		rootNodes: Node[];
	};
};

export type ServerDxTableAdapter<TFilter, TResult, TRow> = {
	/** GraphQL документ запроса для конкретной таблицы. */
	query: DocumentNode;
	/** Преобразует ответ GraphQL в массив строк для DataGrid. */
	mapResult: (result: TResult) => TRow[];
	/**
	 * Опциональная полная сборка GraphQL variables.
	 * Имеет приоритет над `buildFilter`, если задана.
	 */
	buildVariables?: (params: {
		externalFilter: Partial<TFilter> | null;
		period: [Date, Date] | null;
	}) => Record<string, unknown>;
	/**
	 * Опциональная кастомная сборка фильтра.
	 * Если не задана, компонент автоматически делает merge:
	 * externalFilter + period (ISO диапазон).
	 */
	buildFilter?: (params: {
		externalFilter: Partial<TFilter> | null;
		period: [Date, Date] | null;
	}) => Partial<TFilter>;
};

@Component({
	selector: 'ets-server-dx-table',
	standalone: true,
	imports: [CommonModule, DxDataGridExtendedComponent],
	templateUrl: './server-dx-table.component.html',
	styleUrls: ['./server-dx-table.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServerDxTableComponent<TFilter, TResult, TRow>
	implements OnInit, OnChanges, OnDestroy
{
	/** Адаптер конкретной доменной таблицы (query + map + optional filter builder). */
	@Input() adapter!: ServerDxTableAdapter<TFilter, TResult, TRow>;
	/** Внешний фильтр от родителя (`[filter]="tableFilter()"`). */
	@Input() filter: Partial<TFilter> | null = null;
	/** Ключ таблицы для state-manager в `ets-dx-data-grid-extended`. */
	@Input() tableName = 'server-table';
	/** Показывать календарь/период в тулбаре. */
	@Input() showCalendar = true;
	/** Показывать менеджер сохраненных состояний. */
	@Input() showStateManager = true;
	/** Предустановленный тип периода при инициализации. */
	@Input() period = Period.THIS_MONTH;
	/** Поле ключа строки в DataGrid. */
	@Input() keyExpr = 'id';
	/** Конфигурация колонок конкретной таблицы. */
	@Input() columns: Record<string, unknown>[] = [];
	@Input()
	/** Дополнительные опции DevExtreme (summary, hooks и т.п.). */
	dxOptions: DxOptions = {};

	private apollo = inject(Apollo);
	private cdr = inject(ChangeDetectorRef);
	private appRef = inject(ApplicationRef);
	private dataSourceSub: Subscription | null = null;
	private querySub: Subscription | null = null;
	private requestSeq = 0;
	private lastRequestKey: string | null = null;

	/** Текущий диапазон дат, из которого собирается серверный filter.period. */
	currentPeriod: [Date, Date] = this.getDefaultPeriod();
	/** Локальный кэш строк таблицы (для удобства дебага/расширений). */
	rows: TRow[] = [];
	/** Реактивный dataSource для DataGrid instance. */
	rows$ = new BehaviorSubject<TRow[]>([]);
	/** Флаг загрузки для оверлея/toolbar в обертке DataGrid. */
	loading = true;

	/** Первичная загрузка данных при создании компонента. */
	ngOnInit(): void {
		this.loadRows();
	}

	/** При изменении внешнего фильтра перезагружаем данные. */
	ngOnChanges(changes: SimpleChanges): void {
		if (changes['adapter'] && !changes['adapter'].firstChange) {
			this.loadRows();
			return;
		}

		if (changes['period'] && !changes['period'].firstChange) {
			this.currentPeriod = this.getDefaultPeriod();
			this.loadRows();
			return;
		}

		if (changes['filter'] && !changes['filter'].firstChange) {
			this.loadRows();
		}
	}

	/** Чистим подписки при уничтожении компонента. */
	ngOnDestroy(): void {
		this.querySub?.unsubscribe();
		this.dataSourceSub?.unsubscribe();
		this.rows$.complete();
	}

	/** Обработчик изменения периода из `ets-dx-data-grid-extended`. */
	onPeriodChange(period: [Date, Date] | null): void {
		this.currentPeriod = period ?? this.getDefaultPeriod();
		this.loadRows();
	}

	/** Callback для кнопки refresh в тулбаре. */
	refreshRows = (period: [Date, Date] | null): void => {
		this.currentPeriod = period ?? this.currentPeriod;
		this.loadRows(true);
	};

	/** Инициализирует dx-instance и подключает реактивный dataSource. */
	onDgInstance(event: CustomEvent): void {
		const dx = (event as DxGridEvent).detail?.component as DxGridInstance | undefined;
		if (!dx) return;

		setTimeout(() => {
			dx.option({
				columns: this.columns,
				dataSource: this.rows$.value,
				keyExpr: this.keyExpr,
				showColumnHeaders: true,
				filterRow: { visible: true },
				searchPanel: { visible: true, placeholder: 'Поиск...' },
				headerFilter: { visible: true },
				...this.dxOptions,
			});

			this.dataSourceSub?.unsubscribe();
			this.dataSourceSub = this.rows$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}

	/**
	 * Утилита для рендера Angular TemplateRef внутри ячейки DevExtreme.
	 * Удобно использовать в thin-wrapper компонентах через `onCellPrepared`.
	 */
	createCellTemplateRenderer(
		template: TemplateRef<{ $implicit: unknown }> | null,
	): ((cell: DxCellPreparedEvent) => void) | undefined {
		if (!template) return undefined;

		return (cell: DxCellPreparedEvent): void => {
			if (cell.rowType !== 'data') return;
			const container = cell.cellElement as CellHostElement;
			if (container.__ngCellViewRef) {
				container.__ngCellViewRef.destroy();
				delete container.__ngCellViewRef;
			}
			container.innerHTML = '';
			const viewRef = template.createEmbeddedView({
				$implicit: cell.data,
			});
			this.appRef.attachView(viewRef);
			viewRef.rootNodes.forEach(node => container.appendChild(node));
			container.__ngCellViewRef = viewRef;
		};
	}

	/** Возвращает дефолтный диапазон дат на основе `@Input() period`. */
	private getDefaultPeriod(): [Date, Date] {
		const dates = periodToDate(this.period);
		const start = new Date(dates[0]);
		start.setHours(0, 0, 0, 0);
		const end = new Date(dates[1]);
		end.setHours(23, 59, 59, 999);
		return [start, end];
	}

	/** Загружает строки через Apollo и обновляет реактивный dataSource. */
	private loadRows(force = false): void {
		if (!this.adapter?.query || !this.adapter?.mapResult) return;

		const variables = this.buildVariables();
		const requestKey = JSON.stringify(variables);
		if (!force && requestKey === this.lastRequestKey) {
			return;
		}
		this.lastRequestKey = requestKey;
		const currentRequestId = ++this.requestSeq;

		this.querySub?.unsubscribe();
		this.loading = true;
		this.cdr.markForCheck();

		this.querySub = this.apollo
			.query<TResult>({
				query: this.adapter.query,
				variables,
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					if (currentRequestId !== this.requestSeq) return;
					this.rows = this.adapter.mapResult(result.data);
					this.loading = false;
					this.cdr.markForCheck();
					setTimeout(() => this.rows$.next(this.rows), 0);
				},
				error: () => {
					if (currentRequestId !== this.requestSeq) return;
					this.rows = [];
					this.loading = false;
					this.cdr.markForCheck();
					setTimeout(() => this.rows$.next([]), 0);
				},
			});
	}

	/**
	 * Собирает GraphQL variables.
	 * Приоритет:
	 * 1) adapter.buildVariables()
	 * 2) fallback к legacy-поведению через { filter: buildFilter() }
	 */
	private buildVariables(): Record<string, unknown> {
		if (this.adapter.buildVariables) {
			return this.adapter.buildVariables({
				externalFilter: this.filter,
				period: this.currentPeriod,
			});
		}

		return { filter: this.buildFilter() };
	}

	/** Собирает GraphQL filter: кастомно через adapter или дефолтным merge. */
	private buildFilter(): Partial<TFilter> {
		if (this.adapter.buildFilter) {
			return this.adapter.buildFilter({
				externalFilter: this.filter,
				period: this.currentPeriod,
			});
		}

		const [from, to] = this.currentPeriod;
		return {
			...(this.filter ?? {}),
			period: [from.toISOString(), to.toISOString()],
		} as unknown as Partial<TFilter>;
	}
}
