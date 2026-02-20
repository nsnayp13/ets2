import {
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { FileUploadModule, FileUpload } from 'primeng/fileupload';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import {
	RefundBrandResponsiblesPageFacade,
	RefundBrandResponsible,
	RefundDocument,
} from './refund-brand-responsibles-page.facade';
import { BrandLookupComponent } from '../../../components/admin/client-panel/tabs/level_prices/brand-lookup/brand-lookup.component';
import {
	UniSelectLookupComponent,
	createUserLookupConfig,
	createGetUserQuery,
	createGetUsersQuery,
} from '../../../shared/components/uni-select-lookup';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '@environments/environment';

interface UploadDocumentError {
	fileName: string;
	error: string;
}

interface UploadDocumentsResponse {
	documents?: RefundDocument[];
	errors?: UploadDocumentError[];
}

@Component({
	selector: 'ets-refund-brand-responsibles-page',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		ReactiveFormsModule,
		TableModule,
		ButtonModule,
		DialogModule,
		FileUploadModule,
		InputTextModule,
		CardModule,
		ProgressSpinnerModule,
		MessageModule,
		BrandLookupComponent,
		UniSelectLookupComponent,
	],
	templateUrl: './refund-brand-responsibles-page.component.html',
	styleUrl: './refund-brand-responsibles-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RefundBrandResponsiblesPageComponent {
	private facade = inject(RefundBrandResponsiblesPageFacade);
	private fb = inject(FormBuilder);
	private notificationToastService = inject(NotificationToastService);
	private http = inject(HttpClient);

	// Signals
	responsibles = signal<RefundBrandResponsible[]>([]);
	documents = signal<RefundDocument[]>([]);
	loading = signal<boolean>(false);
	saving = signal<boolean>(false);
	showAddDialog = signal<boolean>(false);
	editingId = signal<number | null>(null);
	selectedBrandId = signal<number | null>(null);
	/** Выбранная привязка (id из refund_brand_responsible) для блока «Файлы» */
	selectedResponsibleIdForDocuments = signal<number | null>(null);
	/** Алиас для совместимости (шаблон мог кэшироваться как selectedUserIdForDocuments) */
	get selectedUserIdForDocuments() {
		return this.selectedResponsibleIdForDocuments;
	}
	@ViewChild('fileUpload') fileUploadComponent?: FileUpload;

	uploadedFiles = signal<File[]>([]);
	uploadingFiles = signal<boolean>(false);
	searchQuery = signal<string>('');

	// Form
	form = this.fb.group({
		userId: [null as number | null, Validators.required],
		brandId: [null as number | null, Validators.required],
	});

	// User lookup config
	userLookupConfig = createUserLookupConfig({
		placeholder: 'Выберите пользователя',
	});
	getUserQuery = createGetUserQuery();
	getUsersQuery = createGetUsersQuery();

	// Computed: опции выбора привязки для блока «Файлы»
	responsibleDocumentOptions = computed(() =>
		this.responsibles().map(r => ({
			label: this.getResponsibleLabel(r),
			value: r.id,
		})),
	);
	filteredDocuments = computed(() => {
		const responsibleId = this.selectedResponsibleIdForDocuments();
		if (!responsibleId) return this.documents();
		return this.documents().filter(doc => doc.refundBrandResponsibleId === responsibleId);
	});

	// Отфильтрованные привязки по поисковому запросу
	filteredResponsibles = computed(() => {
		const query = this.searchQuery().toLowerCase().trim();
		if (!query) return this.responsibles();

		return this.responsibles().filter(responsible => {
			const userName = this.getUserName(responsible.user).toLowerCase();
			const brandName = this.getBrandName(responsible.brand).toLowerCase();
			const userEmail = responsible.user.email?.toLowerCase() || '';

			return (
				userName.includes(query) || brandName.includes(query) || userEmail.includes(query)
			);
		});
	});

	constructor() {
		this.loadData();
	}

	loadData() {
		this.loading.set(true);
		this.facade.getRefundBrandResponsibles().subscribe({
			next: responsibles => {
				this.responsibles.set(responsibles);
				this.loadDocuments();
				this.loading.set(false);
			},
			error: error => {
				this.notificationToastService.addToast(
					'Ошибка загрузки данных: ' + error.message,
					'error',
				);
				this.loading.set(false);
			},
		});
	}

	loadDocuments(refundBrandResponsibleId?: number) {
		this.facade.getRefundDocuments(refundBrandResponsibleId).subscribe({
			next: documents => {
				this.documents.set(documents);
			},
			error: () => {
				// Ошибка загрузки документов игнорируется
			},
		});
	}

	onAdd() {
		this.editingId.set(null);
		this.form.reset();
		this.showAddDialog.set(true);
	}

	onEdit(responsible: RefundBrandResponsible) {
		if (!responsible.id) {
			this.notificationToastService.addToast('Ошибка: ID привязки не найден', 'error');
			return;
		}
		this.editingId.set(responsible.id);
		this.form.patchValue({
			userId: responsible.userId,
			brandId: responsible.brandId,
		});
		this.showAddDialog.set(true);
	}

	onCancel() {
		this.showAddDialog.set(false);
		this.form.reset();
		this.editingId.set(null);
	}

	onDialogHide() {
		// Закрываем диалог только если не идет сохранение
		// НЕ сбрасываем editingId здесь, так как это может произойти до отправки мутации
		if (!this.saving()) {
			this.showAddDialog.set(false);
			this.form.reset();
			// НЕ сбрасываем editingId здесь, чтобы не потерять его при закрытии диалога
			// editingId будет сброшен в onCancel() или после успешного сохранения
		}
	}

	onSave() {
		if (this.form.invalid) {
			this.notificationToastService.addToast('Заполните все обязательные поля', 'error');
			return;
		}

		const formValue = this.form.getRawValue();
		const userId = formValue.userId;
		const brandId = formValue.brandId;

		if (!userId || !brandId || typeof userId !== 'number' || typeof brandId !== 'number') {
			this.notificationToastService.addToast('Выберите пользователя и бренд', 'error');
			return;
		}

		this.saving.set(true);
		const editingId = this.editingId();

		if (editingId) {
			// Update
			this.facade
				.updateRefundBrandResponsible({
					id: Number(editingId),
					userId: Number(userId),
					brandId: Number(brandId),
				})
				.subscribe({
					next: () => {
						this.notificationToastService.addToast('Привязка успешно обновлена', 'ok');
						this.loadData();
						this.saving.set(false);
						this.showAddDialog.set(false);
						this.form.reset();
						this.editingId.set(null);
					},
					error: error => {
						this.notificationToastService.addToast(
							'Ошибка обновления: ' + error.message,
							'error',
						);
						this.saving.set(false);
					},
				});
		} else {
			// Create
			this.facade
				.createRefundBrandResponsible({
					userId,
					brandId,
				})
				.subscribe({
					next: () => {
						this.notificationToastService.addToast('Привязка успешно создана', 'ok');
						this.loadData();
						this.onCancel();
						this.saving.set(false);
					},
					error: error => {
						this.notificationToastService.addToast(
							'Ошибка создания: ' + error.message,
							'error',
						);
						this.saving.set(false);
					},
				});
		}
	}

	onDelete(id: number) {
		if (!confirm('Вы уверены, что хотите удалить эту привязку?')) {
			return;
		}

		this.facade.deleteRefundBrandResponsible(id).subscribe({
			next: () => {
				this.notificationToastService.addToast('Привязка успешно удалена', 'ok');
				this.loadData();
			},
			error: error => {
				this.notificationToastService.addToast(
					'Ошибка удаления: ' + error.message,
					'error',
				);
			},
		});
	}

	onBrandChange(brandId: number | null) {
		this.form.patchValue({ brandId });
		this.selectedBrandId.set(brandId);
	}

	onResponsibleChangeForDocuments(responsibleId: number | null) {
		// Нормализуем ID для корректного сравнения
		const normalizedId = responsibleId !== null ? Number(responsibleId) : null;
		this.selectedResponsibleIdForDocuments.set(normalizedId);
		if (normalizedId !== null) {
			this.loadDocuments(normalizedId);
		} else {
			this.loadDocuments();
		}
	}

	/** Клик по строке таблицы привязок — показываем файлы этой привязки справа */
	onResponsibleRowClick(responsible: RefundBrandResponsible) {
		// Убеждаемся, что ID правильно сравнивается
		const responsibleId = Number(responsible.id);
		this.onResponsibleChangeForDocuments(responsibleId);
	}

	/** Проверка, выбрана ли строка */
	isResponsibleSelected(responsibleId: number): boolean {
		const selectedId = this.selectedResponsibleIdForDocuments();
		if (selectedId === null) return false;
		return Number(selectedId) === Number(responsibleId);
	}

	onFileSelect(event: { files: File[] }) {
		const files = event.files;
		if (!files?.length) return;

		const allowedExtensions = [
			'.txt',
			'.rtf',
			'.pdf',
			'.doc',
			'.docx',
			'.odt',
			'.pages',
			'.wps',
			'.wpd',
			'.xps',
		];
		const maxSize = 10 * 1024 * 1024; // 10 MB

		const invalidFiles: string[] = [];
		const validFiles: File[] = [];

		for (const file of files) {
			const ext = this.getFileExtension(file.name);
			const isValidExt = allowedExtensions.includes(ext.toLowerCase());
			const isValidSize = file.size <= maxSize;

			if (!isValidExt || !isValidSize) {
				if (!isValidExt) {
					invalidFiles.push(`${file.name} (недопустимый тип: ${ext})`);
				}
				if (!isValidSize) {
					invalidFiles.push(`${file.name} (размер превышает ${maxSize / 1024 / 1024}MB)`);
				}
			} else {
				validFiles.push(file);
			}
		}

		if (invalidFiles.length > 0) {
			this.notificationToastService.addToast(
				`Некорректные файлы: ${invalidFiles.join(', ')}`,
				'error',
			);
		}

		this.uploadedFiles.set(validFiles);
	}

	onSaveFiles() {
		const files = this.uploadedFiles();
		if (files.length === 0) return;

		const refundBrandResponsibleId = this.selectedResponsibleIdForDocuments();
		if (!refundBrandResponsibleId) {
			this.notificationToastService.addToast('Выберите ответственного за бренд', 'error');
			return;
		}

		this.uploadingFiles.set(true);

		const formData = new FormData();
		files.forEach(file => {
			formData.append('files', file);
		});
		formData.append('refundBrandResponsibleId', refundBrandResponsibleId.toString());

		this.http
			.post<UploadDocumentsResponse>(
				`${environment.apiUrl}/refund/documents/upload`,
				formData,
			)
			.subscribe({
				next: response => {
					this.uploadingFiles.set(false);

					if (response.errors && response.errors.length > 0) {
						const errorMessages = response.errors
							.map((e: UploadDocumentError) => `${e.fileName}: ${e.error}`)
							.join('; ');
						this.notificationToastService.addToast(
							`Загружено ${response.documents?.length || 0} из ${files.length} файлов. Ошибки: ${errorMessages}`,
							'warning',
						);
					} else {
						this.notificationToastService.addToast(
							`Файлы успешно загружены (${response.documents?.length || 0})`,
							'ok',
						);
					}

					this.uploadedFiles.set([]);
					this.loadDocuments(refundBrandResponsibleId);
				},
				error: (error: unknown) => {
					this.uploadingFiles.set(false);
					const err = error as { error?: { message?: string }; message?: string };
					const errorMessage =
						err?.error?.message || err?.message || 'Неизвестная ошибка';
					this.notificationToastService.addToast(
						`Ошибка загрузки файлов: ${errorMessage}`,
						'error',
					);
				},
			});
	}

	onCancelFileUpload() {
		this.uploadedFiles.set([]);
		// Очищаем компонент FileUpload
		if (this.fileUploadComponent) {
			this.fileUploadComponent.clear();
		}
	}

	formatFileSize(bytes: number): string {
		if (bytes === 0) return '0 Bytes';
		const k = 1024;
		const sizes = ['Bytes', 'KB', 'MB', 'GB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
	}

	onFileRemove(documentId: number) {
		if (!confirm('Вы уверены, что хотите удалить этот файл?')) {
			return;
		}

		this.facade.deleteRefundDocument(documentId).subscribe({
			next: () => {
				this.notificationToastService.addToast('Файл успешно удален', 'ok');
				this.loadDocuments(this.selectedResponsibleIdForDocuments() ?? undefined);
			},
			error: (error: unknown) => {
				const msg = error instanceof Error ? error.message : 'Неизвестная ошибка';
				this.notificationToastService.addToast('Ошибка удаления файла: ' + msg, 'error');
			},
		});
	}

	getUserName(user: RefundBrandResponsible['user']): string {
		const parts = [user.name, user.secondName, user.lastName].filter(Boolean);
		return parts.length > 0 ? parts.join(' ') : user.email || `ID: ${user.id}`;
	}

	getBrandName(brand: RefundBrandResponsible['brand']): string {
		if (!brand) return 'Не указан';
		return brand.code || brand.name || `ID: ${brand.id}`;
	}

	getResponsibleLabel(responsible: RefundBrandResponsible): string {
		const userStr = this.getUserName(responsible.user);
		const brandStr = this.getBrandName(responsible.brand);
		return `${userStr} — ${brandStr}`;
	}

	/** Расширение файла из имени (например ".docx") */
	getFileExtension(fileName: string): string {
		if (!fileName) return '';
		const i = fileName.lastIndexOf('.');
		return i > 0 ? fileName.slice(i).toLowerCase() : '';
	}

	/** Человекочитаемый тип файла по расширению */
	getFileTypeLabel(fileName: string): string {
		const ext = this.getFileExtension(fileName);
		const types: Record<string, string> = {
			'.pdf': 'PDF',
			'.doc': 'Word',
			'.docx': 'Word',
			'.xls': 'Excel',
			'.xlsx': 'Excel',
		};
		return types[ext] ?? (ext ? ext.slice(1).toUpperCase() : 'Файл');
	}
}
