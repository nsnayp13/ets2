import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonModule } from 'primeng/button';

@Component({
	selector: 'ets-loyalty-stat-form-actions',
	standalone: true,
	imports: [CommonModule, ButtonModule],
	template: `
		<div class="flex justify-end gap-2 mt-4">
			<button pButton type="button" class="p-button-text" (click)="onCancelClick()">
				{{ cancelLabel }}
			</button>
			<button
				pButton
				type="button"
				class="p-button-primary"
				[disabled]="disableSave"
				(click)="onSaveClick()"
			>
				{{ saveLabel }}
			</button>
		</div>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoyaltyStatFormActionsComponent {
	/** Отключить кнопку "Сохранить" */
	@Input() disableSave = false;

	/** Подписи на кнопках */
	@Input() cancelLabel = 'Отмена';
	@Input() saveLabel = 'Сохранить';

	@Output() cancelClick = new EventEmitter<void>();
	@Output() saveClick = new EventEmitter<void>();

	onCancelClick(): void {
		this.cancelClick.emit();
	}

	onSaveClick(): void {
		this.saveClick.emit();
	}
}
