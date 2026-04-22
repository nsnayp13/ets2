import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormActionsComponent } from '@app/shared/components/form-actions/form-actions.component';

@Component({
	selector: 'ets-meets-form-actions',
	standalone: true,
	imports: [CommonModule, FormActionsComponent],
	template: `
		<div *ngIf="showActions" class="form-actions-row">
			<ets-form-actions
				[showSave]="true"
				[showSaveOnlyWhenDirty]="showSaveOnlyWhenDirty"
				[isDirty]="isDirty"
				[showAdd]="false"
				[showCancel]="false"
				[showReset]="false"
				[size]="'sm'"
				[saveLabel]="saveLabel"
				[saveDisabled]="disableSave"
				(save)="onSaveClick()"
			></ets-form-actions>
		</div>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MeetsFormActionsComponent {
	/** Показывать ли блок кнопок */
	@Input() showActions = false;
	/** Показывать кнопку "Сохранить" только если форма грязная */
	@Input() showSaveOnlyWhenDirty = false;
	/** Текущая "грязность" формы */
	@Input() isDirty = false;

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
