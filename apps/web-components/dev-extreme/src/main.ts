import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import 'zone.js';
import { EtsDexPopupComponent } from './dex-popup/ets-dex-popup.component';
import { DevExtremeComponent } from './dev-extreme/dev-extreme.component';
import { loadMessages, locale } from 'devextreme/localization';
import ruMessages from 'devextreme/localization/messages/ru.json';
import config from 'devextreme/core/config';



createApplication()
	.then(app => {
		config({
			defaultCurrency: 'RUB',
		  });
		// Загружаем русские сообщения и устанавливаем локаль
		loadMessages(ruMessages);
		locale('ru');
		const DevExtreme = createCustomElement(DevExtremeComponent, { injector: app.injector });
		customElements!.define('dev-extreme', DevExtreme);
	})
	.catch(err => console.error(err));
