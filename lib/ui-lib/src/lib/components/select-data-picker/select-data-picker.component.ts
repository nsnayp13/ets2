import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
	selector: 'lib-select-data-picker',
	imports: [CommonModule, FormsModule],
	templateUrl: './select-data-picker.component.html',
	styleUrl: './select-data-picker.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectDataPickerComponent {
	@Input() dates: string[] = [];
  @Input() placeholder = '';
  @Output() dateChange = new EventEmitter<string>();

	onDateChange(event: Event) {
		const target = event.target as HTMLSelectElement;
		this.dateChange.emit(target.value);
	}
}
