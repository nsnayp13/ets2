import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '@environments/environment';

/** Результат обратного геокодирования Яндекса: город из координат */
interface YandexGeoResponse {
	response?: {
		GeoObjectCollection?: {
			featureMember?: Array<{
				GeoObject?: {
					metaDataProperty?: {
						GeocoderMetaData?: {
							text?: string;
							Address?: {
								Components?: Array<{ kind?: string; name?: string }>;
							};
						};
					};
					name?: string;
				};
			}>;
		};
	};
}

export interface DepartmentSite {
	id: number;
	title?: string | null;
	address?: string | null;
	shortName?: string | null;
}

const YANDEX_GEOCODER_API_KEY = 'f667fbfe-201b-4bd9-937b-0950f04ba746';
const STORAGE_KEY = 'site_department_id';

@Injectable({ providedIn: 'root' })
export class CityDetectionService {
	private readonly platformId = inject(PLATFORM_ID);
	private readonly isBrowser = isPlatformBrowser(this.platformId);

	private get apiBase(): string {
		return environment.apiUrl.replace(/\/$/, '');
	}

	/** Варианты базового URL: основной и относительный (для dev с прокси). */
	private get apiBases(): string[] {
		const base = this.apiBase;
		const list = [base];
		if (this.isBrowser && typeof window !== 'undefined') {
			// Относительный URL — запрос пойдёт на тот же хост (прокси переправит на бэкенд)
			const relative = `${window.location.origin}/api`;
			if (relative !== base) list.push(relative);
		}
		return list;
	}

	/**
	 * Определение города по геолокации браузера (основной способ).
	 * Возвращает название города или null при отказе/ошибке/запрете доступа.
	 * При запрещённой геолокации в браузере колбэк ошибки вызывается сразу — не ждём долго.
	 */
	async detectByBrowser(): Promise<string | null> {
		if (!this.isBrowser || !navigator?.geolocation) {
			return null;
		}
		return new Promise(resolve => {
			navigator.geolocation.getCurrentPosition(
				async pos => {
					const city = await this.reverseGeocode(pos.coords.longitude, pos.coords.latitude);
					resolve(city);
				},
				() => resolve(null), // запрет геолокации или ошибка — сразу переходим к IP / ручному выбору
				{ enableHighAccuracy: false, timeout: 3000, maximumAge: 300000 },
			);
		});
	}

	/**
	 * Обратное геокодирование: координаты → город (Yandex Geocoder API).
	 */
	private async reverseGeocode(lon: number, lat: number): Promise<string | null> {
		const url = new URL('https://geocode-maps.yandex.ru/1.x/');
		url.searchParams.set('apikey', YANDEX_GEOCODER_API_KEY);
		url.searchParams.set('format', 'json');
		url.searchParams.set('geocode', `${lon},${lat}`);
		url.searchParams.set('results', '1');
		url.searchParams.set('kind', 'locality');
		try {
			const res = await fetch(url.toString());
			if (!res.ok) return null;
			const data = (await res.json()) as YandexGeoResponse;
			const member = data?.response?.GeoObjectCollection?.featureMember?.[0];
			const geo = member?.GeoObject;
			const components = geo?.metaDataProperty?.GeocoderMetaData?.Address?.Components ?? [];
			const locality = components.find(c => c.kind === 'locality' || c.kind === 'district');
			return locality?.name ?? geo?.name ?? null;
		} catch {
			return null;
		}
	}

	/** Таймаут запроса по IP (мс), чтобы при запрещённой геолокации не зависать. */
	private static readonly DETECT_IP_TIMEOUT_MS = 5000;

	/**
	 * Определение города по IP через бэкенд (запасной вариант при запрете геолокации).
	 */
	async detectByIp(): Promise<string | null> {
		const ac = new AbortController();
		const timeoutId = setTimeout(() => ac.abort(), CityDetectionService.DETECT_IP_TIMEOUT_MS);
		try {
			for (const base of this.apiBases) {
				try {
					const res = await fetch(`${base}/geo/city-by-ip`, {
						method: 'GET',
						signal: ac.signal,
					});
					if (!res.ok) continue;
					const data = (await res.json()) as { city?: string | null };
					return data?.city ?? null;
				} catch {
					continue;
				}
			}
		} finally {
			clearTimeout(timeoutId);
		}
		return null;
	}

	/**
	 * Загрузка списка подразделений для выбора города.
	 * Пробует основной apiUrl и относительный URL (для dev с прокси).
	 */
	async loadDepartments(): Promise<DepartmentSite[]> {
		for (const base of this.apiBases) {
			try {
				const res = await fetch(`${base}/geo/departments`, { method: 'GET' });
				if (!res.ok) continue;
				const list = (await res.json()) as DepartmentSite[];
				if (Array.isArray(list)) return list;
			} catch {
				continue;
			}
		}
		return [];
	}

	/**
	 * Подбор подразделения по названию города (по title или address).
	 */
	matchDepartmentByCityName(departments: DepartmentSite[], cityName: string | null): DepartmentSite | null {
		if (!cityName || !departments?.length) return null;
		const normalized = cityName.trim().toLowerCase();
		const byTitle = departments.find(
			d => d.title?.toLowerCase().includes(normalized) || normalized.includes((d.title ?? '').toLowerCase()),
		);
		if (byTitle) return byTitle;
		const byAddress = departments.find(
			d =>
				d.address?.toLowerCase().includes(normalized) || normalized.includes((d.address ?? '').toLowerCase()),
		);
		return byAddress ?? null;
	}

	getStoredDepartmentId(): number | null {
		if (!this.isBrowser) return null;
		const raw = localStorage.getItem(STORAGE_KEY);
		if (raw == null) return null;
		const id = parseInt(raw, 10);
		return Number.isFinite(id) ? id : null;
	}

	setStoredDepartmentId(id: number | null): void {
		if (!this.isBrowser) return;
		if (id == null) localStorage.removeItem(STORAGE_KEY);
		else localStorage.setItem(STORAGE_KEY, String(id));
	}
}
