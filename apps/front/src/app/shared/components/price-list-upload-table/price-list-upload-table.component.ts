import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpHeaders } from '@angular/common/http';
import { Apollo } from 'apollo-angular';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { Subject, takeUntil } from 'rxjs';
import { EmailUploadInformationOutput } from '@common/back-gql/graphql';
import { gql } from 'apollo-angular';
import { FileUploadModule } from 'primeng/fileupload';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { environment } from '../../../../environments/environment';
// GraphQL запрос для получения данных о загрузках
const GET_EMAIL_UPLOAD_INFORMATIONS = gql`
	query GetEmailUploadInformations($filter: EmailUploadInformationFilterInput) {
		emailUploadInformations(filter: $filter) {
			id
			dateCreate
			dateUpdate
			filename
			status
			originalRowNumber
			validRows
			fromAddress
			jobId
			chatgptAttempts
			priceListId
			userId
			user {
				id
				name
				lastName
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
	],
	providers: [MessageService],
	template: `
		<p-toast />
		<div class="upload-table-container">
			<div class="flex justify-content-between align-items-center mb-3">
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
				[size]="'small'"
				[value]="uploadData"
				[loading]="loading"
				[rows]="10"
				[showCurrentPageReport]="true"
				currentPageReportTemplate="Показано {first} - {last} из {totalRecords} записей"
				[style]="{ height: '100%' }"
				[scrollable]="true"
			>
				<ng-template pTemplate="header">
					<tr>
						<th>Дата загрузки</th>
						<th>Файл</th>
						<th>Пользователь</th>
						<th>Статус</th>
						<th>Строк в файле</th>
						<th>Валидных строк</th>
					</tr>
				</ng-template>

				<ng-template pTemplate="body" let-upload>
					<tr>
						<td>
							<div class="text-sm">
								{{ upload.dateCreate | date: 'dd.MM.yyyy HH:mm' }}
							</div>
						</td>
						<td>
							<p-button
								icon="pi pi-download"
								size="small"
								[rounded]="true"
								[title]="'Скачать файл'"
								severity="secondary"
								pTooltip="Скачать файл: {{ upload.filename }}"
								(onClick)="downloadFile(upload)"
							></p-button>
						</td>
						<td>
							<span class="text-sm">{{ getUserDisplayName(upload.user) }}</span>
						</td>
						<td>
							<div class="flex flex-column gap-1">
								<p-tag
									[value]="
										upload.status + ' ' + getLoadingPercentage(upload) + '%'
									"
									[severity]="getStatusSeverity(upload.status)"
									[rounded]="true"
								></p-tag>
							</div>
						</td>
						<td>
							<span class="text-sm">{{ upload.originalRowNumber || 0 }}</span>
						</td>
						<td>
							<span class="text-sm">{{ upload.validRows || 0 }}</span>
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

			/* Кастомные цвета для тегов статусов */
			:host ::ng-deep .p-tag.p-tag-success {
				background-color: #10b981 !important;
				color: white !important;
			}

			:host ::ng-deep .p-tag.p-tag-info {
				background-color: #3b82f6 !important;
				color: white !important;
			}

			:host ::ng-deep .p-tag.p-tag-warn {
				background-color: #f59e0b !important;
				color: white !important;
			}

			:host ::ng-deep .p-tag.p-tag-danger {
				background-color: #ef4444 !important;
				color: white !important;
			}

			:host ::ng-deep .p-tag.p-tag-secondary {
				background-color: #6b7280 !important;
				color: white !important;
			}
		`,
	],
})
export class PriceListUploadTableComponent implements OnInit, OnDestroy {
	@Input() priceListId!: number;

	uploadData: EmailUploadInformationOutput[] = [];
	loading = false;
	uploadUrl = '';
	uploadHeaders: HttpHeaders = new HttpHeaders();
	private destroy$ = new Subject<void>();

	constructor(
		private apollo: Apollo,
		private messageService: MessageService,
	) {}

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
			.watchQuery<{ emailUploadInformations: EmailUploadInformationOutput[] }>({
				query: GET_EMAIL_UPLOAD_INFORMATIONS,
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
					this.uploadData = result.data?.emailUploadInformations || [];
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

	getStatusSeverity(status: 'success' | 'processing'): 'success' | 'info' {
		const severityMap: { [key: string]: 'success' | 'info' } = {
			success: 'success',
			processing: 'info',
		};
		return severityMap[status] || 'secondary';
	}

	getLoadingPercentage(upload: EmailUploadInformationOutput): number {
		if (!upload.originalRowNumber || upload.originalRowNumber === 0) {
			return 0;
		}
		const percentage = ((upload.validRows || 0) / upload.originalRowNumber) * 100;
		return Math.round(percentage);
	}

	downloadFile(_upload: EmailUploadInformationOutput): void {
		// TODO: Реализовать скачивание файла
		//console.log('Скачивание файла:', upload.filename);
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
