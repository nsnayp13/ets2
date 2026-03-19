import { Component, Input, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpHeaders } from '@angular/common/http';
import { Apollo } from 'apollo-angular';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { Subject, takeUntil } from 'rxjs';
import { PriceListUploadOutput } from '../../../../../../common/back-gql/graphql';
import { gql } from 'apollo-angular';
import { FileUploadModule } from 'primeng/fileupload';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { environment } from '../../../../environments/environment';
import { RelativeTimePipe } from '../../pipes';
// GraphQL запрос для получения данных о загрузках
const GET_PRICELIST_UPLOADS = gql`
	query GetPriceListUploads($filter: PriceListUploadFilterInput) {
		priceListUploads(filter: $filter) {
			id
			dateCreate
			dateUpdate
			filename
			filepath
			errorMessage
			status
			originalRowNumber
			validRows
			fromAddress
			jobId
			chatgptAttempts
			user {
				id
				name
				lastName
				photoFile {
					id
					filepath
					filename
					mimeType
				}
			}
		}
	}
`;

@Component({
	selector: 'ets-price-list-upload-table',
	standalone: true,
	imports: [
		CommonModule,
		TableModule,
		TagModule,
		ButtonModule,
		TooltipModule,
		FileUploadModule,
		ToastModule,
		RelativeTimePipe,
	],
	providers: [MessageService],
	template: `
		<p-toast />
		<div class="wh-full upload-table-container flex flex-col">
			<div class="h-self justify-content-between align-items-center mb-3 p-3">
				<div class="flex gap-2">
					<p-fileupload
						mode="basic"
						size="small"
						name="file"
						chooseIcon="pi pi-upload"
						[url]="uploadUrl"
						[headers]="uploadHeaders"
						accept=".xls,.xlsx,.csv"
						maxFileSize="52428800"
						[auto]="true"
						chooseLabel="Загрузить прайслист"
						severity="secondary"
						(onUpload)="onUploadComplete($event)"
						(onError)="onUploadError($event)"
						(onBeforeUpload)="onBeforeUpload($event)"
					/>
					<p-button
						icon="pi pi-refresh"
						size="small"
						[rounded]="true"
						[loading]="loading"
						severity="secondary"
						pTooltip="Обновить данные"
						(onClick)="refreshData()"
					></p-button>
				</div>
			</div>
			<p-table
				class="h-fill"
				[size]="'small'"
				[value]="uploadData"
				[loading]="loading"
				[rows]="10"
				[showCurrentPageReport]="true"
				currentPageReportTemplate="Показано {first} - {last} из {totalRecords} записей"
				[scrollable]="true"
				[scrollHeight]="'100%'"
				[style]="{ height: '100%' }"
			>
				<ng-template pTemplate="header">
					<tr>
						<th>Дата загрузки</th>
						<th>Файл</th>
						<th>Пользователь</th>
						<th>Статус</th>
						<th>Строк в файле</th>
						<th>Загружено строк</th>
					</tr>
				</ng-template>

				<ng-template pTemplate="body" let-upload>
					<tr>
						<td>
							<div class="text-sm">
								{{ upload.dateCreate | relativeTime }}
							</div>
						</td>
						<td>
							<p-button
								icon="pi pi-download"
								size="small"
								[rounded]="true"
								[title]="'Скачать файл'"
								severity="secondary"
								pTooltip="Скачать загруженный файл"
								(onClick)="downloadFile(upload)"
							></p-button>
						</td>
						<td>
							<span class="text-sm">{{ getUserDisplayName(upload.user) }}</span>
						</td>
						<td>
							<div class="flex flex-column gap-1">
								<div
									class="text-xs rounded text-white text-nowrap px-2 py-1  {{
										statusMap.get(upload.status)?.class
									}}"
									[pTooltip]="upload.errorMessage || undefined"
									[tooltipDisabled]="!upload.errorMessage"
									[tooltipPosition]="'top'"
									[showDelay]="300"
									[hideDelay]="0"
									[style.cursor]="upload.errorMessage ? 'help' : 'default'"
								>
									<span>{{ statusMap.get(upload.status)?.label }}</span>
									<i
										*ngIf="upload.errorMessage"
										class="pi pi-exclamation-triangle ml-1"
										style="font-size: 0.75rem;"
									></i>
								</div>
							</div>
						</td>
						<td>
							<span class="text-sm">{{ upload.originalRowNumber | number }}</span>
						</td>
						<td>
							<span class="text-sm">{{ upload.validRows | number }}</span>
						</td>
					</tr>
				</ng-template>

				<ng-template pTemplate="emptymessage">
					<tr>
						<td colspan="6" class="text-center p-4">
							<div class="flex flex-column align-items-center gap-2">
								<i class="pi pi-inbox text-4xl text-400"></i>
								<span class="text-500">История загрузок пуста</span>
							</div>
						</td>
					</tr>
				</ng-template>
			</p-table>
		</div>
	`,
	styles: [
		`
			.upload-table-container {
				width: 100%;
				height: 100%;
			}

			:host ::ng-deep .p-datatable .p-datatable-tbody > tr > td {
				padding: 0.5rem;
			}

			:host ::ng-deep .p-datatable .p-datatable-thead > tr > th {
				padding: 0.75rem 0.5rem;
				font-weight: 600;
			}
		`,
	],
})
export class PriceListUploadTableComponent implements OnInit, OnDestroy {
	@Input() priceListId!: number;

	uploadData: PriceListUploadOutput[] = [];
	loading = false;
	uploadUrl = '';
	uploadHeaders: HttpHeaders = new HttpHeaders();
	private destroy$ = new Subject<void>();
	private readonly apollo = inject(Apollo);
	private readonly messageService = inject(MessageService);

	// Map для статусов загрузки прайслистов
	statusMap = new Map<string, { label: string; class: string }>([
		['SUCCESS', { label: 'Успешно', class: 'bg-green-600' }],
		['PROCESSING', { label: 'Загружается', class: 'bg-blue-600' }],
		['FAILED', { label: 'Ошибка', class: 'bg-red-600' }],
	]);

	ngOnInit(): void {
		// Формируем URL для загрузки с учетом priceListId
		this.uploadUrl = `${environment.apiUrl}/pricelist-files/upload`;

		// Устанавливаем заголовки авторизации
		const token = localStorage.getItem('access_token');
		if (token) {
			this.uploadHeaders = new HttpHeaders({
				Authorization: `Bearer ${token}`,
			});
		}

		if (this.priceListId) {
			this.loadUploadData();
		}
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
	}

	private loadUploadData(): void {
		if (!this.priceListId) {
			return;
		}

		this.loading = true;

		this.apollo
			.watchQuery<{ priceListUploads: PriceListUploadOutput[] }>({
				query: GET_PRICELIST_UPLOADS,
				variables: {
					filter: {
						priceListId: this.priceListId,
					},
				},
				errorPolicy: 'all',
				fetchPolicy: 'cache-and-network',
			})
			.valueChanges.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: result => {
					const uploads = result.data?.priceListUploads || [];
					// Создаем копию массива перед сортировкой (GraphQL возвращает readonly массив)
					// Сортируем по дате создания (новые сверху)
					this.uploadData = [...uploads].sort((a, b) => {
						const dateA = new Date(a.dateCreate).getTime();
						const dateB = new Date(b.dateCreate).getTime();
						return dateB - dateA; // DESC - новые сверху
					});
					this.loading = false;
				},
				error: _error => {
					// console.error('Ошибка загрузки данных:', error);
					this.messageService.add({
						severity: 'error',
						summary: 'Ошибка',
						detail: 'Не удалось загрузить данные о загрузках',
						life: 5000,
					});
					this.loading = false;
				},
			});
	}

	refreshData(): void {
		this.loadUploadData();
	}

	getUserDisplayName(
		user: { name: string; lastName?: string | null } | null | undefined,
	): string {
		return user ? `${user.lastName || ''} ${user.name[0]}.` : 'Робот';
	}

	getLoadingPercentage(upload: PriceListUploadOutput): number {
		if (!upload.originalRowNumber || upload.originalRowNumber === 0) {
			return 0;
		}
		const percentage = ((upload.validRows || 0) / upload.originalRowNumber) * 100;
		return Math.round(percentage);
	}

	downloadFile(upload: PriceListUploadOutput): void {
		if (!upload.filepath) {
			this.messageService.add({
				severity: 'warn',
				summary: 'Предупреждение',
				detail: 'Путь к файлу не указан',
				life: 3000,
			});
			return;
		}

		const baseUrl = environment.host;
		const fileUrl = `${baseUrl}${upload.filepath}`;

		// Открываем ссылку в новом окне для скачивания
		window.open(fileUrl, '_blank');
	}

	onBeforeUpload(event: { formData: FormData }): void {
		// Добавляем priceListId в formData перед отправкой
		event.formData.append('priceListId', this.priceListId.toString());
	}

	onUploadComplete(_event: unknown): void {
		this.messageService.add({
			severity: 'success',
			summary: 'Успешно',
			detail: 'Файл успешно загружен',
			life: 3000,
		});

		// Обновляем таблицу после успешной загрузки
		setTimeout(() => {
			this.refreshData();
		}, 1000);
	}

	onUploadError(event: { error?: { message?: string } }): void {
		const errorMessage = event.error?.message || 'Ошибка при загрузке файла';
		this.messageService.add({
			severity: 'error',
			summary: 'Ошибка',
			detail: errorMessage,
			life: 5000,
		});
	}

	uploadNewFile(): void {
		// TODO: Реализовать загрузку нового файла
		//console.log('Загрузка нового файла для прайс-листа:', this.priceListId);
	}
}
