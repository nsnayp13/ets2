import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';

@Component({
	selector: 'ets-form-actions',
	standalone: true,
	imports: [CommonModule, ButtonComponent],
	template: `
		<div class="form-actions-row" [class.justify-end]="alignEnd">
			<lib-button
				*ngIf="showReset"
				nativeType="button"
				type="outline"
				[size]="size"
				iconLeft="pi pi-refresh"
				[label]="resetLabel"
				[disabled]="resetDisabled"
				(buttonClicked)="onReset()"
			></lib-button>

			<lib-button
				*ngIf="showCancel"
				nativeType="button"
				type="outline"
				[size]="size"
				iconLeft="pi pi-times"
				[label]="cancelLabel"
				[disabled]="cancelDisabled"
				(buttonClicked)="onCancel()"
			></lib-button>

			<lib-button
				*ngIf="showAdd"
				nativeType="button"
				type="primary"
				[size]="size"
				iconLeft="pi pi-plus"
				[label]="addLabel"
				[disabled]="addDisabled"
				(buttonClicked)="onAdd()"
			></lib-button>

			<lib-button
				*ngIf="shouldShowSaveButton()"
				[nativeType]="saveNativeType"
				type="primary"
				[size]="size"
				iconLeft="pi pi-check"
				[label]="saveLabel"
				[disabled]="saveDisabled"
				(buttonClicked)="onSave()"
			></lib-button>
		</div>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormActionsComponent {
	@Input() showSave = true;
	/**
	 * Если true, кнопка "Сохранить" отображается только когда форма грязная.
	 */
	@Input() showSaveOnlyWhenDirty = false;
	/**
	 * Флаг "грязности" формы. Используется вместе с showSaveOnlyWhenDirty.
	 */
	@Input() isDirty = true;
	@Input() showAdd = false;
	@Input() showCancel = false;
	@Input() showReset = false;

	@Input() saveLabel = 'Сохранить';
	@Input() addLabel = 'Добавить';
	@Input() cancelLabel = 'Отмена';
	@Input() resetLabel = 'Сбросить';

	@Input() saveDisabled = false;
	@Input() addDisabled = false;
	@Input() cancelDisabled = false;
	@Input() resetDisabled = false;

	@Input() alignEnd = false;
	@Input() size: 'sm' | 'md' | 'lg' = 'md';
	@Input() saveNativeType: 'button' | 'submit' = 'button';

	@Output() save = new EventEmitter<void>();
	@Output() add = new EventEmitter<void>();
	@Output() cancel = new EventEmitter<void>();
	@Output() reset = new EventEmitter<void>();

	onSave(): void {
		this.save.emit();
	}

	shouldShowSaveButton(): boolean {
		if (!this.showSave) return false;
		if (!this.showSaveOnlyWhenDirty) return true;
		return this.isDirty;
	}

	onAdd(): void {
		this.add.emit();
	}

	onCancel(): void {
		this.cancel.emit();
	}

	onReset(): void {
		this.reset.emit();
	}
}

