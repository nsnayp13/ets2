import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { BaseFieldComponent } from '../base-field/base-field.component';
import { FieldComputedData } from '../../types/field.types';
import { StringArrayFieldConfig } from '../../form-builder.interface';

/**
 * Компонент для массива строк
 * Поддерживает добавление, удаление и редактирование элементов массива
 */
@Component({
	selector: 'ets-string-array-field',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		InputTextModule,
		ButtonComponent,
		BaseFieldComponent,
	],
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
			<div slot="control" class="string-array-container">
				<!-- Кнопка добавления -->
				<div class="array-controls" *ngIf="arrayConfig?.allowAdd !== false">
					<button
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
					class="string-array-item"
				>
					<div class="string-array-item-content">
						<input
							pSize="small"
							pInputText
							[value]="item"
							[attr.placeholder]="itemPlaceholder"
							[attr.minlength]="arrayConfig?.itemMinLength"
							[attr.maxlength]="arrayConfig?.itemMaxLength"
							[attr.pattern]="arrayConfig?.itemPattern"
							(input)="onItemChange(i, $event)"
							class="string-array-input"
							[class.p-invalid]="hasError"
						/>
						<lib-button
							*ngIf="arrayConfig?.allowRemove !== false"
							type="danger"
							size="sm"
							(buttonClicked)="onRemoveItem(i)"
							class="string-array-remove-btn"
						>
							Удалить
						</lib-button>
					</div>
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
			.string-array-container {
				width: 100%;
			}

			.array-controls {
				margin-bottom: 0.5rem;
			}

			.add-button {
				font-size: 0.875rem;
			}

			.string-array-item {
				margin-bottom: 0.5rem;
			}

			.string-array-item-content {
				display: flex;
				gap: 0.5rem;
				align-items: center;
			}

			.string-array-input {
				flex: 1;
				min-width: 0;
			}

			.string-array-remove-btn {
				flex-shrink: 0;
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

			.p-invalid {
				border-color: var(--danger-color, #dc3545);
			}
		`,
	],
})
export class StringArrayFieldComponent {
	@Input() fieldData!: FieldComputedData;
	@Input() editMode = false;
	@Input() fieldName!: string;
	@Input() items: string[] = [];
	@Input() arrayConfig?: StringArrayFieldConfig;
	@Input() isMaxReached = false;

	@Output() addItem = new EventEmitter<void>();
	@Output() removeItem = new EventEmitter<number>();
	@Output() itemChange = new EventEmitter<{ index: number; value: string }>();

	/**
	 * Получение отображаемого значения
	 */
	get displayValue(): string {
		if (this.items.length === 0) return 'Нет элементов';
		return this.items.join(', ');
	}

	/**
	 * Проверка наличия ошибок
	 */
	get hasError(): boolean {
		return this.fieldData?.hasError || false;
	}

	/**
	 * Placeholder для элементов
	 */
	get itemPlaceholder(): string {
		return this.arrayConfig?.itemPlaceholder || 'Введите значение';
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
	 * Используем комбинацию индекса и значения элемента
	 * чтобы избежать переиспользования DOM при удалении элементов
	 */
	trackByIndex(index: number, item: string): string {
		return `${index}-${item}`;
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
	 * Изменение элемента
	 */
	onItemChange(index: number, event: Event): void {
		const target = event.target as HTMLInputElement;
		if (target) {
			this.itemChange.emit({
				index,
				value: target.value,
			});
		}
	}
}
