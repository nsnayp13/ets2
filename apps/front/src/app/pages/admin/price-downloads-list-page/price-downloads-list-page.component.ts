import {
	ChangeDetectionStrategy,
	Component,
	Input,
	OnInit,
	TemplateRef,
	ViewChild,
	inject,
	ChangeDetectorRef,
} from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AsyncPipe } from '@angular/common';
import { gql } from 'apollo-angular';
import { Apollo } from 'apollo-angular';
import { DxDataGridGqlComponent } from '../../../shared/components/dx-datagrid-gql/dx-data-grid-gql.component';
import { PriceListUploadOutput } from '../../../../../../common/back-gql/graphql';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { environment } from '../../../../environments/environment';
import { LoggerService } from '../../../core/services/logger.service';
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
	imports: [AsyncPipe, DxDataGridGqlComponent, ButtonModule, TooltipModule],
	templateUrl: './price-downloads-list-page.component.html',
	styleUrl: './price-downloads-list-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class PriceDownloadsListPageComponent implements OnInit {
	/** При задании — таблица фильтруется по этому прайслисту (для вложенного вида на странице прайслистов). */
	@Input() pricelistIdFilter: number | null = null;

	@ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<Any>;
	@ViewChild('fileTpl', { static: true }) fileTpl!: TemplateRef<Any>;
	@ViewChild('filenameTpl', { static: true }) filenameTpl!: TemplateRef<Any>;
	@ViewChild('userTpl', { static: true }) userTpl!: TemplateRef<Any>;
	@ViewChild('retryTpl', { static: true }) retryTpl!: TemplateRef<Any>;
	@ViewChild('taskLinkTpl', { static: true }) taskLinkTpl!: TemplateRef<Any>;
	@ViewChild('dataGrid') dataGrid!: DxDataGridGqlComponent;

	// Данные загрузок
	public uploadData$ = new BehaviorSubject<PriceListUploadOutput[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	// ID загрузки, для которой выполняется retry (для индикатора loading на кнопке)
	public retryingUploadId: number | null = null;

	// Колонки таблицы
	public columns: Any[] = [];

	private readonly logger = inject(LoggerService);
	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);

	ngOnInit() {
		this.initColumns();
	}

	/**
	 * Инициализация колонок таблицы загрузок прайслистов
	 */
	private initColumns(): void {
		this.columns = [
			{
				caption: 'ID',
				dataType: 'number',
				dataField: 'id',
				sortOrder: 'desc',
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
				dataField: 'priceList',
				gql: 'priceList {\n\t\tid\n\t\tname\n\t}',
				calculateDisplayValue: (data: Any) => data.priceList?.name ?? '—',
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
				dataField: 'user',
				cellTpl: this.userTpl,
				gql: 'user {\n\t\tid\n\t\tname\n\t\tlastName\n\t}',
				calculateDisplayValue: (data: Any) => {
					return this.getUserDisplayName(data.user);
				},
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
				visible: true,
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
				visible: true,
			},
			{
				caption: 'Сообщение об ошибке',
				dataType: 'string',
				dataField: 'errorMessage',
				visible: false,
			},
			{
				caption: 'Email отправителя',
				dataType: 'string',
				dataField: 'fromAddress',
				visible: false,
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
				visible: true,
				width: 90,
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
	}

	/**
	 * Получить отображаемое имя пользователя
	 */
	getUserDisplayName(
		user: { name: string; lastName?: string | null } | null | undefined,
	): string {
		if (!user) {
			return 'Робот';
		}
		const lastName = user.lastName || '';
		const firstName = user.name?.[0] || '';
		return `${lastName} ${firstName}.`.trim() || 'Пользователь';
	}

	/**
	 * Получить класс для статуса
	 */
	getStatusClass(status: string): string {
		const statusMap = new Map<string, string>([
			['SUCCESS', 'bg-green-600'],
			['PROCESSING', 'bg-blue-600'],
			['FAILED', 'bg-red-600'],
		]);
		return statusMap.get(status) || 'bg-gray-600';
	}

	/**
	 * Получить текст для статуса
	 */
	getStatusText(status: string): string {
		const statusMap = new Map<string, string>([
			['SUCCESS', 'Успешно'],
			['PROCESSING', 'Загружается'],
			['FAILED', 'Ошибка'],
		]);
		return statusMap.get(status) || status;
	}

	/**
	 * Повторить обработку загрузки (добавить задачу в очередь Bull)
	 */
	async retryUpload(upload: PriceListUploadOutput): Promise<void> {
		if (!upload.id) return;
		this.retryingUploadId = upload.id;
		this.cdr.markForCheck();
		try {
			const result = await this.apollo
				.mutate<{
					retryPriceListUpload: { success: boolean; jobId?: string; error?: string };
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
				this.dataGrid.refresh();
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

	/**
	 * Ссылка на задачу в Bull Board (очередь PRICELIST_UPLOADS)
	 */
	getTaskLink(upload: PriceListUploadOutput): string | null {
		const jobId = upload.jobId ?? `pricelist-process-${upload.id}`;
		const base = environment.bullBoardUrl;
		if (!base) return null;
		return `${base}/bull-board/queues/queue/PRICELIST_UPLOADS/${jobId}?status=completed`;
	}

	/**
	 * Скачать файл (та же логика, что и в price-list-upload-table в редакторе прайслиста)
	 */
	downloadFile(upload: PriceListUploadOutput): void {
		if (!upload.filepath) {
			this.logger.warn('[downloadFile] Путь к файлу не указан', upload);
			alert('Путь к файлу не указан');
			return;
		}

		const baseUrl = environment.host;
		const fileUrl = `${baseUrl}${upload.filepath}`;

		// Открываем ссылку в новом окне для скачивания (как в price-list-upload-table)
		window.open(fileUrl, '_blank');
	}

	/**
	 * Обработчик события dgInstance от ets-dx-data-grid-gql
	 */
	dgInstance(event: Any) {
		setTimeout(() => {
			const dxInstance = event.detail.component;

			// Настраиваем дополнительные опции таблицы
			dxInstance.option({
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
				sorting: {
					mode: 'multiple',
				},
			});
		}, 0);
	}

	/**
	 * Обработчик данных от ets-dx-data-grid-gql
	 */
	onDataChange(data: PriceListUploadOutput[]): void {
		this.uploadData$.next(data);
	}

	/**
	 * Обработчик состояния загрузки от ets-dx-data-grid-gql
	 */
	onLoadingChange(loading: boolean): void {
		this.loading.next(loading);
	}
}
