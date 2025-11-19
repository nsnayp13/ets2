import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

import 'zone.js';

const savedTheme = localStorage.getItem('theme');

if (savedTheme) {
	document.body.classList.add(savedTheme);
}

// Регистрация Swiper custom elements ДО инициализации приложения

bootstrapApplication(AppComponent, appConfig).catch(err => console.error(err));
