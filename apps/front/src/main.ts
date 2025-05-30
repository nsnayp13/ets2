import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

import 'zone.js';
import { register as registerSwiperElements } from 'swiper/element/bundle';

const savedTheme = localStorage.getItem('theme');

console.log('savedTheme', savedTheme);

if (savedTheme) {
	document.body.classList.add(savedTheme);
}

registerSwiperElements();

bootstrapApplication(AppComponent, appConfig).catch(err => console.error(err));
