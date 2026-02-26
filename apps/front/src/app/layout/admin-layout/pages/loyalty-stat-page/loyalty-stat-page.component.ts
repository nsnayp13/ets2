import {
	ChangeDetectionStrategy,
	Component,
	effect,
	inject,
	OnInit,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { ApplicationRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AsyncPipe } from '@angular/common';
import { BehaviorSubject } from 'rxjs';
import { DxDataGridExtendedComponent } from '../../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { AddLoyaltyStatComponent } from '../../../../components/admin/client-panel/loyalty-stat/add-loyalty-stat/add-loyalty-stat.component';
import { AdminDepartmentStore } from '../../stores/department.store';
import { environment } from '../../../../../environments/environment';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const LOYALTY_REPORT_STAT_URL = `${environment.apiUrl}/loyalty/report_stat`;

/**
 * Рекурсивно достаёт первую листовую строку из вложенной структуры группового ряда DX.
 * DX хранит данные группы как { items: [...], collapsedItems: [...] } с произвольной глубиной вложенности.
 */
function getFirstLeafRow(node: Any): Any {
	if (!node || typeof node !== 'object') return node;
	const children = node.items ?? node.collapsedItems;
	if (Array.isArray(children) && children.length > 0) {
		return getFirstLeafRow(children[0]);
	}
	return node;
}

/** Колонки таблицы Loyalty Stat (без cellTpl — шаблоны подставляются в getter). */
function getLoyaltyStatColumnsBase(
	getMonthCaption: (n: number) => string,
	_departmentsLookup: { id: number; title: string }[],
): Any[] {
	return [
		{ caption: 'Количество в заказах', isBand: true, visible: true },
		{ caption: 'На складах', isBand: true, visible: true },
		{ dataField: 'id', caption: 'id', dataType: 'number', visible: false },
		{
			dataField: 'selfmade',
			caption: 'Собственное производство',
			dataType: 'boolean',
			visible: true,
			trueText: 'Да',
			falseText: 'Нет',
			groupIndex: 0,
		},
		{
			dataField: 'enabled',
			caption: 'Активно',
			dataType: 'boolean',
			visible: true,
			trueText: 'Да',
			falseText: 'Нет',
		},
		{
			dataField: 'loyalty_product_id',
			caption: 'loyalty_product_id',
			dataType: 'number',
			visible: false,
		},
		{
			dataField: 'department_id',
			caption: 'Подразделение',
			dataType: 'number',
			visible: true,
			groupIndex: 2,
			lookup: {
				dataSource: _departmentsLookup,
				valueExpr: 'id',
				displayExpr: 'title',
			},
		},
		{ dataField: 'name', caption: 'Название', dataType: 'string', groupIndex: 1 },
		{ dataField: 'brand', caption: 'Бренд', dataType: 'string' },
		{ dataField: 'article', caption: 'Артикул', dataType: 'string' },
		{ dataField: 'price', caption: 'Цена', dataType: 'number', format: 'currency' },
		{
			dataField: 'priceWirksam',
			caption: 'Цена wirksam',
			dataType: 'number',
			format: 'currency',
		},
		{
			dataField: 'param',
			caption: 'Параметр (размер или другое сво-во)',
			dataType: 'string',
		},
		{
			dataField: 'stat.month1',
			caption: getMonthCaption(-5),
			dataType: 'number',
			ownerBand: 0,
		},
		{
			dataField: 'stat.month2',
			caption: getMonthCaption(-4),
			dataType: 'number',
			ownerBand: 0,
		},
		{
			dataField: 'stat.month3',
			caption: getMonthCaption(-3),
			dataType: 'number',
			ownerBand: 0,
		},
		{
			dataField: 'stat.month4',
			caption: getMonthCaption(-2),
			dataType: 'number',
			ownerBand: 0,
		},
		{
			dataField: 'stat.month5',
			caption: getMonthCaption(-1),
			dataType: 'number',
			ownerBand: 0,
		},
		{
			dataField: 'stat.month6',
			caption: getMonthCaption(0),
			dataType: 'number',
			ownerBand: 0,
		},
		{
			dataField: 'total',
			caption: 'Итого за 6 мес',
			dataType: 'number',
			calculateCellValue: (row: Any) => {
				const stat = row?.stat;
				if (!stat || typeof stat !== 'object') return 0;
				return (Object.values(stat) as number[]).reduce((acc, next) => acc + (Number(next) || 0), 0);
			},
			cssClass: 'columnBlue',
			ownerBand: 0,
		},
		{
			dataField: 'rest',
			caption: 'Остаток',
			dataType: 'number',
			cssClass: 'columnGray',
			ownerBand: 1,
		},
		{
			dataField: 'qtyReserve',
			caption: 'Резерв',
			dataType: 'number',
			cssClass: 'columnGray',
			ownerBand: 1,
		},
		{
			dataField: 'qtyTransit',
			caption: 'На перемещении',
			dataType: 'number',
			cssClass: 'columnGray',
			ownerBand: 1,
		},
		{
			name: 'restTotal',
			caption: 'Итого',
			dataType: 'number',
			cssClass: 'columnGray',
			ownerBand: 1,
			calculateCellValue: (row: Any) =>
				(Number(row?.rest) || 0) +
				(Number(row?.qtyReserve) || 0) +
				(Number(row?.qtyTransit) || 0),
		},
	];
}

/** Саммари для таблицы Loyalty Stat (итого внизу и по группам). */
function getLoyaltyStatSummary(): Any {
	return {
		totalItems: [
			{ column: 'rest', summaryType: 'sum', showInColumn: 'rest', displayFormat: '{0}', valueFormat: '#,###' },
			{ column: 'qtyTransit', summaryType: 'sum', showInColumn: 'qtyTransit', displayFormat: '{0}', valueFormat: '#,###' },
			{ column: 'qtyReserve', summaryType: 'sum', showInColumn: 'qtyReserve', displayFormat: '{0}', valueFormat: '#,###' },
			{ column: 'restTotal', summaryType: 'sum', showInColumn: 'restTotal', displayFormat: '{0}', valueFormat: '#,###' },
			{ column: 'total', summaryType: 'sum', showInColumn: 'total', displayFormat: '{0}', valueFormat: '#,###' },
			{ column: 'stat.month1', showInColumn: 'stat.month1', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###' },
			{ column: 'stat.month2', showInColumn: 'stat.month2', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###' },
			{ column: 'stat.month3', showInColumn: 'stat.month3', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###' },
			{ column: 'stat.month4', showInColumn: 'stat.month4', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###' },
			{ column: 'stat.month5', showInColumn: 'stat.month5', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###' },
			{ column: 'stat.month6', showInColumn: 'stat.month6', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###' },
		],
		groupItems: [
			{ column: 'price', name: 'distinctPrice', summaryType: 'custom', showInColumn: 'price', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'priceWirksam', name: 'distinctPrice', summaryType: 'custom', showInColumn: 'priceWirksam', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'restTotal', summaryType: 'sum', showInColumn: 'restTotal', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'qtyTransit', summaryType: 'sum', showInColumn: 'qtyTransit', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'qtyReserve', summaryType: 'sum', showInColumn: 'qtyReserve', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'rest', summaryType: 'sum', showInColumn: 'rest', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'total', summaryType: 'sum', showInColumn: 'total', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'stat.month1', showInColumn: 'stat.month1', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'stat.month2', showInColumn: 'stat.month2', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'stat.month3', showInColumn: 'stat.month3', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'stat.month4', showInColumn: 'stat.month4', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'stat.month5', showInColumn: 'stat.month5', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
			{ column: 'stat.month6', showInColumn: 'stat.month6', summaryType: 'sum', displayFormat: '{0}', valueFormat: '#,###', alignByColumn: true },
		],
		calculateCustomSummary: (options: Any) => {
			if (options.name === 'distinctPrice') {
				if (options.summaryProcess === 'calculate') {
					options.totalValue = options.value;
				}
			}
		},
	};
}

@Component({
	selector: 'ets-loyalty-stat-page',
	standalone: true,
	imports: [AsyncPipe, DxDataGridExtendedComponent],
	templateUrl: './loyalty-stat-page.component.html',
	styleUrls: ['./loyalty-stat-page.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoyaltyStatPageComponent implements OnInit {
	@ViewChild('nameTpl', { static: true }) nameTpl!: TemplateRef<Any>;
	@ViewChild('restTpl', { static: true }) restTpl!: TemplateRef<Any>;
	@ViewChild('statMonthTpl', { static: true }) statMonthTpl!: TemplateRef<Any>;

	private appRef = inject(ApplicationRef);
	private http = inject(HttpClient);
	private popupDynamicLayout = inject(PopupDynamicLayoutService);
	private departmentStore = inject(AdminDepartmentStore);

	/** Данные таблицы. */
	loyaltyStatData$ = new BehaviorSubject<Any[]>([]);
	/** Состояние загрузки. */
	loading$ = new BehaviorSubject<boolean>(false);

	/** Экземпляр DX-грида — для обновления колонок при загрузке стора подразделений. */
	private dxInstance: Any = null;

	constructor() {
		effect(() => {
			this.departmentStore.departments();
			if (this.dxInstance) {
				this.dxInstance.option('columns', this.loyaltyStatColumns);
			}
		});
	}

	ngOnInit(): void {
		this.departmentStore.load();
		this.loadData();
	}

	/** Загрузка данных с api/loyalty/report_stat. */
	loadData(): void {
		this.loading$.next(true);
		this.http.get<Any[] | { result: Any[] }>(LOYALTY_REPORT_STAT_URL).subscribe({
			next: (body) => {
				const list = Array.isArray(body) ? body : (body?.result ?? []);
				this.loyaltyStatData$.next(list);
				this.loading$.next(false);
			},
			error: () => {
				this.loyaltyStatData$.next([]);
				this.loading$.next(false);
			},
		});
	}

	/** Callback для кнопки «Обновить» в гриде (сохраняет this). */
	refreshCallback = (): void => this.loadData();

	/** Callback для кнопки «Добавить» в гриде. */
	createCallback = (): void => this.openGoodForm();

	/** Подпись месяца для колонок (n: -5..0 относительно текущего). */
	getMonthCaption(n: number): string {
		const now = new Date();
		now.setHours(0, 0, 0, 0);
		now.setDate(1);
		now.setMonth(new Date().getMonth() + n);
		const months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
		return months[now.getMonth()] + ' ' + now.getFullYear();
	}

	/** Колонки с подставленными cellTpl / cellGroupTpl для name, rest, stat.month*. */
	get loyaltyStatColumns(): Any[] {
		const base = getLoyaltyStatColumnsBase(
			this.getMonthCaption.bind(this),
			this.departmentStore.departments(),
		);
		return base.map((col) => {
			const c = { ...col };
			if (col.dataField === 'name') {
				c.cellTpl = this.nameTpl;
				c.cellGroupTpl = this.nameTpl; // тот же шаблон для группового заголовка
			} else if (col.dataField === 'rest') {
				c.cellTpl = this.restTpl;
			} else if (
				col.dataField?.startsWith('stat.') ||
				(col.dataField === 'total' && col.caption?.includes('Итого за 6'))
			) {
				c.cellTpl = this.statMonthTpl;
			}
			return c;
		});
	}

	onDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		this.dxInstance = dx;
		setTimeout(() => {
			dx.option({
				toolbar: { visible: true },
				columns: this.loyaltyStatColumns,
				dataSource: this.loyaltyStatData$.value,
				keyExpr: 'id',
				grouping: { autoExpandAll: false },
				groupPanel: { visible: true },
				summary: getLoyaltyStatSummary(),
			onCellPrepared: (cell: Any) => {
				const container = cell.cellElement;
				if (!container) return;

				if (cell.rowType === 'data') {
					if (!cell.column?.cellTpl) return;
					container.innerHTML = '';
					const viewRef = cell.column.cellTpl.createEmbeddedView({
						$implicit: cell.data,
						displayValue: cell.displayValue ?? cell.value,
						value: cell.value,
						rowType: cell.rowType,
						data: cell.data,
					});
					this.appRef.attachView(viewRef);
					viewRef.rootNodes.forEach((node: Any) => container.appendChild(node));
				} else if (cell.rowType === 'group' && cell.column?.cssClass !== 'dx-command-expand' && cell.column?.cellGroupTpl) {
					// Есть cellGroupTpl: сохраняем expand-кнопку DX, применяем шаблон
					const expandEl = container.querySelector('.dx-datagrid-expand');
					container.innerHTML = '';
					if (expandEl) container.appendChild(expandEl);
					// cell.data — глубоко вложенная структура { items/collapsedItems: [...] }
					// рекурсивно достаём первую листовую строку
					const firstRowData = getFirstLeafRow(cell.data);
					const viewRef = cell.column.cellGroupTpl.createEmbeddedView({
						$implicit: firstRowData,
						displayValue: cell.displayValue ?? cell.value,
						value: cell.value,
						rowType: cell.rowType,
						data: firstRowData,
					});
					this.appRef.attachView(viewRef);
					viewRef.rootNodes.forEach((node: Any) => container.appendChild(node));
				}
			},
			});
			this.loyaltyStatData$.subscribe((data) => dx.option('dataSource', data));
		}, 0);
	}

	/** Id продукта лояльности из строки отчёта (бэкенд отдаёт loayltyProductId). */
	getRowProductId(data: Any): number | undefined {
		const raw = data?.loyalty_product_id ?? data?.loayltyProductId;
		if (raw == null) return undefined;
		const n = Number(raw);
		return Number.isFinite(n) ? n : undefined;
	}

	/** Клик по названию — открытие формы сувенира в попапе. productId — для редактирования, без id — создание. */
	openGoodForm(productId?: number | null): void {
		const isEdit = productId != null && Number.isFinite(productId);
		this.popupDynamicLayout.addPopup(
			AddLoyaltyStatComponent,
			{
				title: isEdit ? 'Редактирование сувенира' : 'Создание сувенира',
				width: 700,
				height: '80%',
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: true,
			},
			{ productId: isEdit ? productId : undefined },
			() => this.loadData(),
		);
	}

	/** Клик по ячейке месяца/итого — переход к реализациям (заглушка). */
	gotoReals(_data: Any): void {
		// TODO: открыть попап реализаций при подключении API
	}
}
