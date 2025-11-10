import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Select } from 'primeng/select';

@Component({
	selector: 'lib-select-p',
	imports: [CommonModule, FormsModule, Select],
	templateUrl: './select-p.component.html',
	styleUrl: './select-p.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush
})
export class SelectPComponent {
	@Input() options: Array<Record<string, unknown>> = [];
	@Input() optionLabel: string = 'name';
	@Input() optionValue: string = 'code';
	@Input() placeholder: string = 'Выберите значение';
	@Input() title: string | undefined;
	@Input() required: boolean = false;
	@Input() selected: any = null;

	@Output() selectedChange = new EventEmitter<any>();

	onChange(value: any): void {
		this.selected = value;
		this.selectedChange.emit(value);
	}

	get isInvalid(): boolean {
		return this.required && (this.selected === null || this.selected === undefined);
	}
}
