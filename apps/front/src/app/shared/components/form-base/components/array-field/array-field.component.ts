import {
	Component,
	Input,
	Output,
	EventEmitter,
	ChangeDetectionStrategy,
	forwardRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TemplateRef } from '@angular/core';
import { ApolloClient } from '@apollo/client';
import { ButtonModule } from 'primeng/button';
import { BaseFieldComponent } from '../base-field/base-field.component';
import { FieldComputedData } from '../../types/field.types';
import { ArrayFieldConfig } from '../../form-builder.interface';
import { FormBaseComponent, FormBaseConfig, FormSubmitData } from '../../form-base.component';

/**
 * Компонент для массива объектов
 * Поддерживает добавление, удаление и редактирование сложных объектов через вложенные FormBase
 */
@Component({
	selector: 'ets-array-field',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [CommonModule, ButtonModule, BaseFieldComponent, forwardRef(() => FormBaseComponent)],
	template: `
		<ets-base-field [fieldData]="fieldData" [editMode]="editMode" [fieldName]="fieldName">
			<!-- View режим -->
			<div slot="view">
				<span *ngIf="items.length > 0; else emptyTemplate">
					{{ displayValue }}
				</span>
				<ng-template #emptyTemplate>
					<span class="placeholder-text">Нет элементов</span>
				</ng-template>
			</div>

			<!-- Control режим -->
			<div slot="control" class="array-container">
				<!-- Кнопка добавления -->
				<div class="array-controls" *ngIf="arrayConfig?.allowAdd !== false">
					<button
						size="sm"
						type="button"
						class="p-button p-button-sm p-button-secondary add-button"
						(click)="onAddItem()"
						[disabled]="isMaxReached"
					>
						+ Добавить элемент
					</button>
				</div>

				<!-- Элементы массива -->
				<div
					*ngFor="let item of items; let i = index; trackBy: trackByIndex"
					class="array-item relative"
				>
					<p-button
						class="absolute top-0 right-0 z-10"
						*ngIf="arrayConfig?.allowRemove !== false"
						severity="secondary"
						size="small"
						type="button"
						icon="pi pi-trash"
						(onClick)="onRemoveItem(i)"
					></p-button>

					<!-- Рекурсивный вызов FormBase для каждого элемента массива -->
					<ets-form-base
						[autoRenderFields]="true"
						[config]="getItemFormConfig(item)"
						[isEditMode]="editMode"
						[loading]="false"
						[apolloClient]="apolloClient"
						(formSubmit)="onItemSubmit(i, $event)"
						(formReset)="onItemReset(i)"
						(formValueChange)="onItemValueChange(i, $event)"
						(templateInit)="onTemplateInit(i, $event)"
						(searchRequest)="onSearchRequest(i, $event)"
					></ets-form-base>
				</div>

				<!-- Информация о лимитах -->
				<div class="array-info" *ngIf="hasLimits">
					<small class="text-muted">{{ items.length }}{{ maxItemsText }}</small>
				</div>
			</div>
		</ets-base-field>
	`,
	styles: [
		`
			.array-container {
				width: 100%;
			}

			.array-controls {
				margin-bottom: 0.5rem;
			}

			.add-button {
				font-size: 0.875rem;
			}

			.array-item {
				margin-bottom: 1rem;
				border: 1px solid var(--border-color, #dee2e6);
				border-radius: 0.375rem;
				padding: 0.75rem;
			}

			.array-item-header {
				display: flex;
				justify-content: flex-end;
				margin-bottom: 0.5rem;
			}

			.array-info {
				margin-top: 0.25rem;
			}

			.text-muted {
				color: var(--text-muted, #6c757d);
			}

			.placeholder-text {
				color: var(--text-muted, #6c757d);
				font-style: italic;
			}
		`,
	],
})
export class ArrayFieldComponent {
	@Input() fieldData!: FieldComputedData;
	@Input() editMode = false;
	@Input() fieldName!: string;
	@Input() items: unknown[] = [];
	@Input() arrayConfig?: ArrayFieldConfig;
	@Input() isMaxReached = false;
	@Input() apolloClient?: ApolloClient;
	@Input() arrayTemplate?: TemplateRef<unknown> | null;

	@Output() addItem = new EventEmitter<void>();
	@Output() removeItem = new EventEmitter<number>();
	@Output() itemSubmit = new EventEmitter<{ index: number; data: FormSubmitData }>();
	@Output() itemReset = new EventEmitter<number>();
	@Output() itemValueChange = new EventEmitter<{ index: number; value: unknown }>();
	@Output() templateInit = new EventEmitter<{ index: number; template: TemplateRef<unknown> }>();
	@Output() searchRequest = new EventEmitter<{
		index: number;
		event: { fieldName: string; searchTerm: string };
	}>();

	/**
	 * Получение отображаемого значения
	 */
	get displayValue(): string {
		if (this.items.length === 0) return 'Нет элементов';

		if (this.arrayConfig?.displayItemCallback) {
			const displays = this.items.map(item => this.arrayConfig?.displayItemCallback?.(item));
			return displays.join(', ');
		}

		return `${this.items.length} элемент${this.items.length > 1 ? 'ов' : ''}`;
	}

	/**
	 * Получение списка полей элемента
	 */
	get itemFields(): string[] {
		if (!this.arrayConfig) return [];
		return Object.keys(this.arrayConfig.itemFormConfig);
	}

	/**
	 * Проверка наличия лимитов
	 */
	get hasLimits(): boolean {
		return !!(this.arrayConfig?.maxItems || this.arrayConfig?.minItems);
	}

	/**
	 * Текст с информацией о максимальном количестве
	 */
	get maxItemsText(): string {
		if (this.arrayConfig?.maxItems) {
			return ` / ${this.arrayConfig.maxItems}`;
		}
		return '';
	}

	/**
	 * TrackBy функция для оптимизации ngFor
	 * Используем комбинацию индекса и уникального идентификатора элемента
	 * чтобы избежать переиспользования DOM при удалении элементов
	 */
	trackByIndex(index: number, item: unknown): string {
		// Если у элемента есть id, используем его
		if (item && typeof item === 'object' && 'id' in item) {
			return `${index}-${item.id}`;
		}
		// Иначе используем индекс + JSON строку элемента для уникальности
		return `${index}-${JSON.stringify(item)}`;
	}

	/**
	 * Получение конфигурации формы для элемента
	 */
	getItemFormConfig(item: unknown): FormBaseConfig {
		if (!this.arrayConfig) {
			throw new Error('Array config not provided');
		}

		return {
			formConfig: this.arrayConfig.itemFormConfig,
			initialData: item as Record<string, unknown>,
			submitButtonText: 'Сохранить',
			cancelButtonText: 'Отмена',
			showResetButton: false,
			hideActionButtons: true, // Скрываем кнопки - данные берутся из form.value при submit родителя
			apolloClient: this.apolloClient,
		};
	}

	/**
	 * Добавление нового элемента
	 */
	onAddItem(): void {
		this.addItem.emit();
	}

	/**
	 * Удаление элемента
	 */
	onRemoveItem(index: number): void {
		this.removeItem.emit(index);
	}

	/**
	 * Отправка формы элемента
	 */
	onItemSubmit(index: number, data: FormSubmitData): void {
		this.itemSubmit.emit({ index, data });
	}

	/**
	 * Изменение значения вложенной формы
	 */
	onItemValueChange(index: number, value: unknown): void {
		this.itemValueChange.emit({ index, value });
	}

	/**
	 * Сброс элемента
	 */
	onItemReset(index: number): void {
		this.itemReset.emit(index);
	}

	/**
	 * Инициализация шаблона
	 */
	onTemplateInit(index: number, template: TemplateRef<unknown>): void {
		this.templateInit.emit({ index, template });
	}

	/**
	 * Запрос поиска от элемента
	 */
	onSearchRequest(index: number, event: { fieldName: string; searchTerm: string }): void {
		this.searchRequest.emit({ index, event });
	}
}
