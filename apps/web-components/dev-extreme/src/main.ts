import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import 'zone.js';
import { EtsDexPopupComponent } from './dex-popup/ets-dex-popup.component';
import { DevExtremeComponent } from './dev-extreme/dev-extreme.component';
import { loadMessages, locale } from 'devextreme/localization';
import config from 'devextreme/core/config';
import { ruMessages } from './ru-messages';

// Настраиваем конфигурацию
config({
	defaultCurrency: 'RUB',
});

// ВАЖНО: Сначала устанавливаем локаль, потом загружаем сообщения
// Это критично для правильной работы локализации
locale('ru');
loadMessages(ruMessages);

createApplication()
	.then((app) => {
		config({
			defaultCurrency: 'RUB',
		});
		// Убеждаемся, что локализация применена перед созданием custom element
		// Повторно устанавливаем локаль на случай, если компоненты уже загружены
		locale('ru');
		loadMessages(ruMessages);
		
		const DevExtreme = createCustomElement(DevExtremeComponent, { injector: app.injector });
		customElements!.define('dev-extreme', DevExtreme);
	})
	.catch(err => console.error(err));
