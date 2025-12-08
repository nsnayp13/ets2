import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { MultiSelectModule } from 'primeng/multiselect';
import { BaseFieldComponent } from '../base-field/base-field.component';
import { FieldComputedData, ConstraintOption, FieldValue } from '../../types/field.types';

/**
 * Компонент для constraint-array полей (multiselect)
 * Поддерживает множественный выбор, поиск, динамическую загрузку данных и фильтрацию
 * Value: number[] - массив выбранных ID
 */
@Component({
	selector: 'ets-constraint-array-field',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [CommonModule, ReactiveFormsModule, MultiSelectModule, BaseFieldComponent],
	template: `
		<ets-base-field
			[fieldData]="fieldData"
			[editMode]="editMode"
			[fieldName]="fieldName"
			[dynamicLabel]="fieldName === 'accessDepartments' ? dynamicLabel : undefined"
		>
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
				<p-multiselect
					[formControl]="control"
					[options]="options"
					optionLabel="label"
					optionValue="value"
					[placeholder]="placeholder"
					[filter]="isSearch"
					[filterBy]="'label'"
					[showClear]="!isRequired"
					[display]="'chip'"
					[maxSelectedLabels]="3"
					[selectedItemsLabel]="selectedItemsLabel"
					class="field-input"
					[class.p-invalid]="hasError"
					[appendTo]="'body'"
					(onFilter)="onFilterChange($event)"
					#focusOnOpen
				>
					<!-- Индикатор загрузки -->
					<ng-template pTemplate="empty" *ngIf="isDynamic && isLoading">
						<div class="flex align-items-center justify-content-center p-2">
							<i class="pi pi-spin pi-spinner mr-2"></i>
							<span>{{ loadingText }}</span>
						</div>
					</ng-template>

					<!-- Пустое состояние -->
					<ng-template
						pTemplate="empty"
						*ngIf="isDynamic && !isLoading && (!options || options.length === 0)"
					>
						<div class="flex align-items-center justify-content-center p-2">
							<span>{{ emptyText }}</span>
						</div>
					</ng-template>
				</p-multiselect>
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

			.flex {
				display: flex;
			}

			.align-items-center {
				align-items: center;
			}

			.justify-content-center {
				justify-content: center;
			}

			.p-2 {
				padding: 0.5rem;
			}

			.mr-2 {
				margin-right: 0.5rem;
			}
		`,
	],
})
export class ConstraintArrayFieldComponent {
	@Input() fieldData!: FieldComputedData;
	@Input() editMode = false;
	@Input() fieldName!: string;

	@Output() filterChange = new EventEmitter<{ filter: string }>();

	/**
	 * Динамический label с количеством выбранных элементов
	 * Формат: "(количество) Доступ в подразделения"
	 */
	get dynamicLabel(): string {
		const value = this.control?.value;
		const baseLabel = this.fieldData?.config?.label || 'Доступ в подразделения';

		if (!value || !Array.isArray(value) || value.length === 0) {
			return baseLabel;
		}

		const count = value.length;
		return `(${count}) ${baseLabel}`;
	}

	/**
	 * Получение отображаемого значения
	 * Формат: "(количество) Название1, Название2..."
	 */
	get displayValue(): string {
		const value = this.control?.value;
		if (!value || !Array.isArray(value) || value.length === 0) {
			return '';
		}

		// Получаем метки для выбранных значений
		const selectedOptions = this.options.filter(opt => value.includes(opt.value));
		if (selectedOptions.length === 0) {
			return '';
		}

		const count = selectedOptions.length;
		const labels = selectedOptions.map(opt => opt.label);

		// Отображаем все элементы с количеством в начале
		return `(${count}) ${labels.join(', ')}`;
	}

	/**
	 * Получение placeholder текста
	 */
	get placeholderText(): string {
		return this.fieldData?.placeholderText || 'Выберите варианты';
	}

	/**
	 * Получение placeholder для multiselect
	 */
	get placeholder(): string {
		return this.fieldData?.config?.placeholder || 'Выберите варианты';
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
	 * Проверка состояния блокировки (disabled или loading)
	 */
	get isBlocked(): boolean {
		return this.isDisabled || this.isLoading;
	}

	/**
	 * Проверка обязательности поля
	 */
	get isRequired(): boolean {
		return this.fieldData?.config?.required || false;
	}

	/**
	 * Список опций для выбора
	 */
	get options(): ConstraintOption[] {
		return this.fieldData?.options || [];
	}

	/**
	 * Проверка режима поиска
	 */
	get isSearch(): boolean {
		return this.fieldData?.isSearch || false;
	}

	/**
	 * Проверка динамической загрузки
	 */
	get isDynamic(): boolean {
		return this.fieldData?.isDynamic || false;
	}

	/**
	 * Проверка состояния загрузки
	 */
	get isLoading(): boolean {
		return this.fieldData?.isLoading || false;
	}

	/**
	 * Текст загрузки
	 */
	get loadingText(): string {
		return this.fieldData?.loadingText || 'Загрузка...';
	}

	/**
	 * Текст пустого состояния
	 */
	get emptyText(): string {
		return this.fieldData?.emptyText || 'Нет данных';
	}

	/**
	 * Текст для отображения количества выбранных элементов
	 */
	get selectedItemsLabel(): string {
		const value = this.control?.value;
		if (!value || !Array.isArray(value)) {
			return 'Не выбрано';
		}
		return `{0} элемент(ов) выбрано`;
	}

	/**
	 * Обработка изменения фильтра
	 */
	onFilterChange(event: { filter?: string }): void {
		this.filterChange.emit({ filter: event.filter || '' });
	}
}
