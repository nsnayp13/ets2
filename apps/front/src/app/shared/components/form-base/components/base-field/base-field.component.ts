import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl } from '@angular/forms';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { FieldComputedData } from '../../types/field.types';

/**
 * Базовый компонент поля формы
 * Предоставляет общую структуру для всех типов полей
 */
@Component({
	selector: 'ets-base-field',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [CommonModule, ControlWrapComponent, ControlViewComponent, ControlComponent],
	template: `
		<lib-control-wrap
			[label]="dynamicLabel || fieldData?.config?.label || ''"
			[description]="fieldData?.config?.placeholder || ''"
			[editMode]="editMode"
			[errors]="fieldData?.hasError ? { message: fieldData?.errorMessage } : null"
			class="field-control-wrap"
		>
			<!-- View режим (отображение значения) -->
			<lib-control-view>
				<div #clickToEdit [class.required]="fieldData?.config?.required">
					<ng-content select="[slot=view]"></ng-content>
				</div>
			</lib-control-view>

			<!-- Control режим (редактирование) -->
			<lib-control>
				<ng-content select="[slot=control]"></ng-content>
			</lib-control>
		</lib-control-wrap>
	`,
	styles: [
		`
			.required {
				position: relative;
			}

			.required::after {
				content: '*';
				color: var(--danger-color, #dc3545);
				margin-left: 4px;
			}

			.placeholder-text {
				color: var(--text-muted, #6c757d);
				font-style: italic;
			}

			.field-input.p-invalid {
				border-color: var(--danger-color, #dc3545);
			}
		`,
	],
})
export class BaseFieldComponent {
	@Input() fieldData?: FieldComputedData;
	@Input() editMode = false;
	@Input() fieldName = '';
	@Input() dynamicLabel?: string;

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
}
