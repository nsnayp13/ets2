import { inject, Injectable, signal } from '@angular/core';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { BehaviorSubject, fromEvent, merge, Observable, of } from 'rxjs';
import { distinctUntilChanged, map, shareReplay, startWith } from 'rxjs/operators';
import { LocalStorageSyncService } from './local-storage-sync.service';
import { LoggerService } from './logger.service';

export interface OfflineCacheData {
	timestamp: number;
	data: unknown;
	key: string;
}

@Injectable({
	providedIn: 'root',
})
export class OfflineService {
	private localStorageSync = inject(LocalStorageSyncService);
	private swUpdate = inject(SwUpdate, { optional: true });
	private logger = inject(LoggerService);

	// Сигналы для состояния
	public readonly isOnline = signal<boolean>(
		typeof navigator !== 'undefined' ? navigator.onLine : true,
	);
	public readonly isOfflineMode = signal<boolean>(false);
	private readonly offlineCacheKey = 'offline_cache_data';
	private readonly maxCacheAge = 24 * 60 * 60 * 1000; // 24 часа

	// Observable для статуса сети
	public readonly networkStatus$: Observable<boolean> =
		typeof window !== 'undefined'
			? merge(
					of(typeof navigator !== 'undefined' ? navigator.onLine : true),
					fromEvent(window, 'online').pipe(map(() => true)),
					fromEvent(window, 'offline').pipe(map(() => false)),
				).pipe(
					startWith(typeof navigator !== 'undefined' ? navigator.onLine : true),
					distinctUntilChanged(),
					shareReplay(1),
				)
			: of(true);

	// Subject для уведомлений о статусе
	private statusUpdates$ = new BehaviorSubject<string>('Приложение готово к работе');

	constructor() {
		// Инициализируем только в браузере
		if (typeof window !== 'undefined') {
			this.initializeNetworkStatusTracking();
			this.initializeServiceWorkerUpdates();
			this.setupOfflineModeDetection();
		}
	}

	private initializeNetworkStatusTracking(): void {
		this.networkStatus$.subscribe(online => {
			this.isOnline.set(online);

			if (online) {
				this.statusUpdates$.next('Подключение восстановлено');
				this.syncPendingData();
			} else {
				this.statusUpdates$.next('Работа в оффлайн режиме');
				this.isOfflineMode.set(true);
			}
		});
	}

	private initializeServiceWorkerUpdates(): void {
		if (this.swUpdate?.isEnabled && typeof window !== 'undefined') {
			this.swUpdate.versionUpdates.subscribe((event: VersionEvent) => {
				switch (event.type) {
					case 'VERSION_DETECTED':
						this.statusUpdates$.next('Найдено обновление приложения');
						break;
					case 'VERSION_READY':
						this.statusUpdates$.next('Новая версия готова к установке');
						break;
					case 'VERSION_INSTALLATION_FAILED':
						this.statusUpdates$.next('Ошибка установки обновления');
						break;
				}
			});

			// Проверяем обновления каждые 30 секунд
			if (this.isOnline()) {
				setInterval(() => {
					this.swUpdate?.checkForUpdate();
				}, 30000);
			}
		}
	}

	private setupOfflineModeDetection(): void {
		// Включаем оффлайн режим принудительно, если нет сети дольше 5 секунд
		this.networkStatus$.subscribe(online => {
			if (!online) {
				setTimeout(() => {
					if (!this.isOnline()) {
						this.isOfflineMode.set(true);
					}
				}, 5000);
			} else {
				this.isOfflineMode.set(false);
			}
		});
	}

	/**
	 * Сохраняет данные в оффлайн кэш
	 */
	public cacheData(key: string, data: unknown): void {
		try {
			if (typeof window === 'undefined') {
				return;
			}

			const cacheData: OfflineCacheData = {
				timestamp: Date.now(),
				data,
				key,
			};

			const existingCache = this.getOfflineCache();
			existingCache[key] = cacheData;

			this.localStorageSync.localStorage.setItem(this.offlineCacheKey, existingCache);
		} catch (error) {
			this.logger.error('Ошибка кэширования данных:', error);
		}
	}

	/**
	 * Получает данные из оффлайн кэша
	 */
	public getCachedData(key: string): unknown | null {
		try {
			const cache = this.getOfflineCache();
			const cachedItem = cache[key];

			if (!cachedItem) {
				return null;
			}

			// Проверяем актуальность данных
			const isExpired = Date.now() - cachedItem.timestamp > this.maxCacheAge;
			if (isExpired) {
				this.removeCachedData(key);
				return null;
			}

			return cachedItem.data;
		} catch (error) {
			this.logger.error('Ошибка получения кэшированных данных:', error);
			return null;
		}
	}

	/**
	 * Удаляет данные из кэша
	 */
	public removeCachedData(key: string): void {
		try {
			if (typeof window === 'undefined') {
				return;
			}

			const cache = this.getOfflineCache();
			delete cache[key];
			this.localStorageSync.localStorage.setItem(this.offlineCacheKey, cache);
		} catch (error) {
			this.logger.error('Ошибка удаления кэшированных данных:', error);
		}
	}

	/**
	 * Очищает весь оффлайн кэш
	 */
	public clearOfflineCache(): void {
		if (typeof window !== 'undefined') {
			this.localStorageSync.localStorage.removeItem(this.offlineCacheKey);
		}
	}

	/**
	 * Получает весь оффлайн кэш
	 */
	private getOfflineCache(): Record<string, OfflineCacheData> {
		try {
			if (typeof window === 'undefined') {
				return {};
			}
			return this.localStorageSync.localStorage.getItem(this.offlineCacheKey) || {};
		} catch (error) {
			this.logger.error('Ошибка чтения оффлайн кэша:', error);
			return {};
		}
	}

	/**
	 * Синхронизирует отложенные данные при восстановлении соединения
	 */
	private syncPendingData(): void {
		// Здесь можно добавить логику синхронизации данных,
		// которые были изменены в оффлайн режиме
		// console.log('Синхронизация данных при восстановлении соединения');
	}

	/**
	 * Принудительно обновляет приложение
	 */
	public async updateApp(): Promise<void> {
		if (this.swUpdate?.isEnabled && typeof window !== 'undefined') {
			try {
				await this.swUpdate.activateUpdate();
				if (typeof window !== 'undefined') {
					window.location.reload();
				}
			} catch (_error) {
				this.logger.error('Ошибка обновления приложения:', _error);
			}
		}
	}

	/**
	 * Получает статус приложения
	 */
	public getStatusUpdates(): Observable<string> {
		return this.statusUpdates$.asObservable();
	}

	/**
	 * Проверяет, доступны ли данные в кэше
	 */
	public hasCachedData(key: string): boolean {
		return this.getCachedData(key) !== null;
	}

	/**
	 * Получает размер оффлайн кэша
	 */
	public getCacheSize(): number {
		try {
			const cache = this.getOfflineCache();
			return Object.keys(cache).length;
		} catch (_error) {
			this.logger.error('Ошибка получения размера кэша:', _error);
			return 0;
		}
	}

	/**
	 * Получает информацию о состоянии оффлайн режима
	 */
	public getOfflineStatus() {
		return {
			isOnline: this.isOnline(),
			isOfflineMode: this.isOfflineMode(),
			cacheSize: this.getCacheSize(),
			hasServiceWorker: !!this.swUpdate?.isEnabled,
		};
	}
}
