import {
	Component,
	Input,
	Output,
	EventEmitter,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	OnDestroy,
	OnInit,
	OnChanges,
	SimpleChanges,
	inject,
	signal,
	computed,
	effect,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { Apollo } from 'apollo-angular';
import { map, Subject, debounceTime, distinctUntilChanged, switchMap, takeUntil } from 'rxjs';
import { GET_BRANDS, GetBrandsResponse, GetBrandsVariables } from './level_prices.graphql';
import { BrandOutput, BrandFilterInput, DiscountOutput } from '@common/back-gql/graphql';
import { LoggerService } from '../../../../../core/services/logger.service';

export interface BrandRewardItem {
	brandId: number | null;
	rewardPercent1: number | null;
	rewardPercent2: number | null;
}

@Component({
	selector: 'ets-level-prices-row',
	standalone: true,
	imports: [CommonModule, FormsModule, SelectModule, ButtonModule],
	template: `
		<div class="item-row">
			<div class="item-field">
				<p-select
					[options]="brandOptions()"
					[ngModel]="brandId()"
					(ngModelChange)="onBrandChange($event)"
					(onClear)="onBrandClear()"
					(onShow)="onBrandShow()"
					placeholder="Выберите бренд *"
					optionLabel="label"
					optionValue="value"
					[showClear]="true"
					[filter]="true"
					filterPlaceholder="Поиск бренда..."
					(onFilter)="onBrandFilter($event)"
					size="small"
					styleClass="w-full"
					[invalid]="isBrandInvalid()"
					[loading]="isLoading()"
				></p-select>
			</div>

			<div class="item-field">
				<p-select
					[options]="rewardPercentOptions()"
					[ngModel]="rewardPercent1()"
					(ngModelChange)="onRewardPercent1Change($event)"
					(onClear)="onRewardPercent1Clear()"
					(onShow)="onRewardPercent1Show()"
					placeholder="Выберите наценку *"
					optionLabel="label"
					optionValue="value"
					[showClear]="true"
					size="small"
					styleClass="w-full"
					[invalid]="isRewardPercent1Invalid()"
				></p-select>
			</div>

			<div class="item-field">
				<p-select
					[options]="rewardPercentOptions()"
					[ngModel]="rewardPercent2()"
					(ngModelChange)="onRewardPercent2Change($event)"
					(onClear)="onRewardPercent2Clear()"
					(onShow)="onRewardPercent2Show()"
					placeholder="Выберите наценку *"
					optionLabel="label"
					optionValue="value"
					[showClear]="true"
					size="small"
					styleClass="w-full"
					[invalid]="isRewardPercent2Invalid()"
				></p-select>
			</div>

			<div class="item-actions">
				<button
					pButton
					type="button"
					icon="pi pi-times"
					class="p-button-text p-button-sm p-button-danger"
					title="Удалить"
					(click)="onRemoveConfirm()"
				></button>
			</div>
		</div>
	`,
	styles: [
		`
			.item-row {
				display: flex;
				flex-direction: row;
				flex-wrap: nowrap;
				gap: 0.5rem;
				align-items: center;
			}

			.item-field {
				display: flex;
				flex-direction: column;
				flex: 1;
				min-width: 0;
				gap: 0.25rem;
			}

			.item-field:first-child {
				flex: 2;
			}

			.item-field .p-error {
				font-size: 0.75rem;
				color: var(--p-red-500);
				margin-top: 0.125rem;
				line-height: 1.2;
			}

			.brand-name {
				flex-shrink: 0;
				padding: 0.5rem;
				background-color: var(--p-surface-100);
				border-radius: 4px;
				font-size: 0.875rem;
				color: var(--p-text-color);
			}

			.item-actions {
				display: flex;
				align-items: center;
				justify-content: center;
				flex-shrink: 0;
			}

			/* Стили для кнопки удаления с иконкой pi-times */
			.item-actions ::ng-deep .p-button,
			.item-actions ::ng-deep .p-button.p-button-text,
			.item-actions ::ng-deep .p-button.p-button-danger,
			.item-actions ::ng-deep .p-button.p-button-sm {
				border: 1px solid #fca5a5 !important;
				background-color: #fef2f2 !important;
				box-shadow: none !important;
				transition: all 0.2s ease;
			}

			.item-actions ::ng-deep .p-button:hover,
			.item-actions ::ng-deep .p-button.p-button-text:hover,
			.item-actions ::ng-deep .p-button.p-button-danger:hover {
				background-color: #fee2e2 !important;
				border-color: #ef4444 !important;
			}

			.item-actions ::ng-deep .p-button .p-button-icon {
				color: #dc2626 !important;
			}
		`,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LevelPricesRowComponent implements OnDestroy, OnInit, OnChanges {
	@Input() rowId!: string;
	@Input() initialData?: BrandRewardItem;
	@Input() set discounts(value: DiscountOutput[]) {
		this.discountsSignal.set(value || []);
	}
	@Input() set allBrands(value: BrandOutput[]) {
		// Устанавливаем все бренды из кеша родительского компонента
		this.allBrandsSignal.set(value || []);
		// Если выбран бренд, добавляем его в список для отображения
		const brandId = this.brandId();
		if (brandId && value && value.length > 0) {
			const selectedBrand = value.find(b => b.id === brandId);
			if (selectedBrand && !this.brands().find(b => b.id === brandId)) {
				this.brands.set([selectedBrand]);
			}
		}
	}
	@Output() dataChange = new EventEmitter<BrandRewardItem>();
	@Output() remove = new EventEmitter<string>();
	@Output() validationChange = new EventEmitter<boolean>();

	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly destroy$ = new Subject<void>();
	private readonly filterSubject = new Subject<string>();

	brandId = signal<number | null>(null);
	rewardPercent1 = signal<number | null>(null);
	rewardPercent2 = signal<number | null>(null);

	// Флаги для отслеживания взаимодействия пользователя (для валидации)
	brandIdTouched = signal<boolean>(false);
	rewardPercent1Touched = signal<boolean>(false);
	rewardPercent2Touched = signal<boolean>(false);

	// Флаги для предотвращения установки значения по умолчанию после явной очистки
	rewardPercent1Cleared = signal<boolean>(false);
	rewardPercent2Cleared = signal<boolean>(false);

	// Computed signals для валидации (для правильной реактивности)
	isBrandInvalid = computed(() => this.brandIdTouched() && !this.brandId());
	isRewardPercent1Invalid = computed(
		() => this.rewardPercent1Touched() && !this.rewardPercent1(),
	);
	isRewardPercent2Invalid = computed(
		() => this.rewardPercent2Touched() && !this.rewardPercent2(),
	);

	// Computed signal для общей валидности всех полей
	isValid = computed(() => {
		return !!this.brandId() && !!this.rewardPercent1() && !!this.rewardPercent2();
	});

	// Все бренды из кеша родительского компонента
	allBrandsSignal = signal<BrandOutput[]>([]);

	// Список брендов для текущего поиска (фильтрованные из кеша или загруженные с сервера)
	brands = signal<BrandOutput[]>([]);
	isLoading = signal(false);
	// Текущий текст фильтра
	currentFilterText = signal<string>('');

	// Signal для discounts
	discountsSignal = signal<DiscountOutput[]>([]);

	// Опции брендов из кеша или загруженных с сервера
	brandOptions = computed(() => {
		const filteredBrands = this.brands();
		const filterText = this.currentFilterText();
		const allBrands = this.allBrandsSignal();

		// Если фильтр меньше 2 символов, возвращаем пустой массив (не показываем результаты)
		if (filterText && filterText.length < 2) {
			return [];
		}

		// Если есть отфильтрованные бренды, используем их
		if (filteredBrands.length > 0) {
			return filteredBrands.map(brand => ({
				label: brand.name || brand.code || String(brand.id),
				value: brand.id,
			}));
		}

		// Если нет фильтра, но есть выбранный бренд, показываем только его из кеша
		const selectedBrandId = this.brandId();
		if (selectedBrandId && !filterText && allBrands.length > 0) {
			const selectedBrand = allBrands.find(b => b.id === selectedBrandId);
			if (selectedBrand) {
				return [
					{
						label: selectedBrand.name || selectedBrand.code || String(selectedBrand.id),
						value: selectedBrand.id,
					},
				];
			}
		}

		// По умолчанию возвращаем пустой массив (пользователь должен начать вводить текст для поиска)
		return [];
	});

	// Название выбранного бренда
	selectedBrandName = computed(() => {
		const brandId = this.brandId();
		if (!brandId) {
			return null;
		}
		// Ищем в текущем списке брендов
		const brand = this.brands().find(b => b.id === brandId);
		if (brand) {
			return brand.name || brand.code || String(brand.id);
		}
		return null;
	});

	// Опции процентов наценки из discounts
	rewardPercentOptions = computed(() => {
		const discounts = this.discountsSignal();
		if (!discounts || discounts.length === 0) {
			return [];
		}
		return discounts.map(discount => {
			// Преобразуем коэффициент в процент (например, 1.8 -> 80%)
			const percent = discount.coef ? ((discount.coef - 1) * 100).toFixed(1) : '0';
			const label = discount.name
				? `${discount.name}`
				: `Discount #${discount.id} (${percent}%)`;
			return {
				label,
				value: discount.id,
				coef: discount.coef,
			};
		});
	});

	ngOnInit(): void {
		// Проверяем начальные данные
		if (this.initialData) {
			this.brandId.set(this.initialData.brandId);
			this.rewardPercent1.set(this.initialData.rewardPercent1);
			this.rewardPercent2.set(this.initialData.rewardPercent2);

			// Если начальные данные содержат значения, значит они не были очищены
			if (
				this.initialData.rewardPercent1 !== null &&
				this.initialData.rewardPercent1 !== undefined
			) {
				this.rewardPercent1Cleared.set(false);
			}
			if (
				this.initialData.rewardPercent2 !== null &&
				this.initialData.rewardPercent2 !== undefined
			) {
				this.rewardPercent2Cleared.set(false);
			}

			// Загружаем бренд по ID, если он задан
			if (this.initialData.brandId) {
				this.loadBrandById(this.initialData.brandId);
			}
		}

		// Устанавливаем "ОПТ 0" по умолчанию для полей наценки, если они не заполнены
		this.setDefaultDiscounts();
	}

	ngOnChanges(changes: SimpleChanges): void {
		// Обновляем сигналы при изменении initialData
		if (changes['initialData'] && this.initialData) {
			this.brandId.set(this.initialData.brandId);
			this.rewardPercent1.set(this.initialData.rewardPercent1);
			this.rewardPercent2.set(this.initialData.rewardPercent2);

			// Загружаем бренд по ID, если он задан и изменился
			if (this.initialData.brandId) {
				const previousBrandId = changes['initialData'].previousValue?.brandId;
				if (previousBrandId !== this.initialData.brandId) {
					this.loadBrandById(this.initialData.brandId);
				}
			}
		}

		// Если изменились discounts, проверяем и устанавливаем значения по умолчанию
		if (changes['discounts']) {
			this.setDefaultDiscounts();
		}
	}

	constructor() {
		// Загрузка брендов через GraphQL по требованию (после 2-го символа) или фильтрация из кеша
		this.filterSubject
			.pipe(
				debounceTime(300),
				distinctUntilChanged(),
				switchMap(filterText => {
					// Делаем запрос только если введено 2 или более символов И кеш пустой
					const allBrands = this.allBrandsSignal();
					if (filterText && filterText.length >= 1) {
						// Если кеш загружен, фильтруем из него (быстро, без запросов)
						if (allBrands.length > 0) {
							// Фильтрация уже выполнена в onBrandFilter, возвращаем пустой массив
							return [];
						}
						// Если кеш пустой, делаем запрос к серверу
						return this.loadBrandsWithFilter(filterText);
					}
					// Если меньше 2 символов, возвращаем пустой массив
					return [];
				}),
				takeUntil(this.destroy$),
			)
			.subscribe(filteredBrands => {
				if (filteredBrands.length > 0) {
					this.brands.set(filteredBrands);
				}
				this.isLoading.set(false);
			});

		// Устанавливаем "ОПТ 0" по умолчанию при загрузке discounts
		// Используем effect для реактивной установки значений по умолчанию
		effect(() => {
			const discounts = this.discountsSignal();
			const rewardPercent1 = this.rewardPercent1();
			const rewardPercent2 = this.rewardPercent2();

			// Не устанавливаем значение по умолчанию, если пользователь явно очистил поле
			if (this.rewardPercent1Cleared() && this.rewardPercent2Cleared()) {
				return;
			}

			// Устанавливаем значения по умолчанию только если discounts загружены
			// и поля наценки не заполнены
			if (discounts.length > 0 && (!rewardPercent1 || !rewardPercent2)) {
				const optZero = discounts.find(d => d.name === 'ОПТ 0');
				if (optZero) {
					// Устанавливаем только если поле действительно пустое И не было явно очищено
					if (!rewardPercent1 && !this.rewardPercent1Cleared()) {
						this.rewardPercent1.set(optZero.id);
					}
					if (!rewardPercent2 && !this.rewardPercent2Cleared()) {
						this.rewardPercent2.set(optZero.id);
					}
					// Emit только если что-то изменилось
					if (
						(!rewardPercent1 && !this.rewardPercent1Cleared()) ||
						(!rewardPercent2 && !this.rewardPercent2Cleared())
					) {
						this.emitDataChange();
					}
				}
			}
		});
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
	}

	onBrandFilter(event: { filter: string | null }): void {
		const filterText = event.filter?.trim() || '';
		const allBrands = this.allBrandsSignal();

		// Сохраняем текущий фильтр для computed
		this.currentFilterText.set(filterText);

		this.logger.info('onBrandFilter called', {
			filterText,
			filterTextLength: filterText.length,
			rowId: this.rowId,
			selectedBrandId: this.brandId(),
			cacheSize: allBrands.length,
		});

		if (filterText.length > 2) {
			// Если кеш загружен, фильтруем из него (быстро, без запросов к серверу)
			if (allBrands.length > 0) {
				this.logger.info('Filtering brands from cache', {
					filterText,
					totalBrands: allBrands.length,
				});
				const filtered = allBrands.filter(brand => {
					const name = (brand.name || '').toLowerCase();
					const code = (brand.code || '').toLowerCase();
					const searchText = filterText.toLowerCase();
					return name.includes(searchText) || code.includes(searchText);
				});
				this.logger.info('Brands filtered from cache', {
					filteredCount: filtered.length,
					filteredBrandIds: filtered.map(b => b.id),
				});
				this.brands.set(filtered);
				this.isLoading.set(false);
			} else {
				// Если кеш пустой, загружаем через GraphQL
				this.logger.info('Cache empty, loading brands from server with filter', {
					filterText,
					filterTextLength: filterText.length,
				});
				this.isLoading.set(true);
				this.filterSubject.next(filterText);
			}
		} else if (filterText.length < 2) {
			// Если введено меньше 2 символов, очищаем список и не делаем запрос
			this.logger.info('Filter text too short, clearing brands list', {
				filterText,
				filterTextLength: filterText.length,
			});
			this.brands.set([]);
			this.isLoading.set(false);
		} else {
			// Если фильтр очищен, показываем только выбранный бренд (если есть)
			this.logger.info('Filter cleared, showing selected brand', {
				selectedBrandId: this.brandId(),
				cacheSize: allBrands.length,
			});
			const selectedBrandId = this.brandId();
			if (selectedBrandId) {
				// Сначала ищем в кеше
				if (allBrands.length > 0) {
					const selectedBrand = allBrands.find(b => b.id === selectedBrandId);
					if (selectedBrand) {
						this.logger.info('Selected brand found in cache', {
							brandId: selectedBrandId,
							brandName: selectedBrand.name || selectedBrand.code,
						});
						this.brands.set([selectedBrand]);
						this.isLoading.set(false);
						return;
					}
				}
				// Если не найден в кеше, ищем в текущем списке
				const selectedBrand = this.brands().find(b => b.id === selectedBrandId);
				if (selectedBrand) {
					this.logger.info('Selected brand found in current list', {
						brandId: selectedBrandId,
						brandName: selectedBrand.name || selectedBrand.code,
					});
					this.brands.set([selectedBrand]);
				} else {
					// Если выбранный бренд не найден, загружаем его
					this.logger.info('Selected brand not found, loading from server', {
						brandId: selectedBrandId,
					});
					this.loadBrandById(selectedBrandId);
				}
			} else {
				this.logger.info('No selected brand, clearing brands list');
				this.brands.set([]);
			}
			this.isLoading.set(false);
		}
	}

	onBrandChange(value: number | null): void {
		this.brandIdTouched.set(true);
		this.brandId.set(value);
		this.cdr.markForCheck();
		this.emitDataChange();
	}

	onBrandClear(): void {
		this.brandIdTouched.set(true);
		this.brandId.set(null);
		this.cdr.markForCheck();
		this.emitDataChange();
	}

	onBrandShow(): void {
		// Помечаем как touched при открытии dropdown
		if (!this.brandIdTouched()) {
			this.brandIdTouched.set(true);
			this.cdr.markForCheck();
		}
	}

	onRewardPercent1Change(value: number | null): void {
		// Всегда помечаем как touched при любом изменении
		this.rewardPercent1Touched.set(true);
		this.rewardPercent1.set(value);
		// Если выбрано значение, сбрасываем флаг очистки
		if (value !== null) {
			this.rewardPercent1Cleared.set(false);
		}
		this.cdr.markForCheck();
		this.emitDataChange();
	}

	onRewardPercent1Clear(): void {
		// При очистке явно устанавливаем touched и null
		// Устанавливаем флаг очистки, чтобы не устанавливалось значение по умолчанию
		this.rewardPercent1Cleared.set(true);
		this.rewardPercent1Touched.set(true);
		this.rewardPercent1.set(null);
		this.cdr.markForCheck();
		this.emitDataChange();
		// Дополнительное обновление через requestAnimationFrame для гарантии срабатывания валидации
		requestAnimationFrame(() => {
			this.rewardPercent1Touched.set(true);
			this.cdr.markForCheck();
		});
	}

	onRewardPercent1Show(): void {
		// Помечаем как touched при открытии dropdown
		if (!this.rewardPercent1Touched()) {
			this.rewardPercent1Touched.set(true);
			this.cdr.markForCheck();
		}
	}

	onRewardPercent2Change(value: number | null): void {
		// Всегда помечаем как touched при любом изменении
		this.rewardPercent2Touched.set(true);
		this.rewardPercent2.set(value);
		// Если выбрано значение, сбрасываем флаг очистки
		if (value !== null) {
			this.rewardPercent2Cleared.set(false);
		}
		this.cdr.markForCheck();
		this.emitDataChange();
	}

	onRewardPercent2Clear(): void {
		// При очистке явно устанавливаем touched и null
		// Устанавливаем флаг очистки, чтобы не устанавливалось значение по умолчанию
		this.rewardPercent2Cleared.set(true);
		this.rewardPercent2Touched.set(true);
		this.rewardPercent2.set(null);
		this.cdr.markForCheck();
		this.emitDataChange();
		// Дополнительное обновление через requestAnimationFrame для гарантии срабатывания валидации
		requestAnimationFrame(() => {
			this.rewardPercent2Touched.set(true);
			this.cdr.markForCheck();
		});
	}

	onRewardPercent2Show(): void {
		// Помечаем как touched при открытии dropdown
		if (!this.rewardPercent2Touched()) {
			this.rewardPercent2Touched.set(true);
			this.cdr.markForCheck();
		}
	}

	onRemoveConfirm(): void {
		const confirmed = window.confirm('Удалить строку скидки по бренду?');
		if (confirmed) {
			this.logger.info('Confirmed remove row', { rowId: this.rowId });
			this.onRemove();
		} else {
			this.logger.info('Remove cancelled', { rowId: this.rowId });
		}
	}

	onRemove(): void {
		this.remove.emit(this.rowId);
	}

	/**
	 * Валидирует все поля и помечает пустые как touched для отображения ошибок
	 * Вызывается при сохранении для проверки всех полей
	 */
	validateAll(): boolean {
		// Помечаем все пустые поля как touched
		if (!this.brandId()) {
			this.brandIdTouched.set(true);
		}
		if (!this.rewardPercent1()) {
			this.rewardPercent1Touched.set(true);
		}
		if (!this.rewardPercent2()) {
			this.rewardPercent2Touched.set(true);
		}

		// Принудительно обновляем компонент для отображения ошибок
		this.cdr.markForCheck();

		// Проверяем валидность и эмитим событие
		const isValid = this.isValid();
		this.validationChange.emit(isValid);

		return isValid;
	}

	private emitDataChange(): void {
		this.dataChange.emit({
			brandId: this.brandId(),
			rewardPercent1: this.rewardPercent1(),
			rewardPercent2: this.rewardPercent2(),
		});
	}

	private loadBrandsWithFilter(filterText: string) {
		const filter: BrandFilterInput | undefined = filterText
			? ({ name: filterText } as BrandFilterInput)
			: undefined;

		const variables: GetBrandsVariables = filter ? { filter } : {};

		return this.apollo
			.query<GetBrandsResponse, GetBrandsVariables>({
				query: GET_BRANDS,
				variables,
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.brands || []));
	}

	/**
	 * Устанавливает "ОПТ 0" по умолчанию для полей наценки, если они не заполнены
	 * НЕ устанавливает значение, если пользователь явно очистил поле
	 */
	private setDefaultDiscounts(): void {
		const discounts = this.discountsSignal();
		if (discounts.length === 0) {
			return;
		}

		// Ищем "ОПТ 0"
		const optZero = discounts.find(d => d.name === 'ОПТ 0');
		if (!optZero) {
			return;
		}

		// Устанавливаем по умолчанию для rewardPercent1, если не заполнено И не было явной очистки
		if (!this.rewardPercent1() && !this.rewardPercent1Cleared()) {
			this.rewardPercent1.set(optZero.id);
			this.emitDataChange();
		}

		// Устанавливаем по умолчанию для rewardPercent2, если не заполнено И не было явной очистки
		if (!this.rewardPercent2() && !this.rewardPercent2Cleared()) {
			this.rewardPercent2.set(optZero.id);
			this.emitDataChange();
		}
	}

	/**
	 * Загружает бренд по ID из кеша или с сервера
	 */
	private loadBrandById(brandId: number): void {
		// Проверяем, есть ли уже бренд в списке
		const existingBrand = this.brands().find(b => b.id === brandId);
		if (existingBrand) {
			return; // Бренд уже загружен
		}

		// Сначала ищем в кеше
		const allBrands = this.allBrandsSignal();
		const cachedBrand = allBrands.find(b => b.id === brandId);
		if (cachedBrand) {
			this.logger.info('Brand found in cache', {
				brandId,
				brandName: cachedBrand.name || cachedBrand.code,
			});
			const currentBrands = this.brands();
			const brandExists = currentBrands.some(b => b.id === brandId);
			if (!brandExists) {
				this.brands.set([...currentBrands, cachedBrand]);
			}
			return;
		}

		// Если не найден в кеше, загружаем с сервера
		this.logger.info('Brand not in cache, loading from server', { brandId });
		this.apollo
			.query<GetBrandsResponse, GetBrandsVariables>({
				query: GET_BRANDS,
				variables: {},
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.brands || []))
			.subscribe({
				next: serverBrands => {
					const foundBrand = serverBrands.find(b => b.id === brandId);
					if (foundBrand) {
						this.logger.info('Brand loaded from server', {
							brandId,
							brandName: foundBrand.name || foundBrand.code,
						});
						const currentBrands = this.brands();
						const brandExists = currentBrands.some(b => b.id === brandId);
						if (!brandExists) {
							this.brands.set([...currentBrands, foundBrand]);
						}
					} else {
						this.logger.info('Brand not found on server', { brandId });
					}
				},
				error: error => {
					this.logger.error('Ошибка загрузки бренда по ID:', error);
				},
			});
	}
}
