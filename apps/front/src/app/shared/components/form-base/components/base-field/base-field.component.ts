import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl } from '@angular/forms';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { FieldComputedData } from '../../types/field.types';
import { ButtonModule } from 'primeng/button';

/**
 * Базовый компонент поля формы
 * Предоставляет общую структуру для всех типов полей
 */
@Component({
	selector: 'ets-base-field',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [CommonModule, ControlWrapComponent, ControlViewComponent, ControlComponent, ButtonModule],
	template: `
		<lib-control-wrap
			#controlWrap
			[label]="dynamicLabel || fieldData?.config?.label || ''"
			[description]="fieldData?.config?.placeholder || ''"
			[editMode]="editMode"
			[required]="fieldData?.config?.required || false"
			[errors]="fieldData?.hasError ? { message: fieldData?.errorMessage } : null"
			[hideRequiredErrorMessage]="true"
			(editModeChange)="onEditModeChange($event)"
			class="field-control-wrap"
		>
			<!-- View режим (отображение значения) -->
			<lib-control-view>
				<div #clickToEdit>
					<ng-content select="[slot=view]"></ng-content>
				</div>
			</lib-control-view>

			<!-- Control режим (редактирование) -->
			<lib-control>
				<div class="field-control-row">
					<div class="field-control-content">
						<ng-content select="[slot=control]"></ng-content>
					</div>
					<button
						*ngIf="!editMode && controlWrap.editMode"
						pButton
						type="button"
						icon="pi pi-times"
						class="p-button-text p-button-sm"
						(click)="onCancelEdit(controlWrap)"
						title="Отмена"
					></button>
				</div>
			</lib-control>
		</lib-control-wrap>
	`,
	styles: [
		`
			.placeholder-text {
				color: var(--text-muted, #6c757d);
			}

			.field-input.p-invalid {
				border-color: var(--danger-color, #dc3545);
			}

			.field-control-row {
				display: flex;
				align-items: flex-start;
				gap: 0.5rem;
			}

			.field-control-content {
				flex: 1 1 auto;
				min-width: 0;
			}
		`,
	],
})
export class BaseFieldComponent {
	@Input() fieldData?: FieldComputedData;
	@Input() editMode = false;
	@Input() fieldName = '';
	@Input() dynamicLabel?: string;
	private editStartValue: unknown = null;

	/**
	 * Получение отображаемого значения с fallback
	 */
	get displayValue(): string {
		if (this.fieldData?.displayValue) {
			return this.fieldData.displayValue;
		}
		return '';
	}

	/**
	 * Получение placeholder текста
	 */
	get placeholderText(): string {
		return this.fieldData?.placeholderText || 'Введите значение';
	}

	/**
	 * Проверка наличия ошибок
	 */
	get hasError(): boolean {
		return this.fieldData?.hasError || false;
	}

	/**
	 * Получение сообщения об ошибке
	 */
	get errorMessage(): string {
		return this.fieldData?.errorMessage || '';
	}

	/**
	 * Получение control для привязки к форме
	 */
	get control(): AbstractControl | null {
		return this.fieldData?.control || null;
	}

	/**
	 * Проверка обязательности поля
	 */
	get isRequired(): boolean {
		return this.fieldData?.config?.required || false;
	}

	/**
	 * Проверка disabled состояния
	 */
	get isDisabled(): boolean {
		return this.fieldData?.config?.disabled || false;
	}

	onEditModeChange(isEdit: boolean): void {
		if (isEdit) {
			this.editStartValue = this.cloneValue(this.control?.value);
		}
	}

	onCancelEdit(controlWrap: ControlWrapComponent): void {
		const control = this.control;
		if (control) {
			control.setValue(this.cloneValue(this.editStartValue));
			control.markAsPristine();
			control.markAsUntouched();
		}
		controlWrap.setEditMode(false);
	}

	private cloneValue<T>(value: T): T {
		if (value == null) {
			return value;
		}
		if (typeof value !== 'object') {
			return value;
		}
		try {
			return structuredClone(value);
		} catch {
			return JSON.parse(JSON.stringify(value)) as T;
		}
	}
}
