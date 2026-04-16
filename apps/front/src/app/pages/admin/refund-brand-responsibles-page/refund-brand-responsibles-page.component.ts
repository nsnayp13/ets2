import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { CardModule } from 'primeng/card';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import {
	RefundBrandResponsiblesPageFacade,
	RefundBrandResponsible,
} from './refund-brand-responsibles-page.facade';
import { BrandLookupComponent } from '../../../components/admin/client-panel/tabs/level_prices/brand-lookup/brand-lookup.component';
import {
	UniSelectLookupComponent,
	createUserLookupConfig,
	createGetUserQuery,
	createGetUsersQuery,
	formatUserDisplayName,
} from '../../../shared/components/uni-select-lookup';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { PhotoUploadService } from '@ets/shared';
import { OverlayOptions } from 'primeng/api';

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
		CardModule,
		ProgressSpinnerModule,
		BrandLookupComponent,
		UniSelectLookupComponent,
		TagModule,
		TooltipModule,
	],
	templateUrl: './refund-brand-responsibles-page.component.html',
	styleUrl: './refund-brand-responsibles-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RefundBrandResponsiblesPageComponent {
	private facade = inject(RefundBrandResponsiblesPageFacade);
	private fb = inject(FormBuilder);
	private notificationToastService = inject(NotificationToastService);
	private photoUpload = inject(PhotoUploadService);

	responsibles = signal<RefundBrandResponsible[]>([]);
	/** Имена файлов в диалоге (синхронно с `fileIds` формы). */
	dialogFileRows = signal<Array<{ id: number; filename: string }>>([]);
	loading = signal<boolean>(false);
	saving = signal<boolean>(false);
	uploadingFiles = signal<boolean>(false);
	showAddDialog = signal<boolean>(false);
	editingId = signal<number | null>(null);

	form = this.fb.group({
		userId: [null as number | null, Validators.required],
		brandId: [null as number | null, Validators.required],
		fileIds: [[] as number[]],
	});

	userLookupConfig = createUserLookupConfig({
		placeholder: 'Выберите пользователя',
	});
	getUserQuery = createGetUserQuery();
	getUsersQuery = createGetUsersQuery();

	/** Панель p-select в body должна быть выше маски p-dialog (только на этой странице). */
	readonly selectOverlayInDialog: OverlayOptions = { baseZIndex: 12000 };

	/** Заголовок диалога: новая запись или редактирование */
	dialogHeader = computed(() => (this.editingId() ? 'Редактирование' : 'Новая запись'));

	/** Таблица: по алфавиту по отображаемому имени бренда */
	responsiblesSortedByBrand = computed(() => {
		const list = [...this.responsibles()];
		list.sort((a, b) => {
			const cmp = this.getBrandName(a.brand).localeCompare(this.getBrandName(b.brand), 'ru', {
				sensitivity: 'base',
			});
			if (cmp !== 0) return cmp;
			return (a.id ?? 0) - (b.id ?? 0);
		});
		return list;
	});

	constructor() {
		this.loadData();
	}

	loadData() {
		this.loading.set(true);
		this.facade.getRefundBrandResponsibles().subscribe({
			next: responsibles => {
				this.responsibles.set(responsibles);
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

	onAdd() {
		this.editingId.set(null);
		this.form.reset({
			userId: null,
			brandId: null,
			fileIds: [],
		});
		this.dialogFileRows.set([]);
		this.showAddDialog.set(true);
	}

	onEdit(responsible: RefundBrandResponsible) {
		if (!responsible.id) {
			this.notificationToastService.addToast('Ошибка: не найден идентификатор записи', 'error');
			return;
		}
		this.editingId.set(responsible.id);
		this.dialogFileRows.set(
			(responsible.files ?? []).map(f => ({ id: f.id, filename: f.filename })),
		);
		this.showAddDialog.set(true);
		// После открытия диалога — чтобы CVA внутри модалки гарантированно получили значения
		queueMicrotask(() => {
			this.form.patchValue({
				userId: responsible.userId,
				brandId: responsible.brandId,
				fileIds: [...(responsible.fileIds ?? [])],
			});
		});
	}

	onCancel() {
		this.showAddDialog.set(false);
		this.form.reset({ userId: null, brandId: null, fileIds: [] });
		this.editingId.set(null);
		this.dialogFileRows.set([]);
	}

	onDialogHide() {
		if (!this.saving()) {
			this.showAddDialog.set(false);
			this.form.reset({ userId: null, brandId: null, fileIds: [] });
			this.editingId.set(null);
			this.dialogFileRows.set([]);
		}
	}

	async onDocumentFilesSelected(event: Event) {
		const input = event.target as HTMLInputElement;
		if (!input.files?.length) return;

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
		const maxSize = 10 * 1024 * 1024;

		const invalidFiles: string[] = [];
		const toUpload: File[] = [];

		for (const file of Array.from(input.files)) {
			const ext = this.getFileExtension(file.name);
			const isValidExt = allowedExtensions.includes(ext.toLowerCase());
			const isValidSize = file.size <= maxSize;
			if (!isValidExt) {
				invalidFiles.push(`${file.name} (недопустимый тип: ${ext})`);
			}
			if (!isValidSize) {
				invalidFiles.push(`${file.name} (размер превышает ${maxSize / 1024 / 1024}MB)`);
			}
			if (isValidExt && isValidSize) {
				toUpload.push(file);
			}
		}

		if (invalidFiles.length > 0) {
			this.notificationToastService.addToast(
				`Некорректные файлы: ${invalidFiles.join(', ')}`,
				'error',
			);
		}
		if (toUpload.length === 0) {
			input.value = '';
			return;
		}

		this.uploadingFiles.set(true);
		const ids = [...(this.form.get('fileIds')?.value ?? [])];
		const rows = [...this.dialogFileRows()];

		try {
			for (const file of toUpload) {
				const fe = await this.photoUpload.uploadFile(file, 'refund-settings');
				if (fe) {
					ids.push(fe.id);
					rows.push({ id: fe.id, filename: fe.filename });
				}
			}
			this.form.patchValue({ fileIds: ids });
			this.dialogFileRows.set(rows);
		} finally {
			this.uploadingFiles.set(false);
			input.value = '';
		}
	}

	removeDialogFile(fileId: number) {
		const ids = (this.form.get('fileIds')?.value ?? []).filter((x: number) => x !== fileId);
		this.form.patchValue({ fileIds: ids });
		this.dialogFileRows.update(rows => rows.filter(r => r.id !== fileId));
	}

	confirmRemoveDialogFile(fileId: number) {
		if (
			!confirm(
				'Удалить этот файл из списка? Изменения применятся после нажатия «Сохранить».',
			)
		) {
			return;
		}
		this.removeDialogFile(fileId);
	}

	async downloadDialogFile(fileId: number, displayName: string) {
		try {
			const file = await this.photoUpload.getFileById(fileId);
			const url = file?.previewUrl;
			if (!url) {
				this.notificationToastService.addToast(
					'Не удалось получить файл для скачивания',
					'error',
				);
				return;
			}
			const name =
				(displayName || file.filename || `file-${fileId}`).trim() || `file-${fileId}`;
			const a = document.createElement('a');
			a.href = url;
			a.download = name;
			a.rel = 'noopener';
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
		} catch {
			this.notificationToastService.addToast('Ошибка скачивания файла', 'error');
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
		const fileIds = formValue.fileIds ?? [];

		if (!userId || !brandId || typeof userId !== 'number' || typeof brandId !== 'number') {
			this.notificationToastService.addToast('Выберите пользователя и бренд', 'error');
			return;
		}

		const currentEditId = this.editingId();
		this.saving.set(true);

		const onSuccess = () => {
			this.notificationToastService.addToast('Сохранено', 'ok');
			this.loadData();
			this.saving.set(false);
			this.showAddDialog.set(false);
			this.form.reset({ userId: null, brandId: null, fileIds: [] });
			this.editingId.set(null);
			this.dialogFileRows.set([]);
		};

		if (currentEditId) {
			this.facade
				.updateRefundBrandResponsible({
					id: Number(currentEditId),
					userId: Number(userId),
					brandId: Number(brandId),
					fileIds,
				})
				.subscribe({
					next: onSuccess,
					error: error => {
						this.notificationToastService.addToast(
							'Ошибка сохранения: ' + error.message,
							'error',
						);
						this.saving.set(false);
					},
				});
		} else {
			this.facade
				.createRefundBrandResponsible({
					userId,
					brandId,
					fileIds,
				})
				.subscribe({
					next: onSuccess,
					error: error => {
						this.notificationToastService.addToast(
							'Ошибка сохранения: ' + error.message,
							'error',
						);
						this.saving.set(false);
					},
				});
		}
	}

	onDelete(id: number) {
		if (
			!confirm('Удалить эту запись? Связанные файлы будут удалены вместе с ней.')
		) {
			return;
		}

		this.facade.deleteRefundBrandResponsible(id).subscribe({
			next: () => {
				this.notificationToastService.addToast('Запись удалена', 'ok');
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

	/** Для таблицы: как в lookup — Фамилия Имя, при необходимости подразделение; без email. */
	getResponsiblePersonLabel(r: RefundBrandResponsible): string {
		const u = r.user;
		if (u) {
			const name = formatUserDisplayName(u);
			const dept = u.department?.title?.trim();
			if (dept) {
				return `${name} — ${dept}`;
			}
			return name;
		}
		if (r.userId != null) {
			return `Пользователь #${r.userId}`;
		}
		return '—';
	}

	/** Одно отображаемое имя бренда без дублирования кода в скобках. */
	getBrandName(brand: RefundBrandResponsible['brand']): string {
		if (!brand) return '—';
		const name = brand.name?.trim();
		if (name) return name;
		const code = brand.code?.trim();
		if (code) return code;
		return `ID ${brand.id}`;
	}

	getFileExtension(fileName: string): string {
		if (!fileName) return '';
		const i = fileName.lastIndexOf('.');
		return i > 0 ? fileName.slice(i).toLowerCase() : '';
	}

	fileCountLabel(r: RefundBrandResponsible): string {
		return String(r.fileIds?.length ?? 0);
	}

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
