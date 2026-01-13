import { Injectable, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map, Observable, of, catchError } from 'rxjs';
import {
	GET_BRANDS,
	GetBrandsResponse,
	GetBrandsVariables,
} from '../../components/admin/client-panel/tabs/level_prices/level_prices.graphql';
import { BrandOutput, BrandFilterInput } from '@common/back-gql/graphql';
import { LoggerService } from './logger.service';

/**
 * Глобальный сервис для кеширования брендов
 * - Хранит кеш в памяти (signal)
 * - Использует Apollo кеш для персистентности
 * - Поддерживает обновление данных (TTL 5 минут)
 * - Оптимизирован для больших объемов данных
 * - Предотвращает множественные запросы
 */
@Injectable({
	providedIn: 'root',
})
export class BrandsCacheService {
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);

	// Кеш всех брендов в памяти
	private readonly brandsCache = signal<BrandOutput[]>([]);

	// Флаг загрузки
	private readonly isLoading = signal<boolean>(false);

	// Время последнего обновления кеша
	private lastUpdateTime = 0;

	// TTL кеша в миллисекундах (по умолчанию 5 минут)
	private readonly CACHE_TTL = 5 * 60 * 1000;

	// Computed для проверки актуальности кеша
	private readonly isCacheValid = computed(() => {
		const now = Date.now();
		return this.brandsCache().length > 0 && now - this.lastUpdateTime < this.CACHE_TTL;
	});

	// Computed для флага загруженности (true = загружено)
	private readonly isLoadedSignal = computed(() => {
		return this.brandsCache().length > 0 && !this.isLoading();
	});

	/**
	 * Получить все бренды из кеша
	 */
	getBrands(): BrandOutput[] {
		return this.brandsCache();
	}

	/**
	 * Получить бренды как signal (для реактивности)
	 */
	getBrandsSignal() {
		return this.brandsCache.asReadonly();
	}

	/**
	 * Проверить, загружены ли бренды
	 */
	isLoaded(): boolean {
		return this.brandsCache().length > 0;
	}

	/**
	 * Проверить, актуален ли кеш
	 */
	isValid(): boolean {
		return this.isCacheValid();
	}

	/**
	 * Получить флаг загрузки (true = идет загрузка)
	 */
	getLoadingSignal() {
		return this.isLoading.asReadonly();
	}

	/**
	 * Получить флаг загруженности (true = загружено)
	 */
	getLoadedSignal() {
		return this.isLoadedSignal;
	}

	/**
	 * Загрузить бренды с сервера
	 * @param forceRefresh - принудительно обновить кеш, игнорируя TTL
	 * @param filter - опциональный фильтр для загрузки
	 */
	loadBrands(forceRefresh = false, filter?: BrandFilterInput): Observable<BrandOutput[]> {
		// Если кеш актуален и не требуется принудительное обновление, возвращаем из кеша
		if (!forceRefresh && this.isCacheValid()) {
			this.logger.info('Brands loaded from cache', {
				cacheSize: this.brandsCache().length,
				lastUpdate: new Date(this.lastUpdateTime).toISOString(),
			});
			return of(this.brandsCache());
		}

		// Если уже идет загрузка, возвращаем текущий кеш (если есть)
		if (this.isLoading()) {
			this.logger.info('Brands already loading, returning cached data', {
				cacheSize: this.brandsCache().length,
			});
			// Если кеш пустой, все равно возвращаем пустой массив, чтобы не блокировать
			return of(this.brandsCache());
		}

		this.logger.info('Starting brands load', {
			forceRefresh,
			hasFilter: !!filter,
			currentCacheSize: this.brandsCache().length,
		});
		this.isLoading.set(true);

		const variables: GetBrandsVariables = filter ? { filter } : {};

		return this.apollo
			.query<GetBrandsResponse, GetBrandsVariables>({
				query: GET_BRANDS,
				variables,
				// Используем cache-first для Apollo кеша, но обновляем наш кеш если TTL истек
				fetchPolicy: forceRefresh ? 'network-only' : 'cache-first',
			})
			.pipe(
				map(result => result.data?.brands || []),
				map(brands => {
					// Обновляем кеш только если получили данные
					if (brands.length > 0) {
						this.brandsCache.set(brands);
						this.lastUpdateTime = Date.now();
						this.logger.info('Brands cache updated', {
							brandsCount: brands.length,
							updateTime: new Date(this.lastUpdateTime).toISOString(),
						});
					}
					this.isLoading.set(false);
					return brands;
				}),
				// Обрабатываем ошибки и всегда сбрасываем флаг загрузки
				catchError(error => {
					this.logger.error('Error loading brands:', error);
					this.isLoading.set(false);
					// Возвращаем пустой массив при ошибке
					return of([]);
				}),
			);
	}

	/**
	 * Обновить кеш (принудительно загрузить с сервера)
	 */
	refreshCache(): Observable<BrandOutput[]> {
		this.logger.info('Refreshing brands cache');
		return this.loadBrands(true);
	}

	/**
	 * Инвалидировать кеш (очистить)
	 */
	invalidateCache(): void {
		this.logger.info('Invalidating brands cache');
		this.brandsCache.set([]);
		this.lastUpdateTime = 0;
	}

	/**
	 * Найти бренд по ID в кеше
	 */
	findBrandById(brandId: number): BrandOutput | undefined {
		return this.brandsCache().find(b => b.id === brandId);
	}

	/**
	 * Фильтровать бренды в кеше по тексту
	 */
	filterBrands(searchText: string): BrandOutput[] {
		if (!searchText || searchText.length < 2) {
			return [];
		}

		const lowerSearch = searchText.toLowerCase();
		return this.brandsCache().filter(brand => {
			const name = (brand.name || '').toLowerCase();
			const code = (brand.code || '').toLowerCase();
			return name.includes(lowerSearch) || code.includes(lowerSearch);
		});
	}
}
