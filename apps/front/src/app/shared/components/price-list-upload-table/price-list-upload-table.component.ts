import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { Subject, takeUntil } from 'rxjs';
import { EmailUploadInformationOutput } from '@common/back-gql/graphql';
import { gql } from 'apollo-angular';
import { FileUploadModule } from 'primeng/fileupload';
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
		}
	}
`;

@Component({
	selector: 'ets-price-list-upload-table',
	standalone: true,
	imports: [CommonModule, TableModule, TagModule, ButtonModule, TooltipModule, FileUploadModule],
	template: `
		<div class="upload-table-container">
			<div class="flex justify-content-between align-items-center mb-3">
				<p-fileupload
					mode="basic"
					size="small"
					name="demo[]"
					chooseIcon="pi pi-upload"
					url="https://www.primefaces.org/cdn/api/upload.php"
					accept="image/*"
					maxFileSize="1000000"
					[auto]="true"
					chooseLabel="Загрузить прайслист"
					severity="secondary"
				/>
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
						<td colspan="5" class="text-center p-4">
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
	private destroy$ = new Subject<void>();

	constructor(private apollo: Apollo) {}

	ngOnInit(): void {
		if (this.priceListId) {
			this.loadUploadData();
		}
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
	}

	private loadUploadData(): void {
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
			})
			.valueChanges.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: result => {
					this.uploadData = result.data?.emailUploadInformations || [];
					this.loading = false;
				},
				error: _error => {
					//console.error('Ошибка загрузки данных:', error);
					this.loading = false;
				},
			});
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

	uploadNewFile(): void {
		// TODO: Реализовать загрузку нового файла
		//console.log('Загрузка нового файла для прайс-листа:', this.priceListId);
	}
}
