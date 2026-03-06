import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	DestroyRef,
	Input,
	OnChanges,
	OnInit,
	inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { gql } from 'apollo-angular';
import { DxDataGridExtendedComponent } from '../dx-datagrid-extended/dx-data-grid-extended.component';
import { OfferOutput } from '@common/back-gql/graphql';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const GET_OFFERS_BY_PRICELIST = gql`
	query GetOffersByPricelist($filter: OfferFilterInput) {
		offers(filter: $filter) {
			id
			productId
			price
			rest
			product {
				id
				name
				oem
				brand {
					code
				}
			}
		}
	}
`;

@Component({
	selector: 'ets-pricelist-offers-grid',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [CommonModule, DxDataGridExtendedComponent],
	styles: [
		`
			:host {
				display: flex;
				width: 100%;
				height: 100%;
				min-height: 0;
			}
			:host .offers-grid-wrap {
				flex: 1 1 auto;
				min-height: 0;
				display: flex;
				flex-direction: column;
				width: 100%;
			}
		`,
	],
	template: `
		<div class="h-full w-full flex flex-col min-h-0">
			@if (priceListId == null) {
				<div class="flex align-items-center justify-content-center p-4 flex-1 min-h-0">
					<div class="text-center text-500">
						<i class="pi pi-info-circle text-4xl mb-3 block"></i>
						<p class="m-0">Выберите прайслист в верхней таблице</p>
					</div>
				</div>
			} @else {
				<div class="offers-grid-wrap">
					<ets-dx-data-grid-extended
						[showCalendar]="false"
						[showStateManager]="true"
						[tableName]="'pricelist-offers-table'"
						[keyExpr]="'id'"
						[loading]="offersLoading"
						(dgInstance)="onOffersTableReady($event)"
					></ets-dx-data-grid-extended>
				</div>
			}
		</div>
	`,
})
export class PricelistOffersGridComponent implements OnInit, OnChanges {
	@Input() priceListId: number | null = null;

	offersData: Any[] = [];
	offersLoading = false;
	readonly offersColumns: Any[] = [
		{ caption: 'ID товара', dataType: 'number', dataField: 'product.id', visible: true },
		{
			caption: 'Название товара',
			dataType: 'string',
			dataField: 'product.name',
			visible: true,
		},
		{ caption: 'OEM', dataType: 'string', dataField: 'product.oem', visible: true },
		{
			caption: 'Код бренда',
			dataType: 'string',
			dataField: 'product.brand.code',
			visible: true,
		},
		{
			caption: 'Цена (ОПТ 0)',
			dataType: 'number',
			dataField: 'price',
			format: '#,##0.00',
			visible: true,
		},
		{ caption: 'Количество', dataType: 'number', dataField: 'rest', visible: true },
	];

	private offersDxInstance: Any = null;
	private loadId = 0;
	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly destroyRef = inject(DestroyRef);

	ngOnInit(): void {
		this.loadIfReady();
	}

	ngOnChanges(): void {
		this.loadIfReady();
	}

	onOffersTableReady(event: CustomEvent): void {
		this.offersDxInstance = event.detail.component;
		if (this.offersDxInstance) {
			this.offersDxInstance.option('columns', this.offersColumns);
			this.loadIfReady();
		}
	}

	private loadIfReady(): void {
		if (this.priceListId != null && this.offersDxInstance) {
			this.loadOffersData();
		} else if (this.offersDxInstance && this.priceListId == null) {
			this.offersDxInstance.option('dataSource', []);
			this.cdr.markForCheck();
		}
	}

	private loadOffersData(): void {
		if (this.priceListId == null || !this.offersDxInstance) return;

		const currentLoadId = ++this.loadId;
		this.offersLoading = true;
		this.cdr.markForCheck();

		this.apollo
			.watchQuery<{ offers: OfferOutput[] }>({
				query: GET_OFFERS_BY_PRICELIST,
				variables: {
					filter: {
						priceListIds: [this.priceListId],
						active: true,
					},
				},
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: result => {
					if (currentLoadId !== this.loadId) return;
					const offers = result.data?.offers ?? [];
					this.offersData = offers.map((offer: Any) => ({
						...offer,
						'product.id': offer.product?.id,
						'product.name': offer.product?.name,
						'product.oem': offer.product?.oem,
						'product.brand.code': offer.product?.brand?.code,
					}));
					if (this.offersDxInstance) {
						this.offersDxInstance.option('dataSource', this.offersData);
					}
					this.offersLoading = false;
					this.cdr.markForCheck();
				},
				error: () => {
					if (currentLoadId !== this.loadId) return;
					this.offersLoading = false;
					this.cdr.markForCheck();
				},
			});
	}
}
