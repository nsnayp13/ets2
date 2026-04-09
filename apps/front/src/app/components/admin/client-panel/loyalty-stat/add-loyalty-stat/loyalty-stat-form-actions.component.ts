import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormActionsComponent } from '@app/shared/components/form-actions/form-actions.component';

@Component({
	selector: 'ets-loyalty-stat-form-actions',
	standalone: true,
	imports: [CommonModule, FormActionsComponent],
	template: `
		<ets-form-actions
			[showSave]="true"
			[showAdd]="false"
			[showCancel]="false"
			[showReset]="false"
			[saveLabel]="saveLabel"
			[saveDisabled]="disableSave"
			(save)="onSaveClick()"
		></ets-form-actions>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoyaltyStatFormActionsComponent {
	/** Отключить кнопку "Сохранить" */
	@Input() disableSave = false;

	/** Подписи на кнопках */
	@Input() saveLabel = 'Сохранить';

	@Output() saveClick = new EventEmitter<void>();

	onSaveClick(): void {
		this.saveClick.emit();
	}
}
