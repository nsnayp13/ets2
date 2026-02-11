import { Injectable } from '@angular/core';
import { tap } from 'rxjs';
import { OfferStockFacadeService } from './offer-stock-facade.service';
import { ReportOffersOurRow } from './report-offers-our.model';

@Injectable({ providedIn: 'root' })
export class DxInstancesOfferStockFacadeService {
	private instance: any;

	constructor(private offerStockFacade: OfferStockFacadeService) {}

	configureGrid(gridInstance: any, data$: import('rxjs').Observable<ReportOffersOurRow[] | null>) {
		if (!gridInstance) {
			console.error('Grid instance is not available');
			return;
		}

		this.instance = gridInstance.detail?.component ?? gridInstance;

		this.instance?.option({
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

		this.instance.option('columns', [
			{ dataField: 'product_id', caption: 'ID товара', dataType: 'number' },
			{ dataField: 'group_id', caption: 'ID группы', dataType: 'number' },
			{ dataField: 'code', caption: 'Бренд', dataType: 'string' },
			{ dataField: 'oem', caption: 'Артикул', dataType: 'string' },
			{ dataField: 'name', caption: 'Наименование', dataType: 'string' },
			{ dataField: 'price', caption: 'Наименьшая цена из складов', dataType: 'number', format: 'currency' },
			{ dataField: 'rest', caption: 'Остаток', dataType: 'number' },
			{ dataField: 'department_ids', caption: 'Подразделения (id)', dataType: 'string', visible: false },
			{
				dataField: 'departments_agg',
				caption: 'Подразделения',
				dataType: 'string',
				},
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
			{ dataField: 'photo', caption: 'Фото', dataType: 'string', allowFiltering: false },
			{ dataField: 'photos_agg', caption: 'Фото (все)', dataType: 'string' },
		]);

		data$
			.pipe(
				tap(data => {
					if (data) {
						this.instance.option('dataSource', data);
						this.instance.repaint()
					}
				}),
			)
			.subscribe();

		this.instance?.repaint();
	}
}
