import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { BaseFieldComponent } from '../base-field/base-field.component';
import { FieldComputedData, FieldValue } from '../../types/field.types';

/**
 * Компонент для boolean полей (checkbox, toggle switch)
 * Отображает переключатель для булевых значений
 */
@Component({
	selector: 'ets-boolean-field',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [CommonModule, ReactiveFormsModule, ToggleSwitchModule, BaseFieldComponent],
	template: `
		<ets-base-field [fieldData]="fieldData" [editMode]="editMode" [fieldName]="fieldName">
			<!-- View режим -->
			<span slot="view">
				<span [class]="getBooleanDisplayClass()">
					{{ displayValue }}
				</span>
			</span>

			<!-- Control режим -->
			<div slot="control">
				<p-toggleSwitch
					[formControl]="control"
					[disabled]="isDisabled"
					class="field-input"
					[class.p-invalid]="hasError"
				></p-toggleSwitch>
				<span *ngIf="hasLabel" class="toggle-label">
					{{ label }}
				</span>
			</div>
		</ets-base-field>
	`,
	styles: [
		`
			.field-input {
				margin-right: 0.5rem;
			}

			.field-input.p-invalid {
				border-color: var(--danger-color, #dc3545);
			}

			.toggle-label {
				font-size: 0.9rem;
				color: var(--text-color, #333);
				vertical-align: middle;
			}

			.boolean-true {
				color: var(--success-color, #28a745);
				font-weight: 500;
			}

			.boolean-false {
				color: var(--muted-color, #6c757d);
			}

			.boolean-null {
				color: var(--warning-color, #ffc107);
				font-style: italic;
			}
		`,
	],
})
export class BooleanFieldComponent {
	@Input() fieldData!: FieldComputedData;
	@Input() editMode = false;
	@Input() fieldName!: string;

	/**
	 * Получение отображаемого значения
	 */
	get displayValue(): string {
		const value = this.fieldData?.typedValue;

		if (value === true) {
			return 'Да';
		} else if (value === false) {
			return 'Нет';
		} else {
			return 'Не установлено';
		}
	}

	/**
	 * Получение CSS класса для отображения boolean значения
	 */
	getBooleanDisplayClass(): string {
		const value = this.fieldData?.typedValue;

		if (value === true) {
			return 'boolean-true';
		} else if (value === false) {
			return 'boolean-false';
		} else {
			return 'boolean-null';
		}
	}

	/**
	 * Проверка наличия ошибок
	 */
	get hasError(): boolean {
		return this.fieldData?.hasError || false;
	}

	/**
	 * Получение control для привязки к форме
	 */
	get control() {
		return this.fieldData?.control as FormControl<FieldValue>;
	}

	/**
	 * Проверка disabled состояния
	 */
	get isDisabled(): boolean {
		return this.fieldData?.config?.disabled || false;
	}

	/**
	 * Проверка наличия метки
	 */
	get hasLabel(): boolean {
		return !!this.label;
	}

	/**
	 * Получение метки для переключателя
	 */
	get label(): string {
		return this.fieldData?.config?.placeholder || '';
	}
}
