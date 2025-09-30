import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Injectable({ providedIn: 'root' })
export class GetDataFromUrlService {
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

	/**
	 * Возвращает массив всех совпадений по regex из текущего URL.
	 * Если указан group (>=1), берётся соответствующая группа каждого совпадения.
	 * Если групп нет или group=0, возвращаются полные совпадения.
	 */
	extractArrayFromUrl(regex: RegExp, group = 1): string[] {
		const url = this.currentUrl();
		const flags = regex.flags.includes('g') ? regex.flags : regex.flags + 'g';
		const globalRegex = new RegExp(regex.source, flags);
		const results: string[] = [];
		const matches = url.matchAll(globalRegex);
		for (const m of matches) {
			if (group >= 1 && m[group] !== undefined) {
				results.push(m[group]);
			} else if (group === 0 && m[0] !== undefined) {
				results.push(m[0]);
			}
		}
		return results;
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

	/** Возвращает массив данных из URL: сегменты пути + query как key=value + hash (если есть) */
	getUrlDataArray(): string[] {
		const url = this.currentUrl();
		const segments = this.getPathSegments();

		const queryIndex = url.indexOf('?');
		const search = queryIndex >= 0 ? url.slice(queryIndex) : '';
		const params = new URLSearchParams(search);
		const queryPairs: string[] = [];
		params.forEach((value, key) => {
			queryPairs.push(`${key}=${value}`);
		});

		const hashIndex = url.indexOf('#');
		const hash = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';

		return hash ? [...segments, ...queryPairs, `#${hash}`] : [...segments, ...queryPairs];
	}
}
