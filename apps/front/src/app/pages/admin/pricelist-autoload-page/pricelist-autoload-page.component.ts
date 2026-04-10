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
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { DxDataGridExtendedComponent } from '../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ProductPriceFormComponent } from '../../../shared/components/product-price-form/product-price-form.component';
import { PriceListUploadProductsPopupComponent } from '../../../shared/components/price-list-upload-products-popup/price-list-upload-products-popup.component';
import {
	PriceListOutput,
	PricelistCompositeUploadStatus,
} from '@common/back-gql/graphql';
import {
	ENQUEUE_PRICELIST_FORCE_LATEST_AUTOLOAD_EMAIL,
	EnqueuePricelistForceLatestAutoloadEmailResult,
	GET_PRICELISTS_AUTOLOAD_PAGE,
	GetPricelistsAutoloadPageResult,
	PricelistAutoloadPageRow,
} from './pricelist-autoload-page.graphql';
import { PRICELIST_TYPE_PARTNER_ID } from './pricelist-autoload.constants';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * Старые wire-значения (строковые значения TS-enum Nest / SCREAMING_SNAKE) → член GraphQL enum в `graphql.ts`.
 */
const UPLOAD_COMPOSITE_LEGACY_VALUE: Record<string, PricelistCompositeUploadStatus> = {
	A1_UPLOAD_FAILED: PricelistCompositeUploadStatus.UploadFailed,
	A2_OVERDUE: PricelistCompositeUploadStatus.Overdue,
	A3_UPLOAD_PROCESSING: PricelistCompositeUploadStatus.UploadProcessing,
	A4_UPLOAD_OK: PricelistCompositeUploadStatus.UploadOk,
	B0_NO_UPDATE_INTERVAL: PricelistCompositeUploadStatus.NoUpdateInterval,
	C0_UPLOAD_OK: PricelistCompositeUploadStatus.UploadOk,
	C1_UPLOAD_PROCESSING: PricelistCompositeUploadStatus.UploadProcessing,
	Z1_PRICELIST_DISABLED: PricelistCompositeUploadStatus.PricelistDisabled,
	B1_PRICELIST_DISABLED: PricelistCompositeUploadStatus.PricelistDisabled,
	PRICELIST_DISABLED: PricelistCompositeUploadStatus.PricelistDisabled,
	NO_UPDATE_INTERVAL: PricelistCompositeUploadStatus.NoUpdateInterval,
	UPLOAD_FAILED: PricelistCompositeUploadStatus.UploadFailed,
	UPLOAD_PROCESSING: PricelistCompositeUploadStatus.UploadProcessing,
	OVERDUE: PricelistCompositeUploadStatus.Overdue,
	UPLOAD_OK: PricelistCompositeUploadStatus.UploadOk,
};

/** Порядок: Ошибка, просрочен, загружается, успешно, затем остальное (см. enum на бэке). */
const COMPOSITE_STATUS_SORT_RANK: Record<PricelistCompositeUploadStatus, number> = {
	[PricelistCompositeUploadStatus.UploadFailed]: 0,
	[PricelistCompositeUploadStatus.Overdue]: 1,
	[PricelistCompositeUploadStatus.UploadProcessing]: 2,
	[PricelistCompositeUploadStatus.UploadOk]: 3,
	[PricelistCompositeUploadStatus.NoUpdateInterval]: 4,
	[PricelistCompositeUploadStatus.PricelistDisabled]: 5,
};

function compositeStatusSortRank(code: PricelistCompositeUploadStatus | null): number {
	if (code == null) {
		return 999;
	}
	return COMPOSITE_STATUS_SORT_RANK[code] ?? 998;
}

function normalizeUploadCompositeStatus(
	raw: string | PricelistCompositeUploadStatus | null | undefined,
): PricelistCompositeUploadStatus | null {
	if (raw == null || raw === '') {
		return null;
	}
	const s = String(raw);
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
	imports: [
		AsyncPipe,
		DecimalPipe,
		NgIf,
		TooltipModule,
		ButtonModule,
		ToastModule,
		DxDataGridExtendedComponent,
	],
	providers: [MessageService],
	templateUrl: './pricelist-autoload-page.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PricelistAutoloadPageComponent implements OnInit, OnDestroy {
	@ViewChild('pricelistTpl', { static: true }) pricelistTpl!: TemplateRef<Any>;
	@ViewChild('compositeStatusTpl', { static: true }) compositeStatusTpl!: TemplateRef<Any>;
	@ViewChild('forceEmailTpl', { static: true }) forceEmailTpl!: TemplateRef<Any>;
	@ViewChild('lastSuccessfulValidRowsTpl', { static: true })
	lastSuccessfulValidRowsTpl!: TemplateRef<Any>;

	data$ = new BehaviorSubject<PricelistAutoloadPageRow[]>([]);
	loading$ = new BehaviorSubject<boolean>(false);

	private dataSourceSub: Subscription | undefined;

	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly appRef = inject(ApplicationRef);
	private readonly popupDynamicLayoutService = inject(PopupDynamicLayoutService);
	private readonly messageService = inject(MessageService);

	/** Строки, для которых сейчас уходит мутация принудительной загрузки почты. */
	private readonly forceEmailLoadingIds = new Set<number>();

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

	/** Как на странице загрузок: открыть карточку прайс-листа по id. */
	openPricelistPopup(pricelistId: number): void {
		this.popupDynamicLayoutService.addPopup(
			ProductPriceFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '1000px',
				height: '800px',
				title: 'Прайс-лист',
			},
			{ id: pricelistId, isEditMode: false },
		);
	}

	isForceEmailRowLoading(priceListId: number | undefined): boolean {
		if (priceListId == null) {
			return false;
		}
		return this.forceEmailLoadingIds.has(priceListId);
	}

	onForceLatestAutoloadEmail(row: PricelistAutoloadPageRow, ev: Event): void {
		ev.stopPropagation();
		const id = row.id;
		if (id == null || this.forceEmailLoadingIds.has(id)) {
			return;
		}
		this.forceEmailLoadingIds.add(id);
		this.cdr.markForCheck();
		this.apollo
			.mutate<EnqueuePricelistForceLatestAutoloadEmailResult>({
				mutation: ENQUEUE_PRICELIST_FORCE_LATEST_AUTOLOAD_EMAIL,
				variables: { priceListId: id },
			})
			.subscribe({
				next: r => {
					this.forceEmailLoadingIds.delete(id);
					this.cdr.markForCheck();
					const p = r.data?.enqueuePricelistForceLatestAutoloadEmail;
					if (p?.ok) {
						this.messageService.add({
							severity: 'success',
							summary: 'Задача поставлена',
							detail: p.message ?? 'Последнее письмо будет скачано и обработано в фоне.',
						});
						this.loadData();
					} else {
						this.messageService.add({
							severity: 'warn',
							summary: 'Не удалось поставить задачу',
							detail: p?.message ?? 'Неизвестная ошибка',
						});
					}
				},
				error: err => {
					this.forceEmailLoadingIds.delete(id);
					this.cdr.markForCheck();
					this.messageService.add({
						severity: 'error',
						summary: 'Ошибка запроса',
						detail: (err as Error)?.message ?? String(err),
					});
				},
			});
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
			case PricelistCompositeUploadStatus.PricelistDisabled:
				return { text: 'Прайс выключен', badgeClass: '', plain: true };
			case PricelistCompositeUploadStatus.NoUpdateInterval:
				return { text: '—', badgeClass: 'bg-gray-600' };
			case PricelistCompositeUploadStatus.UploadFailed:
				return {
					text: 'Ошибка',
					badgeClass: 'bg-red-600',
					tooltip: row.lastUpload?.errorMessage ?? null,
				};
			case PricelistCompositeUploadStatus.UploadProcessing:
				return { text: 'Загружается', badgeClass: 'bg-blue-600' };
			case PricelistCompositeUploadStatus.Overdue:
				return {
					text: 'Просрочен',
					badgeClass: 'bg-red-600',
					tooltip: row.uploadCompositeOverdueHint ?? null,
				};
			case PricelistCompositeUploadStatus.UploadOk:
				return { text: 'Успешно', badgeClass: 'bg-green-600' };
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
				sortOrder: 'desc' as const,
				sortIndex: 1,
				visible: true,
			},
			{
				caption: 'Прайс-лист',
				dataType: 'string',
				dataField: 'name',
				cellTpl: this.pricelistTpl,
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
				/** Числовой ранг A1→…→Z1 как на бэке, не алфавит имён enum. */
				sortOrder: 'asc',
				sortIndex: 0,
				calculateSortValue: (row: PricelistAutoloadPageRow) =>
					compositeStatusSortRank(normalizeUploadCompositeStatus(row.uploadCompositeStatus)),
				cellTpl: this.compositeStatusTpl,
				visible: true,
			},
			{
				caption: 'Дата последней загрузки',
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
				caption: '',
				dataField: '_forceLatestAutoloadEmail',
				width: 52,
				allowSorting: false,
				cellTpl: this.forceEmailTpl,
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
				filterValue: ['autoLoadingEnabled', '=', true],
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
