import {
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	Input,
	inject,
} from '@angular/core';
import { AsyncPipe, CommonModule } from '@angular/common';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { DxDataGridExtendedComponent } from '../dx-datagrid-extended/dx-data-grid-extended.component';
import {
	GET_PRICE_LIST_UPLOAD_PRODUCTS_PAGE,
	GetPriceListUploadProductsPageResult,
} from './price-list-upload-products-popup.graphql';
import { PriceListUploadProductOutput } from '../../../../../../common/back-gql/graphql';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const PAGE_SIZE = 500;

/**
 * У DataGrid + CustomStore текст поиска часто не попадает в аргумент load(loadOptions):
 * берём из filter (remote), из DataSource.searchValue() и из option('searchValue').
 */
function pickOemSearchFromDxFilter(filter: unknown): string | undefined {
	if (filter == null) {
		return undefined;
	}
	if (Array.isArray(filter)) {
		if (
			filter.length === 3 &&
			typeof filter[0] === 'string' &&
			typeof filter[1] === 'string'
		) {
			const field = filter[0];
			const op = String(filter[1]).toLowerCase();
			const val = filter[2];
			const oemField =
				field === 'product.oem' || field.endsWith('.oem') || field === 'oem';
			if (
				oemField &&
				val != null &&
				(op === 'contains' ||
					op === 'startswith' ||
					op === 'endswith' ||
					op === '=' ||
					op === 'equal')
			) {
				const s = String(val).trim();
				return s || undefined;
			}
		}
		for (const part of filter) {
			const found = pickOemSearchFromDxFilter(part);
			if (found) {
				return found;
			}
		}
	}
	return undefined;
}

/** CustomStore из того же main.js, что и `<dev-extreme>` (не использовать `{ type: 'custom' }` — E4020). */
function getDxCustomStoreCtor(): Any {
	const Ctor = (window as Any).EtsDevExtreme?.CustomStore;
	if (typeof Ctor !== 'function') {
		throw new Error(
			'DevExtreme CustomStore недоступен: пересоберите WC (`yarn build:dx`) и обновите страницу.',
		);
	}
	return Ctor;
}

/** DataSource из того же бандля; `requireTotalCount` нужен, иначе пейджер считает «всего» = длина страницы. */
function getDxDataSourceCtor(): Any {
	const Ctor = (window as Any).EtsDevExtreme?.DataSource;
	if (typeof Ctor !== 'function') {
		throw new Error(
			'DevExtreme DataSource недоступен: пересоберите WC (`yarn build:dx`) и обновите страницу.',
		);
	}
	return Ctor;
}

@Component({
	selector: 'ets-price-list-upload-products-popup',
	imports: [AsyncPipe, CommonModule, DxDataGridExtendedComponent],
	templateUrl: './price-list-upload-products-popup.component.html',
	styleUrl: './price-list-upload-products-popup.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class PriceListUploadProductsPopupComponent {
	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly appRef = inject(ApplicationRef);

	private _componentProps?: { priceListUploadId: number };
	private dxInstance: Any = null;
	/** Дублирует searchValue грида — optionChanged иногда надёжнее, чем аргумент CustomStore.load */
	private lastGridSearchText = '';
	/** Последний totalCount с бэка; нужен после того как адаптер грида в customizeLoadResult затирает extra.totalCount. */
	private serverTotalCount = -1;

	private readonly restoreGridLoadTotalCount = (loadResult: Any): void => {
		if (!loadResult?.extra || this.serverTotalCount < 0) {
			return;
		}
		loadResult.extra.totalCount = this.serverTotalCount;
	};

	@Input()
	set componentProps(v: { priceListUploadId: number } | undefined) {
		this._componentProps = v;
		if (v?.priceListUploadId != null) {
			this.lastGridSearchText = '';
			this.dxInstance?.searchByText?.('');
			this.dxInstance?.getDataSource?.()?.reload?.();
		}
	}

	get priceListUploadId(): number | undefined {
		return this._componentProps?.priceListUploadId;
	}

	loading$ = new BehaviorSubject<boolean>(false);

	/**
	 * Смещение страницы для API: адаптер DataGrid может убрать skip/take из аргументов CustomStore.load
	 * (локальная пагинация по кэшу), тогда loadOptions.skip всегда 0. Берём pageIndex/pageSize с DataSource.
	 */
	private getServerPagingSlice(): { skip: number; take: number } {
		const ds = this.dxInstance?.getDataSource?.();
		const take = Math.min(Math.max(1, Number(ds?.pageSize?.()) || PAGE_SIZE), PAGE_SIZE);
		const pageIndex = Math.max(0, Number(ds?.pageIndex?.()) || 0);
		return { skip: pageIndex * take, take };
	}

	private syncSearchTextFromDxGrid(): void {
		const ds = this.dxInstance?.getDataSource?.();
		let v: unknown =
			typeof ds?.searchValue === 'function' ? ds.searchValue() : undefined;
		if (v == null || String(v).trim() === '') {
			v =
				typeof (ds as Any)?.option === 'function'
					? (ds as Any).option('searchValue')
					: undefined;
		}
		if (v == null || String(v).trim() === '') {
			v =
				typeof this.dxInstance?.option === 'function'
					? this.dxInstance.option('searchValue')
					: undefined;
		}
		if (v == null || String(v).trim() === '') {
			v =
				typeof this.dxInstance?.option === 'function'
					? this.dxInstance.option('searchPanel.text')
					: undefined;
		}
		if (v == null || String(v).trim() === '') {
			const sp =
				typeof this.dxInstance?.option === 'function'
					? this.dxInstance.option('searchPanel')
					: undefined;
			if (sp && typeof sp === 'object' && sp !== null && 'text' in sp) {
				v = (sp as { text?: unknown }).text;
			}
		}
		this.lastGridSearchText = v != null ? String(v).trim() : '';
		this.cdr.markForCheck();
	}

	/**
	 * Серверная пагинация (см. remoteOperations.paging и CustomStore):
	 * https://js.devexpress.com/jQuery/Documentation/ApiReference/UI_Components/dxDataGrid/Configuration/remoteOperations/
	 */
	private loadPage(loadOptions: Any): Promise<Any> {
		const id = this.priceListUploadId;
		if (id == null) {
			return Promise.resolve(this.emptyLoadResult(loadOptions));
		}
		this.syncSearchTextFromDxGrid();
		const { skip, take } = this.getServerPagingSlice();
		this.loading$.next(true);
		this.cdr.markForCheck();
		const filter: {
			priceListUploadId: number;
			skip: number;
			take: number;
			productOem?: string;
		} = { priceListUploadId: id, skip, take };
		const fromFilterTree = pickOemSearchFromDxFilter(loadOptions.filter);
		const raw =
			loadOptions.searchValue ??
			fromFilterTree ??
			(this.lastGridSearchText || undefined);
		const q = raw != null ? String(raw).trim() : '';
		if (q) {
			filter.productOem = q;
		}
		return firstValueFrom(
			this.apollo.query<GetPriceListUploadProductsPageResult>({
				query: GET_PRICE_LIST_UPLOAD_PRODUCTS_PAGE,
				variables: { filter },
				fetchPolicy: 'network-only',
			}),
		)
			.then(res => {
				const page = res.data?.priceListUploadProductsPage;
				const items = (page?.items ?? []) as PriceListUploadProductOutput[];
				const totalCount = Number(page?.totalCount ?? 0);
				this.serverTotalCount = totalCount;
				/** Формат ответа load для CustomStore + requireTotalCount (общее число строк на сервере). */
				return { data: items, totalCount };
			})
			.catch(() => this.emptyLoadResult(loadOptions))
			.finally(() => {
				this.loading$.next(false);
				this.cdr.markForCheck();
			});
	}

	private emptyLoadResult(_loadOptions: Any): Any {
		this.serverTotalCount = 0;
		return { data: [], totalCount: 0 };
	}

	get columns(): Any[] {
		return [
			{
				caption: 'ID',
				dataType: 'number',
				dataField: 'id',
				visible: false,
				allowSearch: false,
				/** sortOrder убираем: иначе в storeLoadOptions появляется sort и адаптер DX выкидывает paging из remoteOperations → пустые страницы 2+. */
			},
			{
				caption: 'Бренд',
				dataType: 'string',
				dataField: 'product.brand.name',
				visible: true,
				allowSearch: false,
			},
			{
				caption: 'Артикул (OEM)',
				dataType: 'string',
				dataField: 'product.oem',
				visible: true,
				allowSearch: true,
			},
			{
				caption: 'Наименование',
				dataType: 'string',
				dataField: 'name',
				visible: true,
				allowSearch: false,
			},
			{
				caption: 'Цена из файла',
				dataType: 'number',
				dataField: 'price',
				format: '#,###.##',
				visible: true,
				allowSearch: false,
			},
			{
				caption: 'Цена с наценкой',
				dataType: 'number',
				dataField: 'priceWithMarkup',
				format: '#,###.##',
				visible: true,
				allowSearch: false,
			},
			{
				caption: 'Количество',
				dataType: 'number',
				dataField: 'qty',
				format: '#,###',
				visible: true,
				allowSearch: false,
			},
			{
				caption: 'ID товара',
				dataType: 'number',
				dataField: 'productId',
				visible: true,
				allowSearch: false,
			},
		];
	}

	onDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		this.dxInstance = dx;
		setTimeout(() => {
			dx.option({
				/** Панель поиска — элемент тулбара; без тулбара стандартный поиск не показывается. */
				toolbar: {
					visible: true,
					items: ['searchPanel'],
				},
				export: { enabled: false },
				columnChooser: { enabled: false },
				columns: this.columns,
				keyExpr: 'id',
				/** Иначе адаптер DX кэширует страницы и может выключить remote paging → totalCount = длина страницы. */
				cacheEnabled: false,
				/**
				 * Важно: если при sort/filter в storeLoadOptions стоят sorting/filtering: false, адаптер заменяет
				 * remoteOperations на { filtering, summary } без paging → локальный ArrayStore режет страницу с skip=500
				 * по массиву из 500 строк → пусто. Поэтому sorting/filtering: true (бэкенд по-прежнему только id ASC;
				 * фильтры отключены в UI). remoteOperations.summary: false — без серверных итогов и строки summary внизу.
				 */
				remoteOperations: {
					paging: true,
					summary: false,
					filtering: true,
					sorting: true,
				},
				filterRow: { visible: false },
				headerFilter: { visible: false },
				searchPanel: {
					visible: true,
					width: 280,
					placeholder: 'Полный артикул (OEM)',
					highlightSearchText: false,
				},
				paging: { enabled: true, pageSize: PAGE_SIZE },
				pager: {
					visible: true,
					showPageSizeSelector: false,
					showInfo: true,
					allowedPageSizes: [PAGE_SIZE],
				},
				scrolling: { mode: 'standard', useNative: false },
				groupPanel: { visible: false },
				summary: { totalItems: [] },
				sorting: { mode: 'none' },
				dataSource: new (getDxDataSourceCtor())({
					requireTotalCount: true,
					pageSize: PAGE_SIZE,
					store: new (getDxCustomStoreCtor())({
						key: 'id',
						load: (loadOptions: Any) => this.loadPage(loadOptions),
					}),
				}),
				onCellPrepared: (cell: Any) => {
					const container = cell.cellElement;
					if (!container || cell.rowType !== 'data') return;
					if (cell.column?.cellTpl) {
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
					}
				},
				onOptionChanged: (e: Any) => {
					const full = String(e?.fullName ?? '');
					if (
						e?.name === 'searchValue' ||
						full === 'searchPanel.text' ||
						full.startsWith('searchPanel.')
					) {
						this.syncSearchTextFromDxGrid();
					}
				},
			});
			const ds = dx.getDataSource?.();
			if (ds?.off && ds?.on) {
				ds.off('customizeLoadResult', this.restoreGridLoadTotalCount);
				ds.on('customizeLoadResult', this.restoreGridLoadTotalCount);
			}
		}, 0);
	}
}
