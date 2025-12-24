import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import 'zone.js';
import { registerLocaleData } from '@angular/common';
import localeRu from '@angular/common/locales/ru';

// Регистрируем данные локали для ru-RU, чтобы корректно работали пайпы чисел/дат
registerLocaleData(localeRu);

const savedTheme = localStorage.getItem('theme');

if (savedTheme) {
	document.body.classList.add(savedTheme);
}

bootstrapApplication(AppComponent, appConfig).catch(err => console.error(err));
