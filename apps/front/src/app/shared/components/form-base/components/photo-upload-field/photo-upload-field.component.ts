import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { BaseFieldComponent } from '../base-field/base-field.component';
import { FieldComputedData, FieldValue } from '../../types/field.types';
import { PhotoUploadComponent } from '@shared/components/photo-upload/photo-upload.component';
import { FormFieldConfig } from '../../form-builder.interface';

/**
 * Компонент для загрузки фото
 * Поддерживает одиночную и множественную загрузку
 */
@Component({
	selector: 'ets-photo-upload-field',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [CommonModule, ReactiveFormsModule, BaseFieldComponent, PhotoUploadComponent],
	template: `
		<ets-base-field [fieldData]="fieldData" [editMode]="true" [fieldName]="fieldName">
			<!-- View режим (не используется, всегда показываем control) -->
			<span slot="view">
				<span *ngIf="displayValue; else placeholderTemplate">
					{{ displayValue }}
				</span>
				<ng-template #placeholderTemplate>
					<span class="placeholder-text">
						{{ placeholderText }}
					</span>
				</ng-template>
			</span>

			<!-- Control режим (всегда показываем) -->
			<div slot="control">
				<ets-photo-upload
					[formControl]="control"
					[multiple]="multiple"
					[maxFiles]="maxFiles"
					[disabled]="isDisabled"
					[requiredAspectRatio]="requiredAspectRatio"
					class="w-full"
				></ets-photo-upload>
			</div>
		</ets-base-field>
	`,
	styles: [
		`
			.placeholder-text {
				color: var(--text-muted, #6c757d);
				font-style: italic;
			}
		`,
	],
})
export class PhotoUploadFieldComponent {
	@Input() fieldData!: FieldComputedData;
	@Input() editMode = false;
	@Input() fieldName!: string;

	/**
	 * Получение отображаемого значения
	 */
	get displayValue(): string {
		const control = this.control;
		if (!control) return '';

		const value = control.value;
		if (!value) return '';

		// Если это массив id
		if (Array.isArray(value)) {
			return value.length > 0 ? `Загружено файлов: ${value.length}` : '';
		}

		// Если это одиночный id
		if (typeof value === 'number') {
			return `Файл загружен (ID: ${value})`;
		}

		return '';
	}

	/**
	 * Получение placeholder текста
	 */
	get placeholderText(): string {
		return this.fieldData?.placeholderText || 'Файлы не загружены';
	}

	/**
	 * Получение control для привязки к форме
	 */
	get control() {
		return this.fieldData?.control as FormControl<FieldValue>;
	}

	/**
	 * Множественный выбор файлов
	 */
	get multiple(): boolean {
		return (this.fieldData?.config as FormFieldConfig)?.photoUploadConfig?.multiple || false;
	}

	/**
	 * Максимальное количество файлов
	 */
	get maxFiles(): number | undefined {
		return (this.fieldData?.config as FormFieldConfig)?.photoUploadConfig?.maxFiles;
	}

	/**
	 * Проверка disabled состояния
	 */
	get isDisabled(): boolean {
		return this.fieldData?.config?.disabled || false;
	}

	/**
	 * Требуемое соотношение сторон
	 */
	get requiredAspectRatio(): 'square' | undefined {
		return (this.fieldData?.config as FormFieldConfig)?.photoUploadConfig?.requiredAspectRatio;
	}
}
