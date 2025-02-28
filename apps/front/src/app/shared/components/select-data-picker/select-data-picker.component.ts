import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
	selector: 'ets-select-data-picker',
	imports: [CommonModule, FormsModule],
	templateUrl: './select-data-picker.component.html',
	styleUrl: './select-data-picker.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectDataPickerComponent {
	@Input() dates: string[] = []; // Массив доступных дат
  @Input() placeholder = '';
  @Output() dateChange = new EventEmitter<string>(); // Событие при выборе даты

	onDateChange(event: Event) {
		const target = event.target as HTMLSelectElement;
		this.dateChange.emit(target.value); // Отправляем новую дату родителю
	}
}
