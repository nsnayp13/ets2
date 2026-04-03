import './locale-setup';

import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import 'zone.js';
import 'devextreme-exceljs-fork';
import 'file-saver';
import 'devextreme/excel_exporter';
import CustomStore from 'devextreme/data/custom_store';
import DataSource from 'devextreme/data/data_source';
import { DevExtremeComponent } from './dev-extreme/dev-extreme.component';

/**
 * Экземпляр `new CustomStore({ load })` из этого бандла совместим с DataGrid WC.
 * Объявление `{ type: 'custom' }` в опциях грида даёт E4020 — см. price-list-upload-products-popup.
 */
const w = window as Window & {
	EtsDevExtreme?: { CustomStore: typeof CustomStore; DataSource: typeof DataSource };
};
w.EtsDevExtreme = { CustomStore, DataSource };

createApplication()
	.then((app) => {
		const DevExtreme = createCustomElement(DevExtremeComponent, { injector: app.injector });
		customElements!.define('dev-extreme', DevExtreme);
	})
	.catch(err => console.error(err));
