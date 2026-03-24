import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Subscription, finalize, tap } from 'rxjs';
import { environment } from '@environments/environment';
import type { ReportOffersOurRow } from './report-offers-our.model';
import { DxDataGridExtendedComponent } from '@app/shared/components/dx-datagrid-extended/dx-data-grid-extended.component';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const OFFER_STOCK_GRID_COLUMNS: Any[] = [
	{ dataField: 'product_id', caption: 'ID товара', dataType: 'number' },
	{ dataField: 'group_id', caption: 'ID группы', dataType: 'number' },
	{ dataField: 'code', caption: 'Бренд', dataType: 'string' },
	{ dataField: 'oem', caption: 'Артикул', dataType: 'string' },
	{ dataField: 'name', caption: 'Наименование', dataType: 'string' },
	{ dataField: 'weight', caption: 'Вес', dataType: 'number' },
	{ dataField: 'width', caption: 'Ширина', dataType: 'number' },
	{ dataField: 'height', caption: 'Высота', dataType: 'number' },
	{ dataField: 'depth', caption: 'Глубина', dataType: 'number' },
	{
		dataField: 'price',
		caption: 'Наименьшая цена из складов',
		dataType: 'number',
		format: 'currency',
	},
	{ dataField: 'rest', caption: 'Остаток', dataType: 'number' },
	{ dataField: 'department_ids', caption: 'Подразделения (id)', dataType: 'string', visible: false },
	{ dataField: 'departments_agg', caption: 'Подразделения', dataType: 'string' },
	{
		dataField: 'offer_product_count',
		caption: 'Предложений по артикулу',
		dataType: 'number',
		format: '#.###',
	},
	{
		dataField: 'rival_main_offer_product_count',
		caption: '(ТМ,Армтек,Фаворит,Форум) Предложений по артикулу',
		dataType: 'number',
		format: '#.###',
	},
	{
		dataField: 'offer_cross_count',
		caption: 'Предложений по кроссгруппе',
		dataType: 'number',
		format: '#.###',
	},
	{
		dataField: 'hit_cross_count',
		caption: '(1г) Пробоев по кроссгруппе',
		dataType: 'number',
		format: '#.###',
	},
	{ dataField: 'crosses_agg', caption: 'Кроссы (бренд|артикул)', dataType: 'string' },
	{ dataField: 'crosses_ids', caption: 'ID кроссов', dataType: 'string' },
	{ dataField: 'agg_articles', caption: 'Артикулы кроссов', dataType: 'string' },
	{ dataField: 'barcodes', caption: 'Штрихкоды', dataType: 'string' },
	{ dataField: 'photo', caption: 'Фото', dataType: 'string', allowFiltering: false },
	{ dataField: 'photos_agg', caption: 'Фото (все)', dataType: 'string' },
];

/**
 * Та же схема, что loyalty-summary: data$ / loading$ на компоненте, один dx.option в setTimeout(0),
 * затем data$.subscribe → dataSource (без root-сервиса с кэшем между роутами).
 */
@Component({
	selector: 'ets-offer-stock-page',
	imports: [DxDataGridExtendedComponent, AsyncPipe],
	templateUrl: './offer-stock-page.component.html',
	styleUrl: './offer-stock-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OfferStockPageComponent implements OnInit, OnDestroy {
	private readonly apiUrl = `${environment.apiUrl}/product/reportOfferStock`;
	private http = inject(HttpClient);

	data$ = new BehaviorSubject<ReportOffersOurRow[]>([]);
	loading$ = new BehaviorSubject<boolean>(false);

	private dataSourceSub: Subscription | null = null;

	readonly refreshButtonConfig = {
		label: 'Обновить',
		callback: () => this.refresh(),
	};

	ngOnInit(): void {
		this.load();
	}

	ngOnDestroy(): void {
		this.dataSourceSub?.unsubscribe();
		this.dataSourceSub = null;
	}

	load(): void {
		this.loading$.next(true);
		this.http
			.get<ReportOffersOurRow[]>(this.apiUrl)
			.pipe(
				tap(data => this.data$.next(Array.isArray(data) ? data : [])),
				finalize(() => this.loading$.next(false)),
			)
			.subscribe();
	}

	refresh(): void {
		this.load();
	}

	onDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => {
			dx.option({
				toolbar: { visible: true },
				columns: OFFER_STOCK_GRID_COLUMNS,
				dataSource: this.data$.value,
				keyExpr: 'id',
				allowColumnResizing: true,
				repaintChangesOnly: true,
				export: { enabled: true },
				searchPanel: {
					visible: true,
					highlightCaseSensitive: false,
					width: 240,
				},
				summary: {
					totalItems: [
						{
							column: 'product_id',
							summaryType: 'count',
							displayFormat: 'Всего: {0}',
							valueFormat: '#,###',
						},
					],
				},
			});
			this.dataSourceSub?.unsubscribe();
			this.dataSourceSub = this.data$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}
}
