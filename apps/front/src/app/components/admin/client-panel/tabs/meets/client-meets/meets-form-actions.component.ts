import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonModule } from 'primeng/button';

@Component({
	selector: 'ets-meets-form-actions',
	standalone: true,
	imports: [CommonModule, ButtonModule],
	template: `
		<div class="flex justify-end pt-2 gap-2">
			<button
				*ngIf="hasFieldsInEditMode"
				pButton
				type="button"
				[label]="cancelAllLabel"
				icon="pi pi-times"
				class="p-button-text p-button-sm"
				(click)="onCancelAllClick()"
			>
				{{ cancelAllLabel }}
			</button>
			<button
				*ngIf="isEditMode || hasFieldsInEditMode"
				pButton
				type="button"
				[label]="cancelEditLabel"
				class="p-button-text p-button-sm"
				(click)="onCancelClick()"
			>
				{{ cancelEditLabel }}
			</button>
			<button
				pButton
				type="button"
				[label]="saveLabel"
				icon="pi pi-check"
				class="p-button-sm"
				[disabled]="disableSave"
				(click)="onSaveClick()"
			>
				{{ saveLabel }}
			</button>
		</div>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MeetsFormActionsComponent {
	/** Показывать ли блок кнопок */
	@Input() showActions = false;

	/** Есть ли хоть одно поле в режиме редактирования */
	@Input() hasFieldsInEditMode = false;

	/** Сейчас форма в режиме редактирования */
	@Input() isEditMode = false;

	/** Отключить кнопку "Сохранить" */
	@Input() disableSave = false;

	/** Подписи на кнопках */
	@Input() cancelAllLabel = 'Сбросить';
	@Input() cancelEditLabel = 'Отменить';
	@Input() saveLabel = 'Сохранить';

	@Output() cancelAll = new EventEmitter<void>();
	@Output() cancelEdit = new EventEmitter<void>();
	@Output() save = new EventEmitter<void>();

	onCancelAllClick(): void {
		this.cancelAll.emit();
	}

	onCancelClick(): void {
		this.cancelEdit.emit();
	}

	onSaveClick(): void {
		this.save.emit();
	}
}
