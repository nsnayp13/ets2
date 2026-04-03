import {
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	OnDestroy,
	OnInit,
	TemplateRef,
	ViewChild,
	inject,
} from '@angular/core';
import { AsyncPipe, DecimalPipe, NgIf } from '@angular/common';
import { BehaviorSubject, Subscription } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { TooltipModule } from 'primeng/tooltip';
import { DxDataGridExtendedComponent } from '../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ProductPriceFormComponent } from '../../../shared/components/product-price-form/product-price-form.component';
import { PriceListUploadProductsPopupComponent } from '../../../shared/components/price-list-upload-products-popup/price-list-upload-products-popup.component';
import {
	PriceListOutput,
	PricelistCompositeUploadStatus,
} from '../../../../../../common/back-gql/graphql';
import {
	GET_PRICELISTS_AUTOLOAD_PAGE,
	GetPricelistsAutoloadPageResult,
	PricelistAutoloadPageRow,
} from './pricelist-autoload-page.graphql';
import { PRICELIST_TYPE_PARTNER_ID } from './pricelist-autoload.constants';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * Nest отдаёт имя члена enum (PascalCase): старые `UploadFailed` или новые `A1UploadFailed` после codegen.
 */
const UPLOAD_COMPOSITE_BY_GRAPHQL_KEY: Record<string, PricelistCompositeUploadStatus> = {
	PricelistDisabled: PricelistCompositeUploadStatus.Z1PricelistDisabled,
	NoUpdateInterval: PricelistCompositeUploadStatus.B0NoUpdateInterval,
	UploadFailed: PricelistCompositeUploadStatus.A1UploadFailed,
	UploadProcessing: PricelistCompositeUploadStatus.C1UploadProcessing,
	Overdue: PricelistCompositeUploadStatus.A2Overdue,
	UploadOk: PricelistCompositeUploadStatus.C0UploadOk,
	A1UploadFailed: PricelistCompositeUploadStatus.A1UploadFailed,
	A2Overdue: PricelistCompositeUploadStatus.A2Overdue,
	B0NoUpdateInterval: PricelistCompositeUploadStatus.B0NoUpdateInterval,
	Z1PricelistDisabled: PricelistCompositeUploadStatus.Z1PricelistDisabled,
	C0UploadOk: PricelistCompositeUploadStatus.C0UploadOk,
	C1UploadProcessing: PricelistCompositeUploadStatus.C1UploadProcessing,
};

/** Старые wire-значения GraphQL до префиксов A/B/C. */
const UPLOAD_COMPOSITE_LEGACY_VALUE: Record<string, PricelistCompositeUploadStatus> = {
	B1_PRICELIST_DISABLED: PricelistCompositeUploadStatus.Z1PricelistDisabled,
	PRICELIST_DISABLED: PricelistCompositeUploadStatus.Z1PricelistDisabled,
	NO_UPDATE_INTERVAL: PricelistCompositeUploadStatus.B0NoUpdateInterval,
	UPLOAD_FAILED: PricelistCompositeUploadStatus.A1UploadFailed,
	UPLOAD_PROCESSING: PricelistCompositeUploadStatus.C1UploadProcessing,
	OVERDUE: PricelistCompositeUploadStatus.A2Overdue,
	UPLOAD_OK: PricelistCompositeUploadStatus.C0UploadOk,
};

function normalizeUploadCompositeStatus(
	raw: string | PricelistCompositeUploadStatus | null | undefined,
): PricelistCompositeUploadStatus | null {
	if (raw == null || raw === '') {
		return null;
	}
	const s = String(raw);
	const byKey = UPLOAD_COMPOSITE_BY_GRAPHQL_KEY[s];
	if (byKey !== undefined) {
		return byKey;
	}
	const legacy = UPLOAD_COMPOSITE_LEGACY_VALUE[s];
	if (legacy !== undefined) {
		return legacy;
	}
	for (const v of Object.values(PricelistCompositeUploadStatus)) {
		if (typeof v === 'string' && v === s) {
			return v as PricelistCompositeUploadStatus;
		}
	}
	return null;
}

@Component({
	selector: 'ets-pricelist-autoload-page',
	standalone: true,
	imports: [AsyncPipe, DecimalPipe, NgIf, TooltipModule, DxDataGridExtendedComponent],
	templateUrl: './pricelist-autoload-page.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PricelistAutoloadPageComponent implements OnInit, OnDestroy {
	@ViewChild('idTpl', { static: true }) idTpl!: TemplateRef<Any>;
	@ViewChild('compositeStatusTpl', { static: true }) compositeStatusTpl!: TemplateRef<Any>;
	@ViewChild('lastSuccessfulValidRowsTpl', { static: true })
	lastSuccessfulValidRowsTpl!: TemplateRef<Any>;

	data$ = new BehaviorSubject<PricelistAutoloadPageRow[]>([]);
	loading$ = new BehaviorSubject<boolean>(false);

	private dataSourceSub: Subscription | undefined;

	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly appRef = inject(ApplicationRef);
	private readonly popupDynamicLayoutService = inject(PopupDynamicLayoutService);

	ngOnInit(): void {
		this.loadData();
	}

	ngOnDestroy(): void {
		this.dataSourceSub?.unsubscribe();
	}

	get createButtonConfig() {
		return {
			label: 'Создать прайс',
			callback: () => this.createNewPricelist(),
		};
	}

	refreshCallback = (_period: [Date, Date] | null): void => {
		this.loadData();
	};

	loadData(): void {
		this.loading$.next(true);
		this.apollo
			.query<GetPricelistsAutoloadPageResult>({
				query: GET_PRICELISTS_AUTOLOAD_PAGE,
				variables: {
					filter: { typeIds: [PRICELIST_TYPE_PARTNER_ID] },
				},
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: res => {
					this.data$.next(res.data?.pricelists ?? []);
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

	createNewPricelist(): void {
		this.popupDynamicLayoutService.addPopup(
			ProductPriceFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '900px',
				height: '800px',
			},
			{ id: 0, isEditMode: true },
			() => this.loadData(),
		);
	}

	openLastSuccessfulUploadRowsPopup(row: PricelistAutoloadPageRow): void {
		const upload = row.lastSuccessfulUpload;
		if (upload?.id == null) {
			return;
		}
		this.popupDynamicLayoutService.addPopup(
			PriceListUploadProductsPopupComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '1200px',
				height: '85vh',
				title: `Строки загрузки #${upload.id}${upload.filename ? ` — ${upload.filename}` : ''}`,
			},
			{ priceListUploadId: upload.id },
		);
	}

	openProductPopup(productId: number): void {
		this.popupDynamicLayoutService.addPopup(
			ProductPriceFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '1000px',
				height: '800px',
			},
			{ id: productId, isEditMode: false },
		);
	}

	getPricelistStatusText(status: string | undefined): string {
		const upper = status?.toUpperCase();
		switch (upper) {
			case 'WK':
				return 'Включен';
			case 'NW':
				return 'Новый';
			case 'CH':
				return 'Выключен';
			default:
				return status ?? '—';
		}
	}

	/** Отображение `uploadCompositeStatus` с бэка (ResolveField на прайслисте). */
	getCompositeRowStatus(row: PricelistAutoloadPageRow): {
		text: string;
		badgeClass: string;
		tooltip?: string | null;
		plain?: boolean;
	} {
		const code = normalizeUploadCompositeStatus(row.uploadCompositeStatus);
		if (code == null) {
			return { text: '—', badgeClass: 'bg-gray-600' };
		}

		switch (code) {
			case PricelistCompositeUploadStatus.Z1PricelistDisabled:
				return { text: 'Прайс выключен', badgeClass: '', plain: true };
			case PricelistCompositeUploadStatus.B0NoUpdateInterval:
				return { text: '—', badgeClass: 'bg-gray-600' };
			case PricelistCompositeUploadStatus.A1UploadFailed:
				return {
					text: 'Ошибка загрузки',
					badgeClass: 'bg-red-600',
					tooltip: row.lastUpload?.errorMessage ?? null,
				};
			case PricelistCompositeUploadStatus.C1UploadProcessing:
				return { text: 'Загружается', badgeClass: 'bg-blue-600' };
			case PricelistCompositeUploadStatus.A2Overdue:
				return {
					text: 'Просрочен',
					badgeClass: 'bg-red-600',
					tooltip: row.uploadCompositeOverdueHint ?? null,
				};
			case PricelistCompositeUploadStatus.C0UploadOk:
				return { text: 'Успешно загружен', badgeClass: 'bg-green-600' };
			default:
				return { text: '—', badgeClass: 'bg-gray-600' };
		}
	}

	private buildColumns(): Any[] {
		return [
			{
				caption: 'ID',
				dataType: 'number',
				dataField: 'id',
				cellTpl: this.idTpl,
				sortOrder: 'asc',
				sortIndex: 1,
				visible: true,
			},
			{
				caption: 'Показывать на сайте',
				dataType: 'string',
				dataField: 'status',
				calculateDisplayValue: (row: PriceListOutput) =>
					this.getPricelistStatusText(row.status),
				visible: true,
			},
			{
				caption: 'Сводный статус',
				dataType: 'string',
				dataField: 'uploadCompositeStatus',
				name: 'compositeAutoloadStatus',
				/** Порядок A… → Z… совпадает с приоритетом статусов на бэке. */
				sortOrder: 'asc',
				sortIndex: 0,
				calculateSortValue: (row: PricelistAutoloadPageRow) => {
					const c = normalizeUploadCompositeStatus(row.uploadCompositeStatus);
					return c ?? '\uFFFF';
				},
				cellTpl: this.compositeStatusTpl,
				visible: true,
			},
			{
				caption: 'Дата последней успешной загрузки',
				dataType: 'datetime',
				dataField: 'lastSuccessfulUpload.dateCreate',
				visible: true,
			},
			{
				caption: 'Строк в последней успешной загрузке',
				dataType: 'number',
				dataField: 'lastSuccessfulUpload.validRows',
				format: '#,###',
				cellTpl: this.lastSuccessfulValidRowsTpl,
				visible: true,
			},
			{
				caption: 'Дней обновления',
				dataType: 'number',
				dataField: 'updateDays',
				visible: true,
			},
			{
				caption: 'Валюта',
				dataType: 'string',
				dataField: 'currencyId',
				visible: true,
			},
			{
				caption: 'Дней доставки',
				dataType: 'number',
				dataField: 'deliveryDays',
				visible: true,
			},
			{
				caption: 'Коэффициент',
				dataType: 'number',
				dataField: 'coef',
				format: '#,##0.00',
				visible: true,
			},
			{
				caption: 'Email автозагрузки',
				dataType: 'string',
				dataField: 'autoLoadingEmail',
				visible: true,
			},
			{
				caption: 'Автозагрузка включена',
				dataType: 'boolean',
				dataField: 'autoLoadingEnabled',
				visible: true,
			},
			{
				caption: 'Отдел',
				dataType: 'string',
				dataField: 'department.title',
				visible: true,
			},
			{
				caption: 'Тип прайслиста',
				dataType: 'string',
				dataField: 'type.name',
				visible: true,
			},
		];
	}

	onDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) {
			return;
		}

		this.dataSourceSub?.unsubscribe();

		setTimeout(() => {
			const columns = this.buildColumns();
			dx.option({
				toolbar: { visible: true },
				columns,
				dataSource: this.data$.value,
				keyExpr: 'id',
				/** перетаскивание заголовков столбцов для смены порядка */
				allowColumnReordering: true,
				groupPanel: { visible: false },
				summary: {
					totalItems: [
						{
							column: 'id',
							summaryType: 'count',
							displayFormat: '{0}',
							valueFormat: '#,###',
						},
					],
				},
				sorting: { mode: 'multiple' },
				onCellPrepared: (cell: Any) => {
					const container = cell.cellElement;
					if (!container || cell.rowType !== 'data') {
						return;
					}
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

			this.dataSourceSub = this.data$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}
}
