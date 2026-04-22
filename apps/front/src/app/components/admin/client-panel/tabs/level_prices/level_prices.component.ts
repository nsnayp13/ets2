import {
	AfterViewInit,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	computed,
	DestroyRef,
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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { forkJoin, of } from 'rxjs';
import { catchError, debounceTime, map } from 'rxjs/operators';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import {
	GET_ACCOUNT,
	GET_BRAND,
	GET_DISCOUNT_BRANDS,
	GET_DISCOUNTS,
	CREATE_DISCOUNT_BRAND,
	CreateDiscountBrandResponse,
	GetAccountResponse,
	GetAccountVariables,
	GetBrandResponse,
	GetBrandVariables,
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
import { BrandLookupComponent } from './brand-lookup/brand-lookup.component';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { FormActionsComponent } from '@app/shared/components/form-actions/form-actions.component';
import { resetInlineEditState } from '../../shared/inline-edit-state.helper';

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
		ControlViewComponent,
		ControlComponent,
		BrandLookupComponent,
		ButtonComponent,
		FormActionsComponent,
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
	private readonly destroyRef = inject(DestroyRef);
	private readonly cdr = inject(ChangeDetectorRef);

	/** Подписи брендов для режима просмотра (code / name), подгружаются по id как в ets-brand-lookup */
	private readonly brandLabelById = signal<Record<number, string>>({});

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

	/** Форма готова к отображению (загружены discounts для селектов). Бренды подгружаются ets-brand-lookup по мере необходимости. */
	formReady = computed(() => this.discounts().length > 0);

	// Флаг для предотвращения перезагрузки данных сразу после сохранения
	private isSaving = false;
	/** После успешного save сбросить dirty после синхронизации формы с loadDiscountBrands */
	private pendingMarkPristineAfterSave = false;
	fieldEditModes: Record<string, boolean> = {};
	private originalValues: Record<string, number | null> = {};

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

	isFieldInEditMode(fieldName: string): boolean {
		return !!this.fieldEditModes[fieldName];
	}

	hasFieldsInEditMode(): boolean {
		return Object.values(this.fieldEditModes).some(isEdit => isEdit === true);
	}

	private normalizedCurrentRows(): Array<{
		id: number | null;
		brandId: number | null;
		discountType: number | null;
		discountNewId: number | null;
	}> {
		if (!this.form) return [];
		return this.discountBrandsFormArray.controls.map(ctrl => {
			const fg = ctrl as FormGroup;
			return {
				id: (fg.get('id')?.value as number | null) ?? null,
				brandId: (fg.get('brandId')?.value as number | null) ?? null,
				discountType: (fg.get('discountType')?.value as number | null) ?? null,
				discountNewId: (fg.get('discountNewId')?.value as number | null) ?? null,
			};
		});
	}

	private normalizedLoadedRows(): Array<{
		id: number | null;
		brandId: number | null;
		discountType: number | null;
		discountNewId: number | null;
	}> {
		return this.discountBrands().map(db => ({
			id: db.id ?? null,
			brandId: db.brandId ?? null,
			discountType: db.discountId ?? null,
			discountNewId: db.discountNewId ?? null,
		}));
	}

	hasUnsavedChanges(): boolean {
		if (!this.form) return false;
		if (this.form.dirty || this.hasFieldsInEditMode()) return true;

		const current = this.normalizedCurrentRows();
		const loaded = this.normalizedLoadedRows();
		if (current.length !== loaded.length) return true;

		const byKey = (row: { id: number | null; brandId: number | null }): string =>
			`${row.id ?? 'new'}:${row.brandId ?? 'no-brand'}`;
		const sortFn = (a: { id: number | null; brandId: number | null }, b: { id: number | null; brandId: number | null }) =>
			byKey(a).localeCompare(byKey(b));

		const currentSorted = [...current].sort(sortFn);
		const loadedSorted = [...loaded].sort(sortFn);
		for (let i = 0; i < currentSorted.length; i++) {
			const c = currentSorted[i];
			const l = loadedSorted[i];
			if (
				c.id !== l.id ||
				c.brandId !== l.brandId ||
				c.discountType !== l.discountType ||
				c.discountNewId !== l.discountNewId
			) {
				return true;
			}
		}
		return false;
	}

	onFieldEditModeChange(fieldName: string, isEdit: boolean, controlPath: string): void {
		if (isEdit) {
			const control = this.form?.get(controlPath);
			this.originalValues[fieldName] = (control?.value as number | null) ?? null;
		}
		this.fieldEditModes[fieldName] = isEdit;
	}

	onFieldCancel(fieldName: string, controlPath: string): void {
		const control = this.form?.get(controlPath);
		if (!control) {
			return;
		}

		control.setValue(this.originalValues[fieldName] ?? null, { emitEvent: true });
		control.markAsPristine();
		control.markAsUntouched();
		this.fieldEditModes[fieldName] = false;
	}

	getDiscountDisplayValue(discountId: number | null | undefined): string {
		if (!discountId) {
			return '';
		}
		return (
			this.discountOptions().find(option => option.value === discountId)?.label ??
			`Наценка #${discountId}`
		);
	}

	getMainDiscountDisplayValue(): string {
		return this.getDiscountDisplayValue(this.form?.get('discountMain')?.value as number | null);
	}

	getRowBrandDisplayValue(rowIndex: number): string {
		const labels = this.brandLabelById();
		const rowGroup = this.discountBrandsFormArray?.at(rowIndex) as FormGroup | null;
		const brandId = rowGroup?.get('brandId')?.value as number | null;
		if (!brandId) {
			return '';
		}
		const label = labels[brandId];
		return label ?? `Бренд #${brandId}`;
	}

	/** Собирает brandId из строк FormArray */
	private collectBrandIdsFromForm(): number[] {
		if (!this.discountBrandsFormArray) {
			return [];
		}
		return this.discountBrandsFormArray.controls
			.map(c => (c as FormGroup).get('brandId')?.value as number | null | undefined)
			.filter((id): id is number => id != null && id > 0);
	}

	/** Догружает названия брендов по id (кэш, без лишних повторных запросов) */
	private loadBrandLabelsForIds(ids: (number | null | undefined)[]): void {
		const unique = [...new Set(ids.filter((id): id is number => id != null && id > 0))];
		const cache = this.brandLabelById();
		const missing = unique.filter(id => cache[id] == null || cache[id] === '');
		if (missing.length === 0) {
			return;
		}

		const queries = missing.map(id =>
			this.apollo
				.query<GetBrandResponse, GetBrandVariables>({
					query: GET_BRAND,
					variables: { id },
					fetchPolicy: 'cache-first',
				})
				.pipe(
					map(res => {
						const b = res.data?.brand;
						const label = b ? (b.code ?? b.name ?? String(b.id)) : `Бренд #${id}`;
						return { id, label };
					}),
					catchError(() => of({ id, label: `Бренд #${id}` })),
				),
		);

		forkJoin(queries).subscribe({
			next: results => {
				const next = { ...this.brandLabelById() };
				for (const { id, label } of results) {
					next[id] = label;
				}
				this.brandLabelById.set(next);
				this.cdr.markForCheck();
			},
		});
	}

	getRowDiscountDisplayValue(
		rowIndex: number,
		fieldName: 'discountType' | 'discountNewId',
	): string {
		const rowGroup = this.discountBrandsFormArray?.at(rowIndex) as FormGroup | null;
		const discountId = rowGroup?.get(fieldName)?.value as number | null;
		return this.getDiscountDisplayValue(discountId);
	}

	constructor() {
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
			discountMain: [null],
			discountBrands: this.fb.array<FormGroup>([]),
		});

		// Очищаем предыдущие данные при инициализации
		this.clearData();

		// Загружаем все discounts
		this.loadDiscounts();

		this.discountBrandsFormArray.valueChanges
			.pipe(debounceTime(200), takeUntilDestroyed(this.destroyRef))
			.subscribe(() => this.loadBrandLabelsForIds(this.collectBrandIdsFromForm()));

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

		// Если discountBrands уже загружены, заполняем форму (бренды подгружает ets-brand-lookup по id)
		const discountBrands = this.discountBrands();
		if (discountBrands.length > 0) {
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
		resetInlineEditState<number | null>(
			value => (this.fieldEditModes = value),
			value => (this.originalValues = value),
		);
		this.brandLabelById.set({});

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
	 * Получение ошибок для поля формы
	 */
	private getFieldErrors(fieldName: string): { message: string } | null {
		const control = this.form?.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) {
			return null;
		}
		if (control.hasError('required')) {
			return { message: 'Обязательное поле' };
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
			return { message: 'Обязательное поле' };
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
						if (this.discountBrandsFormArray.length === 0) {
							this.populateFormFromDiscountBrands(discountBrands);
						} else {
							this.updateRowsFromDiscountBrands(discountBrands);
						}
					}

					// После успешного сохранения: обнулить dirty и вернуть поля в режим просмотра (как client-form / account-form)
					if (this.pendingMarkPristineAfterSave && this.form) {
						this.pendingMarkPristineAfterSave = false;
						this.form.markAsPristine();
						resetInlineEditState<number | null>(
							value => (this.fieldEditModes = value),
							value => (this.originalValues = value),
						);
					}

					this.loadBrandLabelsForIds(discountBrands.map(db => db.brandId));
				},
				error: error => {
					this.pendingMarkPristineAfterSave = false;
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
		this.logger.info('[LevelPrices] addBrandRow click', {
			mode: dataRow ? 'prefill' : 'manual',
			beforeRows: this.discountBrandsFormArray.length,
		});
		console.debug('[LevelPrices] addBrandRow click', {
			mode: dataRow ? 'prefill' : 'manual',
			beforeRows: this.discountBrandsFormArray.length,
		});

		const control = this.fb.group({
			id: [dataRow?.id ?? null],
			brandId: [dataRow?.brandId ?? null, Validators.required],
			discountType: [dataRow?.discountId ?? null, Validators.required],
			discountNewId: [dataRow?.discountNewId ?? null],
		});

		this.discountBrandsFormArray.push(control);
		this.logger.info('[LevelPrices] addBrandRow done', {
			afterRows: this.discountBrandsFormArray.length,
		});
		console.debug('[LevelPrices] addBrandRow done', {
			afterRows: this.discountBrandsFormArray.length,
		});
	}

	/**
	 * Удаляет из формы контрол (элемент массива)
	 */
	removeBrandRow(index: number): void {
		if (index >= 0 && index < this.discountBrandsFormArray.length) {
			this.discountBrandsFormArray.removeAt(index);
			// После удаления строки индексы и ключи editMode меняются, сбрасываем локальные режимы.
			resetInlineEditState<number | null>(
				value => (this.fieldEditModes = value),
				value => (this.originalValues = value),
			);
		}
	}

	onSave(): void {
		this.logger.info('[LevelPrices] onSave click', {
			accountId: this.accountId(),
			hasRows: this.hasRows(),
			formInvalid: this.form?.invalid,
			hasUnsavedChanges: this.hasUnsavedChanges(),
		});
		console.debug('[LevelPrices] onSave click', {
			accountId: this.accountId(),
			hasRows: this.hasRows(),
			formInvalid: this.form?.invalid,
			hasUnsavedChanges: this.hasUnsavedChanges(),
		});
		const accountId = this.accountId();
		if (!accountId || !this.form) {
			this.logger.error('Account ID не установлен или форма не инициализирована');
			return;
		}

		// Удаляем полностью пустые добавленные строки, чтобы они не блокировали сохранение.
		for (let i = this.discountBrandsFormArray.length - 1; i >= 0; i--) {
			const fg = this.discountBrandsFormArray.at(i) as FormGroup;
			const id = fg.get('id')?.value;
			const brandId = fg.get('brandId')?.value;
			const discountType = fg.get('discountType')?.value;
			const discountNewId = fg.get('discountNewId')?.value;
			const isCompletelyEmptyNewRow =
				(id == null || id === '') &&
				(brandId == null || brandId === '') &&
				(discountType == null || discountType === '') &&
				(discountNewId == null || discountNewId === '');
			if (isCompletelyEmptyNewRow) {
				this.discountBrandsFormArray.removeAt(i);
			}
		}

		// Валидируем только строки скидок, а не весь form-group (discountMain не должен блокировать добавление).
		this.discountBrandsFormArray.controls.forEach(rowGroup => rowGroup.markAllAsTouched());
		const invalidRowsDetails = this.discountBrandsFormArray.controls
			.map((rowGroup, index) => {
				const fg = rowGroup as FormGroup;
				const brandRaw = fg.get('brandId')?.value;
				const discountRaw = fg.get('discountType')?.value;
				const brandNum = Number(brandRaw);
				const discountNum = Number(discountRaw);
				const invalidByForm = fg.invalid;
				const invalidByType =
					brandRaw != null &&
					brandRaw !== '' &&
					(!Number.isFinite(brandNum) || brandNum <= 0 || !Number.isInteger(brandNum));
				const invalidDiscountType =
					discountRaw != null &&
					discountRaw !== '' &&
					(!Number.isFinite(discountNum) ||
						discountNum <= 0 ||
						!Number.isInteger(discountNum));
				return {
					index,
					invalid: invalidByForm || invalidByType || invalidDiscountType,
					brandRaw,
					discountRaw,
				};
			})
			.filter(r => r.invalid);
		const hasInvalidRows = invalidRowsDetails.length > 0;
		if (hasInvalidRows) {
			this.logger.warn('[LevelPrices] onSave blocked: invalid discount rows', invalidRowsDetails);
			console.warn('[LevelPrices] onSave blocked: invalid discount rows', invalidRowsDetails);
			this.notificationToastService.addToast(
				'Заполните обязательные поля в строках: Бренд и Наценка 1.',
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
				const brandIdNum = Number(brandId);
				const discountTypeNum = Number(discountType);
				if (
					!Number.isFinite(brandIdNum) ||
					!Number.isInteger(brandIdNum) ||
					brandIdNum <= 0 ||
					!Number.isFinite(discountTypeNum) ||
					!Number.isInteger(discountTypeNum) ||
					discountTypeNum <= 0
				) {
					this.logger.warn('[LevelPrices] skip row: invalid numeric ids', {
						brandId,
						discountType,
					});
					console.warn('[LevelPrices] skip row: invalid numeric ids', {
						brandId,
						discountType,
					});
					return;
				}
				// Формируем объект item с обязательными полями
				const item: {
					id?: number;
					brandId: number;
					discountId: number;
					active: boolean;
					discountNewId?: number | null;
				} = {
					brandId: brandIdNum,
					discountId: discountTypeNum,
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
			this.pendingMarkPristineAfterSave = false;
			return;
		}

		// Для новых строк сначала явно выполняем create, затем синхронизируем batch update.
		const newItems = items.filter(item => item.id == null);
		const existingItems = items.filter(item => item.id != null);

		// Сохраняем общую наценку в account.discountId, если она выбрана
		const discountMain = this.form.get('discountMain')?.value;

		const runBatchUpdate = (rowsToUpdate: typeof items): void => {
			const variables = {
				input: {
					accountId: Number(accountId),
					items: rowsToUpdate,
				},
			};
			this.apollo
				.mutate<UpdateDiscountBrandsResponse, UpdateDiscountBrandsVariables>({
					mutation: UPDATE_DISCOUNT_BRANDS,
					variables,
				})
				.subscribe({
				next: result => {
					this.pendingMarkPristineAfterSave = true;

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
					// Сразу возвращаем UI в "чтение"; после server-sync loadDiscountBrands
					// состояние будет подтверждено повторно.
					this.form.markAsPristine();
					resetInlineEditState<number | null>(
						value => (this.fieldEditModes = value),
						value => (this.originalValues = value),
					);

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
												this.pendingMarkPristineAfterSave = false;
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
									this.pendingMarkPristineAfterSave = false;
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
										this.pendingMarkPristineAfterSave = false;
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
					this.notificationToastService.addToast(
						'Не удалось сохранить наценки. Проверьте заполнение полей и попробуйте снова.',
						'error',
					);
					this.pendingMarkPristineAfterSave = false;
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
		};

		if (newItems.length > 0) {
			const createRequests = newItems.map(item =>
				this.apollo.mutate<
					CreateDiscountBrandResponse,
					{
						input: {
							accountId: number;
							brandId: number;
							discountId: number;
							active: boolean;
							discountNewId?: number | null;
						};
					}
				>({
					mutation: CREATE_DISCOUNT_BRAND,
					variables: {
						input: {
							accountId: Number(accountId),
							brandId: item.brandId,
							discountId: item.discountId,
							active: item.active,
							discountNewId: item.discountNewId ?? null,
						},
					},
				}),
			);

			forkJoin(createRequests).subscribe({
				next: createResults => {
					const createdItems = createResults
						.map(r => r.data?.createDiscountBrand)
						.filter((row): row is DiscountBrandOutput => !!row)
						.map(row => ({
							id: row.id,
							brandId: row.brandId,
							discountId: row.discountId,
							active: row.active,
							discountNewId: row.discountNewId ?? null,
						}));

					runBatchUpdate([...existingItems, ...createdItems]);
				},
				error: error => {
					this.logger.error('Ошибка создания новой наценки:', error);
					this.notificationToastService.addToast(
						'Не удалось добавить новую наценку по бренду.',
						'error',
					);
					this.pendingMarkPristineAfterSave = false;
					this.isSaving = false;
				},
			});
			return;
		}

		runBatchUpdate(existingItems);
	}
}
