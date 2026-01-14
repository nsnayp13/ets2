import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	Input,
	OnChanges,
	OnDestroy,
	OnInit,
	signal,
	SimpleChanges,
	untracked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import {
	ReactiveFormsModule,
	FormBuilder,
	FormGroup,
	FormArray,
	Validators,
	FormsModule,
	AbstractControl,
} from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { Apollo } from 'apollo-angular';
import { map, Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import {
	GET_ACCOUNT,
	GET_DISCOUNT_BRANDS,
	GET_DISCOUNTS,
	GetAccountResponse,
	GetAccountVariables,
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
import { DiscountBrandOutput, DiscountOutput } from '@common/back-gql/graphql';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../../../core/services/logger.service';
import { BrandsCacheService } from '../../../../../core/services/brands-cache.service';
import { BrandLookupComponent } from './brand-lookup/brand-lookup.component';

@Component({
	selector: 'ets-level-prices',
	standalone: true,
	imports: [
		CommonModule,
		ButtonModule,
		ReactiveFormsModule,
		FormsModule,
		SelectModule,
		ControlWrapComponent,
		BrandLookupComponent,
	],
	templateUrl: './level_prices.component.html',
	styleUrl: './level_prices.component.css',
	changeDetection: ChangeDetectionStrategy.Default,
})
export class LevelPricesComponent implements OnDestroy, AfterViewInit, OnInit, OnChanges {
	private _componentProps?: { id?: number };
	private readonly fb = new FormBuilder();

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
		} else if (newId === oldId && newId !== undefined) {
			// Если ID не изменился, но компонент был скрыт и снова показан (lazy loading),
			// обновляем данные для получения актуальных значений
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

	private readonly apollo = inject(Apollo);
	private readonly notificationToastService = inject(NotificationToastService);
	private readonly logger = inject(LoggerService);
	private readonly brandsCacheService = inject(BrandsCacheService);

	// Реактивная форма
	form!: FormGroup;

	// Геттеры для удобного доступа к FormArray
	get discountBrandsFormArray(): FormArray {
		return this.form?.get('discountBrands') as FormArray;
	}

	// Проверка наличия строк в FormArray
	hasRows(): boolean {
		return !!this.discountBrandsFormArray && this.discountBrandsFormArray.length > 0;
	}

	// Данные для отображения общего процента
	accountId = signal<number | null>(null);
	accountDiscountId = signal<number | null>(null); // Сохраненная наценка из account
	discounts = signal<DiscountOutput[]>([]);
	discountBrands = signal<DiscountBrandOutput[]>([]);

	// Используем глобальный кеш брендов из сервиса
	allBrands = this.brandsCacheService.getBrandsSignal();
	allBrandsLoaded = this.brandsCacheService.getLoadedSignal();

	// Текущие опции брендов для селектов (обновляются через фильтрацию)
	brandOptions = signal<Array<{ label: string; value: number }>>([]);

	// Subject для debounce фильтрации
	private brandFilterSubject = new Subject<string>();

	// Инициализация опций брендов (не загружаем все сразу, только при фильтрации)
	private initializeBrandOptions(): void {
		// Не загружаем все бренды сразу - только пустой массив
		// Пользователь должен ввести минимум 2 символа для поиска
		this.brandOptions.set([]);
	}

	// Флаг для предотвращения перезагрузки данных сразу после сохранения
	private isSaving = false;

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
	isSelectedDiscountInvalid = computed(() => {
		if (!this.form) {
			return false;
		}
		const control = untracked(() => this.form.get('discountMain'));
		if (!control) {
			return false;
		}
		// Используем untracked для чтения состояния, чтобы не создавать зависимости
		const invalid = untracked(() => control.invalid);
		const touched = untracked(() => control.touched);
		const dirty = untracked(() => control.dirty);
		return invalid && (touched || dirty);
	});

	// Computed для получения ошибок основного селекта
	selectedDiscountErrors = computed(() => {
		if (!this.form) {
			return null;
		}
		return untracked(() => this.getFieldErrors('discountMain'));
	});

	private isSettingDefaultDiscount = false;

	constructor() {
		// Настраиваем debounce для фильтрации брендов
		this.brandFilterSubject
			.pipe(debounceTime(300), distinctUntilChanged())
			.subscribe(filterText => {
				// Если фильтр меньше 2 символов, показываем пустой список
				// Пользователь должен ввести минимум 2 символа для поиска
				if (!filterText || filterText.length < 2) {
					this.brandOptions.set([]);
					return;
				}

				// Фильтруем через сервис кеша (только после 2-го символа)
				const filteredBrands = this.brandsCacheService.filterBrands(filterText);
				this.brandOptions.set(
					filteredBrands.map(brand => ({
						label: brand.name || brand.code || String(brand.id),
						value: brand.id,
					})),
				);
			});

		// Не инициализируем опции автоматически - только при фильтрации
		// Это предотвращает загрузку всех 2000+ брендов при открытии селекта

		// Реактивно устанавливаем наценку по умолчанию при загрузке discounts и accountDiscountId
		effect(() => {
			// Защита от бесконечных циклов
			if (this.isSaving || this.isSettingDefaultDiscount || !this.form) {
				return;
			}

			const discounts = untracked(() => this.discounts());
			const accountDiscountId = untracked(() => this.accountDiscountId());
			const discountMainControl = untracked(() => this.form.get('discountMain'));

			if (!discountMainControl) {
				return;
			}

			// Используем untracked для чтения значения, чтобы не создать цикл
			const currentValue = untracked(() => discountMainControl.value);

			if (discounts.length > 0 && !currentValue) {
				this.isSettingDefaultDiscount = true;
				try {
					// 1. Проверяем сохраненную наценку из account
					if (accountDiscountId) {
						const savedDiscount = discounts.find(d => d.id === accountDiscountId);
						if (savedDiscount) {
							discountMainControl.setValue(accountDiscountId, {
								emitEvent: false,
							});
							return;
						}
					}

					// 2. Ищем "ОПТ 0" по умолчанию
					const optZero = discounts.find(d => d.name === 'ОПТ 0');
					if (optZero) {
						discountMainControl.setValue(optZero.id, { emitEvent: false });
					}
				} finally {
					this.isSettingDefaultDiscount = false;
				}
			}
		});
	}

	ngOnInit(): void {
		// Инициализируем форму с новой структурой
		this.form = this.fb.group({
			discountMain: [null, Validators.required],
			discountBrands: this.fb.array<FormGroup>([]),
		});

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
		if (discountBrands.length > 0 && this.allBrandsLoaded()) {
			this.populateFormFromDiscountBrands(discountBrands);
		}
	}

	/**
	 * Очищает данные компонента
	 */
	private clearData(): void {
		// Очищаем сигналы
		this.accountId.set(null);
		this.accountDiscountId.set(null);
		this.discounts.set([]);
		this.discountBrands.set([]);

		// Очищаем опции брендов
		this.brandOptions.set([]);

		// Очищаем FormArray
		if (this.form) {
			const discountBrandsArray = this.discountBrandsFormArray;
			while (discountBrandsArray.length > 0) {
				discountBrandsArray.removeAt(0);
			}
			this.form.get('discountMain')?.setValue(null);
		}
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
					if (account?.discountId) {
						this.accountDiscountId.set(account.discountId);
						// Обновляем discountMain в форме
						if (this.form) {
							this.form.get('discountMain')?.setValue(account.discountId);
						}
					} else {
						this.accountDiscountId.set(null);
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
			// Инициализируем опции брендов
			this.initializeBrandOptions();
			// Если discountBrands уже загружены, но строки еще не созданы, создаем их
			const discountBrands = this.discountBrands();
			if (discountBrands.length > 0 && this.discountBrandsFormArray.length === 0) {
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
				// Инициализируем опции брендов
				this.initializeBrandOptions();
				// Если discountBrands уже загружены, но строки еще не созданы, создаем их
				const discountBrands = this.discountBrands();
				if (discountBrands.length > 0 && this.discountBrandsFormArray.length === 0) {
					this.populateFormFromDiscountBrands(discountBrands);
				}
			},
			error: error => {
				this.logger.error('Ошибка загрузки всех брендов:', error);
			},
		});
	}

	/**
	 * Получение ошибок для поля формы
	 */
	private getFieldErrors(fieldName: string): { message: string } | null {
		const control = this.form?.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) {
			return null;
		}
		if (control.hasError('required')) {
			return { message: 'Поле обязательно для заполнения' };
		}
		return { message: 'Неверное значение' };
	}

	/**
	 * Получение ошибок для строки в FormArray
	 */
	getRowFieldErrors(rowIndex: number, fieldName: string): { message: string } | null {
		if (!this.form) {
			return null;
		}
		const rowGroup = untracked(() => this.discountBrandsFormArray?.at(rowIndex)) as FormGroup;
		if (!rowGroup) {
			return null;
		}
		const control = untracked(() => rowGroup.get(fieldName));
		if (!control) {
			return null;
		}
		// Используем untracked для чтения состояния
		const errors = untracked(() => control.errors);
		const touched = untracked(() => control.touched);
		const dirty = untracked(() => control.dirty);
		if (!errors || (!touched && !dirty)) {
			return null;
		}
		if (control.hasError('required')) {
			return { message: 'Поле обязательно для заполнения' };
		}
		return { message: 'Неверное значение' };
	}

	/**
	 * Проверка валидности строки
	 */
	isRowInvalid(rowIndex: number): boolean {
		if (!this.form) {
			return false;
		}
		const rowGroup = untracked(() => this.discountBrandsFormArray?.at(rowIndex)) as FormGroup;
		if (!rowGroup) {
			return false;
		}
		// Используем untracked для чтения состояния
		const invalid = untracked(() => rowGroup.invalid);
		const touched = untracked(() => rowGroup.touched);
		const dirty = untracked(() => rowGroup.dirty);
		return invalid && (touched || dirty);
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

					// НЕ перезаписываем discountMain во время сохранения
					if (!this.isSaving && this.form) {
						// Заполняем форму существующими данными, если бренды уже загружены
						if (this.allBrandsLoaded()) {
							if (this.discountBrandsFormArray.length === 0) {
								// Форма пустая - заполняем полностью
								this.populateFormFromDiscountBrands(discountBrands);
							} else {
								// Форма уже заполнена - обновляем только данные в существующих строках
								this.updateRowsFromDiscountBrands(discountBrands);
							}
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
		if (!this.form) {
			return;
		}

		// Создаем мапу discountBrands по brandId для быстрого поиска
		const discountBrandsMap = new Map<number, DiscountBrandOutput>();
		discountBrands.forEach(db => {
			discountBrandsMap.set(db.brandId, db);
		});

		// Обновляем существующие строки
		this.discountBrandsFormArray.controls.forEach(rowGroup => {
			const brandId = (rowGroup as FormGroup).get('brandId')?.value;
			if (brandId) {
				const discountBrand = discountBrandsMap.get(brandId);
				if (discountBrand) {
					(rowGroup as FormGroup).patchValue({
						id: discountBrand.id,
						brandId: discountBrand.brandId,
						discountType: discountBrand.discountId,
						discountNewId: discountBrand.discountNewId ?? null,
					});
				}
			}
		});

		// Добавляем новые строки для discountBrands, которых еще нет в форме
		discountBrands.forEach(discountBrand => {
			const existingIndex = this.discountBrandsFormArray.controls.findIndex(
				rowGroup => (rowGroup as FormGroup).get('brandId')?.value === discountBrand.brandId,
			);
			if (existingIndex === -1) {
				this.addBrandRow(discountBrand);
			}
		});
	}

	/**
	 * Заполняет форму данными из discountBrands
	 */
	private populateFormFromDiscountBrands(discountBrands: DiscountBrandOutput[]): void {
		if (!this.form) {
			return;
		}

		// Очищаем существующие строки
		while (this.discountBrandsFormArray.length > 0) {
			this.discountBrandsFormArray.removeAt(0);
		}

		// Создаем строки для каждого discountBrand
		discountBrands.forEach(discountBrand => {
			this.addBrandRow(discountBrand);
		});
	}

	ngOnDestroy(): void {
		// Очищаем subject
		this.brandFilterSubject.complete();
		// Форма будет автоматически очищена при уничтожении компонента
	}

	/**
	 * Добавляет control в форму. Либо заполненную сразу из данных с бека если есть, либо добавляет пустой контрол без значений.
	 * Добавляет элемент массива
	 */
	addBrandRow(dataRow: DiscountBrandOutput | null = null): void {
		if (!this.form) {
			return;
		}

		const control = this.fb.group({
			id: [dataRow?.id ?? null],
			brandId: [dataRow?.brandId ?? null, Validators.required],
			discountType: [dataRow?.discountId ?? null, Validators.required],
			discountNewId: [dataRow?.discountNewId ?? null],
		});

		this.discountBrandsFormArray.push(control);
	}

	/**
	 * Удаляет из формы контрол (элемент массива)
	 */
	removeBrandRow(index: number): void {
		if (index >= 0 && index < this.discountBrandsFormArray.length) {
			this.discountBrandsFormArray.removeAt(index);
		}
	}

	onSave(): void {
		const accountId = this.accountId();
		if (!accountId || !this.form) {
			this.logger.error('Account ID не установлен или форма не инициализирована');
			return;
		}

		// Помечаем все поля как touched для отображения ошибок
		this.form.markAllAsTouched();
		this.discountBrandsFormArray.controls.forEach(rowGroup => {
			rowGroup.markAllAsTouched();
		});

		// Проверяем валидность формы
		if (this.form.invalid) {
			this.notificationToastService.addToast(
				'Пожалуйста, заполните все обязательные поля (помечены звездочкой *)',
				'error',
			);
			return;
		}

		// Устанавливаем флаг сохранения
		this.isSaving = true;

		// Сохраняем текущее значение discountMain перед сохранением
		const savedDiscountMain = this.form.get('discountMain')?.value;

		// Создаем мапу существующих discountBrands по brandId для получения id
		const existingDiscountBrandsMap = new Map<number, DiscountBrandOutput>();
		this.discountBrands().forEach(db => {
			existingDiscountBrandsMap.set(db.brandId, db);
		});

		// Собираем данные из FormArray
		const items: Array<{
			id?: number;
			brandId: number;
			discountId: number;
			active: boolean;
			discountNewId?: number | null;
		}> = [];

		this.discountBrandsFormArray.controls.forEach((rowGroup: AbstractControl) => {
			const formGroup = rowGroup as FormGroup;
			const formValue = formGroup.value;
			const brandId = formValue.brandId;
			const discountType = formValue.discountType;
			const discountNewId = formValue.discountNewId;
			const id = formValue.id;

			if (brandId !== null && discountType !== null) {
				// Формируем объект item с обязательными полями
				const item: {
					id?: number;
					brandId: number;
					discountId: number;
					active: boolean;
					discountNewId?: number | null;
				} = {
					brandId: Number(brandId),
					discountId: Number(discountType),
					active: true,
				};

				// Добавляем id только если он существует
				if (id !== null && id !== undefined) {
					item.id = Number(id);
				}

				// Добавляем discountNewId только если он задан
				if (discountNewId !== null && discountNewId !== undefined) {
					item.discountNewId = Number(discountNewId);
				}

				items.push(item);
			}
		});

		if (items.length === 0) {
			this.logger.warn('Нет данных для сохранения');
			this.isSaving = false;
			return;
		}

		// Создаем объект переменных для GraphQL
		const variables = {
			input: {
				accountId: Number(accountId),
				items: items,
			},
		};

		// Сохраняем общую наценку в account.discountId, если она выбрана
		const discountMain = this.form.get('discountMain')?.value;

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
						if (this.discountBrandsFormArray.length > 0) {
							this.updateRowsFromDiscountBrands(result.data.updateDiscountBrands);
						}
					}

					// Показываем уведомление об успешном сохранении
					this.notificationToastService.addToast('Наценка на бренд обновлена', 'ok');

					// Обновляем account.discountId, если выбрана общая наценка
					if (discountMain !== null && accountId) {
						this.apollo
							.mutate<PatchAccountResponse, PatchAccountVariables>({
								mutation: PATCH_ACCOUNT,
								variables: {
									input: {
										id: accountId,
										discountId: discountMain,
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

									// Убеждаемся, что discountMain установлен на сохраненное значение
									// Это важно, чтобы значение не пропало после перезагрузки
									if (
										savedDiscountMain !== null &&
										savedDiscountMain !== undefined &&
										this.form
									) {
										this.form.get('discountMain')?.setValue(savedDiscountMain);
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
													// Устанавливаем discountMain на актуальное значение с сервера
													if (this.form) {
														this.form
															.get('discountMain')
															?.setValue(account.discountId);
													}
												} else if (
													savedDiscountMain !== null &&
													savedDiscountMain !== undefined &&
													this.form
												) {
													// Если account.discountId null, но мы сохранили значение, используем его
													this.form
														.get('discountMain')
														?.setValue(savedDiscountMain);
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
													savedDiscountMain !== null &&
													savedDiscountMain !== undefined &&
													this.form
												) {
													this.form
														.get('discountMain')
														?.setValue(savedDiscountMain);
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
										savedDiscountMain !== null &&
										savedDiscountMain !== undefined &&
										this.form
									) {
										this.form.get('discountMain')?.setValue(savedDiscountMain);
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
											if (this.form) {
												this.form
													.get('discountMain')
													?.setValue(account.discountId);
											}
										} else if (
											savedDiscountMain !== null &&
											savedDiscountMain !== undefined &&
											this.form
										) {
											// Если account.discountId null, но мы сохранили значение, используем его
											this.form
												.get('discountMain')
												?.setValue(savedDiscountMain);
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
											savedDiscountMain !== null &&
											savedDiscountMain !== undefined
										) {
											if (this.form) {
												this.form
													.get('discountMain')
													?.setValue(savedDiscountMain);
											}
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
					if (
						savedDiscountMain !== null &&
						savedDiscountMain !== undefined &&
						this.form
					) {
						this.form.get('discountMain')?.setValue(savedDiscountMain);
					}
					// Снимаем флаг сохранения
					this.isSaving = false;
				},
			});
	}
}
