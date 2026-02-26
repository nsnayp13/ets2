import {
	AfterViewInit,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	Input,
	OnDestroy,
	OnInit,
	inject,
	forwardRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	ReactiveFormsModule,
	FormControl,
	ControlValueAccessor,
	NG_VALUE_ACCESSOR,
} from '@angular/forms';
import { FileEntity, PhotoUploadComponent, PhotoUploadService } from '@ets/shared';
import { Fancybox } from '@fancyapps/ui';
import '@fancyapps/ui/dist/fancybox/fancybox.css';
import { ButtonModule } from 'primeng/button';
import { LoggerService } from '../../../core/services/logger.service';

@Component({
	selector: 'ets-photo-gallery-field',
	standalone: true,
	imports: [CommonModule, ReactiveFormsModule, PhotoUploadComponent, ButtonModule],
	templateUrl: './photo-gallery-field.component.html',
	styleUrl: './photo-gallery-field.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => PhotoGalleryFieldComponent),
			multi: true,
		},
	],
})
export class PhotoGalleryFieldComponent
	implements ControlValueAccessor, OnInit, AfterViewInit, OnDestroy
{
	private readonly photoUploadService = inject(PhotoUploadService);
	private readonly logger = inject(LoggerService);
	private readonly cdr = inject(ChangeDetectorRef);

	@Input() label = 'Картинки';
	@Input() editButtonLabel = 'Добавить изображения';
	@Input() galleryId = 'photo-gallery'; // ID для Fancybox
	@Input() folder?: string; // Подпапка для сохранения файлов (например: 'loyalty')

	// ControlValueAccessor
	private onChange: (value: number[] | null) => void = () => {
		// Инициализируется через registerOnChange
	};
	private onTouched: () => void = () => {
		// Инициализируется через registerOnTouched
	};
	private _value: number[] | null = null;
	private _internalControl: FormControl | null = null;

	// Файлы для отображения в режиме просмотра
	viewModeFiles: FileEntity[] = [];
	editMode = false;

	// Получаем control для PhotoUploadComponent
	get currentControl(): FormControl {
		if (!this._internalControl) {
			this._internalControl = new FormControl(this._value);
			// Подписываемся на изменения внутреннего контрола
			this._internalControl.valueChanges.subscribe((value: number[] | null) => {
				this._value = value;
				this.onChange(value);
				this.onTouched();
				// Загружаем файлы для просмотра
				if (value && Array.isArray(value) && value.length > 0) {
					this.loadViewModeFiles(value);
				} else {
					this.viewModeFiles = [];
					this.cdr.markForCheck();
				}
			});
		}
		return this._internalControl;
	}

	ngOnInit(): void {
		// Загружаем начальное значение если оно есть
		if (this._value && Array.isArray(this._value) && this._value.length > 0) {
			this.loadViewModeFiles(this._value);
		}
	}

	ngAfterViewInit(): void {
		// Инициализируем Fancybox для галереи
		Fancybox.bind(`[data-fancybox='${this.galleryId}']`);
	}

	ngOnDestroy(): void {
		Fancybox.destroy();
	}

	// Переключение режима редактирования
	onEditModeChange(isEdit: boolean): void {
		this.editMode = isEdit;
		this.cdr.markForCheck();
	}

	// Отмена редактирования
	onCancel(): void {
		this.editMode = false;
		this.cdr.markForCheck();
	}

	// Обработка изменений значения из PhotoUploadComponent
	onValueChange(value: number[] | null): void {
		this._value = value;
		this.onChange(value);
		this.onTouched();
		// Загружаем файлы для просмотра
		if (value && Array.isArray(value) && value.length > 0) {
			this.loadViewModeFiles(value);
		} else {
			this.viewModeFiles = [];
			this.cdr.markForCheck();
		}
	}

	/**
	 * Загрузка файлов для отображения в режиме просмотра
	 */
	private async loadViewModeFiles(fileIds: number[]): Promise<void> {
		try {
			const filesPromises = fileIds.map(id => this.photoUploadService.getFileById(id));
			const files = await Promise.all(filesPromises);
			this.viewModeFiles = files.filter((f): f is FileEntity => f !== null);
			this.cdr.markForCheck();
			// Инициализируем Fancybox после загрузки файлов
			setTimeout(() => {
				Fancybox.bind(`[data-fancybox='${this.galleryId}']`);
			}, 0);
		} catch (error: unknown) {
			this.logger.error('Ошибка загрузки файлов для просмотра', error);
			this.viewModeFiles = [];
			this.cdr.markForCheck();
		}
	}

	/**
	 * Получение URL изображения для отображения
	 */
	getImageUrl(file: FileEntity): string {
		if (file.previewUrl) {
			return file.previewUrl;
		}
		// Placeholder если нет previewUrl
		return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2U1ZTdlYiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM5Y2EzYWYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5ObyBJbWFnZTwvdGV4dD48L3N2Zz4=';
	}

	/**
	 * TrackBy функция для оптимизации рендеринга списка файлов
	 */
	trackByFileId(_index: number, file: FileEntity): number {
		return file.id;
	}

	// ControlValueAccessor implementation
	writeValue(value: number[] | null): void {
		this._value = value;
		// Обновляем внутренний контрол если он создан
		if (this._internalControl && value !== this._internalControl.value) {
			this._internalControl.setValue(value, { emitEvent: false });
		}
		// Загружаем файлы для просмотра
		if (value && Array.isArray(value) && value.length > 0) {
			this.loadViewModeFiles(value);
		} else {
			this.viewModeFiles = [];
			this.cdr.markForCheck();
		}
	}

	registerOnChange(fn: (value: number[] | null) => void): void {
		this.onChange = fn;
	}

	registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}

	setDisabledState(isDisabled: boolean): void {
		// Отключаем/включаем внутренний контрол
		if (this._internalControl) {
			if (isDisabled) {
				this._internalControl.disable();
			} else {
				this._internalControl.enable();
			}
		}
	}
}
