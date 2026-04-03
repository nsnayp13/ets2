import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	effect,
	EventEmitter,
	inject,
	Input,
	input,
	OnDestroy,
	OnInit,
	Output,
	signal,
	untracked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { gql } from 'apollo-angular';
import { Subject, takeUntil, finalize } from 'rxjs';
import { map } from 'rxjs';

import {
	AutoLoadEmailMatchType,
	AutoLoadEmailRule,
	AutoLoadEmailSettings,
	ProductPriceFormData,
} from './product-price-form.interface';
import { PricelistBackendService } from './services/pricelist-backend.service';
import { convertGuidFormat as convertGuidFromShared } from '@ets/shared';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { CustomValidators } from '../form-base/validators/custom-validators';

import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';

import { SplitterModule } from 'primeng/splitter';
import { ScrollPanelModule } from 'primeng/scrollpanel';
import { TabsModule } from 'primeng/tabs';
import { AccordionModule } from 'primeng/accordion';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';

import { PriceListUploadTableComponent } from '../price-list-upload-table/price-list-upload-table.component';
import {
	UniSelectLookupComponent,
	createContractorLookupConfig,
	createGetContractorQuery,
	createGetContractorsQuery,
} from '../uni-select-lookup';

import { PriceListOutput } from '../../../../../../common/back-gql/graphql';
import {
	GET_CURRENCIES_CONSTRAINT_QUERY,
	CurrenciesConstraintResponse,
} from '../../graphql/currencies/currencies-constraint.query';
import {
	GET_PRICE_TYPES_CONSTRAINT_QUERY,
	PriceTypesConstraintResponse,
} from '../../graphql/price-types/price-types-constraint.query';
import {
	GET_DEPARTMENTS_QUERY,
	DepartmentsResponse,
} from '../../graphql/departments/departments.query';

interface SelectOption {
	label: string;
	value: number | string | boolean;
}

type AutoLoadEmailSettingsField = keyof AutoLoadEmailSettings;
type AutoLoadEmailModeOptionValue = AutoLoadEmailMatchType | 'unused';

@Component({
	selector: 'ets-product-price-form',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		FormsModule,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
		SplitterModule,
		ScrollPanelModule,
		TabsModule,
		AccordionModule,
		InputTextModule,
		InputNumberModule,
		SelectModule,
		ButtonModule,
		ToggleSwitchModule,
		UniSelectLookupComponent,
		PriceListUploadTableComponent,
	],
	templateUrl: './product-price-form.component.html',
	styleUrl: './product-price-form.component.css',
	styles: [
		`
			:host ::ng-deep .custom-scrollpanel .p-scrollpanel-content {
				padding-inline: 0 1rem !important;
				padding-block: 0 1rem !important;
				height: 100%;
			}
		`,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPriceFormComponent implements OnInit, OnDestroy {
	readonly isEditMode = input<boolean>(false);
	readonly loading = input<boolean>(false);
	readonly initialData = input<ProductPriceFormData | null>(null);

	/** Поддержка и биндинга [componentProps], и присвоения из popup (instance.componentProps = { id }) */
	private readonly _componentProps = signal<{ id: number } | undefined>(undefined);
	@Input() set componentProps(v: { id: number } | undefined) {
		this._componentProps.set(v ?? undefined);
	}

	@Output() formSubmit = new EventEmitter<{
		values: ProductPriceFormData;
		valuesChanges?: Partial<ProductPriceFormData>;
	}>();
	@Output() formCancel = new EventEmitter<void>();
	@Output() formReset = new EventEmitter<void>();

	pricelistForm!: FormGroup;
	readonly pricelistDetail = signal<PriceListOutput | null>(null);
	readonly formData = signal<ProductPriceFormData | null>(null);
	readonly isSaving = signal(false);
	readonly saveSuccessShown = signal(false);
	private saveSuccessTimeoutId: ReturnType<typeof setTimeout> | null = null;

	readonly showForm = signal(false);
	readonly fieldEditModes = signal<Record<string, boolean>>({});
	readonly originalValues = signal<Record<string, unknown>>({});

	readonly departmentOptions = signal<SelectOption[]>([]);
	readonly priceTypeOptions = signal<SelectOption[]>([]);
	readonly currencyOptions = signal<SelectOption[]>([]);
	readonly formReady = signal(false);
	readonly pendingLoadId = signal<number | null>(null);

	readonly statusOptions: SelectOption[] = [
		{ label: 'Включен', value: 'Wk' },
		{ label: 'Выключен', value: 'CH' },
	];

	readonly coefOptions: SelectOption[] = [
		{ value: 1.0, label: '0%' },
		{ value: 1.01, label: '1%' },
		{ value: 1.05, label: '5%' },
		{ value: 1.1, label: '10%' },
		{ value: 1.15, label: '15%' },
		{ value: 1.2, label: '20%' },
		{ value: 1.25, label: '25%' },
		{ value: 1.3, label: '30%' },
	];

	readonly deliveryProbOptions: SelectOption[] = [
		{ value: 20, label: '20%' },
		{ value: 40, label: '40%' },
		{ value: 60, label: '60%' },
		{ value: 80, label: '80%' },
		{ value: 100, label: '100%' },
	];

	readonly deliveryProbIdOptions: SelectOption[] = [
		{ value: 1, label: 'низкая' },
		{ value: 2, label: 'ниже среднего' },
		{ value: 3, label: 'средняя' },
		{ value: 4, label: 'выше среднего' },
		{ value: 5, label: 'высокая' },
	];

	readonly autoLoadEmailModeOptions: SelectOption[] = [
		{ value: 'unused', label: 'Не используется' },
		{ value: 'contains', label: 'Содержит' },
		{ value: 'startsWith', label: 'Начинается с' },
		{ value: 'endsWith', label: 'Заканчивается на' },
		{ value: 'regex', label: 'Регулярное выражение' },
	];

	readonly contractorLookupConfig = createContractorLookupConfig();
	readonly getContractorQuery = createGetContractorQuery();
	readonly getContractorsQuery = createGetContractorsQuery();

	private readonly fb = inject(FormBuilder);
	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly pricelistBackendService = inject(PricelistBackendService);
	private readonly notificationService = inject(NotificationToastService);
	private readonly destroy$ = new Subject<void>();

	constructor() {
		effect(() => {
			const ready = this.formReady();
			const props = this._componentProps();
			const id = props?.id;
			if (!ready) {
				if (id != null) this.pendingLoadId.set(id);
				return;
			}
			const pending = untracked(() => this.pendingLoadId());
			const toLoad = pending ?? id;
			if (toLoad != null) {
				this.pendingLoadId.set(null);
				this.loadProductPriceDataFromBackend(toLoad);
				return;
			}
			this.showForm.set(true);
			const init = this.initialData();
			if (init) {
				this.formData.set(init);
				this.pricelistForm.patchValue(init);
			}
			this.cdr.detectChanges();
		});
	}

	private readonly GET_OFFERS_BY_PRICELIST = gql`
		query GetOffersByPricelist($filter: OfferFilterInput) {
			offers(filter: $filter) {
				id
				productId
				price
				rest
				product {
					id
					name
					oem
					brand {
						code
					}
				}
			}
		}
	`;

	convertGuidFormat(value: string | null | undefined): string | null {
		return convertGuidFromShared(value);
	}

	ngOnInit(): void {
		this.initForm();
		this.loadReferenceData();
		this.setupValueChanges();
		this.formReady.set(true);
	}

	private initForm(): void {
		this.pricelistForm = this.fb.group({
			id: [null],
			name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(255)]],
			department_id: [null, Validators.required],
			status: ['Wk', Validators.required],
			type_id: [null, Validators.required],
			contractor_id: [null],
			delivery_days: [0, [Validators.required, Validators.min(0), Validators.max(999)]],
			update_days: [0, [Validators.required, Validators.min(0), Validators.max(999)]],
			currency_id: [null, Validators.required],
			currency_value: [null, [Validators.required, Validators.min(0)]],
			coef: [1.0, Validators.required],
			min_sum: [null, [CustomValidators.minSum()]],
			trusted: [false],
			delivery_prob: [null],
			delivery_prob_id: [5],
			auto_loading_enabled: [null],
			auto_loading_email: [
				'',
				Validators.pattern(/^$|^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/),
			],
			auto_loading_formulas: [null as string[] | null],
			auto_load_email_settings: [null as AutoLoadEmailSettings | null],
			upload_mapping_art: [1],
			upload_mapping_brand: [2],
			upload_mapping_name: [3],
			upload_mapping_price: [4],
			upload_mapping_qty: [5],
			price_code1c: [''],
			onecId: [null],
			multiplicity_sale_template_id: [0],
		});
	}

	private loadReferenceData(): void {
		this.apollo
			.query<DepartmentsResponse>({
				query: GET_DEPARTMENTS_QUERY,
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(r => r.data?.departments ?? []),
				takeUntil(this.destroy$),
			)
			.subscribe({
				next: deps => {
					this.departmentOptions.set(
						deps.map(d => ({ label: d.title ?? `ID: ${d.id}`, value: d.id })),
					);
					this.cdr.detectChanges();
				},
				error: () => this.cdr.detectChanges(),
			});

		this.apollo
			.query<PriceTypesConstraintResponse>({
				query: GET_PRICE_TYPES_CONSTRAINT_QUERY,
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(r => r.data?.priceTypes ?? []),
				takeUntil(this.destroy$),
			)
			.subscribe({
				next: types => {
					this.priceTypeOptions.set(
						types.map(t => ({ label: t.name ?? `ID: ${t.id}`, value: t.id })),
					);
					this.cdr.detectChanges();
				},
				error: () => this.cdr.detectChanges(),
			});

		this.apollo
			.query<CurrenciesConstraintResponse>({
				query: GET_CURRENCIES_CONSTRAINT_QUERY,
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(r => r.data?.currencies ?? []),
				takeUntil(this.destroy$),
			)
			.subscribe({
				next: currs => {
					this.currencyOptions.set(
						currs.map(c => ({
							label: c.name || c.code,
							value: c.code,
							rate: c.rate,
						})),
					);
					this.cdr.detectChanges();
				},
				error: () => this.cdr.detectChanges(),
			});
	}

	private setupValueChanges(): void {
		const applyDeptLogic = (value: number | null) => {
			const partnerDeliveryDays: Record<number, number> = {
				100: 5,
				200: 3,
				300: 7,
			};
			const deliveryCtrl = this.pricelistForm.get('delivery_days');
			if (value && partnerDeliveryDays[value]) {
				deliveryCtrl?.disable();
				deliveryCtrl?.setValue(partnerDeliveryDays[value], { emitEvent: false });
			} else {
				deliveryCtrl?.enable();
			}
		};
		const deptCtrl = this.pricelistForm.get('department_id');
		if (deptCtrl) {
			deptCtrl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(applyDeptLogic);
			applyDeptLogic(deptCtrl.value);
		}

		const currencyCtrl = this.pricelistForm.get('currency_id');
		if (currencyCtrl) {
			const applyCurrencyLogic = (value: string | null) => {
				const currencyValueCtrl = this.pricelistForm.get('currency_value');
				if (!value) {
					currencyValueCtrl?.disable();
					return;
				}
				if (value === 'EUC') {
					currencyValueCtrl?.enable();
					return;
				}
				const curr = this.currencyOptions().find(o => o.value === value);
				const rate =
					curr && 'rate' in curr
						? (curr as { value: string; label: string; rate: number }).rate
						: undefined;
				currencyValueCtrl?.disable();
				currencyValueCtrl?.setValue(rate ?? 1, { emitEvent: false });
			};
			currencyCtrl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(applyCurrencyLogic);
			// Применить начальное состояние (valueChanges не срабатывает при инициализации)
			applyCurrencyLogic(currencyCtrl.value);
		}
		this.pricelistForm.updateValueAndValidity();
	}

	/** Применить состояние зависимых полей (currency_value, delivery_days) после patchValue */
	private applyDependentFieldsState(): void {
		const deptCtrl = this.pricelistForm.get('department_id');
		const deliveryCtrl = this.pricelistForm.get('delivery_days');
		if (deptCtrl && deliveryCtrl) {
			const partnerDeliveryDays: Record<number, number> = { 100: 5, 200: 3, 300: 7 };
			const val = deptCtrl.value;
			if (val && partnerDeliveryDays[val]) {
				deliveryCtrl.disable();
				deliveryCtrl.setValue(partnerDeliveryDays[val], { emitEvent: false });
			} else {
				deliveryCtrl.enable();
			}
		}
		const currencyCtrl = this.pricelistForm.get('currency_id');
		const currencyValueCtrl = this.pricelistForm.get('currency_value');
		if (currencyCtrl && currencyValueCtrl) {
			const val = currencyCtrl.value;
			if (!val) currencyValueCtrl.disable();
			else if (val === 'EUC') currencyValueCtrl.enable();
			else {
				const curr = this.currencyOptions().find(o => o.value === val);
				const rate = curr && 'rate' in curr ? (curr as { rate: number }).rate : undefined;
				currencyValueCtrl.disable();
				currencyValueCtrl.setValue(rate ?? 1, { emitEvent: false });
			}
		}
		this.pricelistForm.updateValueAndValidity();
	}

	private loadProductPriceDataFromBackend(id: number): void {
		this.pricelistBackendService.getPricelist(id).subscribe({
			next: ({ formData, raw }) => {
				this.formData.set(formData);
				this.pricelistDetail.set(raw);
				this.pricelistForm.patchValue(formData);
				this.applyDependentFieldsState();
				this.showForm.set(true);
				this.cdr.detectChanges();
			},
			error: () => {
				this.notificationService.addToast(
					'Ошибка при загрузке данных прайс-листа',
					'error',
				);
				this.showForm.set(true);
				this.cdr.detectChanges();
			},
		});
	}

	isFieldInEditMode(fieldName: string): boolean {
		return !!this.fieldEditModes()[fieldName];
	}

	onFieldEditModeChange(fieldName: string, isEdit: boolean): void {
		if (isEdit) {
			const control = this.pricelistForm.get(fieldName);
			if (control) {
				this.originalValues.set({ ...this.originalValues(), [fieldName]: control.value });
				control.enable();
			}
		}
		this.fieldEditModes.set({ ...this.fieldEditModes(), [fieldName]: isEdit });
		this.cdr.detectChanges();
	}

	onFieldCancel(fieldName: string): void {
		const saved = this.originalValues()[fieldName];
		const control = this.pricelistForm.get(fieldName);
		if (control && saved !== undefined) {
			control.setValue(saved, { emitEvent: false });
			control.markAsPristine();
			control.markAsUntouched();
		}
		const modes = { ...this.fieldEditModes(), [fieldName]: false };
		delete modes[fieldName];
		this.fieldEditModes.set(modes);
		const orig = { ...this.originalValues() };
		delete orig[fieldName];
		this.originalValues.set(orig);
		this.cdr.detectChanges();
	}

	// Validation & display helpers
	getFieldErrors(fieldName: string): { message: string } | null {
		const control = this.pricelistForm?.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) return null;
		if (control.hasError('required')) return { message: 'Обязательное поле' };
		if (control.hasError('min')) {
			const min = control.errors['min'].min;
			return { message: `Минимальное значение: ${min}` };
		}
		if (control.hasError('minlength')) {
			const len = control.errors['minlength'].requiredLength;
			return { message: `Минимальная длина: ${len} символов` };
		}
		if (control.hasError('minSum')) {
			return { message: 'Введите корректную сумму (например: 100.50)' };
		}
		if (control.hasError('pattern')) return { message: 'Некорректный формат' };
		return { message: 'Неверное значение' };
	}

	isFieldInvalid(fieldName: string): boolean {
		const c = this.pricelistForm?.get(fieldName);
		return !!(c && c.invalid && (c.touched || c.dirty));
	}

	/** Список невалидных полей (для диагностики) */
	getInvalidControlNames(): string[] {
		if (!this.pricelistForm) return [];
		return Object.keys(this.pricelistForm.controls).filter(
			key => this.pricelistForm.get(key)?.invalid && this.pricelistForm.get(key)?.enabled,
		);
	}

	getDisplayValue(fieldName: string): string {
		const v = this.pricelistForm?.get(fieldName)?.value;
		if (v == null || v === '') return '';
		return String(v);
	}

	getStatusDisplayValue(): string {
		const v = this.pricelistForm?.get('status')?.value;
		if (v == null) return '';
		const opt = this.statusOptions.find(o => o.value === v);
		return opt?.label ?? String(v);
	}

	getDepartmentDisplayValue(): string {
		const detail = this.pricelistDetail();
		if (detail?.department?.title) return detail.department.title;
		const v = this.pricelistForm?.get('department_id')?.value;
		if (v == null) return '';
		const opt = this.departmentOptions().find(o => o.value === v);
		return opt?.label ?? `ID: ${v}`;
	}

	getTypeDisplayValue(): string {
		const detail = this.pricelistDetail();
		if (detail?.type?.name) return detail.type.name;
		const v = this.pricelistForm?.get('type_id')?.value;
		if (v == null) return '';
		const opt = this.priceTypeOptions().find(o => o.value === v);
		return opt?.label ?? `ID: ${v}`;
	}

	getCurrencyDisplayValue(): string {
		const v = this.pricelistForm?.get('currency_id')?.value;
		if (v == null) return '';
		const opt = this.currencyOptions().find(o => o.value === v);
		return opt?.label ?? String(v);
	}

	getCoefDisplayValue(): string {
		const v = this.pricelistForm?.get('coef')?.value;
		if (v == null) return '';
		const num = typeof v === 'number' ? v : parseFloat(v);
		if (Number.isNaN(num)) return String(v);
		return num.toLocaleString('ru-RU', {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		});
	}

	getDeliveryProbDisplayValue(): string {
		const v = this.pricelistForm?.get('delivery_prob')?.value;
		if (v == null) return '';
		const opt = this.deliveryProbOptions.find(o => o.value === v);
		return opt?.label ?? String(v);
	}

	getDeliveryProbIdDisplayValue(): string {
		const v = this.pricelistForm?.get('delivery_prob_id')?.value;
		if (v == null) return '';
		const opt = this.deliveryProbIdOptions.find(o => o.value === v);
		return opt?.label ?? String(v);
	}

	getBooleanDisplayValue(fieldName: string): string {
		const v = this.pricelistForm?.get(fieldName)?.value;
		if (v === true || v === 'true' || v === 1) return 'Да';
		return 'Нет';
	}

	getTrustedDisplayValue(): string {
		return this.getBooleanDisplayValue('trusted');
	}

	getStringArrayDisplayValue(fieldName: string): string {
		const v = this.pricelistForm?.get(fieldName)?.value;
		if (!v || !Array.isArray(v)) return '';
		return v.join(', ');
	}

	getAutoLoadingFormulasArray(): string[] {
		const v = this.pricelistForm?.get('auto_loading_formulas')?.value;
		if (!v || !Array.isArray(v)) return [];
		return [...v];
	}

	private getDefaultAutoLoadEmailSettings(): AutoLoadEmailSettings {
		return {
			title: null,
			fileName: null,
		};
	}

	private updateAutoLoadEmailSettings(
		updater: (settings: AutoLoadEmailSettings) => AutoLoadEmailSettings,
	): void {
		const current =
			(this.pricelistForm.get('auto_load_email_settings')
				?.value as AutoLoadEmailSettings | null) ?? this.getDefaultAutoLoadEmailSettings();
		const next = updater({
			title: current.title ? { ...current.title } : null,
			fileName: current.fileName ? { ...current.fileName } : null,
		});
		const normalized = next.title || next.fileName ? next : null;
		this.pricelistForm.patchValue({ auto_load_email_settings: normalized });
		this.cdr.detectChanges();
	}

	getAutoLoadEmailRule(field: AutoLoadEmailSettingsField): AutoLoadEmailRule | null {
		const settings = this.pricelistForm?.get('auto_load_email_settings')
			?.value as AutoLoadEmailSettings | null;
		return settings?.[field] ?? null;
	}

	getAutoLoadEmailRuleMode(field: AutoLoadEmailSettingsField): AutoLoadEmailModeOptionValue {
		return this.getAutoLoadEmailRule(field)?.type ?? 'unused';
	}

	shouldShowAutoLoadEmailRuleValue(field: AutoLoadEmailSettingsField): boolean {
		return this.getAutoLoadEmailRule(field) !== null;
	}

	onAutoLoadEmailRuleModeChange(
		field: AutoLoadEmailSettingsField,
		mode: AutoLoadEmailModeOptionValue,
	): void {
		this.updateAutoLoadEmailSettings(settings => ({
			...settings,
			[field]:
				mode === 'unused'
					? null
					: {
							type: mode,
							value: settings[field]?.value ?? '',
						},
		}));
	}

	onAutoLoadEmailRuleValueChange(field: AutoLoadEmailSettingsField, event: Event): void {
		const target = event.target as HTMLInputElement;
		this.updateAutoLoadEmailSettings(settings => {
			const rule = settings[field];
			if (!rule) return settings;
			return {
				...settings,
				[field]: {
					...rule,
					value: target.value,
				},
			};
		});
	}

	getAutoLoadEmailSettingsDisplayValue(): string {
		const describeRule = (label: string, rule: AutoLoadEmailRule | null): string => {
			if (!rule) return `${label}: не используется`;

			const modeLabel =
				this.autoLoadEmailModeOptions.find(option => option.value === rule.type)?.label ??
				rule.type;

			return `${label}: ${modeLabel.toLowerCase()} "${rule.value}"`;
		};

		return [
			describeRule('Тема письма', this.getAutoLoadEmailRule('title')),
			describeRule('Название файла', this.getAutoLoadEmailRule('fileName')),
		].join('; ');
	}

	onAutoLoadingFormulaChange(index: number, event: Event): void {
		const target = event.target as HTMLInputElement;
		if (!target) return;
		const arr = this.getAutoLoadingFormulasArray();
		arr[index] = target.value;
		this.pricelistForm.patchValue({ auto_loading_formulas: arr });
		this.cdr.detectChanges();
	}

	onAutoLoadingFormulaRemove(index: number): void {
		const arr = this.getAutoLoadingFormulasArray();
		arr.splice(index, 1);
		this.pricelistForm.patchValue({ auto_loading_formulas: arr });
		this.cdr.detectChanges();
	}

	onAutoLoadingFormulaAdd(): void {
		const arr = this.getAutoLoadingFormulasArray();
		arr.push('');
		this.pricelistForm.patchValue({ auto_loading_formulas: arr });
		this.cdr.detectChanges();
	}

	onSave(): void {
		this.pricelistForm.markAllAsTouched();
		if (this.pricelistForm.invalid) return;

		// getRawValue() включает disabled-контролы (currency_value при RUB, delivery_days при партнёре)
		const formValue = this.pricelistForm.getRawValue();
		const payload: ProductPriceFormData = {
			...formValue,
			// min_sum: оставляем как в форме (number | null); в GQL null уйдёт из optionalNullableMinSum
			min_sum: formValue.min_sum,
		};

		this.isSaving.set(true);

		if (payload.id) {
			this.pricelistBackendService
				.updatePricelist(payload)
				.pipe(
					finalize(() => {
						this.isSaving.set(false);
						this.cdr.detectChanges();
					}),
				)
				.subscribe({
					next: ({ formData, raw }) => {
						this.formData.set(formData);
						this.pricelistDetail.set(raw);
						this.pricelistForm.patchValue(formData);
						this.applyDependentFieldsState();
						this.pricelistForm.markAsPristine();
						this.pricelistForm.markAsUntouched();
						this.fieldEditModes.set({});
						this.originalValues.set({});
						this.showSaveSuccessIcon();
						this.notificationService.addToast('Прайс-лист успешно обновлен!', 'ok');
						this.formSubmit.emit({ values: formData });
						this.cdr.detectChanges();
					},
					error: err => {
						this.notificationService.addToast(
							err?.graphQLErrors?.[0]?.message ?? 'Ошибка при обновлении прайс-листа',
							'error',
						);
						this.cdr.detectChanges();
					},
				});
		} else {
			this.pricelistBackendService
				.createPricelist(payload)
				.pipe(
					finalize(() => {
						this.isSaving.set(false);
						this.cdr.detectChanges();
					}),
				)
				.subscribe({
					next: ({ formData, raw }) => {
						this.formData.set(formData);
						this.pricelistDetail.set(raw);
						this.pricelistForm.patchValue({ id: formData.id });
						this.fieldEditModes.set({});
						this.originalValues.set({});
						this.showSaveSuccessIcon();
						this.notificationService.addToast('Прайс-лист успешно создан!', 'ok');
						this.formSubmit.emit({ values: formData });
						this.cdr.detectChanges();
					},
					error: err => {
						this.notificationService.addToast(
							err?.graphQLErrors?.[0]?.message ?? 'Ошибка при создании прайс-листа',
							'error',
						);
						this.cdr.detectChanges();
					},
				});
		}
	}

	createPricelistIn1C(): void {
		const id = this.pricelistForm.get('id')?.value;
		if (!id) {
			this.notificationService.addToast(
				'Сначала сохраните прайс-лист, а затем создайте его в 1С',
				'warning',
			);
			return;
		}

		this.pricelistBackendService.createPricelistIn1C(id).subscribe({
			next: formData => {
				this.formData.set(formData);
				this.pricelistForm.patchValue(formData);
				this.loadProductPriceDataFromBackend(id);
				this.notificationService.addToast('Прайс-лист успешно создан в 1С!', 'ok');
				this.cdr.detectChanges();
			},
			error: () => {
				this.notificationService.addToast('Ошибка при создании прайс-листа в 1С', 'error');
			},
		});
	}

	private showSaveSuccessIcon(): void {
		if (this.saveSuccessTimeoutId != null) {
			clearTimeout(this.saveSuccessTimeoutId);
		}
		this.saveSuccessShown.set(true);
		this.cdr.detectChanges();
		this.saveSuccessTimeoutId = setTimeout(() => {
			this.saveSuccessShown.set(false);
			this.saveSuccessTimeoutId = null;
			this.cdr.detectChanges();
		}, 3000);
	}

	ngOnDestroy(): void {
		if (this.saveSuccessTimeoutId != null) {
			clearTimeout(this.saveSuccessTimeoutId);
		}
		this.destroy$.next();
		this.destroy$.complete();
	}
}
