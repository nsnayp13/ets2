import {
	Component,
	Input,
	Output,
	EventEmitter,
	ChangeDetectionStrategy,
	OnDestroy,
	OnInit,
	OnChanges,
	SimpleChanges,
	inject,
	signal,
	computed,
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
					placeholder="Выберите бренд"
					optionLabel="label"
					optionValue="value"
					[showClear]="true"
					[filter]="true"
					filterPlaceholder="Поиск бренда..."
					[filterBy]="'label'"
					(onFilter)="onBrandFilter($event)"
					size="small"
					styleClass="w-full"
					[loading]="isLoading()"
				></p-select>
			</div>

			<div class="item-field">
				<p-select
					[options]="rewardPercentOptions()"
					[ngModel]="rewardPercent1()"
					(ngModelChange)="onRewardPercent1Change($event)"
					placeholder="Выберите наценку"
					optionLabel="label"
					optionValue="value"
					[showClear]="true"
					size="small"
					styleClass="w-full"
				></p-select>
			</div>

			<div class="item-field">
				<p-select
					[options]="rewardPercentOptions()"
					[ngModel]="rewardPercent2()"
					(ngModelChange)="onRewardPercent2Change($event)"
					placeholder="Выберите наценку"
					optionLabel="label"
					optionValue="value"
					[showClear]="true"
					size="small"
					styleClass="w-full"
				></p-select>
			</div>

			<div class="item-actions">
				<button
					pButton
					type="button"
					icon="pi pi-times"
					class="p-button-text p-button-sm p-button-danger"
					title="Удалить"
					(click)="onRemove()"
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
				align-items: center;
				flex: 1;
				min-width: 0;
				gap: 0.5rem;
			}

			.item-field:first-child {
				flex: 2;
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

	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);
	private readonly destroy$ = new Subject<void>();
	private readonly filterSubject = new Subject<string>();

	brandId = signal<number | null>(null);
	rewardPercent1 = signal<number | null>(null);
	rewardPercent2 = signal<number | null>(null);

	// Все бренды из кеша родительского компонента (мемоизированные)
	allBrandsSignal = signal<BrandOutput[]>([]);

	// Список брендов для текущего поиска (фильтрованные из allBrandsSignal)
	brands = signal<BrandOutput[]>([]);
	isLoading = signal(false);

	// Signal для discounts
	discountsSignal = signal<DiscountOutput[]>([]);

	// Мемоизированные опции брендов - используем все бренды из кеша для фильтрации на клиенте
	brandOptions = computed(() => {
		const allBrands = this.allBrandsSignal();
		const filteredBrands = this.brands();

		// Если есть отфильтрованные бренды, используем их
		if (filteredBrands.length > 0) {
			return filteredBrands.map(brand => ({
				label: brand.name || brand.code || String(brand.id),
				value: brand.id,
			}));
		}

		// Если нет фильтра, но есть выбранный бренд, показываем только его
		const selectedBrandId = this.brandId();
		if (selectedBrandId && allBrands.length > 0) {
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

	// Название выбранного бренда (мемоизированное из кеша)
	selectedBrandName = computed(() => {
		const brandId = this.brandId();
		if (!brandId) {
			return null;
		}
		// Сначала ищем в текущем списке брендов
		const brand = this.brands().find(b => b.id === brandId);
		if (brand) {
			return brand.name || brand.code || String(brand.id);
		}
		// Если не найден, ищем в мемоизированном кеше
		const allBrands = this.allBrandsSignal();
		const cachedBrand = allBrands.find(b => b.id === brandId);
		return cachedBrand ? cachedBrand.name || cachedBrand.code || String(cachedBrand.id) : null;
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

			// Загружаем бренд по ID, если он задан
			if (this.initialData.brandId) {
				this.loadBrandById(this.initialData.brandId);
			}
		}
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
	}

	constructor() {
		// Старая логика загрузки через GraphQL оставлена как fallback на случай, если кеш еще не загружен
		// В основном используется фильтрация на клиенте из allBrandsSignal
		this.filterSubject
			.pipe(
				debounceTime(300),
				distinctUntilChanged(),
				switchMap(filterText => {
					// Используем GraphQL только если кеш еще не загружен
					const allBrands = this.allBrandsSignal();
					if (allBrands.length === 0) {
						return this.loadBrandsWithFilter(filterText);
					}
					// Если кеш загружен, возвращаем пустой массив (фильтрация уже выполнена в onBrandFilter)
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
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
	}

	onBrandFilter(event: { filter: string | null }): void {
		const filterText = event.filter?.trim() || '';
		const allBrands = this.allBrandsSignal();

		if (filterText && allBrands.length > 0) {
			// Фильтруем бренды на клиенте из кеша (быстро, без запросов к серверу)
			const filtered = allBrands.filter(brand => {
				const name = (brand.name || '').toLowerCase();
				const code = (brand.code || '').toLowerCase();
				const searchText = filterText.toLowerCase();
				return name.includes(searchText) || code.includes(searchText);
			});
			this.brands.set(filtered);
			this.isLoading.set(false);
		} else if (!filterText) {
			// Если фильтр очищен, показываем только выбранный бренд (если есть)
			const selectedBrandId = this.brandId();
			if (selectedBrandId && allBrands.length > 0) {
				const selectedBrand = allBrands.find(b => b.id === selectedBrandId);
				if (selectedBrand) {
					this.brands.set([selectedBrand]);
				} else {
					this.brands.set([]);
				}
			} else {
				this.brands.set([]);
			}
		} else {
			// Если кеш еще не загружен, используем старый способ через GraphQL (fallback)
			this.isLoading.set(true);
			this.filterSubject.next(filterText);
		}
	}

	onBrandChange(value: number | null): void {
		this.brandId.set(value);
		this.emitDataChange();
	}

	onRewardPercent1Change(value: number | null): void {
		this.rewardPercent1.set(value);
		this.emitDataChange();
	}

	onRewardPercent2Change(value: number | null): void {
		this.rewardPercent2.set(value);
		this.emitDataChange();
	}

	onRemove(): void {
		this.remove.emit(this.rowId);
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
	 * Загружает бренд по ID из кеша
	 * Использует мемоизированный кеш allBrandsSignal вместо запроса к серверу
	 */
	private loadBrandById(brandId: number): void {
		// Проверяем, есть ли уже бренд в списке
		const existingBrand = this.brands().find(b => b.id === brandId);
		if (existingBrand) {
			return; // Бренд уже загружен
		}

		// Ищем бренд в мемоизированном кеше allBrandsSignal
		const allBrands = this.allBrandsSignal();
		const brand = allBrands.find(b => b.id === brandId);

		if (brand) {
			// Добавляем найденный бренд в список для отображения
			const currentBrands = this.brands();
			const brandExists = currentBrands.some(b => b.id === brandId);
			if (!brandExists) {
				this.brands.set([...currentBrands, brand]);
			}
		} else if (allBrands.length === 0) {
			// Если кеш еще не загружен, используем старый способ через GraphQL (fallback)
			this.apollo
				.query<GetBrandsResponse, GetBrandsVariables>({
					query: GET_BRANDS,
					variables: {},
					fetchPolicy: 'cache-first',
				})
				.pipe(map(result => result.data?.brands || []))
				.subscribe({
					next: serverBrands => {
						const foundBrand = serverBrands.find(b => b.id === brandId);
						if (foundBrand) {
							const currentBrands = this.brands();
							const brandExists = currentBrands.some(b => b.id === brandId);
							if (!brandExists) {
								this.brands.set([...currentBrands, foundBrand]);
							}
						}
					},
					error: error => {
						this.logger.error('Ошибка загрузки бренда по ID:', error);
					},
				});
		}
	}
}
