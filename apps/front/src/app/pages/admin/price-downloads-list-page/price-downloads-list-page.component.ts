import {
	ChangeDetectionStrategy,
	Component,
	Input,
	OnInit,
	TemplateRef,
	ViewChild,
	inject,
} from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AsyncPipe } from '@angular/common';
import { DxDataGridGqlComponent } from '../../../shared/components/dx-datagrid-gql/dx-data-grid-gql.component';
import { PriceListUploadOutput } from '@common/back-gql/graphql';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { environment } from '../../../../environments/environment';
import { AuthenticationService } from '../../../core/services/authentication.service';
import { LoggerService } from '../../../core/services/logger.service';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

@Component({
	selector: 'ets-price-downloads-list-page',
	imports: [
		AsyncPipe,
		DxDataGridGqlComponent,
		ButtonModule,
		TooltipModule,
	],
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
	@ViewChild('userTpl', { static: true }) userTpl!: TemplateRef<Any>;
	@ViewChild('dataGrid') dataGrid!: DxDataGridGqlComponent;

	// Данные загрузок
	public uploadData$ = new BehaviorSubject<PriceListUploadOutput[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	// Колонки таблицы
	public columns: Any[] = [];

	private readonly authService = inject(AuthenticationService);
	private readonly logger = inject(LoggerService);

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
				caption: 'Файл',
				dataType: 'string',
				dataField: 'filename',
				cellTpl: this.fileTpl,
				visible: true,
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
	 * Скачать файл
	 */
	downloadFile(upload: PriceListUploadOutput | any): void {
		// Определяем путь к файлу
		let filePath: string;
		
		if (upload.filepath) {
			// Если есть filepath, используем его
			filePath = upload.filepath;
		} else if (upload.filename) {
			// Если filepath отсутствует, формируем путь из filename
			// Файлы прайслистов находятся в pricelists/
			filePath = `uploads/pricelists/${upload.filename}`;
		} else {
			this.logger.warn('[downloadFile] Нет ни filepath, ни filename', upload);
			alert('Не указан путь к файлу');
			return;
		}

		// Формируем URL для скачивания
		// Статические файлы раздаются через /uploads без префикса /api
		// Используем environment.host, как в рабочем компоненте price-list-upload-table
		const baseUrl = environment.host;

		// Нормализуем путь: заменяем обратные слеши на прямые и убираем лишние слеши
		const normalizedPath = filePath
			.trim()
			.replace(/\\/g, '/') // Заменяем обратные слеши на прямые
			.replace(/\/+/g, '/') // Убираем двойные слеши
			.replace(/^\/+/, ''); // Убираем ведущие слеши

		// Убираем завершающий слеш из baseUrl, если есть
		const cleanBaseUrl = baseUrl.replace(/\/$/, '');

		// Формируем полный URL
		const fileUrl = `${cleanBaseUrl}/${normalizedPath}`;

		// Получаем токен авторизации
		const token = this.authService.getAccessToken();

		// Используем fetch с авторизацией для скачивания файла
		fetch(fileUrl, {
			headers: token ? { Authorization: `Bearer ${token}` } : {},
			credentials: 'include',
		})
			.then(response => {
				if (!response.ok) {
					throw new Error(`Не удалось скачать файл: ${response.status} ${response.statusText}`);
				}
				return response.blob();
			})
			.then(blob => {
				if (blob.size === 0) {
					throw new Error('Получен пустой файл');
				}

				// Создаем временную ссылку и программно кликаем для скачивания
				const url = URL.createObjectURL(blob);
				const a = document.createElement('a');
				a.href = url;
				a.download = upload.filename || 'file';
				a.style.display = 'none';
				document.body.appendChild(a);
				a.click();
				
				// Небольшая задержка перед удалением, чтобы браузер успел начать скачивание
				setTimeout(() => {
					document.body.removeChild(a);
					URL.revokeObjectURL(url);
				}, 100);
			})
			.catch(error => {
				this.logger.error('[downloadFile] Ошибка при скачивании файла', error);
				alert(`Не удалось скачать файл: ${error.message}`);
			});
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
