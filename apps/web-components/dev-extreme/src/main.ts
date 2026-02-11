import './locale-setup';

import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import 'zone.js';
import 'devextreme-exceljs-fork';
import 'file-saver';
import 'devextreme/excel_exporter';
import { EtsDexPopupComponent } from './dex-popup/ets-dex-popup.component';
import { DevExtremeComponent } from './dev-extreme/dev-extreme.component';

createApplication()
	.then((app) => {
		const DevExtreme = createCustomElement(DevExtremeComponent, { injector: app.injector });
		customElements!.define('dev-extreme', DevExtreme);
	})
	.catch(err => console.error(err));
