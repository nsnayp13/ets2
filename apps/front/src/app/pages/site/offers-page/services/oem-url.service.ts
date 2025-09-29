import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Injectable({ providedIn: 'root' })
export class OemUrlService {
	private readonly router = inject(Router);
	private readonly destroyRef = inject(DestroyRef);
	// Reactive current URL signal that updates on NavigationEnd (без toSignal)
	private readonly currentUrl = signal(this.router.url);

	constructor() {
		this.router.events
			.pipe(
				filter((e): e is NavigationEnd => e instanceof NavigationEnd),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(() => {
				this.currentUrl.set(this.router.url);
			});
	}

	/** Текущий URL как строка */
	getCurrentUrl(): string {
		return this.currentUrl();
	}

	/**
	 * Универсальный метод: применяет регулярное выражение к текущему URL
	 * и возвращает указанную группу (по умолчанию 1).
	 */
	extractFromUrl(regex: RegExp, group = 1): string | null {
		const url = this.currentUrl();
		const match = url.match(regex);
		if (match && match[group]) {
			return match[group];
		}
		return null;
	}

	/** Возвращает значение query‑параметра по имени */
	getQueryParam(name: string): string | null {
		const url = this.currentUrl();
		const queryIndex = url.indexOf('?');
		const search = queryIndex >= 0 ? url.slice(queryIndex) : '';
		const params = new URLSearchParams(search);
		return params.get(name);
	}

	/** Возвращает сегменты пути без пустых частей */
	getPathSegments(): string[] {
		const url = this.currentUrl();
		const path = url.split('?')[0].split('#')[0];
		return path.split('/').filter(Boolean);
	}

	/**
	 * Извлекает OEM код из текущего URL
	 */
	extractDataFromUrl(): string | null {
		return this.extractFromUrl(/\/offers\/[^/]+\/([^/#?]+)/, 1);
	}

	/** Совместимость: прежнее имя метода для OEM кода */
	extractOemCodeFromUrl(): string | null {
		return this.extractDataFromUrl();
	}
}
