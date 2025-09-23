import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { InputMaskModule } from 'primeng/inputmask';
import { BaseFieldComponent } from '../base-field/base-field.component';
import { FieldComputedData, FieldValue } from '../../types/field.types';

/**
 * Компонент для строковых полей (text, email, number)
 * Поддерживает маски ввода и различные типы input
 */
@Component({
	selector: 'ets-string-field',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		InputTextModule,
		InputMaskModule,
		BaseFieldComponent,
	],
	template: `
		<ets-base-field [fieldData]="fieldData" [editMode]="editMode" [fieldName]="fieldName">
			<!-- View режим -->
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

			<!-- Control режим -->
			<div slot="control">
				<!-- Input поля с маской -->
				<p-inputMask
					pSize="small"
					*ngIf="hasMask"
					[formControl]="control"
					[mask]="mask"
					[slotChar]="slotChar"
					[unmask]="unmask"
					[placeholder]="placeholder"
					[disabled]="isDisabled"
					class="field-input"
					[class.p-invalid]="hasError"
					#focusOnOpen
				></p-inputMask>

				<!-- Input поля без маски -->
				<input
					pSize="small"
					pInputText
					*ngIf="!hasMask"
					[formControl]="control"
					[attr.placeholder]="placeholder"
					[attr.type]="inputType"
					[disabled]="isDisabled"
					class="field-input"
					[class.p-invalid]="hasError"
					#focusOnOpen
				/>
			</div>
		</ets-base-field>
	`,
	styles: [
		`
			.field-input {
				width: 100%;
			}

			.field-input.p-invalid {
				border-color: var(--danger-color, #dc3545);
			}

			.placeholder-text {
				color: var(--text-muted, #6c757d);
				font-style: italic;
			}
		`,
	],
})
export class StringFieldComponent {
	@Input() fieldData!: FieldComputedData;
	@Input() editMode = false;
	@Input() fieldName!: string;

	/**
	 * Получение отображаемого значения
	 */
	get displayValue(): string {
		return this.fieldData?.displayValue || '';
	}

	/**
	 * Получение placeholder текста
	 */
	get placeholderText(): string {
		return this.fieldData?.placeholderText || 'Введите значение';
	}

	/**
	 * Получение placeholder для input
	 */
	get placeholder(): string {
		return this.fieldData?.config?.placeholder || '';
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
	 * Тип input элемента
	 */
	get inputType(): string {
		return this.fieldData?.inputType || 'text';
	}

	/**
	 * Проверка наличия маски
	 */
	get hasMask(): boolean {
		return this.fieldData?.hasMask || false;
	}

	/**
	 * Маска для поля
	 */
	get mask(): string {
		return this.fieldData?.mask || '';
	}

	/**
	 * Символ-заполнитель для маски
	 */
	get slotChar(): string {
		return this.fieldData?.slotChar || '_';
	}

	/**
	 * Возвращать значение без маски
	 */
	get unmask(): boolean {
		return this.fieldData?.unmask || false;
	}
}
