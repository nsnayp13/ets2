/**
 * Должен загружаться ПЕРВЫМ в main.ts — до любых импортов из devextreme/devextreme-angular.
 * Формат: loadMessages ожидает { "ru": { key: value } }, затем locale('ru').
 */
import { loadMessages, locale } from 'devextreme/localization';
import config from 'devextreme/core/config';
import ruMessages from 'devextreme/localization/messages/ru.json';

config({ defaultCurrency: 'RUB' });
loadMessages(ruMessages);
locale('ru');
