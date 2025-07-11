import { inject, Injectable, signal } from '@angular/core';
import { LocalStorageService } from './local-storage.service';
import { Theme } from '../../shared/enums/theme.enum';
import { Client } from '../../shared/interfaces/client-localstorage';
import { LoggerService } from './logger.service';

// Интерфейс для данных productOffer
export interface ProductOfferData {
	productId: number;
	hitId: number;
	basketId?: number;
}

// Интерфейс для кэшированных данных пользователя
export interface CachedUserData {
	id: string;
	email: string;
	role?: string;
	lastSync: number;
}

// Интерфейс для кэшированных предложений
export interface CachedOffersData {
	offers: unknown[];
	filters: Record<string, unknown>;
	lastUpdate: number;
	searchQuery?: string;
}

@Injectable({ providedIn: 'root' })
export class LocalStorageSyncService {
	public localStorage = inject(LocalStorageService);
	private logger = inject(LoggerService);
	private currentTheme: Theme | null = null;
	private readonly offlineDataPrefix = 'offline_';
	private readonly maxOfflineDataAge = 7 * 24 * 60 * 60 * 1000; // 7 дней

	userStore = this.localStorage.getItem('user') as { id: string; email: string };

	// TODO Взять Тему и роль из общего объекта

	// Signals для состояния
	theme = signal<string | null>(this.localStorage.getItem('theme'));
	userRole = signal<string | null>(this.localStorage.getItem('userRole'));

	// Добавляем signal для productOffer
	productOffer = signal<ProductOfferData | null>(this.localStorage.getItem('productOffer'));

	// Добавить email
	userEmail = signal<string>(this.userStore?.email);

	// userEmail = signal<string>('empty');
	client = signal<Client | null>(this.localStorage.getItem('client'));

	// Новые signals для оффлайн данных
	cachedOffers = signal<CachedOffersData | null>(this.getCachedOffers());
	isOfflineDataAvailable = signal<boolean>(this.hasValidOfflineData());

	private i = 1;

	constructor() {
		this.initSync();
		this.cleanupExpiredOfflineData();
	}

	private initSync() {
		this.currentTheme = this.localStorage.getItem('theme') as Theme | null;

		// Слушаем события изменения localStorage в других вкладках
		if (typeof window !== 'undefined') {
			window.addEventListener('storage', event => {
				if (!event.key) return;

				if (event.key === 'theme') {
					const newTheme = event.newValue as Theme;
					// Проверяем, что тема действительно изменилась
					if (newTheme && newTheme !== this.currentTheme) {
						this.currentTheme = newTheme;
						this.theme.set(newTheme);
						this.setTheme(newTheme);
					}
				}

				// Добавляем обработку productOffer
				if (event.key === 'productOffer') {
					const newProductOffer = event.newValue ? JSON.parse(event.newValue) : null;
					this.productOffer.set(newProductOffer);
				}

				// Обработка кэшированных предложений
				if (event.key === this.getOfflineCacheKey('offers')) {
					this.cachedOffers.set(this.getCachedOffers());
					this.isOfflineDataAvailable.set(this.hasValidOfflineData());
				}
			});
		}

		// Переопределяем localStorage.setItem для этой вкладки
		const originalSetItem = this.localStorage.setItem;

		this.localStorage.setItem = (key, value) => {
			originalSetItem.apply(this.localStorage, [key, value]);

			if (key === 'theme') {
				const newTheme = value as Theme;
				// Проверяем, что тема действительно изменилась
				if (newTheme && newTheme !== this.currentTheme) {
					this.currentTheme = newTheme;
					this.theme.set(newTheme);
				}
			}

			// Добавляем обработку productOffer для текущей вкладки
			if (key === 'productOffer') {
				this.productOffer.set(value as ProductOfferData);
			}

			// Обработка оффлайн данных
			if (key.startsWith(this.offlineDataPrefix)) {
				this.isOfflineDataAvailable.set(this.hasValidOfflineData());
				if (key === this.getOfflineCacheKey('offers')) {
					this.cachedOffers.set(this.getCachedOffers());
				}
			}
		};
	}

	/**
	 * Очищает устаревшие оффлайн данные
	 */
	private cleanupExpiredOfflineData(): void {
		// Проверяем доступность localStorage (для SSR совместимости)
		if (typeof window === 'undefined' || !window.localStorage) {
			return;
		}

		const keys = Object.keys(window.localStorage).filter(key =>
			key.startsWith(this.offlineDataPrefix),
		);
		const now = Date.now();

		keys.forEach(key => {
			try {
				const data = this.localStorage.getItem(key);
				if (data && typeof data === 'object' && 'timestamp' in data) {
					const typedData = data as { timestamp: number };
					if (now - typedData.timestamp > this.maxOfflineDataAge) {
						this.localStorage.removeItem(key);
					}
				}
			} catch (_error) {
				this.logger.error('Ошибка очистки устаревших данных:', _error);
				// Удаляем поврежденные данные
				this.localStorage.removeItem(key);
			}
		});
	}

	/**
	 * Генерирует ключ для оффлайн кэша
	 */
	private getOfflineCacheKey(dataType: string): string {
		return `${this.offlineDataPrefix}${dataType}`;
	}

	/**
	 * Проверяет, есть ли валидные оффлайн данные
	 */
	private hasValidOfflineData(): boolean {
		const offersData = this.getCachedOffers();
		return offersData !== null && offersData.offers.length > 0;
	}

	/**
	 * Кэширует данные предложений для оффлайн режима
	 */
	public cacheOffersData(
		offers: unknown[],
		filters?: Record<string, unknown>,
		searchQuery?: string,
	): void {
		const cacheData: CachedOffersData = {
			offers,
			filters: filters || {},
			lastUpdate: Date.now(),
			searchQuery,
		};

		this.localStorage.setItem(this.getOfflineCacheKey('offers'), cacheData);
		this.cachedOffers.set(cacheData);
		this.isOfflineDataAvailable.set(true);
	}

	/**
	 * Получает кэшированные данные предложений
	 */
	public getCachedOffers(): CachedOffersData | null {
		try {
			const data = this.localStorage.getItem(
				this.getOfflineCacheKey('offers'),
			) as CachedOffersData;

			if (!data || !data.lastUpdate) {
				return null;
			}

			// Проверяем актуальность данных (не старше 24 часов для предложений)
			const maxAge = 24 * 60 * 60 * 1000; // 24 часа
			if (Date.now() - data.lastUpdate > maxAge) {
				this.localStorage.removeItem(this.getOfflineCacheKey('offers'));
				return null;
			}

			return data;
		} catch (_error) {
			this.logger.error('Ошибка получения кэшированных предложений:', _error);
			return null;
		}
	}

	/**
	 * Кэширует данные пользователя
	 */
	public cacheUserData(userData: CachedUserData): void {
		const cacheData = {
			...userData,
			lastSync: Date.now(),
		};

		this.localStorage.setItem(this.getOfflineCacheKey('user'), cacheData);
	}

	/**
	 * Получает кэшированные данные пользователя
	 */
	public getCachedUserData(): CachedUserData | null {
		try {
			const data = this.localStorage.getItem(
				this.getOfflineCacheKey('user'),
			) as CachedUserData;

			if (!data || !data.lastSync) {
				return null;
			}

			// Данные пользователя кэшируем дольше
			const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 дней
			if (Date.now() - data.lastSync > maxAge) {
				this.localStorage.removeItem(this.getOfflineCacheKey('user'));
				return null;
			}

			return data;
		} catch (_error) {
			this.logger.error('Ошибка получения кэшированных данных пользователя:', _error);
			return null;
		}
	}

	/**
	 * Очищает все оффлайн данные
	 */
	public clearOfflineData(): void {
		// Проверяем доступность localStorage (для SSR совместимости)
		if (typeof window === 'undefined' || !window.localStorage) {
			return;
		}

		const keys = Object.keys(window.localStorage).filter(key =>
			key.startsWith(this.offlineDataPrefix),
		);
		keys.forEach(key => this.localStorage.removeItem(key));

		this.cachedOffers.set(null);
		this.isOfflineDataAvailable.set(false);
	}

	/**
	 * Получает статистику оффлайн кэша
	 */
	public getOfflineCacheStats() {
		// Проверяем доступность localStorage (для SSR совместимости)
		if (typeof window === 'undefined' || !window.localStorage) {
			return {
				itemCount: 0,
				estimatedSize: 0,
				hasOffers: false,
				lastOffersUpdate: null,
			};
		}

		const keys = Object.keys(window.localStorage).filter(key =>
			key.startsWith(this.offlineDataPrefix),
		);
		let totalSize = 0;
		let validItems = 0;

		keys.forEach(key => {
			try {
				const data = window.localStorage.getItem(key);
				if (data) {
					totalSize += data.length;
					validItems++;
				}
			} catch (_error) {
				this.logger.error('Ошибка чтения данных из localStorage:', _error);
				// Игнорируем поврежденные данные
			}
		});

		return {
			itemCount: validItems,
			estimatedSize: totalSize,
			hasOffers: this.hasValidOfflineData(),
			lastOffersUpdate: this.getCachedOffers()?.lastUpdate || null,
		};
	}

	getClient() {
		return this.client;
	}

	getUserEmail() {
		return this.userEmail;
	}

	updateUserEmail(email: string) {
		this.userEmail.set(email);
	}

	getThemeSignal() {
		return this.theme;
	}

	setTheme(theme: Theme) {
		// Проверяем, не пытаемся ли мы установить ту же тему
		if (this.currentTheme === theme) {
			return;
		}

		// Сначала удаляем старый класс темы, если он был
		if (this.currentTheme) {
			document.body.classList.remove(this.currentTheme);
		}

		// Добавляем новый класс в зависимости от темы
		switch (theme) {
			case Theme.purple:
				document.body.classList.add('purple');
				break;
			case Theme.light:
				document.body.classList.add('light');
				break;
			default:
				document.body.classList.add('base');
				break;
		}

		// Сохраняем в localStorage. Благодаря обертке в initSync()
		// это также обновит this.currentTheme и сигнал this.theme
		this.localStorage.setItem('theme', theme);
	}

	removeTheme() {
		const themeToRemove = this.theme();
		if (themeToRemove) {
			document.body.classList.remove(String(themeToRemove));
		}

		this.localStorage.removeItem('theme');
		this.theme.set(null);
		this.currentTheme = null; // Сбрасываем и приватное свойство
	}

	setUserRole(role: string) {
		this.localStorage.setItem('userRole', role);
	}

	syncUserEmailFromStorage() {
		const user = this.localStorage.getItem('user') as { id: string; email: string } | null;
		this.userEmail.set(user?.email ?? '');
	}

	// Методы для работы с productOffer
	getProductOffer() {
		return this.productOffer;
	}

	setProductOffer(data: ProductOfferData) {
		// Проверяем, изменились ли данные, чтобы избежать лишних обновлений
		const currentData = this.productOffer();
		if (
			currentData &&
			currentData.productId === data.productId &&
			currentData.hitId === data.hitId &&
			currentData.basketId === data.basketId
		) {
			return; // Данные не изменились, пропускаем обновление
		}

		this.localStorage.setItem('productOffer', data);
		// Принудительно обновляем сигнал для текущей вкладки
		this.productOffer.set(data);
	}

	// Синхронизация productOffer из localStorage (для инициализации)
	syncProductOfferFromStorage() {
		const data = this.localStorage.getItem('productOffer') as ProductOfferData | null;
		this.productOffer.set(data);
	}
}
