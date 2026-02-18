import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs/operators';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { FileUploadModule } from 'primeng/fileupload';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import {
	GET_REFUND_BRAND_RESPONSIBLES,
	CREATE_REFUND_BRAND_RESPONSIBLE,
	UPDATE_REFUND_BRAND_RESPONSIBLE,
	DELETE_REFUND_BRAND_RESPONSIBLE,
	GET_REFUND_DOCUMENTS,
	DELETE_REFUND_DOCUMENT,
} from './refund-brand-responsibles-page.graphql';
import { BrandLookupComponent } from '../../../components/admin/client-panel/tabs/level_prices/brand-lookup/brand-lookup.component';
import {
	UniSelectLookupComponent,
	createUserLookupConfig,
	createGetUserQuery,
	createGetUsersQuery,
} from '../../../shared/components/uni-select-lookup';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../core/services/logger.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '@environments/environment';

interface RefundBrandResponsible {
	id: number;
	userId: number;
	brandId: number;
	user: {
		id: number;
		name?: string;
		secondName?: string;
		lastName?: string;
		email?: string;
	};
	brand: {
		id: number;
		name: string;
		code?: string;
	};
}

interface RefundDocument {
	id: number;
	refundBrandResponsibleId: number;
	fileName: string;
	filePath?: string | null;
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
		ToastModule,
		BrandLookupComponent,
		UniSelectLookupComponent,
	],
	providers: [MessageService],
	templateUrl: './refund-brand-responsibles-page.component.html',
	styleUrl: './refund-brand-responsibles-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RefundBrandResponsiblesPageComponent {
	private apollo = inject(Apollo);
	private fb = inject(FormBuilder);
	private notificationToastService = inject(NotificationToastService);
	private logger = inject(LoggerService);
	private http = inject(HttpClient);
	private messageService = inject(MessageService);

	// Signals
	responsibles = signal<RefundBrandResponsible[]>([]);
	documents = signal<RefundDocument[]>([]);
	loading = signal<boolean>(false);
	saving = signal<boolean>(false);
	showAddDialog = signal<boolean>(false);
	editingId = signal<number | null>(null);
	selectedBrandId = signal<number | null>(null);
	selectedUserId = signal<number | null>(null);
	/** Выбранная привязка (id из refund_brand_responsible) для блока «Файлы» */
	selectedResponsibleIdForDocuments = signal<number | null>(null);
	/** Алиас для совместимости (шаблон мог кэшироваться как selectedUserIdForDocuments) */
	get selectedUserIdForDocuments() {
		return this.selectedResponsibleIdForDocuments;
	}
	uploadedFiles = signal<File[]>([]);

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

	constructor() {
		this.loadData();
	}

	loadData() {
		this.loading.set(true);
		this.apollo
			.watchQuery<{ refundBrandResponsibles: RefundBrandResponsible[] }>({
				query: GET_REFUND_BRAND_RESPONSIBLES,
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(map(result => result.data?.refundBrandResponsibles ?? []))
			.subscribe({
				next: responsibles => {
					this.logger.info(
						'[RefundBrandResponsibles] Загружено привязок:',
						responsibles.length,
					);
					responsibles.forEach((r, i) => {
						this.logger.info(`[RefundBrandResponsibles] Привязка ${i + 1}:`, {
							id: r.id,
							userId: r.userId,
							brandId: r.brandId,
							brand: r.brand,
							user: r.user,
						});
					});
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
		this.apollo
			.query<{ refundDocuments: RefundDocument[] }>({
				query: GET_REFUND_DOCUMENTS,
				variables: { refundBrandResponsibleId: refundBrandResponsibleId ?? null },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.refundDocuments ?? []))
			.subscribe({
				next: documents => {
					this.documents.set(documents);
				},
				error: error => {
					this.logger.error(
						'[RefundBrandResponsibles] Ошибка загрузки документов:',
						error,
					);
				},
			});
	}

	onAdd() {
		this.editingId.set(null);
		this.form.reset();
		this.selectedUserId.set(null);
		this.showAddDialog.set(true);
	}

	onEdit(responsible: RefundBrandResponsible) {
		this.editingId.set(responsible.id);
		this.form.patchValue({
			userId: responsible.userId,
			brandId: responsible.brandId,
		});
		this.selectedUserId.set(responsible.userId);
		this.showAddDialog.set(true);
	}

	onCancel() {
		this.showAddDialog.set(false);
		this.form.reset();
		this.editingId.set(null);
		this.selectedUserId.set(null);
	}

	onSave() {
		if (this.form.invalid) {
			this.notificationToastService.addToast('Заполните все обязательные поля', 'error');
			return;
		}

		const formValue = this.form.getRawValue();
		const userId = formValue.userId;
		const brandId = formValue.brandId;

		if (!userId || !brandId) {
			this.notificationToastService.addToast('Выберите пользователя и бренд', 'error');
			return;
		}

		this.saving.set(true);
		const editingId = this.editingId();

		if (editingId) {
			// Update
			this.apollo
				.mutate<{ updateRefundBrandResponsible: RefundBrandResponsible }>({
					mutation: UPDATE_REFUND_BRAND_RESPONSIBLE,
					variables: {
						input: {
							id: editingId,
							userId,
							brandId,
						},
					},
				})
				.subscribe({
					next: () => {
						this.notificationToastService.addToast('Привязка успешно обновлена', 'ok');
						this.loadData();
						this.onCancel();
						this.saving.set(false);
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
			this.apollo
				.mutate<{ createRefundBrandResponsible: RefundBrandResponsible }>({
					mutation: CREATE_REFUND_BRAND_RESPONSIBLE,
					variables: {
						input: {
							userId,
							brandId,
						},
					},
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

		this.apollo
			.mutate<{ deleteRefundBrandResponsible: boolean }>({
				mutation: DELETE_REFUND_BRAND_RESPONSIBLE,
				variables: { id },
			})
			.subscribe({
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

	onUserChange(userId: number | null) {
		this.selectedUserId.set(userId);
		this.form.patchValue({ userId });
	}

	onBrandChange(brandId: number | null) {
		this.form.patchValue({ brandId });
		this.selectedBrandId.set(brandId);
	}

	onResponsibleChangeForDocuments(responsibleId: number | null) {
		this.selectedResponsibleIdForDocuments.set(responsibleId);
		if (responsibleId !== null) {
			this.loadDocuments(responsibleId);
		} else {
			this.loadDocuments();
		}
	}

	/** Клик по строке таблицы привязок — показываем файлы этой привязки справа */
	onResponsibleRowClick(responsible: RefundBrandResponsible) {
		this.onResponsibleChangeForDocuments(responsible.id);
	}

	onFileSelect(event: { files: File[] }) {
		this.uploadedFiles.set([...event.files]);
	}

	onFileUpload(event: { files: File[] }, refundBrandResponsibleId: number | null) {
		const files = event.files;
		if (files.length === 0) return;

		const formData = new FormData();
		files.forEach(file => {
			formData.append('files', file);
		});
		if (refundBrandResponsibleId) {
			formData.append('refundBrandResponsibleId', refundBrandResponsibleId.toString());
		}

		this.http.post(`${environment.apiUrl}/refund/documents/upload`, formData).subscribe({
			next: (_response: unknown) => {
				this.notificationToastService.addToast('Файлы успешно загружены', 'ok');
				this.uploadedFiles.set([]);
				this.loadDocuments(refundBrandResponsibleId ?? undefined);
			},
			error: error => {
				this.notificationToastService.addToast(
					'Ошибка загрузки файлов: ' + error.message,
					'error',
				);
			},
		});
	}

	onFileRemove(documentId: number) {
		if (!confirm('Вы уверены, что хотите удалить этот файл?')) {
			return;
		}

		this.apollo
			.mutate<{ deleteRefundDocument: boolean }>({
				mutation: DELETE_REFUND_DOCUMENT,
				variables: { id: documentId },
			})
			.subscribe({
				next: () => {
					this.notificationToastService.addToast('Файл успешно удален', 'ok');
					this.loadDocuments(this.selectedResponsibleIdForDocuments() ?? undefined);
				},
				error: error => {
					this.notificationToastService.addToast(
						'Ошибка удаления файла: ' + error.message,
						'error',
					);
				},
			});
	}

	getUserName(user: RefundBrandResponsible['user']): string {
		const parts = [user.name, user.secondName, user.lastName].filter(Boolean);
		return parts.length > 0 ? parts.join(' ') : user.email || `ID: ${user.id}`;
	}

	getBrandName(brand: RefundBrandResponsible['brand']): string {
		if (!brand) {
			this.logger.warn('[RefundBrandResponsibles] Brand is null or undefined');
			return 'Не указан';
		}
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
