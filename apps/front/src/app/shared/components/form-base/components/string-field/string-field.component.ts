import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { InputMaskModule } from 'primeng/inputmask';
import { InputNumberModule } from 'primeng/inputnumber';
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
		TextareaModule,
		InputMaskModule,
		InputNumberModule,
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
				<!-- Textarea - для многострочного текста -->
				<textarea
					*ngIf="useTextarea"
					pTextarea
					[formControl]="control"
					[attr.placeholder]="placeholder"
					[rows]="textareaRows"
					[autoResize]="textareaAutoResize ? true : undefined"
					class="field-input w-full p-inputtext-sm"
					[class.p-invalid]="hasError"
					#focusOnOpen
				></textarea>

				<!-- Input Number - для числовых полей с форматированием -->
				<!-- Примечание: min/max валидация обрабатывается на уровне FormControl -->
				<p-inputNumber
					*ngIf="!useTextarea && useInputNumber"
					[formControl]="control"
					[placeholder]="placeholder"
					[minFractionDigits]="minFractionDigits"
					[maxFractionDigits]="maxFractionDigits"
					[useGrouping]="useGrouping"
					[showButtons]="false"
					inputStyleClass="field-input p-inputtext-sm"
					styleClass="w-full"
					size="small"
					[class.p-invalid]="hasError"
					#focusOnOpen
				></p-inputNumber>

				<!-- Input поля с маской -->
				<p-inputMask
					pSize="small"
					*ngIf="!useTextarea && !useInputNumber && hasMask"
					[formControl]="control"
					[mask]="mask"
					[slotChar]="slotChar"
					[unmask]="unmask"
					[placeholder]="placeholder"
					class="field-input"
					[class.p-invalid]="hasError"
					#focusOnOpen
				></p-inputMask>

				<!-- Input поля без маски и без InputNumber -->
				<input
					pSize="small"
					pInputText
					*ngIf="!useTextarea && !useInputNumber && !hasMask"
					[formControl]="control"
					[attr.placeholder]="placeholder"
					[attr.type]="inputType"
					[attr.step]="step"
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

			textarea.field-input {
				min-height: 120px;
			}

			.placeholder-text {
				color: var(--text-muted, #6c757d);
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

	/**
	 * Шаг для числового поля
	 */
	get step(): number | string | null {
		// Если явно указан step, используем его
		if (this.fieldData?.config?.step !== undefined) {
			return this.fieldData.config.step;
		}
		// Для числовых полей без step возвращаем 'any' для поддержки любых десятичных чисел
		if (this.inputType === 'number') {
			return 'any';
		}
		return null;
	}

	/**
	 * Использовать InputNumber вместо обычного input
	 */
	get useInputNumber(): boolean {
		return this.fieldData?.config?.useInputNumber || false;
	}

	/**
	 * Минимальное количество десятичных знаков для InputNumber
	 */
	get minFractionDigits(): number {
		return this.fieldData?.config?.minFractionDigits ?? 0;
	}

	/**
	 * Максимальное количество десятичных знаков для InputNumber
	 */
	get maxFractionDigits(): number {
		return this.fieldData?.config?.maxFractionDigits ?? 2;
	}

	/**
	 * Использовать разделители тысяч
	 */
	get useGrouping(): boolean {
		return this.fieldData?.config?.useGrouping ?? false;
	}

	/**
	 * Использовать textarea вместо input
	 */
	get useTextarea(): boolean {
		return this.fieldData?.config?.textarea === true;
	}

	/**
	 * Количество строк для textarea
	 */
	get textareaRows(): number {
		return this.fieldData?.config?.textareaRows ?? 3;
	}

	/**
	 * Автоматическое изменение размера textarea
	 */
	get textareaAutoResize(): boolean {
		return this.fieldData?.config?.textareaAutoResize === true;
	}
}
