import { Injectable } from '@angular/core';

interface ColumnConfig {
	dataField: string;
	caption: string;
}

interface EditingConfig {
	mode: 'row' | 'cell' | 'batch';
	allowUpdating?: boolean;
	allowColumnReordering?: boolean;
	allowDeleting?: boolean;
}

@Injectable({
	providedIn: 'root',
})
export class DataGridFactoryService {
	createColumn(config: ColumnConfig) {
		return {
			dataField: config.dataField,
			caption: config.caption,
		};
	}

	createEditingConfig(config: EditingConfig) {
		return {
			mode: config.mode,
			allowUpdating: config.allowUpdating ?? true,
			allowColumnReordering: config.allowColumnReordering ?? true,
			allowDeleting: config.allowDeleting ?? true,
		};
	}
}
