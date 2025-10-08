import { Component, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';
import { DxDataGridComponent } from '@ui/components/dx-datagrid';

@Component({
	selector: 'ets-dx-data-grid-extended',
	templateUrl: './dx-data-grid-extended.component.html',
	styleUrls: ['./dx-data-grid-extended.component.scss'],
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [DxDataGridComponent],
})
/** Это чистая обертка расширенная, с календарем, сохраненными настройкми. Таблица из админки в общем. Если нужна просто таблица то это ui-dx-data-grid*/
export class DxDataGridExtendedComponent {
	@Output() dgInstance = new EventEmitter<CustomEvent>();

	onDgInstance(event: Event): void {
		const customEvent = event as CustomEvent;
		this.dgInstance.emit(customEvent);
	}
}
