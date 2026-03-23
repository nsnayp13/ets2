import {
	ChangeDetectionStrategy,
	Component,
	Input,
	OnChanges,
	OnInit,
	SimpleChanges,
	TemplateRef,
	ViewChild,
	inject,
	ChangeDetectorRef,
	ApplicationRef,
} from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AsyncPipe, DecimalPipe } from '@angular/common';
import { gql } from 'apollo-angular';
import { Apollo } from 'apollo-angular';
import { DxDataGridExtendedComponent } from '../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { environment } from '../../../../environments/environment';
import { LoggerService } from '../../../core/services/logger.service';
import {
	GET_PRICE_LIST_UPLOADS,
	GetPriceListUploadsResult,
} from './price-downloads-list-page.graphql';
import { PriceListUploadOutput } from '../../../../../../common/back-gql/graphql';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ProductPriceFormComponent } from '../../../shared/components/product-price-form/product-price-form.component';
import { PriceListUploadProductsPopupComponent } from '../../../shared/components/price-list-upload-products-popup/price-list-upload-products-popup.component';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const RETRY_PRICE_LIST_UPLOAD = gql`
	mutation RetryPriceListUpload($uploadId: Int!) {
		retryPriceListUpload(uploadId: $uploadId) {
			success
			jobId
			error
		}
	}
`;

@Component({
	selector: 'ets-price-downloads-list-page',
	imports: [AsyncPipe, DecimalPipe, DxDataGridExtendedComponent, ButtonModule, TooltipModule],
	templateUrl: './price-downloads-list-page.component.html',
	styleUrl: './price-downloads-list-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class PriceDownloadsListPageComponent implements OnInit, OnChanges {
	/** При задании — таблица фильтруется по этому прайслисту (для вложенного вида на странице прайслистов). */
	@Input() pricelistIdFilter: number | null = null;

	@ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<Any>;
	@ViewChild('fileTpl', { static: true }) fileTpl!: TemplateRef<Any>;
	@ViewChild('filenameTpl', { static: true }) filenameTpl!: TemplateRef<Any>;
	@ViewChild('userTpl', { static: true }) userTpl!: TemplateRef<Any>;
	@ViewChild('retryTpl', { static: true }) retryTpl!: TemplateRef<Any>;
	@ViewChild('taskLinkTpl', { static: true }) taskLinkTpl!: TemplateRef<Any>;
	@ViewChild('pricelistTpl', { static: true }) pricelistTpl!: TemplateRef<Any>;
	@ViewChild('validRowsTpl', { static: true }) validRowsTpl!: TemplateRef<Any>;

	data$ = new BehaviorSubject<PriceListUploadOutput[]>([]);
	loading$ = new BehaviorSubject<boolean>(false);
	retryingUploadId: number | null = null;

	private readonly logger = inject(LoggerService);
	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly appRef = inject(ApplicationRef);
	private readonly popupDynamicLayoutService = inject(PopupDynamicLayoutService);

	ngOnInit(): void {
		this.loadData();
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['pricelistIdFilter'] && !changes['pricelistIdFilter'].firstChange) {
			this.loadData();
		}
	}

	loadData(): void {
		this.loading$.next(true);
		const variables: { filter?: { priceListId: number } } = {};
		if (this.pricelistIdFilter != null) {
			variables.filter = { priceListId: this.pricelistIdFilter };
		}
		this.apollo
			.query<GetPriceListUploadsResult>({
				query: GET_PRICE_LIST_UPLOADS,
				variables: Object.keys(variables).length ? variables : undefined,
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: res => {
					const list = res.data?.priceListUploads ?? [];
					this.data$.next(list);
					this.loading$.next(false);
				},
				error: () => {
					this.data$.next([]);
					this.loading$.next(false);
				},
			});
	}

	/** Кнопка «Обновить» — период не передаётся, не влияет на запрос */
	refreshCallback = (_period: [Date, Date] | null): void => {
		this.loadData();
	};

	get columns(): Any[] {
		const base: Any[] = [
			{
				caption: 'ID',
				dataType: 'number',
				dataField: 'id',
				sortOrder: 'desc' as const,
				visible: true,
			},
			{
				caption: 'Дата загрузки',
				dataType: 'datetime',
				dataField: 'dateCreate',
				visible: true,
			},
			{
				caption: 'Прайс-лист',
				dataType: 'string',
				dataField: 'priceList.name',
				cellTpl: this.pricelistTpl,
				visible: true,
			},
			{
				caption: 'Файл',
				columns: [
					{
						dataField: 'filepath',
						dataType: 'string',
						visible: true,
						width: 50,
						allowResizing: false,
						cellTpl: this.fileTpl,
					},
					{
						dataField: 'filename',
						dataType: 'string',
						visible: true,
						cellTpl: this.filenameTpl,
					},
				],
			},
			{
				caption: 'Пользователь',
				dataType: 'string',
				dataField: 'user.lastName',
				cellTpl: this.userTpl,
				visible: true,
			},
			{
				caption: 'Статус',
				dataType: 'string',
				dataField: 'status',
				cellTpl: this.statusTpl,
				visible: true,
			},
			{
				caption: 'Повторить',
				dataType: 'string',
				dataField: 'id',
				cellTpl: this.retryTpl,
				visible: false,
				width: 80,
				allowResizing: false,
			},
			{
				caption: 'Строк в файле',
				dataType: 'number',
				dataField: 'originalRowNumber',
				format: '#,###',
				visible: true,
			},
			{
				caption: 'Загружено строк',
				dataType: 'number',
				dataField: 'validRows',
				format: '#,###',
				cellTpl: this.validRowsTpl,
				visible: true,
			},
			{
				caption: 'Сообщение об ошибке',
				dataType: 'string',
				dataField: 'errorMessage',
				visible: true,
			},
			{
				caption: 'Email отправителя',
				dataType: 'string',
				dataField: 'fromAddress',
				visible: true,
			},
			{
				caption: 'Job ID',
				dataType: 'string',
				dataField: 'jobId',
				visible: false,
			},
			{
				caption: 'Задача',
				dataType: 'string',
				dataField: 'jobId',
				cellTpl: this.taskLinkTpl,
				visible: false,
				allowResizing: false,
			},
			{
				caption: 'Попыток ChatGPT',
				dataType: 'number',
				dataField: 'chatgptAttempts',
				visible: false,
			},
			{
				caption: 'Дата обновления',
				dataType: 'datetime',
				dataField: 'dateUpdate',
				visible: false,
			},
		];
		return base;
	}

	getUserDisplayName(
		user: { name?: string; lastName?: string | null } | null | undefined,
	): string {
		if (!user) return 'Робот';
		const lastName = user.lastName || '';
		const firstName = user.name?.[0] || '';
		return `${lastName} ${firstName}.`.trim() || 'Пользователь';
	}

	getStatusClass(status: string): string {
		const statusMap = new Map<string, string>([
			['SUCCESS', 'bg-green-600'],
			['PROCESSING', 'bg-blue-600'],
			['FAILED', 'bg-red-600'],
		]);
		return statusMap.get(status || '') || 'bg-gray-600';
	}

	getStatusText(status: string): string {
		const statusMap = new Map<string, string>([
			['SUCCESS', 'Успешно'],
			['PROCESSING', 'Загружается'],
			['FAILED', 'Ошибка'],
		]);
		return statusMap.get(status || '') || status;
	}

	async retryUpload(upload: PriceListUploadOutput): Promise<void> {
		if (!upload.id) return;
		this.retryingUploadId = upload.id;
		this.cdr.markForCheck();
		try {
			const result = await this.apollo
				.mutate<{
					retryPriceListUpload: {
						success: boolean;
						jobId?: string;
						error?: string;
					};
				}>({
					mutation: RETRY_PRICE_LIST_UPLOAD,
					variables: { uploadId: upload.id },
				})
				.toPromise();
			const data = result?.data?.retryPriceListUpload;
			if (data?.success) {
				this.logger.info(
					`[retryUpload] Задача создана для upload ${upload.id}, jobId=${data.jobId}`,
				);
				this.loadData();
			} else {
				this.logger.warn(`[retryUpload] Ошибка: ${data?.error ?? 'неизвестная'}`);
				alert(data?.error ?? 'Не удалось запустить повторную обработку');
			}
		} catch (e) {
			this.logger.error('[retryUpload]', e);
			alert('Ошибка при повторной обработке: ' + (e as Error).message);
		} finally {
			this.retryingUploadId = null;
			this.cdr.markForCheck();
		}
	}

	getTaskLink(upload: PriceListUploadOutput): string | null {
		const jobId = upload.jobId ?? `pricelist-process-${upload.id}`;
		const base = environment.bullBoardUrl;
		if (!base) return null;
		return `${base}/bull-board/queues/queue/PRICELIST_UPLOADS/${jobId}?status=completed`;
	}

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

	openUploadRowsPopup(upload: PriceListUploadOutput): void {
		if (upload.id == null) return;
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

	downloadFile(upload: PriceListUploadOutput): void {
		if (!upload.filepath) {
			this.logger.warn('[downloadFile] Путь к файлу не указан', upload);
			alert('Путь к файлу не указан');
			return;
		}
		const baseUrl = environment.host;
		const fileUrl = `${baseUrl}${upload.filepath}`;
		window.open(fileUrl, '_blank');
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
							displayFormat: '{0}',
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
