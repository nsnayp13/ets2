import {
	ChangeDetectionStrategy,
	Component,
	inject,
	Input,
	OnInit,
	OnChanges,
	SimpleChanges,
	ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	AbstractControl,
	FormArray,
	FormBuilder,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { BrandRewardsComponent } from '../brand-rewards/brand-rewards.component';
import { Apollo } from 'apollo-angular';
import { map, catchError, of, Observable, forkJoin } from 'rxjs';
import {
	GetLoyaltiesResponse,
	GetLoyaltiesVariables,
	GET_LOYALTIES,
	CreateLoyaltyResponse,
	CreateLoyaltyVariables,
	CREATE_LOYALTY,
	DeleteLoyaltyResponse,
	DeleteLoyaltyVariables,
	DELETE_LOYALTY,
} from './bonus-program-company.graphql';
import {
	LoyaltyOutput,
	LoyaltyCreateInput,
	LoyaltyBrandRateCreateNestedInput,
} from '@common/back-gql/graphql';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../../../../core/services/logger.service';
import {
	DEFAULT_BRAND_RATES,
	DEFAULT_RATE,
} from '../bonus-program-defaults';

interface GeneralRewardFormValue {
	id: number | null;
	brandId: number | null;
	percent: number | null;
}

interface CompanyFormValue {
	programEnabled: boolean;
	generalRewards: GeneralRewardFormValue[];
}

interface NormalizedReward {
	brandId: number;
	percent: number;
}

@Component({
	selector: 'ets-bonus-program-company',
	standalone: true,
	imports: [CommonModule, ReactiveFormsModule, ButtonModule, SelectModule, BrandRewardsComponent],
	templateUrl: './bonus-program-company.component.html',
	styleUrls: ['./bonus-program-company.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusProgramCompanyComponent implements OnInit, OnChanges {
	private readonly fb = new FormBuilder();
	private readonly apollo = inject(Apollo);
	private readonly notificationService = inject(NotificationToastService);
	private readonly logger = inject(LoggerService);
	private readonly cdr = inject(ChangeDetectorRef);

	@Input() companyId: number | null = null;
	@Input() canEdit = true;

	private previousCompanyId: number | null = null;
	private loyaltyId: number | null = null;
	private initialFormValue: CompanyFormValue | undefined;

	form: FormGroup = this.fb.group({
		programEnabled: [false],
		generalRewards: this.fb.array<FormGroup>([]),
	});

	// value = rate для API (в БД rate 10 = 1%)
	percentOptions = [
		{ label: '0.5%', value: 5 },
		{ label: '1%', value: 10 },
		{ label: '1.5%', value: 15 },
		{ label: '2%', value: 20 },
		{ label: '3%', value: 30 },
	];

	get generalRewardsArray(): FormArray {
		return this.form.get('generalRewards') as FormArray;
	}

	isProgramEnabled(): boolean {
		return !!this.form.get('programEnabled')?.value;
	}

	// Текст на кнопке внизу формы
	get saveButtonLabel(): string {
		return 'Сохранить';
	}

	constructor() {}

	ngOnInit(): void {
		this.logger.info('BonusProgramCompanyComponent: ngOnInit вызван', {
			companyId: this.companyId,
		});
		this.loadData();
		this.applyCanEditState();
		// Подписываемся на изменения формы для отслеживания dirty state
		this.form.valueChanges.subscribe(() => {
			this.cdr.markForCheck();
		});
		// Отслеживаем изменения каждого контрола в FormArray
		this.setupFormArrayChangeTracking();
	}

	/**
	 * Настраивает отслеживание изменений для каждого контрола в FormArray
	 */
	private setupFormArrayChangeTracking(): void {
		// Отслеживаем изменения programEnabled
		this.form.get('programEnabled')?.valueChanges.subscribe(() => {
			this.form.get('programEnabled')?.markAsDirty();
			this.cdr.markForCheck();
		});
	}

	/**
	 * Настраивает отслеживание изменений для конкретного элемента FormArray
	 */
	private setupRewardGroupTracking(rewardGroup: FormGroup): void {
		// Отслеживаем изменения каждого поля в группе
		rewardGroup.get('brandId')?.valueChanges.subscribe(newValue => {
			this.logger.info('BonusProgramCompanyComponent: Изменение brandId', {
				newValue,
				formGroupValue: rewardGroup.getRawValue(),
			});
			rewardGroup.markAsDirty();
			this.cdr.markForCheck();
		});
		rewardGroup.get('percent')?.valueChanges.subscribe(newValue => {
			this.logger.info('BonusProgramCompanyComponent: Изменение percent', {
				newValue,
				formGroupValue: rewardGroup.getRawValue(),
			});
			rewardGroup.markAsDirty();
			this.cdr.markForCheck();
		});
	}

	ngOnChanges(changes: SimpleChanges): void {
		this.logger.info('BonusProgramCompanyComponent: ngOnChanges вызван', {
			changes: Object.keys(changes),
			companyId: this.companyId,
			previousCompanyId: this.previousCompanyId,
		});

		const companyIdChanged = changes['companyId'] && this.companyId !== this.previousCompanyId;

		if (companyIdChanged) {
			this.logger.info(
				'BonusProgramCompanyComponent: Изменения обнаружены, перезагружаем данные',
				{
					companyIdChanged,
				},
			);

			this.previousCompanyId = this.companyId;
			this.clearData();
			this.loadData();
		}

		if (changes['canEdit']) {
			this.applyCanEditState();
		}
	}

	/** Без прав — только просмотр: форма отключена. С правами — редактирование. */
	private applyCanEditState(): void {
		if (this.canEdit) {
			this.form.enable({ emitEvent: false });
		} else {
			this.form.disable({ emitEvent: false });
		}
		this.cdr.markForCheck();
	}

	private clearData(): void {
		while (this.generalRewardsArray.length > 0) {
			this.generalRewardsArray.removeAt(0);
		}
		this.loyaltyId = null;
		this.form.patchValue({ programEnabled: false });
		this.form.markAsPristine();
		this.initialFormValue = undefined;
	}

	private loadData(): void {
		if (!this.companyId) {
			// Если нет companyId, создаем дефолтные строки по образцу etsgroup9
			if (this.generalRewardsArray.length === 0) {
				this.addDefaultBrandRatesRows();
			}
			this.saveInitialFormValue();
			this.applyCanEditState();
			return;
		}

		// Загружаем данные Loyalty для компании
		this.apollo
			.query<GetLoyaltiesResponse, GetLoyaltiesVariables>({
				query: GET_LOYALTIES,
				variables: {
					filter: {
						companyIds: [this.companyId],
					},
				},
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.loyalties ?? []))
			.subscribe({
				next: loyalties => {
					this.logger.info('BonusProgramCompanyComponent: GET_LOYALTIES result', {
						companyId: this.companyId,
						count: loyalties.length,
						ids: loyalties.map(l => l.id),
					});

					if (loyalties.length === 0) {
						// Если нет данных, создаем дефолтные строки по образцу etsgroup9
						if (this.generalRewardsArray.length === 0) {
							this.addDefaultBrandRatesRows();
						}
						this.saveInitialFormValue();
						this.applyCanEditState();
						this.cdr.markForCheck();
						return;
					}

					// Берем самую последнюю loyalty по id (на случай, если в БД несколько записей для компании)
					const loyalty = loyalties.reduce((max, current) =>
						current.id > max.id ? current : max,
					);
					this.loyaltyId = loyalty.id;

					// Обновляем форму
					this.form.patchValue(
						{
							programEnabled: loyalty.enabled ?? false,
						},
						{ emitEvent: false },
					);

					// Очищаем существующие rewards
					while (this.generalRewardsArray.length > 0) {
						this.generalRewardsArray.removeAt(0);
					}

					// Добавляем rewards из brandRates
					if (loyalty.brandRates && loyalty.brandRates.length > 0) {
						for (const brandRate of loyalty.brandRates) {
							const rewardGroup = this.fb.group({
								id: [brandRate.id ?? null],
								brandId: [brandRate.brandId ?? null, Validators.required],
								percent: [brandRate.rate ?? DEFAULT_RATE, Validators.required],
							});
							rewardGroup.markAsPristine();

							// Отслеживаем изменения этого элемента
							this.setupRewardGroupTracking(rewardGroup);

							this.generalRewardsArray.push(rewardGroup);
						}
					} else {
						// Если нет brandRates, создаем дефолтные строки по образцу etsgroup9
						this.addDefaultBrandRatesRows();
					}

					this.saveInitialFormValue();
					this.applyCanEditState();
					this.cdr.markForCheck();
				},
				error: error => {
					this.logger.error('Ошибка загрузки данных Loyalty:', error);
					// При ошибке создаем дефолтные строки по образцу etsgroup9
					if (this.generalRewardsArray.length === 0) {
						this.addDefaultBrandRatesRows();
					}
					this.saveInitialFormValue();
					this.applyCanEditState();
					this.cdr.markForCheck();
				},
			});
	}

	private saveInitialFormValue(): void {
		this.initialFormValue = JSON.parse(JSON.stringify(this.form.getRawValue()));
		this.logger.info('BonusProgramCompanyComponent: Сохранено initialFormValue', {
			initialFormValue: JSON.parse(JSON.stringify(this.initialFormValue)),
		});
		this.form.markAsPristine();
		this.generalRewardsArray.controls.forEach(group => {
			(group as FormGroup).markAsPristine();
		});
	}

	isFormDirty(): boolean {
		if (!this.initialFormValue) {
			return false;
		}
		return JSON.stringify(this.form.getRawValue()) !== JSON.stringify(this.initialFormValue);
	}

	/**
	 * Отменяет изменения и восстанавливает форму к начальному состоянию
	 */
	onCancel(): void {
		if (!this.initialFormValue) {
			this.logger.warn('BonusProgramCompanyComponent: Нет initialFormValue для отмены');
			return;
		}

		this.logger.info('BonusProgramCompanyComponent: Отмена изменений', {
			initialFormValue: this.initialFormValue,
		});

		// Восстанавливаем programEnabled
		this.form.patchValue(
			{
				programEnabled: this.initialFormValue.programEnabled ?? false,
			},
			{ emitEvent: false },
		);

		// Очищаем существующие rewards
		while (this.generalRewardsArray.length > 0) {
			this.generalRewardsArray.removeAt(0);
		}

		// Восстанавливаем rewards из initialFormValue
		const initialRewards = this.initialFormValue.generalRewards || [];
		if (initialRewards.length > 0) {
			for (const reward of initialRewards) {
				const rewardGroup = this.fb.group({
					id: [reward.id ?? null],
					brandId: [reward.brandId ?? null, Validators.required],
					percent: [reward.percent ?? DEFAULT_RATE, Validators.required],
				});
				rewardGroup.markAsPristine();
				this.setupRewardGroupTracking(rewardGroup);
				this.generalRewardsArray.push(rewardGroup);
			}
		} else {
			// Если нет rewards, создаем пустую строку
			this.addGeneralRewardRow();
		}

		// Помечаем все как pristine
		this.form.markAsPristine();
		this.generalRewardsArray.controls.forEach(group => {
			(group as FormGroup).markAsPristine();
		});

		this.cdr.markForCheck();
	}

	/** Добавляет строки вознаграждений по дефолтным брендам (как в etsgroup9). */
	private addDefaultBrandRatesRows(): void {
		for (const item of DEFAULT_BRAND_RATES) {
			const group = this.fb.group({
				id: [null],
				brandId: [item.brandId, Validators.required],
				percent: [item.rate, Validators.required],
			});
			this.generalRewardsArray.push(group);
			this.setupRewardGroupTracking(group);
		}
		this.form.markAsDirty();
		this.cdr.detectChanges();
	}

	addGeneralRewardRow(): void {
		const group = this.fb.group({
			id: [null],
			brandId: [null, Validators.required],
			percent: [DEFAULT_RATE, Validators.required],
		});
		this.generalRewardsArray.push(group);

		// Отслеживаем изменения нового элемента
		this.setupRewardGroupTracking(group);

		this.form.markAsDirty();
		// Используем detectChanges для немедленного обновления UI
		this.cdr.detectChanges();
	}

	removeGeneralRewardRow(index: number): void {
		if (index >= 0 && index < this.generalRewardsArray.length) {
			this.generalRewardsArray.removeAt(index);
			this.form.markAsDirty();
			this.cdr.markForCheck();
		}
	}

	hasGeneralRows(): boolean {
		return this.generalRewardsArray.length > 0;
	}

	/**
	 * Сравнивает два значения на равенство (глубокое сравнение)
	 */
	private deepEqual(a: unknown, b: unknown): boolean {
		return JSON.stringify(a) === JSON.stringify(b);
	}

	/**
	 * Собирает только измененные поля формы
	 */
	private getChangedFields(): Partial<{
		enabled: boolean;
		brandRates: LoyaltyBrandRateCreateNestedInput[];
	}> {
		const currentValue = this.form.getRawValue();
		const initialValue: CompanyFormValue = this.initialFormValue || {
			programEnabled: false,
			generalRewards: [],
		};

		const changedFields: Partial<{
			enabled: boolean;
			brandRates: LoyaltyBrandRateCreateNestedInput[];
		}> = {};

		// Проверяем изменение programEnabled
		const currentEnabled = currentValue.programEnabled ?? false;
		const initialEnabled = initialValue.programEnabled ?? false;
		if (currentEnabled !== initialEnabled) {
			changedFields.enabled = currentEnabled;
			this.logger.info('BonusProgramCompanyComponent: Обнаружено изменение enabled', {
				from: initialEnabled,
				to: currentEnabled,
			});
		}

		// Проверяем изменения в brandRates
		const currentRewards = currentValue.generalRewards || [];
		const initialRewards = initialValue.generalRewards || [];

		// Нормализуем массивы для сравнения (убираем id, сортируем по brandId)
		const normalizeRewards = (rewards: GeneralRewardFormValue[]): NormalizedReward[] => {
			return rewards
				.filter(
					(
						r: GeneralRewardFormValue,
					): r is GeneralRewardFormValue & { brandId: number; percent: number } =>
						r.brandId !== null &&
						r.brandId !== undefined &&
						r.percent !== null &&
						r.percent !== undefined,
				)
				.map((r: GeneralRewardFormValue & { brandId: number; percent: number }) => ({
					brandId: r.brandId,
					percent: r.percent,
				}))
				.sort((a: NormalizedReward, b: NormalizedReward) => a.brandId - b.brandId);
		};

		const normalizedCurrent = normalizeRewards(currentRewards);
		const normalizedInitial = normalizeRewards(initialRewards);

		// Сравниваем нормализованные массивы
		const rewardsChanged = !this.deepEqual(normalizedCurrent, normalizedInitial);

		if (rewardsChanged) {
			// Детальное логирование для отладки
			this.logger.info('BonusProgramCompanyComponent: Сравнение rewards', {
				initialRewards: JSON.parse(JSON.stringify(initialRewards)),
				currentRewards: JSON.parse(JSON.stringify(currentRewards)),
				normalizedInitial: JSON.parse(JSON.stringify(normalizedInitial)),
				normalizedCurrent: JSON.parse(JSON.stringify(normalizedCurrent)),
			});

			// Формируем brandRates из текущих rewards
			const brandRates: LoyaltyBrandRateCreateNestedInput[] = currentRewards
				.filter(
					(reward: { brandId: number | null; percent: number | null }) =>
						reward.brandId && reward.percent,
				)
				.map((reward: { id: string | null; brandId: number; percent: number }) => ({
					id: undefined, // Всегда отправляем undefined для полной пересборки
					brandId: reward.brandId,
					rate: reward.percent,
				}));

			changedFields.brandRates = brandRates;
			this.logger.info('BonusProgramCompanyComponent: Обнаружено изменение brandRates', {
				initialCount: initialRewards.length,
				currentCount: currentRewards.length,
				brandRatesCount: brandRates.length,
				brandRates: JSON.parse(JSON.stringify(brandRates)),
			});
		}

		return changedFields;
	}

	/**
	 * Основной метод сохранения - всегда использует CREATE.
	 * Перед созданием удаляет все существующие loyalty для компании.
	 */
	onSave(): void {
		this.logger.info('BonusProgramCompanyComponent: onSave вызван', {
			formValid: this.form.valid,
			companyId: this.companyId,
			loyaltyId: this.loyaltyId,
		});

		if (this.form.invalid) {
			this.logger.warn('BonusProgramCompanyComponent: Форма невалидна');
			this.form.markAllAsTouched();
			this.notificationService.addToast(
				'Пожалуйста, заполните все обязательные поля',
				'error',
			);
			return;
		}

		if (!this.companyId) {
			this.notificationService.addToast('Не выбран companyId', 'error');
			return;
		}

		const formValue = this.form.getRawValue();
		const enabled = formValue.programEnabled ?? false;
		const rewards = formValue.generalRewards || [];

		this.logger.info('BonusProgramCompanyComponent: Текущее значение формы перед сохранением', {
			formValue,
		});

		// Формируем brandRates из rewards
		const createBrandRates: LoyaltyBrandRateCreateNestedInput[] = rewards
			.filter(
				(reward: { brandId: number | null; percent: number | null }) =>
					reward.brandId && reward.percent,
			)
			.map((reward: { id: string | null; brandId: number; percent: number }) => ({
				id: undefined,
				brandId: reward.brandId,
				rate: reward.percent,
			}));

		const createInput: LoyaltyCreateInput = {
			companyId: this.companyId,
			enabled: enabled as boolean,
			brandRates: createBrandRates.length > 0 ? createBrandRates : undefined,
		};

		// Сначала удаляем все существующие loyalty для компании (если есть)
		const deleteOperations: Observable<boolean>[] = [];
		if (this.loyaltyId) {
			this.logger.info('BonusProgramCompanyComponent: Удаление существующей loyalty', {
				loyaltyId: this.loyaltyId,
			});
			deleteOperations.push(
				this.apollo
					.mutate<DeleteLoyaltyResponse, DeleteLoyaltyVariables>({
						mutation: DELETE_LOYALTY,
						variables: {
							id: this.loyaltyId,
						},
					})
					.pipe(
						map(result => {
							this.logger.info('BonusProgramCompanyComponent: DELETE успешен', {
								result: result.data?.deleteLoyalty,
							});
							return result.data?.deleteLoyalty ?? false;
						}),
						catchError(error => {
							this.logger.error('Ошибка удаления Loyalty:', error);
							return of(false);
						}),
					),
			);
		}

		// Выполняем удаление (если нужно) и затем создание
		const companyIdForRefetch = this.companyId; // Сохраняем для использования в refetchQueries
		if (deleteOperations.length > 0) {
			forkJoin(deleteOperations).subscribe({
				next: () => {
					this.loyaltyId = null; // Сбрасываем loyaltyId после удаления
					this.createLoyalty(createInput, companyIdForRefetch);
				},
				error: error => {
					this.logger.error('Ошибка при удалении Loyalty:', error);
					this.notificationService.addToast('Ошибка при сохранении', 'error');
				},
			});
		} else {
			// Если нет существующих loyalty, сразу создаем новую
			this.createLoyalty(createInput, companyIdForRefetch);
		}
	}

	/**
	 * Создает новую loyalty
	 */
	private createLoyalty(createInput: LoyaltyCreateInput, companyId: number): void {
		this.logger.info('BonusProgramCompanyComponent: Отправка CREATE', {
			createInput,
			mode: 'create',
			brandRatesCount: createInput.brandRates?.length ?? 0,
		});

		this.apollo
			.mutate<CreateLoyaltyResponse, CreateLoyaltyVariables>({
				mutation: CREATE_LOYALTY,
				variables: {
					input: createInput as CreateLoyaltyVariables['input'],
				},
				refetchQueries: [
					{
						query: GET_LOYALTIES,
						variables: {
							filter: {
								companyIds: [companyId],
							},
						},
					},
				],
			})
			.pipe(
				map(result => {
					this.logger.info('BonusProgramCompanyComponent: Получен ответ CREATE', {
						result: result.data,
						hasCreateLoyalty: !!result.data?.createLoyalty,
					});

					const loyalty = result.data?.createLoyalty;
					if (loyalty) {
						this.logger.info('BonusProgramCompanyComponent: CREATE успешен', {
							loyalty,
							loyaltyId: loyalty.id,
							brandRatesCount: loyalty.brandRates?.length ?? 0,
						});
						this.loyaltyId = loyalty.id; // Сохраняем loyaltyId из ответа
						// Перезагружаем данные с сервера для получения актуальных значений
						this.loadData();
						this.notificationService.addToast('Данные сохранены', 'ok');
					} else {
						this.logger.warn('BonusProgramCompanyComponent: CREATE не вернул данные');
					}
					return loyalty;
				}),
				catchError(error => {
					this.logger.error('Ошибка создания Loyalty:', error);
					this.notificationService.addToast('Ошибка при сохранении', 'error');
					return of(null);
				}),
			)
			.subscribe({
				next: () => {
					this.cdr.markForCheck();
				},
			});
	}

	private updateFormFromLoyalty(loyalty: LoyaltyOutput): void {
		this.logger.info('BonusProgramCompanyComponent: Обновление формы из LoyaltyOutput', {
			loyaltyId: loyalty.id,
			enabled: loyalty.enabled,
			brandRatesCount: loyalty.brandRates?.length ?? 0,
			brandRates: JSON.parse(JSON.stringify(loyalty.brandRates || [])),
		});

		// Обновляем enabled
		this.form.patchValue(
			{
				programEnabled: loyalty.enabled ?? false,
			},
			{ emitEvent: false },
		);

		// Очищаем существующие rewards
		while (this.generalRewardsArray.length > 0) {
			this.generalRewardsArray.removeAt(0);
		}

		// Добавляем rewards из brandRates
		if (loyalty.brandRates && loyalty.brandRates.length > 0) {
			for (const brandRate of loyalty.brandRates) {
				this.logger.info('BonusProgramCompanyComponent: Добавление reward в форму', {
					id: brandRate.id,
					brandId: brandRate.brandId,
					rate: brandRate.rate,
				});
				// brandRate.id может быть string (ID), сохраняем как есть
				const rewardGroup = this.fb.group({
					id: [brandRate.id ?? null],
					brandId: [brandRate.brandId ?? null, Validators.required],
					percent: [brandRate.rate ?? DEFAULT_RATE, Validators.required],
				});
				rewardGroup.markAsPristine();

				// Отслеживаем изменения этого элемента
				this.setupRewardGroupTracking(rewardGroup);

				this.generalRewardsArray.push(rewardGroup);
			}
			this.logger.info('BonusProgramCompanyComponent: Добавлено rewards в форму', {
				count: loyalty.brandRates.length,
				formValue: JSON.parse(JSON.stringify(this.form.getRawValue())),
			});
		} else {
			// Если нет brandRates, создаем пустую строку
			this.addGeneralRewardRow();
			this.logger.info('BonusProgramCompanyComponent: Нет brandRates, создана пустая строка');
		}

		// Помечаем все как pristine
		this.generalRewardsArray.controls.forEach(group => {
			(group as FormGroup).markAsPristine();
		});

		this.saveInitialFormValue();
		this.cdr.markForCheck();
	}

	getFieldErrors(
		formGroup: AbstractControl | null,
		fieldName: string,
	): { message: string } | null {
		if (!formGroup || !(formGroup instanceof FormGroup)) {
			return null;
		}
		const control = formGroup.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) {
			return null;
		}
		if (control.hasError('required')) {
			return { message: 'Обязательное поле' };
		}
		return { message: 'Неверное значение' };
	}

	isControlInvalid(formGroup: AbstractControl | null, fieldName: string): boolean {
		if (!formGroup || !(formGroup instanceof FormGroup)) {
			return false;
		}
		const control = formGroup.get(fieldName);
		return !!(control && control.invalid && (control.touched || control.dirty));
	}
}
