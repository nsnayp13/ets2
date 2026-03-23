import {
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	Input,
	inject,
} from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { BehaviorSubject } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { DxDataGridExtendedComponent } from '../dx-datagrid-extended/dx-data-grid-extended.component';
import {
	GET_PRICE_LIST_UPLOAD_PRODUCTS,
	GetPriceListUploadProductsResult,
} from './price-list-upload-products-popup.graphql';
import { PriceListUploadProductOutput } from '../../../../../../common/back-gql/graphql';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

@Component({
	selector: 'ets-price-list-upload-products-popup',
	imports: [AsyncPipe, DxDataGridExtendedComponent],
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

	@Input()
	set componentProps(v: { priceListUploadId: number } | undefined) {
		this._componentProps = v;
		if (v?.priceListUploadId != null) {
			this.loadData();
		}
	}

	get priceListUploadId(): number | undefined {
		return this._componentProps?.priceListUploadId;
	}

	data$ = new BehaviorSubject<PriceListUploadProductOutput[]>([]);
	loading$ = new BehaviorSubject<boolean>(false);

	loadData(): void {
		const id = this.priceListUploadId;
		if (id == null) return;
		this.loading$.next(true);
		this.apollo
			.query<GetPriceListUploadProductsResult>({
				query: GET_PRICE_LIST_UPLOAD_PRODUCTS,
				variables: { filter: { priceListUploadId: id } },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: res => {
					this.data$.next(res.data?.priceListUploadProducts ?? []);
					this.loading$.next(false);
					this.cdr.markForCheck();
				},
				error: () => {
					this.data$.next([]);
					this.loading$.next(false);
					this.cdr.markForCheck();
				},
			});
	}

	refreshCallback = (_period: [Date, Date] | null): void => {
		this.loadData();
	};

	get columns(): Any[] {
		return [
			{
				caption: 'ID',
				dataType: 'number',
				dataField: 'id',
				visible: false,
				sortOrder: 'asc' as const,
			},
			{
				caption: 'Бренд',
				dataType: 'string',
				dataField: 'product.brand.name',
				visible: true,
			},
			{
				caption: 'Артикул (OEM)',
				dataType: 'string',
				dataField: 'product.oem',
				visible: true,
			},
			{
				caption: 'Наименование',
				dataType: 'string',
				dataField: 'name',
				visible: true,
			},
			{
				caption: 'Цена из файла',
				dataType: 'number',
				dataField: 'price',
				format: '#,###.##',
				visible: true,
			},
			{
				caption: 'Цена с наценкой',
				dataType: 'number',
				dataField: 'priceWithMarkup',
				format: '#,###.##',
				visible: true,
			},
			{
				caption: 'Количество',
				dataType: 'number',
				dataField: 'qty',
				format: '#,###',
				visible: true,
			},
			{
				caption: 'ID товара',
				dataType: 'number',
				dataField: 'productId',
				visible: true,
			},
		];
	}

	onDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => {
			dx.option({
				toolbar: { visible: true },
				columns: this.columns,
				dataSource: this.data$.value,
				keyExpr: 'id',
				groupPanel: { visible: false },
				summary: {
					totalItems: [
						{
							column: 'id',
							summaryType: 'count',
							showInColumn: 'name',
							displayFormat: 'Строк: {0}',
							valueFormat: '#,###',
						},
					],
				},
				sorting: { mode: 'multiple' },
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
			});
			this.data$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}
}
