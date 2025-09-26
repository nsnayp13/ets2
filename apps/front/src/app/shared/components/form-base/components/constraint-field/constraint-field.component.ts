import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { BaseFieldComponent } from '../base-field/base-field.component';
import { FieldComputedData, ConstraintOption, FieldValue } from '../../types/field.types';

/**
 * Компонент для constraint полей (select, dropdown)
 * Поддерживает поиск, динамическую загрузку данных и фильтрацию
 */
@Component({
	selector: 'ets-constraint-field',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [CommonModule, ReactiveFormsModule, SelectModule, BaseFieldComponent],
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
				<p-select
					size="small"
					[formControl]="control"
					[options]="options"
					optionLabel="label"
					optionValue="value"
					[placeholder]="placeholder"
					[filter]="isSearch"
					[filterBy]="'label'"
					[showClear]="!isRequired"
					[filterPlaceholder]="filterPlaceholder"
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
				</p-select>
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
export class ConstraintFieldComponent {
	@Input() fieldData!: FieldComputedData;
	@Input() editMode = false;
	@Input() fieldName!: string;

	@Output() filterChange = new EventEmitter<{ filter: string }>();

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
		return this.fieldData?.placeholderText || 'Выберите вариант';
	}

	/**
	 * Получение placeholder для select
	 */
	get placeholder(): string {
		return this.fieldData?.config?.placeholder || 'Выберите вариант';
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
	 * Placeholder для поиска
	 */
	get filterPlaceholder(): string {
		return this.isSearch ? 'Введите минимум 1 символ...' : 'Поиск...';
	}

	/**
	 * Обработка изменения фильтра
	 */
	onFilterChange(event: { filter?: string }): void {
		this.filterChange.emit({ filter: event.filter || '' });
	}
}
