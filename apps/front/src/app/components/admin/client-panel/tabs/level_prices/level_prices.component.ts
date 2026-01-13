import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	ComponentRef,
	computed,
	effect,
	inject,
	Input,
	OnChanges,
	OnDestroy,
	OnInit,
	signal,
	SimpleChanges,
	ViewChild,
	ViewContainerRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import { BrandRewardItem, LevelPricesRowComponent } from './level-prices-row.component';
import {
	GET_ACCOUNT,
	GET_BRANDS,
	GET_DISCOUNT_BRANDS,
	GET_DISCOUNTS,
	GetAccountResponse,
	GetAccountVariables,
	GetBrandsResponse,
	GetBrandsVariables,
	GetDiscountBrandsResponse,
	GetDiscountBrandsVariables,
	GetDiscountsResponse,
	PATCH_ACCOUNT,
	PatchAccountResponse,
	PatchAccountVariables,
	UPDATE_DISCOUNT_BRANDS,
	UpdateDiscountBrandsResponse,
	UpdateDiscountBrandsVariables,
} from './level_prices.graphql';
import { BrandOutput, DiscountBrandOutput, DiscountOutput } from '@common/back-gql/graphql';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../../../core/services/logger.service';
import { BrandsCacheService } from '../../../../../core/services/brands-cache.service';

@Component({
	selector: 'ets-level-prices',
	standalone: true,
	// LevelPricesRowComponent используется динамически через ViewContainerRef
	imports: [CommonModule, ButtonModule, FormsModule, SelectModule],
	templateUrl: './level_prices.component.html',
	styleUrl: './level_prices.component.css',
	changeDetection: ChangeDetectionStrategy.Default,
})
export class LevelPricesComponent implements OnDestroy, AfterViewInit, OnInit, OnChanges {
	private _componentProps?: { id?: number };

	@Input()
	set componentProps(value: { id?: number } | undefined) {
		const newId = value?.id;
		const oldId = this._componentProps?.id;

		this._componentProps = value;

		// Если ID изменился или компонент инициализируется впервые
		if (newId !== oldId && newId !== undefined) {
			// Если это не первая инициализация (oldId был установлен)
			if (oldId !== undefined) {
				// Перезагружаем данные при изменении ID
				this.reloadDataForAccount(newId);
			}
		} else if (newId === oldId && newId !== undefined && this.itemsListRef) {
			// Если ID не изменился, но компонент был скрыт и снова показан (lazy loading),
			// обновляем данные для получения актуальных значений
			// Используем setTimeout чтобы убедиться, что ViewChild готов
			setTimeout(() => {
				if (this.componentProps?.id === newId) {
					this.loadAccountData(newId);
				}
			}, 0);
		}
	}

	get componentProps(): { id?: number } | undefined {
		return this._componentProps;
	}

	// Храним предыдущий ID для отслеживания изменений
	private previousAccountId: number | null = null;
	@ViewChild('itemsList', { read: ViewContainerRef, static: false })
	itemsListRef!: ViewContainerRef;

	private readonly apollo = inject(Apollo);
	private readonly notificationToastService = inject(NotificationToastService);
	private readonly logger = inject(LoggerService);
	private readonly brandsCacheService = inject(BrandsCacheService);

	// Хранилище данных строк и ссылок на компоненты
	private rowDataMap = new Map<string, BrandRewardItem>();
	private rowComponentsMap = new Map<string, ComponentRef<LevelPricesRowComponent>>();

	// Счетчик для уникальных ID строк
	private rowIdCounter = 0;

	// Количество строк и флаг наличия строк
	rowsCount = signal<number>(0);
	hasRows = computed(() => this.rowsCount() > 0);

	// Данные для отображения общего процента
	accountId = signal<number | null>(null);
	accountDiscountId = signal<number | null>(null); // Сохраненная наценка из account
	selectedBrandId = signal<number | null>(null);
	selectedDiscountId = signal<number | null>(null);
	selectedDiscountIdTouched = signal<boolean>(false);
	// Флаг для предотвращения установки значения по умолчанию после явной очистки
	selectedDiscountIdCleared = signal<boolean>(false);
	discounts = signal<DiscountOutput[]>([]);
	discountBrands = signal<DiscountBrandOutput[]>([]);
	brands = signal<BrandOutput[]>([]);

	// Используем глобальный кеш брендов из сервиса
	allBrands = this.brandsCacheService.getBrandsSignal();
	allBrandsLoaded = this.brandsCacheService.getLoadedSignal();

	// Мемоизированные опции брендов для селектов
	allBrandOptions = computed(() => {
		return this.allBrands().map(brand => ({
			label: brand.name || brand.code || String(brand.id),
			value: brand.id,
		}));
	});

	// Флаг для предотвращения перезагрузки данных сразу после сохранения
	private isSaving = false;

	// Уникальные brandId из discountBrands
	brandIdsFromDiscountBrands = computed(() => {
		const discountBrands = this.discountBrands();
		const brandIds = new Set<number>();
		discountBrands.forEach(db => {
			if (db.brandId) {
				brandIds.add(db.brandId);
			}
		});
		return Array.from(brandIds);
	});

	// Опции для селекта "Общий процент по брендам" из DiscountOutput (общая наценка по аккаунту)
	discountOptions = computed(() => {
		const discounts = this.discounts();
		if (!discounts || discounts.length === 0) {
			return [];
		}

		return discounts.map(discount => {
			const percent = discount.coef ? ((discount.coef - 1) * 100).toFixed(1) : '0';
			const baseLabel = discount.name ? discount.name : `Discount #${discount.id}`;
			return {
				label: `${baseLabel}`,
				value: discount.id,
				percent,
			};
		});
	});

	// Computed signal для валидации поля выбора наценки
	isSelectedDiscountInvalid = computed(
		() => this.selectedDiscountIdTouched() && !this.selectedDiscountId(),
	);

	// Общий процент для выбранной общей наценки аккаунта (DiscountOutput)
	// Приоритет: 1) selectedDiscountId (выбранная в селекте - актуальное значение), 2) accountDiscountId (сохраненная из account), 3) discountNewId из discountBrands
	generalPercent = computed(() => {
		const discounts = this.discounts();
		if (discounts.length === 0) {
			return null;
		}

		// 1. Проверяем выбранную наценку в селекте (selectedDiscountId) - приоритет для несохраненных изменений
		const discountId = this.selectedDiscountId();
		if (discountId) {
			const discount = discounts.find(d => d.id === discountId);
			if (discount?.coef) {
				const percent = ((discount.coef - 1) * 100).toFixed(1);
				return [percent];
			}
		}

		// 2. Проверяем сохраненную наценку из account (accountDiscountId) - если ничего не выбрано в селекте
		const accountDiscountId = this.accountDiscountId();
		if (accountDiscountId) {
			const accountDiscount = discounts.find(d => d.id === accountDiscountId);
			if (accountDiscount?.coef) {
				const percent = ((accountDiscount.coef - 1) * 100).toFixed(1);
				return [percent];
			}
		}

		// 3. Проверяем discountNewId из сохраненных discountBrands (fallback)
		const discountBrands = this.discountBrands();
		if (discountBrands.length > 0) {
			// Находим все уникальные discountNewId
			const discountNewIds = discountBrands
				.map(db => db.discountNewId)
				.filter((id): id is number => id !== null && id !== undefined);

			if (discountNewIds.length > 0) {
				// Используем первый найденный discountNewId
				const discountNewId = discountNewIds[0];
				const discount = discounts.find(d => d.id === discountNewId);
				if (discount?.coef) {
					const percent = ((discount.coef - 1) * 100).toFixed(1);
					return [percent];
				}
			}
		}

		return null;
	});

	constructor() {
		// Реактивно обновляем discounts во всех строках при изменении
		effect(() => {
			const discounts = this.discounts();
			if (discounts.length > 0 && this.itemsListRef) {
				this.updateDiscountsInRows();
			}
		});

		// Реактивно устанавливаем наценку по умолчанию при загрузке discounts и accountDiscountId
		effect(() => {
			// Не устанавливаем значение по умолчанию во время сохранения
			if (this.isSaving) {
				return;
			}

			// Не устанавливаем значение по умолчанию, если пользователь явно очистил поле
			if (this.selectedDiscountIdCleared()) {
				return;
			}

			const discounts = this.discounts();
			const accountDiscountId = this.accountDiscountId();

			// Устанавливаем наценку только если discounts загружены и selectedDiscountId еще не установлен
			if (discounts.length > 0 && this.selectedDiscountId() === null) {
				// 1. Проверяем сохраненную наценку из account
				if (accountDiscountId) {
					const savedDiscount = discounts.find(d => d.id === accountDiscountId);
					if (savedDiscount) {
						this.selectedDiscountId.set(accountDiscountId);
						return;
					}
				}

				// 2. Ищем "ОПТ 0" по умолчанию
				const optZero = discounts.find(d => d.name === 'ОПТ 0');
				if (optZero) {
					this.selectedDiscountId.set(optZero.id);
				}
			}
		});
	}

	ngOnInit(): void {
		// Очищаем предыдущие данные при инициализации
		this.clearData();

		// Загружаем все discounts
		this.loadDiscounts();

		// Загружаем все бренды один раз для кеширования
		this.loadAllBrands();

		// Загружаем данные account и discount
		if (this.componentProps?.id) {
			this.previousAccountId = this.componentProps.id;
			this.loadAccountData(this.componentProps.id);
		}
	}

	ngOnChanges(changes: SimpleChanges): void {
		// Дополнительная проверка через ngOnChanges (на случай если setter не сработал)
		if (changes['componentProps'] && this.componentProps?.id) {
			const currentId = this.componentProps.id;

			// Перезагружаем данные только если ID изменился
			if (this.previousAccountId !== currentId) {
				this.reloadDataForAccount(currentId);
			}
		}
	}

	/**
	 * Перезагружает данные для указанного account ID
	 */
	private reloadDataForAccount(accountId: number): void {
		this.previousAccountId = accountId;

		// Очищаем предыдущие данные
		this.clearData();

		// Загружаем все discounts (если еще не загружены)
		if (this.discounts().length === 0) {
			this.loadDiscounts();
		}

		// Загружаем данные account и discount с network-only для получения актуальных данных
		this.loadAccountData(accountId);
	}

	/**
	 * Публичный метод для принудительного обновления данных
	 * Может быть вызван извне при активации вкладки
	 */
	public refresh(): void {
		if (this.componentProps?.id) {
			this.loadAccountData(this.componentProps.id);
		}
	}

	ngAfterViewInit(): void {
		// Если компонент уже был инициализирован ранее (при lazy loading),
		// но данные не загружены или устарели, перезагружаем их
		if (this.componentProps?.id) {
			const currentId = this.componentProps.id;
			const currentAccountId = this.accountId();

			// Если ID account не совпадает с текущим или данные не загружены,
			// перезагружаем данные
			if (currentAccountId !== currentId || this.discountBrands().length === 0) {
				// Загружаем discounts если еще не загружены
				if (this.discounts().length === 0) {
					this.loadDiscounts();
				}

				// Перезагружаем данные account
				this.loadAccountData(currentId);
			}
		}

		// Ждем загрузки discountBrands и брендов перед добавлением строк
		// Если discountBrands уже загружены и бренды загружены, заполняем форму
		const discountBrands = this.discountBrands();
		if (discountBrands.length > 0 && this.allBrandsLoaded() && this.itemsListRef) {
			this.populateFormFromDiscountBrands(discountBrands);
		}
		// Не добавляем пустую строку по умолчанию - пользователь может добавить её через кнопку "Добавить"
	}

	/**
	 * Очищает данные компонента
	 */
	private clearData(): void {
		// Очищаем сигналы
		this.accountId.set(null);
		this.accountDiscountId.set(null);
		this.selectedBrandId.set(null);
		this.selectedDiscountId.set(null);
		this.selectedDiscountIdTouched.set(false);
		this.selectedDiscountIdCleared.set(false);
		this.discounts.set([]);
		this.discountBrands.set([]);
		this.brands.set([]);

		// Очищаем компоненты строк
		this.rowComponentsMap.forEach(componentRef => {
			componentRef.destroy();
		});
		this.rowComponentsMap.clear();
		this.rowDataMap.clear();
		this.rowIdCounter = 0;
		this.rowsCount.set(0);
	}

	/**
	 * Загружает данные account и discount для отображения общего процента
	 */
	private loadAccountData(accountId: number): void {
		this.accountId.set(accountId);

		// Загружаем account для получения discountId
		// Используем network-only чтобы всегда получать актуальные данные с сервера
		this.apollo
			.query<GetAccountResponse, GetAccountVariables>({
				query: GET_ACCOUNT,
				variables: { id: accountId },
				fetchPolicy: 'network-only', // Всегда получаем актуальные данные
			})
			.pipe(map(result => result.data?.account))
			.subscribe({
				next: account => {
					// Сохраняем discountId из account для последующей установки
					// effect() автоматически установит наценку когда discounts загрузятся
					if (account?.discountId) {
						this.accountDiscountId.set(account.discountId);
						// Обновляем selectedDiscountId на актуальное значение с сервера
						// Это важно для отображения правильного значения после переключения вкладок
						this.selectedDiscountId.set(account.discountId);
					} else {
						// Если discountId отсутствует, сбрасываем значения
						this.accountDiscountId.set(null);
						// Не сбрасываем selectedDiscountId, чтобы не потерять выбранное пользователем значение
					}

					// Загружаем discountBrands с network-only для получения актуальных данных
					this.loadDiscountBrands(accountId);
				},
				error: error => {
					this.logger.error('Ошибка загрузки account:', error);
				},
			});
	}

	/**
	 * Загружает все discounts
	 */
	private loadDiscounts(): void {
		this.apollo
			.query<GetDiscountsResponse>({
				query: GET_DISCOUNTS,
				fetchPolicy: 'cache-first',
			})
			.pipe(map(result => result.data?.discounts || []))
			.subscribe({
				next: discounts => {
					this.discounts.set(discounts);
					// effect() автоматически установит наценку по умолчанию
					// Обновляем discounts во всех существующих строках
					this.updateDiscountsInRows();
				},
				error: error => {
					this.logger.error('Ошибка загрузки discounts:', error);
				},
			});
	}

	/**
	 * Загружает все бренды через глобальный сервис кеширования
	 */
	private loadAllBrands(): void {
		// Используем глобальный сервис кеширования
		// Если кеш актуален и загружен, данные уже будут доступны через signal
		if (this.brandsCacheService.isValid() && this.brandsCacheService.isLoaded()) {
			this.logger.info('Brands cache is valid, using cached data', {
				cacheSize: this.brandsCacheService.getBrands().length,
			});
			this.updateBrandsInRows();
			// Если discountBrands уже загружены, но строки еще не созданы, создаем их
			const discountBrands = this.discountBrands();
			if (
				discountBrands.length > 0 &&
				this.itemsListRef &&
				this.rowComponentsMap.size === 0
			) {
				this.populateFormFromDiscountBrands(discountBrands);
			}
			return;
		}

		// Загружаем бренды через сервис (с автоматическим кешированием)
		this.logger.info('Loading brands from service', {
			isValid: this.brandsCacheService.isValid(),
			isLoaded: this.brandsCacheService.isLoaded(),
		});
		this.brandsCacheService.loadBrands(false).subscribe({
			next: allBrands => {
				this.logger.info('Brands loaded from service', {
					brandsCount: allBrands.length,
				});
				// Обновляем бренды во всех существующих строках
				this.updateBrandsInRows();
				// Если discountBrands уже загружены, но строки еще не созданы, создаем их
				const discountBrands = this.discountBrands();
				if (
					discountBrands.length > 0 &&
					this.itemsListRef &&
					this.rowComponentsMap.size === 0
				) {
					this.populateFormFromDiscountBrands(discountBrands);
				}
			},
			error: error => {
				this.logger.error('Ошибка загрузки всех брендов:', error);
				// Даже при ошибке обновляем строки (может быть частичный кеш)
				this.updateBrandsInRows();
			},
		});
	}

	/**
	 * Обработчик изменения выбранного бренда (для строк)
	 */
	onBrandChange(brandId: number | null): void {
		this.selectedBrandId.set(brandId || null);
	}

	/**
	 * Устанавливает наценку по умолчанию:
	 * 1. Если есть сохраненная наценка из account - использует её
	 * 2. Иначе ищет "ОПТ 0" и устанавливает его
	 */
	private setDefaultDiscount(): void {
		// Не перезаписываем, если уже выбрана наценка пользователем
		if (this.selectedDiscountId() !== null) {
			return;
		}

		// Не устанавливаем значение по умолчанию, если пользователь явно очистил поле
		if (this.selectedDiscountIdCleared()) {
			return;
		}

		const discounts = this.discounts();
		if (discounts.length === 0) {
			return;
		}

		// 1. Проверяем сохраненную наценку из account
		const accountDiscountId = this.accountDiscountId();
		if (accountDiscountId) {
			const savedDiscount = discounts.find(d => d.id === accountDiscountId);
			if (savedDiscount) {
				this.selectedDiscountId.set(accountDiscountId);
				return;
			}
		}

		// 2. Ищем "ОПТ 0" по умолчанию
		const optZero = discounts.find(d => d.name === 'ОПТ 0');
		if (optZero) {
			this.selectedDiscountId.set(optZero.id);
		}
	}

	/**
	 * Обработчик изменения общей наценки аккаунта (верхний селект)
	 */
	onDiscountChange(discountId: number | null): void {
		this.selectedDiscountIdTouched.set(true);
		this.selectedDiscountId.set(discountId || null);
		// Если выбрано значение, сбрасываем флаг очистки
		if (discountId !== null) {
			this.selectedDiscountIdCleared.set(false);
		}
	}

	onDiscountClear(): void {
		// При очистке явно устанавливаем touched и null
		// Устанавливаем флаг очистки, чтобы не устанавливалось значение по умолчанию
		this.selectedDiscountIdCleared.set(true);
		this.selectedDiscountId.set(null);
		this.selectedDiscountIdTouched.set(true);

		// Дополнительное обновление через requestAnimationFrame для гарантии срабатывания валидации
		requestAnimationFrame(() => {
			// Принудительно обновляем оба сигнала для гарантии, что computed пересчитается
			this.selectedDiscountId.set(null);
			this.selectedDiscountIdTouched.set(true);
		});
	}

	onDiscountShow(): void {
		// Помечаем как touched при открытии dropdown
		if (!this.selectedDiscountIdTouched()) {
			this.selectedDiscountIdTouched.set(true);
		}
	}

	/**
	 * Загружает бренды по списку brandId
	 */
	private loadBrandsByIds(brandIds: number[]): void {
		if (brandIds.length === 0) {
			return;
		}

		// Загружаем бренды по ID через фильтр (если поддерживается) или по одному
		// Пока загружаем все бренды и фильтруем на клиенте
		this.apollo
			.query<GetBrandsResponse, GetBrandsVariables>({
				query: GET_BRANDS,
				variables: {},
				fetchPolicy: 'cache-first',
			})
			.pipe(map(result => result.data?.brands || []))
			.subscribe({
				next: allBrands => {
					// Фильтруем только нужные бренды
					const filteredBrands = allBrands.filter(brand => brandIds.includes(brand.id));
					this.brands.set(filteredBrands);
				},
				error: error => {
					this.logger.error('Ошибка загрузки брендов:', error);
				},
			});
	}

	/**
	 * Загружает discountBrands по accountId
	 */
	private loadDiscountBrands(accountId: number): void {
		this.apollo
			.query<GetDiscountBrandsResponse, GetDiscountBrandsVariables>({
				query: GET_DISCOUNT_BRANDS,
				variables: { accountId },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.discountBrands || []))
			.subscribe({
				next: discountBrands => {
					this.discountBrands.set(discountBrands);

					// НЕ перезаписываем selectedDiscountId во время сохранения
					if (!this.isSaving) {
						// Устанавливаем selectedDiscountId из discountNewId, если он есть и selectedDiscountId еще не установлен
						// Используем наиболее частый discountNewId из всех discountBrands
						// НЕ перезаписываем, если пользователь уже выбрал значение вручную
						// НЕ перезаписываем, если значение уже сохранено в accountDiscountId
						const currentSelected = this.selectedDiscountId();
						const accountDiscountId = this.accountDiscountId();
						// Устанавливаем только если selectedDiscountId не установлен И accountDiscountId тоже не установлен
						if (
							discountBrands.length > 0 &&
							(currentSelected === null || currentSelected === undefined) &&
							!accountDiscountId
						) {
							const discountNewIds = discountBrands
								.map(db => db.discountNewId)
								.filter((id): id is number => id !== null && id !== undefined);

							if (discountNewIds.length > 0) {
								// Находим наиболее частый discountNewId
								const frequencyMap = new Map<number, number>();
								discountNewIds.forEach(id => {
									frequencyMap.set(id, (frequencyMap.get(id) || 0) + 1);
								});

								let mostFrequentId = discountNewIds[0];
								let maxCount = frequencyMap.get(mostFrequentId) || 0;

								frequencyMap.forEach((count, id) => {
									if (count > maxCount) {
										maxCount = count;
										mostFrequentId = id;
									}
								});

								this.selectedDiscountId.set(mostFrequentId);
							}
						}
					}

					// Загружаем бренды для селекта
					const brandIds = Array.from(
						new Set(discountBrands.map(db => db.brandId).filter(Boolean)),
					);
					if (brandIds.length > 0) {
						this.loadBrandsByIds(brandIds);
					}

					// Заполняем форму существующими данными, если ViewChild уже готов
					// При первой загрузке или если форма пустая - заполняем полностью
					// Но только если бренды уже загружены
					if (this.itemsListRef && this.allBrandsLoaded()) {
						if (this.rowComponentsMap.size === 0) {
							// Форма пустая - заполняем полностью
							this.populateFormFromDiscountBrands(discountBrands);
						} else {
							// Форма уже заполнена - обновляем только данные в существующих строках
							this.updateRowsFromDiscountBrands(discountBrands);
						}
					}
					// Если бренды еще не загружены, populateFormFromDiscountBrands будет вызван
					// после загрузки брендов в loadAllBrands
				},
				error: error => {
					this.logger.error('Ошибка загрузки discountBrands:', error);
				},
			});
	}

	/**
	 * Обновляет существующие строки данными из discountBrands без пересоздания
	 */
	private updateRowsFromDiscountBrands(discountBrands: DiscountBrandOutput[]): void {
		if (!this.itemsListRef) {
			return;
		}

		// Создаем мапу discountBrands по brandId для быстрого поиска
		const discountBrandsMap = new Map<number, DiscountBrandOutput>();
		discountBrands.forEach(db => {
			discountBrandsMap.set(db.brandId, db);
		});

		// Обновляем существующие строки
		this.rowDataMap.forEach((data, rowId) => {
			if (data.brandId !== null) {
				const discountBrand = discountBrandsMap.get(data.brandId);
				if (discountBrand) {
					// Обновляем данные строки
					const updatedData: BrandRewardItem = {
						brandId: discountBrand.brandId,
						rewardPercent1: discountBrand.discountId,
						rewardPercent2: discountBrand.discountNewId || null,
					};
					this.rowDataMap.set(rowId, updatedData);

					// Обновляем компонент строки через сигналы
					const componentRef = this.rowComponentsMap.get(rowId);
					if (componentRef && componentRef.instance) {
						// Обновляем данные через сигналы
						componentRef.instance.brandId.set(updatedData.brandId);
						componentRef.instance.rewardPercent1.set(updatedData.rewardPercent1);
						componentRef.instance.rewardPercent2.set(updatedData.rewardPercent2);
						// Обновляем initialData для будущих обновлений
						componentRef.instance.initialData = updatedData;
						// Обновляем бренды из кеша
						componentRef.instance.allBrands = this.allBrands();
					}
				}
			}
		});

		// Добавляем новые строки для discountBrands, которых еще нет в форме
		discountBrands.forEach(discountBrand => {
			const existingRow = Array.from(this.rowDataMap.values()).find(
				data => data.brandId === discountBrand.brandId,
			);
			if (!existingRow) {
				const rowId = `row-${++this.rowIdCounter}`;
				const initialData: BrandRewardItem = {
					brandId: discountBrand.brandId,
					rewardPercent1: discountBrand.discountId,
					rewardPercent2: discountBrand.discountNewId || null,
				};

				const componentRef = this.itemsListRef.createComponent(LevelPricesRowComponent);
				componentRef.instance.rowId = rowId;
				componentRef.instance.initialData = initialData;
				componentRef.instance.discounts = this.discounts();
				componentRef.instance.allBrands = this.allBrands(); // Передаем все бренды из кеша
				componentRef.instance.dataChange.subscribe(data =>
					this.onRowDataChange(rowId, data),
				);
				componentRef.instance.remove.subscribe(id => this.onRemoveItem(id));

				this.rowComponentsMap.set(rowId, componentRef);
				this.rowDataMap.set(rowId, initialData);
				// Обновляем счетчик строк
				this.rowsCount.set(this.rowsCount() + 1);
			}
		});
	}

	/**
	 * Заполняет форму данными из discountBrands
	 */
	private populateFormFromDiscountBrands(discountBrands: DiscountBrandOutput[]): void {
		if (!this.itemsListRef) {
			return;
		}

		// Очищаем существующие строки
		this.rowComponentsMap.forEach(componentRef => {
			componentRef.destroy();
		});
		this.rowComponentsMap.clear();
		this.rowDataMap.clear();
		this.rowIdCounter = 0;

		// Создаем строки для каждого discountBrand
		if (discountBrands.length > 0) {
			discountBrands.forEach(discountBrand => {
				const rowId = `row-${++this.rowIdCounter}`;
				const initialData: BrandRewardItem = {
					brandId: discountBrand.brandId,
					rewardPercent1: discountBrand.discountId, // discountId -> rewardPercent1
					rewardPercent2: discountBrand.discountNewId || null, // discountNewId -> rewardPercent2
				};

				// Создаем компонент строки
				const componentRef = this.itemsListRef.createComponent(LevelPricesRowComponent);
				componentRef.instance.rowId = rowId;
				componentRef.instance.initialData = initialData;
				componentRef.instance.discounts = this.discounts();
				componentRef.instance.allBrands = this.allBrands(); // Передаем все бренды из кеша
				componentRef.instance.dataChange.subscribe(data =>
					this.onRowDataChange(rowId, data),
				);
				componentRef.instance.remove.subscribe(id => this.onRemoveItem(id));

				// Сохраняем ссылки
				this.rowComponentsMap.set(rowId, componentRef);
				this.rowDataMap.set(rowId, initialData);
			});
			// Обновляем счетчик строк
			this.rowsCount.set(this.rowComponentsMap.size);
		} else {
			this.rowsCount.set(0);
		}
		// Не добавляем пустую строку по умолчанию - пользователь может добавить её через кнопку "Добавить"
	}

	ngOnDestroy(): void {
		// Удаляем все компоненты
		this.rowComponentsMap.forEach(componentRef => {
			componentRef.destroy();
		});
		this.rowComponentsMap.clear();
		this.rowDataMap.clear();
	}

	onRowDataChange(rowId: string, data: BrandRewardItem): void {
		this.rowDataMap.set(rowId, data);
	}

	onAddItem(): void {
		this.addRow();
	}

	onRemoveItem(rowId: string): void {
		this.logger.info('Removing row component', { rowId });
		const componentRef = this.rowComponentsMap.get(rowId);
		if (componentRef) {
			componentRef.destroy();
			this.rowComponentsMap.delete(rowId);
			this.rowDataMap.delete(rowId);
			// Обновляем счетчик строк
			this.rowsCount.set(Math.max(0, this.rowsCount() - 1));
			this.logger.info('Row component removed', {
				rowId,
				remainingRows: this.rowComponentsMap.size,
			});
		}
	}

	/**
	 * Добавляет новую строку через ViewContainerRef
	 */
	private addRow(): void {
		if (!this.itemsListRef) {
			return;
		}

		const rowId = `row-${++this.rowIdCounter}`;
		const initialData: BrandRewardItem = {
			brandId: null,
			rewardPercent1: null,
			rewardPercent2: null,
		};

		// Создаем компонент строки
		const componentRef = this.itemsListRef.createComponent(LevelPricesRowComponent);
		componentRef.instance.rowId = rowId;
		componentRef.instance.initialData = initialData;
		componentRef.instance.discounts = this.discounts();
		componentRef.instance.allBrands = this.allBrands(); // Передаем все бренды из кеша
		componentRef.instance.dataChange.subscribe(data => this.onRowDataChange(rowId, data));
		componentRef.instance.remove.subscribe(id => this.onRemoveItem(id));

		// Сохраняем ссылки
		this.rowComponentsMap.set(rowId, componentRef);
		this.rowDataMap.set(rowId, initialData);
		// Обновляем счетчик строк
		this.rowsCount.set(this.rowsCount() + 1);
	}

	/**
	 * Обновляет discounts во всех существующих строках
	 */
	private updateDiscountsInRows(): void {
		if (this.rowComponentsMap.size === 0) {
			return;
		}
		const discounts = this.discounts();
		this.rowComponentsMap.forEach(componentRef => {
			if (componentRef && componentRef.instance) {
				componentRef.instance.discounts = discounts;
			}
		});
	}

	/**
	 * Обновляет бренды во всех существующих строках
	 */
	private updateBrandsInRows(): void {
		if (this.rowComponentsMap.size === 0) {
			return;
		}
		// Получаем бренды из глобального кеша
		const allBrands = this.brandsCacheService.getBrands();
		this.rowComponentsMap.forEach(componentRef => {
			if (componentRef && componentRef.instance) {
				componentRef.instance.allBrands = allBrands;
			}
		});
	}

	onSave(): void {
		const accountId = this.accountId();
		if (!accountId) {
			this.logger.error('Account ID не установлен');
			return;
		}

		// Валидируем поле выбора основной наценки
		this.selectedDiscountIdTouched.set(true);
		const isDiscountValid = !!this.selectedDiscountId();

		// Валидируем все строки перед сохранением
		let allRowsValid = true;
		this.rowComponentsMap.forEach(componentRef => {
			if (componentRef && componentRef.instance) {
				const isValid = componentRef.instance.validateAll();
				if (!isValid) {
					allRowsValid = false;
				}
			}
		});

		// Если есть невалидные поля, не сохраняем и показываем сообщение
		if (!isDiscountValid || !allRowsValid) {
			this.notificationToastService.addToast(
				'Пожалуйста, заполните все обязательные поля (помечены звездочкой *)',
				'error',
			);
			return;
		}

		// Устанавливаем флаг сохранения
		this.isSaving = true;

		// Сохраняем текущее значение selectedDiscountId перед сохранением
		const savedSelectedDiscountId = this.selectedDiscountId();

		// Сначала собираем актуальные данные из всех компонентов строк
		// Это гарантирует, что мы получим последние изменения перед сохранением
		this.rowComponentsMap.forEach((componentRef, rowId) => {
			if (componentRef && componentRef.instance) {
				const currentData: BrandRewardItem = {
					brandId: componentRef.instance.brandId(),
					rewardPercent1: componentRef.instance.rewardPercent1(),
					rewardPercent2: componentRef.instance.rewardPercent2(),
				};
				this.rowDataMap.set(rowId, currentData);
			}
		});

		// Создаем мапу существующих discountBrands по brandId для получения id
		const existingDiscountBrandsMap = new Map<number, DiscountBrandOutput>();
		this.discountBrands().forEach(db => {
			existingDiscountBrandsMap.set(db.brandId, db);
		});

		// Собираем данные из хранилища
		const items: Array<{
			id?: number;
			brandId: number;
			discountId: number;
			active: boolean;
			discountNewId?: number | null;
		}> = [];

		this.rowDataMap.forEach(data => {
			// rewardPercent1 - это discountId для первой наценки
			// rewardPercent2 - это discountId для второй наценки (discountNewId)
			if (data.brandId !== null && data.rewardPercent1 !== null) {
				// Проверяем, есть ли существующая запись для этого brandId
				const existing = existingDiscountBrandsMap.get(data.brandId);

				// Формируем объект item с обязательными полями
				const item: {
					id?: number;
					brandId: number;
					discountId: number;
					active: boolean;
					discountNewId?: number | null;
				} = {
					brandId: Number(data.brandId),
					discountId: Number(data.rewardPercent1), // rewardPercent1 содержит discountId
					active: true,
				};

				// Добавляем id только если он существует
				if (existing?.id) {
					item.id = Number(existing.id);
				}

				// Добавляем discountNewId только если он задан
				if (data.rewardPercent2 !== null && data.rewardPercent2 !== undefined) {
					item.discountNewId = Number(data.rewardPercent2);
				}

				items.push(item);
			}
		});

		if (items.length === 0) {
			this.logger.warn('Нет данных для сохранения');
			return;
		}

		// Проверяем, что items является массивом и не пустой
		if (!Array.isArray(items) || items.length === 0) {
			this.logger.error('Items не является массивом или пустой:', items);
			return;
		}

		// Тип для элемента массива items в GraphQL mutation
		type DiscountBrandItem = {
			id?: number;
			brandId: number;
			discountId: number;
			active: boolean;
			discountNewId?: number | null;
		};

		// Формируем массив items с правильной структурой
		const itemsArray: DiscountBrandItem[] = [];

		for (const item of items) {
			const itemData: DiscountBrandItem = {
				brandId: Number(item.brandId),
				discountId: Number(item.discountId),
				active: Boolean(item.active),
			};

			// Добавляем опциональные поля только если они определены
			if (item.id !== undefined && item.id !== null) {
				itemData.id = Number(item.id);
			}

			if (item.discountNewId !== undefined && item.discountNewId !== null) {
				itemData.discountNewId = Number(item.discountNewId);
			}

			itemsArray.push(itemData);
		}

		// Проверяем, что itemsArray действительно массив
		if (!Array.isArray(itemsArray)) {
			this.logger.error('itemsArray не является массивом:', itemsArray);
			return;
		}

		// Создаем финальный массив items с правильной структурой
		const finalItems: DiscountBrandItem[] = [];
		for (const item of itemsArray) {
			const itemObj: DiscountBrandItem = {
				brandId: item.brandId,
				discountId: item.discountId,
				active: item.active,
			};

			// Добавляем опциональные поля только если они определены
			if (item.id !== undefined && item.id !== null) {
				itemObj.id = item.id;
			}

			if (item.discountNewId !== undefined && item.discountNewId !== null) {
				itemObj.discountNewId = item.discountNewId;
			}

			finalItems.push(itemObj);
		}

		// Создаем финальный объект переменных для GraphQL
		// Используем простой объект без сложных типов
		const variables = {
			input: {
				accountId: Number(accountId),
				items: finalItems,
			},
		};

		// Сохраняем общую наценку в account.discountId, если она выбрана
		const selectedDiscountId = this.selectedDiscountId();

		// Отправляем mutation для сохранения discountBrands
		this.apollo
			.mutate<UpdateDiscountBrandsResponse, UpdateDiscountBrandsVariables>({
				mutation: UPDATE_DISCOUNT_BRANDS,
				variables: variables,
			})
			.subscribe({
				next: result => {
					// Обновляем discountBrands signal с сохраненными данными
					if (result.data?.updateDiscountBrands) {
						this.discountBrands.set(result.data.updateDiscountBrands);
						// Немедленно обновляем строки с сохраненными данными
						if (this.itemsListRef && this.rowComponentsMap.size > 0) {
							this.updateRowsFromDiscountBrands(result.data.updateDiscountBrands);
						}
					}

					// Показываем уведомление об успешном сохранении
					this.notificationToastService.addToast('Наценка на бренд обновлена', 'ok');

					// Обновляем account.discountId, если выбрана общая наценка
					if (selectedDiscountId !== null && accountId) {
						this.apollo
							.mutate<PatchAccountResponse, PatchAccountVariables>({
								mutation: PATCH_ACCOUNT,
								variables: {
									input: {
										id: accountId,
										discountId: selectedDiscountId,
									},
								},
							})
							.subscribe({
								next: patchResult => {
									const newDiscountId =
										patchResult.data?.patchAccount?.discountId;

									// Обновляем accountDiscountId для отображения
									if (newDiscountId !== null && newDiscountId !== undefined) {
										this.accountDiscountId.set(newDiscountId);
									}

									// Убеждаемся, что selectedDiscountId установлен на сохраненное значение
									// Это важно, чтобы значение не пропало после перезагрузки
									if (
										savedSelectedDiscountId !== null &&
										savedSelectedDiscountId !== undefined
									) {
										this.selectedDiscountId.set(savedSelectedDiscountId);
									}

									// Перезагружаем account данные с сервера для получения актуального значения
									// Используем network-only чтобы не использовать кеш
									this.apollo
										.query<GetAccountResponse, GetAccountVariables>({
											query: GET_ACCOUNT,
											variables: { id: accountId },
											fetchPolicy: 'network-only',
										})
										.pipe(map(result => result.data?.account))
										.subscribe({
											next: account => {
												// Обновляем accountDiscountId актуальным значением с сервера
												if (account?.discountId) {
													this.accountDiscountId.set(account.discountId);
													// Устанавливаем selectedDiscountId на актуальное значение с сервера
													this.selectedDiscountId.set(account.discountId);
												} else if (
													savedSelectedDiscountId !== null &&
													savedSelectedDiscountId !== undefined
												) {
													// Если account.discountId null, но мы сохранили значение, используем его
													// Это может произойти если сервер еще не обновил значение
													this.selectedDiscountId.set(
														savedSelectedDiscountId,
													);
												}

												// Перезагружаем discountBrands (это обновит данные в форме)
												this.loadDiscountBrands(accountId);

												// Снимаем флаг сохранения после завершения
												this.isSaving = false;
											},
											error: reloadError => {
												this.logger.error(
													'Ошибка перезагрузки account:',
													reloadError,
												);
												// Восстанавливаем сохраненное значение при ошибке
												if (
													savedSelectedDiscountId !== null &&
													savedSelectedDiscountId !== undefined
												) {
													this.selectedDiscountId.set(
														savedSelectedDiscountId,
													);
												}
												// Все равно перезагружаем discountBrands
												this.loadDiscountBrands(accountId);
												// Снимаем флаг сохранения
												this.isSaving = false;
											},
										});
								},
								error: patchError => {
									this.logger.error(
										'Ошибка обновления account.discountId:',
										patchError,
									);
									// Восстанавливаем сохраненное значение при ошибке
									if (
										savedSelectedDiscountId !== null &&
										savedSelectedDiscountId !== undefined
									) {
										this.selectedDiscountId.set(savedSelectedDiscountId);
									}
									// Все равно перезагружаем discountBrands
									this.loadDiscountBrands(accountId);
									// Снимаем флаг сохранения
									this.isSaving = false;
								},
							});
					} else {
						// Если общая наценка не была выбрана, все равно перезагружаем account
						// для получения актуального значения discountId
						if (accountId) {
							this.apollo
								.query<GetAccountResponse, GetAccountVariables>({
									query: GET_ACCOUNT,
									variables: { id: accountId },
									fetchPolicy: 'network-only',
								})
								.pipe(map(result => result.data?.account))
								.subscribe({
									next: account => {
										// Обновляем accountDiscountId актуальным значением с сервера
										if (account?.discountId) {
											this.accountDiscountId.set(account.discountId);
											this.selectedDiscountId.set(account.discountId);
										} else if (
											savedSelectedDiscountId !== null &&
											savedSelectedDiscountId !== undefined
										) {
											// Если account.discountId null, но мы сохранили значение, используем его
											this.selectedDiscountId.set(savedSelectedDiscountId);
										}

										// Перезагружаем discountBrands для получения актуальных данных
										this.loadDiscountBrands(accountId);

										// Снимаем флаг сохранения
										this.isSaving = false;
									},
									error: reloadError => {
										this.logger.error(
											'Ошибка перезагрузки account:',
											reloadError,
										);
										// Восстанавливаем сохраненное значение при ошибке
										if (
											savedSelectedDiscountId !== null &&
											savedSelectedDiscountId !== undefined
										) {
											this.selectedDiscountId.set(savedSelectedDiscountId);
										}
										// Все равно перезагружаем discountBrands
										this.loadDiscountBrands(accountId);
										// Снимаем флаг сохранения
										this.isSaving = false;
									},
								});
						}
					}
				},
				error: error => {
					this.logger.error('Ошибка сохранения данных:', error);
					// Восстанавливаем сохраненное значение при ошибке
					if (savedSelectedDiscountId !== null && savedSelectedDiscountId !== undefined) {
						this.selectedDiscountId.set(savedSelectedDiscountId);
					}
					// Снимаем флаг сохранения
					this.isSaving = false;
				},
			});
	}
}
