import {
	Component,
	Input,
	forwardRef,
	ChangeDetectionStrategy,
	signal,
	computed,
	ChangeDetectorRef,
	Optional,
	Self,
	Injector,
	AfterViewInit,
	ViewChild,
	ElementRef,
} from '@angular/core';
import {
	ControlValueAccessor,
	NG_VALUE_ACCESSOR,
	NgControl,
	FormsModule,
	ReactiveFormsModule,
	AbstractControl,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { PhotoUploadService } from './photo-upload.service';
import { PhotoEditorComponent } from './photo-editor/photo-editor.component';
import { FileEntity } from './interfaces';
import { validateImageAspectRatio } from './validators/photo-validators';

@Component({
	selector: 'ets-photo-upload',
	standalone: true,
	imports: [CommonModule, FormsModule, ReactiveFormsModule, PhotoEditorComponent],
	templateUrl: './photo-upload.component.html',
	styleUrl: './photo-upload.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => PhotoUploadComponent),
			multi: true,
		},
	],
})
export class PhotoUploadComponent implements ControlValueAccessor, AfterViewInit {
	@Input() multiple = false; // Множественный выбор
	@Input() disabled = false;
	@Input() maxFiles?: number; // Максимум файлов при multiple=true
	@Input() requiredAspectRatio?: 'square'; // Требуемое соотношение сторон
	@Input() folder?: string; // Подпапка для сохранения (например: 'loyalty')

	private _files = signal<FileEntity[]>([]);
	readonly files = computed(() => this._files());
	readonly editingFile = signal<FileEntity | null>(null);
	readonly uploading = signal(false);
	readonly loading = signal(false); // Загрузка данных по id
	readonly isDragging = signal(false); // Состояние drag and drop

	@ViewChild('fileInput', { static: false }) fileInputRef!: ElementRef<HTMLInputElement>;
	// Храним ошибки валидации для каждого файла
	private _fileValidationErrors = signal<Map<number, { [key: string]: unknown }>>(new Map());
	readonly fileValidationErrors = computed(() => this._fileValidationErrors());

	// ControlValueAccessor implementation
	// Теперь работаем с id вместо полных объектов
	private onChange = (value: number | number[] | null) => {};
	private onTouched = () => {};

	private control: AbstractControl | null = null;

	constructor(
		private photoUploadService: PhotoUploadService,
		private cdr: ChangeDetectorRef,
		private injector: Injector,
	) {}

	ngAfterViewInit(): void {
		// Получаем control после инициализации view, чтобы избежать циклической зависимости
		// Используем setTimeout, чтобы убедиться, что все провайдеры инициализированы
		setTimeout(() => {
			try {
				// Пытаемся получить NgControl через injector
				// Используем skipSelf, чтобы не создавать циклическую зависимость
				const ngControl = this.injector.get(NgControl, null, { skipSelf: true });
				if (ngControl?.control) {
					this.control = ngControl.control;
				}
			} catch {
				// Игнорируем ошибку, если NgControl недоступен
			}
		}, 0);
	}

	writeValue(value: number | number[] | null): void {
		// writeValue должен быть синхронным, но загрузку выполняем асинхронно
		if (!value) {
			this._files.set([]);
			this.loading.set(false);
			this.cdr.markForCheck();
			return;
		}

		// Запускаем асинхронную загрузку
		this.loadFilesByIds(value);
	}

	private async loadFilesByIds(value: number | number[]): Promise<void> {
		this.loading.set(true);
		this.cdr.markForCheck();

		try {
			// Преобразуем id в массив
			const idsArray = Array.isArray(value) ? value : [value];

			// Загружаем данные по каждому id
			const filesPromises = idsArray.map(id => this.photoUploadService.getFileById(id));

			const files = await Promise.all(filesPromises);
			const validFiles = files.filter((f): f is FileEntity => f !== null);
			this._files.set(validFiles);

			// Валидируем загруженные файлы
			if (this.requiredAspectRatio && validFiles.length > 0) {
				await this.validateLoadedFiles(validFiles);
			}
		} catch (error) {
			console.error('Ошибка загрузки файлов по id:', error);
			this._files.set([]);
		} finally {
			this.loading.set(false);
			this.cdr.markForCheck();
		}
	}

	/**
	 * Валидация загруженных файлов по ID
	 */
	private async validateLoadedFiles(files: FileEntity[]): Promise<void> {
		const errors = new Map<number, { [key: string]: unknown }>();
		let hasErrors = false;

		for (const file of files) {
			if (file.previewUrl) {
				const validationError = await validateImageAspectRatio(
					file.previewUrl,
					this.requiredAspectRatio!,
				);
				if (validationError) {
					errors.set(file.id, validationError);
					hasErrors = true;
				}
			}
		}

		this._fileValidationErrors.set(errors);

		// Устанавливаем ошибку на control, если есть ошибки
		if (this.control) {
			if (hasErrors) {
				// Объединяем все ошибки в одну
				const combinedError: { [key: string]: unknown } = {};
				errors.forEach((error, fileId) => {
					combinedError[`photoAspectRatio_${fileId}`] = error;
				});
				// Основная ошибка для отображения
				combinedError['photoAspectRatio'] = {
					required: this.requiredAspectRatio,
					message: 'Изображение должно быть квадратным',
				};
				this.control.setErrors(combinedError);
				this.control.markAsTouched();
			} else {
				// Очищаем ошибки, если все файлы валидны
				this.control.setErrors(null);
			}
			this.control.updateValueAndValidity({ emitEvent: true });
			// Обновляем форму, если control является частью FormGroup
			if (this.control.parent) {
				this.control.parent.updateValueAndValidity({ emitEvent: true });
			}
		}

		this.cdr.markForCheck();
	}

	registerOnChange(fn: (value: number | number[] | null) => void): void {
		this.onChange = fn;
	}

	registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}

	setDisabledState(isDisabled: boolean): void {
		this.disabled = isDisabled;
		this.cdr.markForCheck();
	}

	async onFileSelect(event: Event): Promise<void> {
		if (this.disabled) return;

		const input = event.target as HTMLInputElement;
		if (!input.files?.length) return;

		const fileList = Array.from(input.files);
		const filesToProcess = this.multiple ? fileList : [fileList[0]];

		this.uploading.set(true);
		this.cdr.markForCheck();

		try {
			for (const file of filesToProcess) {
				if (this.maxFiles && this._files().length >= this.maxFiles) break;

				// Проверяем, что это изображение
				if (!file.type.startsWith('image/')) {
					console.warn('Выбранный файл не является изображением:', file.name);
					continue;
				}

			// Загружаем файл без предварительной валидации
			const fileEntity = await this.photoUploadService.uploadFile(file, this.folder);
			if (fileEntity) {
				this._files.update(files => [...files, fileEntity]);

				// Валидируем загруженный файл ПОСЛЕ загрузки
				if (this.requiredAspectRatio && fileEntity.previewUrl) {
					const validationError = await validateImageAspectRatio(
						fileEntity.previewUrl,
						this.requiredAspectRatio,
					);
					if (validationError) {
						// Сохраняем ошибку для этого файла
						this._fileValidationErrors.update(errors => {
							const newErrors = new Map(errors);
							newErrors.set(fileEntity.id, validationError);
							return newErrors;
						});

						// Устанавливаем ошибку на control
						if (this.control) {
							const currentErrors = this.control.errors || {};
							// Сохраняем другие ошибки, добавляем нашу
							const newErrors: { [key: string]: unknown } = { ...currentErrors };
							// Удаляем старые ошибки photoAspectRatio, если есть
							Object.keys(newErrors).forEach(key => {
								if (key.startsWith('photoAspectRatio')) {
									delete newErrors[key];
								}
							});
							// Добавляем новую ошибку
							newErrors['photoAspectRatio'] = validationError['photoAspectRatio'];
							this.control.setErrors(newErrors);
							this.control.markAsTouched();
							this.control.updateValueAndValidity({ emitEvent: true });
							// Обновляем форму, если control является частью FormGroup
							if (this.control.parent) {
								this.control.parent.updateValueAndValidity({ emitEvent: true });
							}
						}
					} else {
						// Удаляем ошибку для этого файла, если валидация прошла
						this._fileValidationErrors.update(errors => {
							const newErrors = new Map(errors);
							newErrors.delete(fileEntity.id);
							return newErrors;
						});

						// Очищаем ошибки на control, если все файлы валидны
						if (this.control && this._fileValidationErrors().size === 0) {
							const currentErrors = this.control.errors || {};
							const newErrors: { [key: string]: unknown } = {};
							// Сохраняем только ошибки, не связанные с photoAspectRatio
							Object.keys(currentErrors).forEach(key => {
								if (!key.startsWith('photoAspectRatio')) {
									newErrors[key] = currentErrors[key];
								}
							});
							if (Object.keys(newErrors).length === 0) {
								this.control.setErrors(null);
							} else {
								this.control.setErrors(newErrors);
							}
							this.control.updateValueAndValidity({ emitEvent: true });
							// Обновляем форму, если control является частью FormGroup
							if (this.control.parent) {
								this.control.parent.updateValueAndValidity({ emitEvent: true });
							}
						}
					}
				}
			}
		}

		this.emitValue();
	} finally {
		this.uploading.set(false);
		input.value = ''; // Сброс input для возможности повторной загрузки
		this.cdr.markForCheck();
	}
}

	/**
	 * Валидация соотношения сторон файла
	 */
	private async validateFileAspectRatio(file: File): Promise<{ [key: string]: unknown } | null> {
		if (!this.requiredAspectRatio) {
			return null;
		}

		// Создаем URL для изображения
		const imageUrl = URL.createObjectURL(file);

		try {
			const error = await validateImageAspectRatio(imageUrl, this.requiredAspectRatio);
			return error;
		} finally {
			// Освобождаем URL
			URL.revokeObjectURL(imageUrl);
		}
	}

	removeFile(file: FileEntity): void {
		if (this.disabled) return;
		this._files.update(files => files.filter(f => f.id !== file.id));

		// Удаляем ошибку валидации для удаленного файла
		this._fileValidationErrors.update(errors => {
			const newErrors = new Map(errors);
			newErrors.delete(file.id);
			return newErrors;
		});

		// Обновляем ошибки на control
		if (this.control) {
			if (this._fileValidationErrors().size === 0) {
				this.control.setErrors(null);
			} else {
				// Обновляем ошибки, оставляя только для оставшихся файлов
				const combinedError: { [key: string]: unknown } = {};
				this._fileValidationErrors().forEach((error, fileId) => {
					combinedError[`photoAspectRatio_${fileId}`] = error;
				});
				combinedError['photoAspectRatio'] = {
					required: this.requiredAspectRatio,
					message: 'Изображение должно быть квадратным',
				};
				this.control.setErrors(combinedError);
			}
			this.control.updateValueAndValidity({ emitEvent: true });
			// Обновляем форму, если control является частью FormGroup
			if (this.control.parent) {
				this.control.parent.updateValueAndValidity({ emitEvent: true });
			}
		}

		this.emitValue();
		this.cdr.markForCheck();
	}

	editFile(file: FileEntity): void {
		if (this.disabled) return;
		this.editingFile.set(file);
		this.cdr.markForCheck();
	}

	async onEditComplete(editedFile: FileEntity): Promise<void> {
		console.log('onEditComplete вызван с файлом:', editedFile);
		const currentFiles = this._files();
		const index = currentFiles.findIndex(f => f.id === editedFile.id);
		if (index === -1) {
			console.warn('Файл для редактирования не найден в списке, ID:', editedFile.id);
			this.editingFile.set(null);
			this.cdr.markForCheck();
			return;
		}

		// Проверяем aspect ratio после редактирования
		if (this.requiredAspectRatio && editedFile.previewUrl) {
			const validationError = await validateImageAspectRatio(
				editedFile.previewUrl,
				this.requiredAspectRatio,
			);
			if (validationError) {
				console.log('Ошибка валидации aspect ratio:', validationError);
				// Устанавливаем ошибку валидации
				if (this.control) {
					this.control.setErrors(validationError);
					this.control.markAsTouched();
					this.control.updateValueAndValidity({ emitEvent: true });
					// Обновляем форму, если control является частью FormGroup
					if (this.control.parent) {
						this.control.parent.updateValueAndValidity({ emitEvent: true });
					}
				}
				this.editingFile.set(null);
				this.cdr.markForCheck();
				return; // Не сохраняем файл при ошибке
			}
		}

		// Извлекаем base64 из previewUrl для отправки на сервер
		// previewUrl должен быть в формате data:image/...;base64,...
		if (!editedFile.previewUrl) {
			console.error('У отредактированного файла отсутствует previewUrl');
			this.editingFile.set(null);
			this.cdr.markForCheck();
			return;
		}

		const base64Data = editedFile.previewUrl.includes(',')
			? editedFile.previewUrl.split(',')[1]
			: null;

		if (!base64Data) {
			console.error('Не удалось извлечь base64 из previewUrl:', {
				previewUrl: editedFile.previewUrl?.substring(0, 100),
				hasComma: editedFile.previewUrl?.includes(','),
			});
			this.editingFile.set(null);
			this.cdr.markForCheck();
			return;
		}

		if (!editedFile.id) {
			console.error('У файла отсутствует ID');
			this.editingFile.set(null);
			this.cdr.markForCheck();
			return;
		}

		console.log(
			'Отправка обновления файла на сервер, ID:',
			editedFile.id,
			'base64 длина:',
			base64Data.length,
		);

		// Обновляем файл на сервере
		const updatedFile = await this.photoUploadService.updateFile(editedFile.id, base64Data);
		if (updatedFile) {
			console.log('Файл успешно обновлен на сервере:', updatedFile);
			// Сохраняем previewUrl из отредактированного файла, так как сервер может вернуть старый
			const updatedFileWithPreview: FileEntity = {
				...updatedFile,
				previewUrl: editedFile.previewUrl, // Используем previewUrl из редактора
			};
			const updatedFiles = [...currentFiles];
			updatedFiles[index] = updatedFileWithPreview;
			this._files.set(updatedFiles);
			console.log('Файл обновлен в локальном состоянии');

			// Удаляем ошибку валидации для обновленного файла, так как он уже прошел валидацию
			this._fileValidationErrors.update(errors => {
				const newErrors = new Map(errors);
				newErrors.delete(updatedFile.id);
				return newErrors;
			});

			// Очищаем ошибки после успешного сохранения, если все файлы валидны
			if (this.control) {
				if (this._fileValidationErrors().size === 0) {
					this.control.setErrors(null);
				}
				this.control.updateValueAndValidity({ emitEvent: true });
				// Обновляем форму, если control является частью FormGroup
				if (this.control.parent) {
					this.control.parent.updateValueAndValidity({ emitEvent: true });
				}
			}
			this.emitValue();
		} else {
			console.error('Не удалось обновить файл на сервере');
		}

		this.editingFile.set(null);
		this.cdr.markForCheck();
	}

	onEditCancel(): void {
		this.editingFile.set(null);
		this.cdr.markForCheck();
	}

	getImageUrl(file: FileEntity): string {
		if (file.previewUrl) {
			return file.previewUrl;
		}
		// Если нет previewUrl, можно использовать filepath для построения URL
		// или вернуть placeholder
		return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2U1ZTdlYiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM5Y2EzYWYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5ObyBJbWFnZTwvdGV4dD48L3N2Zz4=';
	}

	/**
	 * Проверка наличия ошибки валидации для файла
	 */
	hasValidationError(file: FileEntity): boolean {
		return this._fileValidationErrors().has(file.id);
	}

	canAddMore(): boolean {
		if (!this.multiple) {
			return this._files().length === 0;
		}
		if (this.maxFiles) {
			return this._files().length < this.maxFiles;
		}
		return true;
	}

	private emitValue(): void {
		const files = this._files();
		// Возвращаем только id
		if (this.multiple) {
			const ids = files.map(f => f.id);
			this.onChange(ids);
		} else {
			const id = files[0]?.id || null;
			this.onChange(id);
		}
		this.onTouched();
	}

	// Drag and Drop handlers
	onDragOver(event: DragEvent): void {
		event.preventDefault();
		event.stopPropagation();
		if (!this.disabled && this.canAddMore()) {
			this.isDragging.set(true);
		}
	}

	onDragLeave(event: DragEvent): void {
		event.preventDefault();
		event.stopPropagation();
		this.isDragging.set(false);
	}

	onDrop(event: DragEvent): void {
		event.preventDefault();
		event.stopPropagation();
		this.isDragging.set(false);

		if (this.disabled || !this.canAddMore()) return;

		const files = event.dataTransfer?.files;
		if (files && files.length > 0) {
			this.processFiles(Array.from(files));
		}
	}

	onFileInputChange(event: Event): void {
		const input = event.target as HTMLInputElement;
		if (input.files && input.files.length > 0) {
			this.processFiles(Array.from(input.files));
			input.value = ''; // Сброс input
		}
	}

	private async processFiles(fileList: File[]): Promise<void> {
		const filesToProcess = this.multiple ? fileList : [fileList[0]];

		this.uploading.set(true);
		this.cdr.markForCheck();

		try {
			for (const file of filesToProcess) {
				if (this.maxFiles && this._files().length >= this.maxFiles) break;

				// Проверяем, что это изображение
				if (!file.type.startsWith('image/')) {
					console.warn('Выбранный файл не является изображением:', file.name);
					continue;
				}

			// Загружаем файл без предварительной валидации
			const fileEntity = await this.photoUploadService.uploadFile(file, this.folder);
			if (fileEntity) {
				this._files.update(files => [...files, fileEntity]);

				// Валидируем загруженный файл ПОСЛЕ загрузки
				if (this.requiredAspectRatio && fileEntity.previewUrl) {
						const validationError = await validateImageAspectRatio(
							fileEntity.previewUrl,
							this.requiredAspectRatio,
						);
						if (validationError) {
							// Сохраняем ошибку для этого файла
							this._fileValidationErrors.update(errors => {
								const newErrors = new Map(errors);
								newErrors.set(fileEntity.id, validationError);
								return newErrors;
							});

							// Устанавливаем ошибку на control
							if (this.control) {
								const currentErrors = this.control.errors || {};
								// Сохраняем другие ошибки, добавляем нашу
								const newErrors: { [key: string]: unknown } = { ...currentErrors };
								// Удаляем старые ошибки photoAspectRatio, если есть
								Object.keys(newErrors).forEach(key => {
									if (key.startsWith('photoAspectRatio')) {
										delete newErrors[key];
									}
								});
								// Добавляем новую ошибку
								newErrors['photoAspectRatio'] = validationError['photoAspectRatio'];
								this.control.setErrors(newErrors);
								this.control.markAsTouched();
								this.control.updateValueAndValidity({ emitEvent: true });
								// Обновляем форму, если control является частью FormGroup
								if (this.control.parent) {
									this.control.parent.updateValueAndValidity({ emitEvent: true });
								}
							}
						} else {
							// Удаляем ошибку для этого файла, если валидация прошла
							this._fileValidationErrors.update(errors => {
								const newErrors = new Map(errors);
								newErrors.delete(fileEntity.id);
								return newErrors;
							});

							// Очищаем ошибки на control, если все файлы валидны
							if (this.control && this._fileValidationErrors().size === 0) {
								const currentErrors = this.control.errors || {};
								const newErrors: { [key: string]: unknown } = {};
								// Сохраняем только ошибки, не связанные с photoAspectRatio
								Object.keys(currentErrors).forEach(key => {
									if (!key.startsWith('photoAspectRatio')) {
										newErrors[key] = currentErrors[key];
									}
								});
								if (Object.keys(newErrors).length === 0) {
									this.control.setErrors(null);
								} else {
									this.control.setErrors(newErrors);
								}
								this.control.updateValueAndValidity({ emitEvent: true });
								// Обновляем форму, если control является частью FormGroup
								if (this.control.parent) {
									this.control.parent.updateValueAndValidity({ emitEvent: true });
								}
							}
						}
					}
				}
			}

			this.emitValue();
		} finally {
			this.uploading.set(false);
			this.cdr.markForCheck();
		}
	}
}
