import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class RouteContextService {
	constructor(private router: Router) {}

	currentUrl() {
		return this.router.url;
	}

	// Проверка: URL начинается с указанного пути
	isUrlStartsWith(path: string): boolean {
		const url = this.router.url || '';
		return url.startsWith(path);
	}

	// Проверка: URL содержит фрагмент
	isUrlIncludes(fragment: string): boolean {
		const url = this.router.url || '';
		return url.includes(fragment);
	}

	// Проверка: соответствие регулярному выражению
	isUrlMatch(regex: RegExp): boolean {
		const url = this.router.url || '';
		return regex.test(url);
	}
}
