import { Component, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';
import { DxDataGridComponent } from '@ui/components/dx-datagrid';
import { DatePicker } from 'primeng/datepicker';
import { FormsModule } from '@angular/forms';

@Component({
	selector: 'ets-dx-data-grid-extended',
	templateUrl: './dx-data-grid-extended.component.html',
	styleUrls: ['./dx-data-grid-extended.component.scss'],
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [DxDataGridComponent, DatePicker, FormsModule],
})
/** Это чистая обертка расширенная, с календарем, сохраненными настройкми. Таблица из админки в общем. Если нужна просто таблица то это ui-dx-data-grid*/
export class DxDataGridExtendedComponent {
	@Output() dgInstance = new EventEmitter<CustomEvent>();

	// Свойства для DatePicker
	selectedDate: Date | null = null;
	dateRange: Date[] | null = null;

	// Настройки календаря
	calendarConfig = {
		numberOfMonths: 2,
		showIcon: true,
		showButtonBar: true,
		showTime: false,
		showSeconds: false,
		hourFormat: '24' as const,
		dateFormat: 'dd.mm.yy',
		placeholder: 'Выберите дату',
		locale: 'ru',
	};

	onDgInstance(event: Event): void {
		const customEvent = event as CustomEvent;
		this.dgInstance.emit(customEvent);
	}
}
