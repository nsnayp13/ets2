import {
	Component,
	Input,
	Output,
	EventEmitter,
	OnInit,
	OnDestroy,
	signal,
	ChangeDetectionStrategy,
	TemplateRef,
	ViewChild,
	AfterViewInit,
	computed,
	ChangeDetectorRef,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import {
	ArrayFieldConfig,
	StringArrayFieldConfig,
	FormFieldConfig,
	TypedFormConfig,
	CallbackDataConfig,
} from './form-builder.interface';
import { FormBuilderService } from './form-builder.service';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { CardComponent } from '@ui/components/card/card.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { InputTextModule } from 'primeng/inputtext';
import { InputMaskModule } from 'primeng/inputmask';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ApolloClient } from '@apollo/client';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export interface FormBaseConfig<T = Any> {
	formConfig: TypedFormConfig<T>;
	initialData?: T | null;
	submitButtonText?: string;
	cancelButtonText?: string;
	resetButtonText?: string;
	showResetButton?: boolean;
	hideActionButtons?: boolean; // ДОБАВЛЯЕМ новый флаг
	apolloClient?: ApolloClient; // Добавляем Apollo Client
}

// Исправленный интерфейс для состояния поля
export interface FieldState {
	config: FormFieldConfig;
	options: { value: string | number; label: string }[];
	isLoading: boolean;
	value: Any;
	loadingText: string; // ДОБАВЛЯЕМ
	emptyText: string; // ДОБАВЛЯЕМ
}

// Интерфейс для computed данных
export interface FieldComputedData {
	config: FormFieldConfig;
	options: { value: string | number; label: string }[];
	isLoading: boolean;
	loadingText: string;
	emptyText: string;
	isConstraint: boolean;
	isNumber: boolean;
	inputType: 'text' | 'email' | 'number';
	isDynamic: boolean;
	isSearch: boolean;
	hasError: boolean;
	errorMessage: string;
	displayValue: string;
	placeholderText: string;
	control: Any;
	typedValue: string | number | boolean | null;
	// Поддержка масок
	hasMask: boolean;
	mask?: string;
	slotChar?: string;
	unmask?: boolean;
}

export interface FormSubmitData<T = Any> {
	values: T; // Все данные формы
	valuesChanges: Partial<T>; // Только измененные поля
}

@UntilDestroy()
@Component({
	selector: 'ets-form-base',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		ButtonComponent,
		CardComponent,
		HeadlineComponent,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
		InputTextModule,
		InputMaskModule,
		SelectModule,
		ToggleSwitchModule,
	],
	templateUrl: './form-base.component.html',
	styleUrl: './form-base.component.scss',
})
export class FormBaseComponent<T = Any> implements OnInit, AfterViewInit, OnDestroy {
	@Input() config!: FormBaseConfig<T>;
	@Input() isEditMode = false;
	@Input() loading = false;
	@Input() apolloClient?: ApolloClient; // Добавляем Input для Apollo Client
	@Input() autoRenderFields = false; // Флаг для автоматического отображения полей

	@Output() formSubmit = new EventEmitter<FormSubmitData<T>>();
	@Output() formCancel = new EventEmitter<void>();
	@Output() formReset = new EventEmitter<void>();
	@Output() templateInit = new EventEmitter<TemplateRef<Any>>();
	@Output() searchRequest = new EventEmitter<{ fieldName: string; searchTerm: string }>();

	@ViewChild('fieldTemplate', { static: false }) fieldTemplate!: TemplateRef<Any>;

	public form!: FormGroup;
	public isSubmitting = signal<boolean>(false);
	public fieldStates = signal<Record<string, FieldState>>({});
	public formErrors = signal<Record<string, string>>({});
	public searchTimeouts = new Map<string, Any>();
	public inputTimeouts = new Map<string, Any>(); // Таймеры для debounce ввода

	// Добавляем отслеживание изменений
	private initialFormValue: Any = {};
	private changedFields = new Set<string>();

	// Добавляем поддержку массивов
	public arrayTemplates = signal<Record<string, Record<number, TemplateRef<Any>>>>({});

	// Computed свойства для кнопок
	public readonly isAnyFieldLoadingValue = computed(() =>
		Object.values(this.fieldStates()).some(state => state.isLoading),
	);
	public readonly isFormInvalid = computed(() => this.form?.invalid || false);

	// Computed свойства для каждого поля
	public fieldComputedData = signal<Record<string, FieldComputedData>>({});

	// Computed свойство для показа автоматических полей
	public readonly showAutoFields = computed(() => this.autoRenderFields && !!this.form);

	// Сигнал для принудительного обновления состояния кнопок
	public buttonStateUpdate = signal<number>(0);

	constructor(
		private readonly formBuilderService: FormBuilderService,
		private readonly cdr: ChangeDetectorRef, // Добавляем ChangeDetectorRef
	) {}

	ngOnInit(): void {
		this.initializeForm();
		this.setupFormValidation();
		this.initializeFieldStates();
		this.initializeFieldComputedData();
		this.loadDynamicFieldsData();

		// Сохраняем начальные значения формы
		this.saveInitialFormValue();
	}

	/**
	 * Универсальный метод для загрузки данных в динамические constraint поля
	 * Обрабатывает как предзагрузку (preload), так и загрузку по существующим значениям
	 */
	private async loadDynamicFieldsData(): Promise<void> {
		const promises: Promise<void>[] = [];

		Object.keys(this.config.formConfig).forEach(fieldName => {
			const fieldConfig = this.config.formConfig[fieldName as keyof T];
			const control = this.form.get(fieldName);
			const currentValue = control?.value;

			if (!this.isCallbackConstraintField(fieldConfig)) return;

			// Случай 1: Предзагрузка всех данных (search: false)
			if (fieldConfig?.dynamicData?.search === false) {
				const promise = this.loadFieldData(fieldName, fieldConfig, ''); // Пустой термин = загрузить все
				promises.push(promise);
			}
			// Случай 2: Загрузка опций по существующему значению (для search полей)
			else if (currentValue !== null && currentValue !== undefined && currentValue !== '') {
				const promise = this.loadFieldData(fieldName, fieldConfig, currentValue, true); // true = поиск по ID
				promises.push(promise);
			}
		});

		// Ждем загрузки всех динамических данных
		if (promises.length > 0) {
			await Promise.all(promises);
		}
	}

	/**
	 * Универсальный метод для загрузки данных в поле
	 */
	private async loadFieldData(
		fieldName: string,
		fieldConfig: FormFieldConfig,
		searchTermOrId: Any,
		isIdSearch = false,
	): Promise<void> {
		if (!fieldConfig?.dynamicData?.callbackConfig) return;

		// Устанавливаем состояние загрузки
		this.setFieldLoading(fieldName, true);

		try {
			// Выбираем нужный callback в зависимости от типа загрузки
			const options = isIdSearch
				? await fieldConfig.dynamicData.callbackConfig.getByIdCallback(searchTermOrId)
				: await fieldConfig.dynamicData.callbackConfig.searchCallback(searchTermOrId);

			// Обновляем опции
			this.updateFieldOptions(fieldName, options);
		} finally {
			// Сбрасываем состояние загрузки
			this.setFieldLoading(fieldName, false);
		}

		// Обновляем change detection
		this.cdr.detectChanges();
	}

	private saveInitialFormValue(): void {
		// Сохраняем начальные значения формы
		this.initialFormValue = { ...this.form.value };
	}

	ngAfterViewInit(): void {
		if (this.fieldTemplate) {
			this.templateInit.emit(this.fieldTemplate);
		}
	}

	ngOnDestroy(): void {
		// Очищаем все таймеры поиска
		this.searchTimeouts.forEach(timeout => {
			if (timeout) {
				clearTimeout(timeout);
			}
		});
		this.searchTimeouts.clear();

		// Очищаем все таймеры ввода
		this.inputTimeouts.forEach(timeout => {
			if (timeout) {
				clearTimeout(timeout);
			}
		});
		this.inputTimeouts.clear();
	}

	private initializeForm(): void {
		this.form = this.formBuilderService.buildTypedForm(
			this.config.formConfig,
			this.config.initialData,
		);
	}

	private initializeFieldStates(): void {
		const states: Record<string, FieldState> = {};

		Object.keys(this.config.formConfig).forEach(fieldName => {
			const fieldConfig = this.config.formConfig[fieldName as keyof T];
			const control = this.form.get(fieldName);

			states[fieldName] = {
				config: fieldConfig,
				options: this.formBuilderService.getOptions(fieldConfig),
				isLoading: false,
				value: this.getTypedValue(fieldConfig, control?.value),
				loadingText: 'Загрузка...',
				emptyText: 'Нет данных',
			};
		});

		this.fieldStates.set(states);
	}

	private getTypedValue(fieldConfig: FormFieldConfig | undefined, value: Any): Any {
		if (value === null || value === undefined) return null;
		if (!fieldConfig) return value;

		switch (fieldConfig.datatype) {
			case 'number':
				return Number(value);
			case 'boolean':
				return Boolean(value);
			default:
				return value;
		}
	}

	private initializeFieldComputedData(): void {
		const computedData: Record<string, FieldComputedData> = {};

		Object.keys(this.config.formConfig).forEach(fieldName => {
			const fieldConfig = this.config.formConfig[fieldName as keyof T];
			const state = this.getFieldState(fieldName);
			const control = this.form.get(fieldName);
			const controlValue = control?.value;

			const typedValue = this.getTypedValue(fieldConfig, controlValue);

			let inputType: 'text' | 'email' | 'number' = 'text';
			if (fieldConfig?.datatype === 'number') {
				inputType = 'number';
			} else if (fieldConfig?.datatype === 'email') {
				inputType = 'email';
			}

			const displayValue = this.getDisplayValueInternal(fieldName, typedValue, fieldConfig);

			computedData[fieldName] = {
				config: fieldConfig,
				options: state?.options || [],
				isLoading: state?.isLoading ?? false,
				loadingText: state?.loadingText || 'Загрузка...',
				emptyText: state?.emptyText || 'Нет данных',
				isConstraint: this.isConstraintFieldConfig(fieldConfig),
				isNumber: fieldConfig?.datatype === 'number',
				inputType: inputType,
				isDynamic: !!fieldConfig?.dynamicData,
				isSearch: !!fieldConfig?.dynamicData?.search,
				hasError: !!(control && control.errors && (control.dirty || control.touched)),
				errorMessage: this.getErrorMessage(fieldName),
				displayValue: displayValue,
				placeholderText: this.getPlaceholderTextInternal(fieldName),
				control: control,
				typedValue: typedValue,
				// Поддержка масок
				hasMask: !!fieldConfig?.mask,
				mask: fieldConfig?.mask,
				slotChar: fieldConfig?.slotChar || '_',
				unmask: fieldConfig?.unmask ?? false,
			};
		});

		this.fieldComputedData.set(computedData);
	}

	private getDisplayValueInternal(
		fieldName: string,
		typedValue: Any,
		fieldConfig: FormFieldConfig | undefined,
	): string {
		if (typedValue === null || typedValue === undefined) return '';

		if (this.isConstraintFieldConfig(fieldConfig)) {
			// Получаем актуальные опции из состояния
			const currentState = this.fieldStates();
			const options = currentState[fieldName]?.options || [];

			const option = options.find(opt => {
				// Сравниваем как строки, так как значения могут быть разных типов
				return String(opt.value) === String(typedValue);
			});

			return option ? option.label : '';
		}

		if (this.isBooleanFieldConfig(fieldConfig)) {
			return typedValue ? 'Да' : 'Нет';
		}

		return String(typedValue);
	}

	private getPlaceholderTextInternal(fieldName: string): string {
		const fieldConfig = this.getFieldConfig(fieldName);
		return (
			fieldConfig?.placeholder ||
			(this.isConstraintFieldConfig(fieldConfig) ? 'Выберите вариант' : 'Введите значение')
		);
	}

	private setupFormValidation(): void {
		if (this.form) {
			this.form.valueChanges.pipe(untilDestroyed(this)).subscribe(formValue => {
				// Определяем какие поля изменились
				this.detectChangedFields(formValue);

				// Обновляем состояние полей
				this.updateFieldComputedData();

				// Обновляем ошибки
				this.updateFormErrors();
			});
		}
	}

	private detectChangedFields(currentValue: Any): void {
		this.changedFields.clear();

		Object.keys(this.form.controls).forEach(fieldName => {
			const currentFieldValue = currentValue[fieldName];
			const initialFieldValue = this.initialFormValue[fieldName];

			// Сравниваем значения (с учетом типизации)
			if (!this.valuesEqual(currentFieldValue, initialFieldValue)) {
				this.changedFields.add(fieldName);
			}
		});
	}

	private valuesEqual(val1: Any, val2: Any): boolean {
		// Учитываем типизацию при сравнении
		if (val1 === val2) return true;
		if (val1 == null && val2 == null) return true;
		if (val1 == null || val2 == null) return false;

		// Для чисел сравниваем как числа
		if (typeof val1 === 'number' && typeof val2 === 'number') {
			return val1 === val2;
		}

		// Для строк сравниваем как строки
		return String(val1) === String(val2);
	}

	private updateFieldComputedData(): void {
		// Обновляем значения в fieldStates
		this.fieldStates.update(states => {
			const newStates = { ...states };
			Object.keys(newStates).forEach(fieldName => {
				const control = this.form.get(fieldName);
				const fieldConfig = this.getFieldConfig(fieldName);
				newStates[fieldName] = {
					...newStates[fieldName],
					value: this.getTypedValue(fieldConfig, control?.value),
				};
			});
			return newStates;
		});

		// Обновляем computed данные
		this.fieldComputedData.update(data => {
			const newData = { ...data };
			Object.keys(newData).forEach(fieldName => {
				const fieldConfig = this.getFieldConfig(fieldName);
				const state = this.getFieldState(fieldName);
				const control = this.form.get(fieldName);
				const typedValue = this.getTypedValue(fieldConfig, control?.value);

				newData[fieldName] = {
					...newData[fieldName],
					options: state?.options || [],
					isLoading: state?.isLoading || false,
					hasError: !!(control && control.errors && (control.dirty || control.touched)),
					errorMessage: this.getErrorMessage(fieldName),
					displayValue: this.getDisplayValueInternal(fieldName, typedValue, fieldConfig),
					control: control,
					typedValue: typedValue,
					// Поддержка масок
					hasMask: !!fieldConfig?.mask,
					mask: fieldConfig?.mask,
					slotChar: fieldConfig?.slotChar || '_',
					unmask: fieldConfig?.unmask ?? false,
				};
			});
			return newData;
		});
	}

	private updateFormErrors(): void {
		const errors: Record<string, string> = {};

		Object.keys(this.form.controls).forEach(key => {
			const control = this.form.get(key);
			if (control && control.errors && (control.dirty || control.touched)) {
				if (control.errors['required']) {
					errors[key] = 'Это поле обязательно для заполнения';
				} else if (control.errors['minlength']) {
					errors[key] =
						`Минимальная длина: ${control.errors['minlength'].requiredLength} символов`;
				} else if (control.errors['maxlength']) {
					errors[key] =
						`Максимальная длина: ${control.errors['maxlength'].requiredLength} символов`;
				} else if (control.errors['min']) {
					errors[key] = `Минимальное значение: ${control.errors['min'].min}`;
				} else if (control.errors['max']) {
					errors[key] = `Максимальное значение: ${control.errors['max'].max}`;
				}
			}
		});

		this.formErrors.set(errors);
	}

	// Публичные методы для работы с полями
	public getFieldState(fieldName: string): FieldState | undefined {
		return this.fieldStates()[fieldName];
	}

	public getFieldConfig(fieldName: string): FormFieldConfig | undefined {
		return this.config.formConfig[fieldName as keyof T];
	}

	public getFieldValue(fieldName: string): Any {
		const state = this.getFieldState(fieldName);
		return state?.value;
	}

	public getFieldOptions(fieldName: string): { value: string | number; label: string }[] {
		const state = this.getFieldState(fieldName);
		return state?.options || [];
	}

	public isConstraintField(fieldName: string): boolean {
		const config = this.getFieldConfig(fieldName);
		return this.isConstraintFieldConfig(config);
	}

	public isSearchField(fieldName: string): boolean {
		const config = this.getFieldConfig(fieldName);
		return !!config?.dynamicData?.search;
	}

	public isFieldLoading(fieldName: string): boolean {
		const state = this.getFieldState(fieldName);
		return state?.isLoading || false;
	}

	public hasField(fieldName: string): boolean {
		return fieldName in this.config.formConfig;
	}

	public getFieldNames(): string[] {
		return Object.keys(this.config.formConfig);
	}

	// TrackBy функция для оптимизации ngFor
	// eslint-disable-next-line unused-imports/no-unused-vars
	public trackByIndex(index: number, item: Any): number {
		return index;
	}

	// Приватные хелперы для проверки типов полей
	private isFieldOfType(fieldConfig: FormFieldConfig | undefined, type: string): boolean {
		return fieldConfig?.datatype === type;
	}

	private isConstraintFieldConfig(fieldConfig: FormFieldConfig | undefined): boolean {
		return this.isFieldOfType(fieldConfig, 'constraint');
	}

	private isCallbackConstraintField(fieldConfig: FormFieldConfig | undefined): boolean {
		return (
			this.isConstraintFieldConfig(fieldConfig) &&
			fieldConfig?.dynamicData?.type === 'callback' &&
			!!fieldConfig?.dynamicData?.callbackConfig
		);
	}

	private isArrayFieldConfig(fieldConfig: FormFieldConfig | undefined): boolean {
		return this.isFieldOfType(fieldConfig, 'array');
	}

	private isStringArrayFieldConfig(fieldConfig: FormFieldConfig | undefined): boolean {
		return this.isFieldOfType(fieldConfig, 'string-array');
	}

	private isBooleanFieldConfig(fieldConfig: FormFieldConfig | undefined): boolean {
		return this.isFieldOfType(fieldConfig, 'boolean');
	}

	public hasError(fieldName: string): boolean {
		const control = this.form.get(fieldName);
		return !!(control && control.errors && (control.dirty || control.touched));
	}

	public getErrorMessage(fieldName: string): string {
		return this.formErrors()[fieldName] || '';
	}

	public updateFieldOptions(
		fieldName: string,
		options: { value: string | number; label: string }[],
	): void {
		this.fieldStates.update(states => ({
			...states,
			[fieldName]: {
				...states[fieldName],
				options,
			},
		}));

		// Обновляем computed данные
		this.updateFieldComputedDataForField(fieldName);

		// Принудительно обновляем весь computed data
		this.fieldComputedData.set({ ...this.fieldComputedData() });
	}

	public setFieldLoading(fieldName: string, isLoading: boolean): void {
		this.fieldStates.update(states => ({
			...states,
			[fieldName]: {
				...states[fieldName],
				isLoading,
			},
		}));

		// ДОБАВЛЯЕМ обновление computed данных
		this.updateFieldComputedDataForField(fieldName);
	}

	public onFilterChange(fieldName: string, event: Any): void {
		const searchTerm = event.filter || '';
		this.onSearch(fieldName, searchTerm);
	}

	public onSearch(fieldName: string, searchTerm: string): void {
		const fieldConfig = this.getFieldConfig(fieldName);
		if (!fieldConfig?.dynamicData?.search) return;

		const minLength = fieldConfig.dynamicData.minSearchLength || 1;

		if (this.searchTimeouts.has(fieldName)) {
			clearTimeout(this.searchTimeouts.get(fieldName));
		}

		if (searchTerm.length < minLength) {
			this.updateFieldOptions(fieldName, []);
			return;
		}

		const timeout = setTimeout(() => {
			// Обрабатываем callback-функции напрямую
			if (
				fieldConfig.dynamicData?.type === 'callback' &&
				fieldConfig.dynamicData?.callbackConfig
			) {
				this.handleCallbackSearch(
					fieldName,
					searchTerm,
					fieldConfig.dynamicData.callbackConfig,
				);
			} else {
				// Для других типов эмитим событие наверх
				this.searchRequest.emit({ fieldName, searchTerm });
			}
		}, 300);

		this.searchTimeouts.set(fieldName, timeout);
	}

	public onSubmit(): void {
		if (this.form.invalid) {
			this.markAllFieldsAsTouched();
			//return;
		}
		this.isSubmitting.set(true);

		// Создаем объект с полными данными и изменениями
		const formData = {
			values: this.form.value, // Все данные формы
			valuesChanges: this.getChangedValues(), // Только измененные поля
		};
		//console.log(formData);
		this.formSubmit.emit(formData);
	}

	public onCancel(): void {
		this.formCancel.emit();
	}

	public onReset(): void {
		this.form.reset();
		this.formErrors.set({});
		this.resetChangesTracking(); // Сбрасываем отслеживание изменений
		this.formReset.emit();
	}

	private markAllFieldsAsTouched(): void {
		Object.keys(this.form.controls).forEach(key => {
			this.form.get(key)?.markAsTouched();
		});
	}

	public getFieldComputedData(fieldName: string) {
		return this.fieldComputedData()[fieldName];
	}

	public getFieldErrors(fieldName: string): Any {
		const control = this.form.get(fieldName);
		// Возвращаем ошибки только если поле тронуто
		return control?.touched ? control?.errors : null;
	}

	// ДОБАВЛЯЕМ метод для обновления конкретного поля в computed данных
	private updateFieldComputedDataForField(fieldName: string): void {
		this.fieldComputedData.update(data => {
			const fieldConfig = this.getFieldConfig(fieldName);
			const state = this.getFieldState(fieldName);
			const control = this.form.get(fieldName);
			const typedValue = this.getTypedValue(fieldConfig, control?.value);

			// ПЕРЕСЧИТЫВАЕМ displayValue с актуальными опциями
			const displayValue = this.getDisplayValueInternal(fieldName, typedValue, fieldConfig);

			return {
				...data,
				[fieldName]: {
					...data[fieldName],
					options: state?.options || [],
					isLoading: state?.isLoading || false,
					hasError: !!(control && control.errors && (control.dirty || control.touched)),
					errorMessage: this.getErrorMessage(fieldName),
					displayValue: displayValue, // Обновляем displayValue
					control: control,
					typedValue: typedValue,
					// Поддержка масок
					hasMask: !!fieldConfig?.mask,
					mask: fieldConfig?.mask,
					slotChar: fieldConfig?.slotChar || '_',
					unmask: fieldConfig?.unmask ?? false,
				},
			};
		});
	}

	// Добавляем метод для получения только измененных значений
	private getChangedValues(): Partial<T> {
		const changedValues: Partial<T> = {};

		this.changedFields.forEach(fieldName => {
			const control = this.form.get(fieldName);
			if (control) {
				// Получаем типизированное значение
				const fieldConfig = this.getFieldConfig(fieldName);
				const typedValue = this.getTypedValue(fieldConfig, control.value);
				(changedValues as Any)[fieldName] = typedValue;
			}
		});

		return changedValues;
	}

	// Добавляем публичный метод для получения изменений
	public getFormChanges(): { values: T; valuesChanges: Partial<T> } {
		return {
			values: this.form.value,
			valuesChanges: this.getChangedValues(),
		};
	}

	// Добавляем метод для сброса отслеживания изменений
	public resetChangesTracking(): void {
		this.changedFields.clear();
		this.saveInitialFormValue();
	}

	// Добавляем методы для работы с массивами
	public addArrayItem(fieldName: string): void {
		const fieldConfig = this.getFieldConfig(fieldName);
		if (!fieldConfig?.arrayConfig) return;

		// Создаем новый пустой элемент
		const newItem = this.formBuilderService.buildTypedForm(
			fieldConfig.arrayConfig.itemFormConfig,
			null,
		).value;

		// Добавляем в массив
		const currentArray = this.form.get(fieldName)?.value || [];
		this.form.get(fieldName)?.setValue([...currentArray, newItem]);

		// Принудительно обновляем change detection
		this.cdr.detectChanges();
	}

	// Добавляем методы для работы с массивами строк
	public addStringArrayItem(fieldName: string): void {
		const fieldConfig = this.getFieldConfig(fieldName);
		if (!fieldConfig?.stringArrayConfig) return;

		// Добавляем пустую строку в массив
		const currentArray = this.form.get(fieldName)?.value || [];
		this.form.get(fieldName)?.setValue([...currentArray, '']);

		// Принудительно обновляем состояние кнопок
		this.buttonStateUpdate.update(val => val + 1);

		// Принудительно обновляем change detection
		this.cdr.detectChanges();
	}

	public removeStringArrayItem(fieldName: string, index: number): void {
		const currentArray = this.form.get(fieldName)?.value || [];
		const newArray = currentArray.filter((_: Any, i: number) => i !== index);
		this.form.get(fieldName)?.setValue([...newArray]);

		// Принудительно обновляем состояние кнопок
		this.buttonStateUpdate.update(val => val + 1);

		// Принудительно обновляем change detection
		this.cdr.detectChanges();
	}

	public updateStringArrayItem(fieldName: string, index: number, value: string): void {
		const control = this.form.get(fieldName);
		if (!control) return;

		const currentArray = control.value || [];
		// Проверяем, изменилось ли значение, чтобы избежать лишних обновлений
		if (currentArray[index] === value) return;

		const newArray = [...currentArray];
		newArray[index] = value;

		// Отключаем события для избежания лишних обновлений
		control.setValue(newArray, { emitEvent: false });

		// Вручную помечаем как touched/dirty для валидации
		control.markAsTouched();
		control.markAsDirty();
	}

	private updateStringArrayItemWithDebounce(
		fieldName: string,
		index: number,
		value: string,
	): void {
		const timeoutKey = `${fieldName}_${index}`;

		// Очищаем предыдущий таймер если есть
		if (this.inputTimeouts.has(timeoutKey)) {
			clearTimeout(this.inputTimeouts.get(timeoutKey));
		}

		// Устанавливаем новый таймер
		const timeout = setTimeout(() => {
			const control = this.form.get(fieldName);
			if (control) {
				control.updateValueAndValidity();
			}
			this.inputTimeouts.delete(timeoutKey);
		}, 300); // Debounce на 300ms

		this.inputTimeouts.set(timeoutKey, timeout);

		// Обновляем значение немедленно (для UI)
		this.updateStringArrayItem(fieldName, index, value);
	}

	public onStringArrayInputChange(fieldName: string, index: number, event: Event): void {
		const target = event.target as HTMLInputElement;
		if (target) {
			this.updateStringArrayItem(fieldName, index, target.value);
		}
	}

	public getStringArrayItems(fieldName: string): string[] {
		return this.form.get(fieldName)?.value || [];
	}

	public getStringArrayItemsDisplay(fieldName: string): string {
		const items = this.getStringArrayItems(fieldName);
		if (items.length === 0) return 'Нет элементов';
		return items.join(', ');
	}

	public isStringArrayFieldMaxReached(fieldName: string): boolean {
		// Подписываемся на обновления кнопок для реактивности
		this.buttonStateUpdate();

		const stringArrayConfig = this.getStringArrayFieldConfig(fieldName);

		// Если конфигурация не найдена или maxItems не указан, то лимита нет
		if (
			!stringArrayConfig ||
			stringArrayConfig.maxItems === undefined ||
			stringArrayConfig.maxItems === null
		) {
			return false;
		}

		// Получаем актуальную длину напрямую из формы
		const control = this.form.get(fieldName);
		const currentArray = control?.value || [];
		const currentLength = currentArray.length;

		return currentLength >= stringArrayConfig.maxItems;
	}

	public removeArrayItem(fieldName: string, index: number): void {
		const currentArray = this.form.get(fieldName)?.value || [];
		const newArray = currentArray.filter((_: Any, i: number) => i !== index);
		this.form.get(fieldName)?.setValue([...newArray]);

		// Очищаем шаблоны
		this.arrayTemplates.update(templates => {
			const newTemplates = { ...templates };
			if (newTemplates[fieldName]) {
				delete newTemplates[fieldName][index];
			}
			return newTemplates;
		});

		// Принудительно обновляем change detection
		this.cdr.detectChanges();
	}

	public getArrayItems(fieldName: string): Any[] {
		return this.form.get(fieldName)?.value || [];
	}

	public getArrayItemFormConfig(fieldName: string, item: Any): FormBaseConfig {
		const fieldConfig = this.getFieldConfig(fieldName);
		if (!fieldConfig?.arrayConfig) {
			throw new Error(`Field ${fieldName} is not an array field`);
		}

		return {
			formConfig: fieldConfig.arrayConfig.itemFormConfig,
			initialData: item,
			submitButtonText: 'Сохранить',
			cancelButtonText: 'Отмена',
			showResetButton: false,
			hideActionButtons: true,
			apolloClient: this.apolloClient,
		};
	}

	public isArrayField(fieldName: string): boolean {
		const config = this.getFieldConfig(fieldName);
		return this.isArrayFieldConfig(config);
	}

	public isStringArrayField(fieldName: string): boolean {
		const config = this.getFieldConfig(fieldName);
		return this.isStringArrayFieldConfig(config);
	}

	public getArrayFieldConfig(fieldName: string): ArrayFieldConfig | undefined {
		const config = this.getFieldConfig(fieldName);
		return config?.arrayConfig;
	}

	public getStringArrayFieldConfig(fieldName: string): StringArrayFieldConfig | undefined {
		const config = this.getFieldConfig(fieldName);
		return config?.stringArrayConfig;
	}

	// Обработчики событий от дочерних FormBase
	public onArrayItemSubmit(fieldName: string, index: number, data: FormSubmitData<Any>): void {
		// Обновляем данные в родительской форме
		const currentArray = this.form.get(fieldName)?.value || [];
		currentArray[index] = data.values;
		this.form.get(fieldName)?.setValue([...currentArray]);

		// Эмитим событие наверх если это нужно
		// this.formSubmit.emit({
		//   values: this.form.value,
		//   valuesChanges: this.getChangedValues(),
		// });
	}

	public onArrayItemReset(fieldName: string, index: number): void {
		// Сбрасываем элемент к начальному состоянию
		const fieldConfig = this.getFieldConfig(fieldName);
		if (!fieldConfig?.arrayConfig) return;

		const initialItem = this.formBuilderService.buildTypedForm(
			fieldConfig.arrayConfig.itemFormConfig,
			null,
		).value;

		const currentArray = this.form.get(fieldName)?.value || [];
		currentArray[index] = initialItem;
		this.form.get(fieldName)?.setValue([...currentArray]);
	}

	public onArrayTemplateInit(fieldName: string, index: number, template: TemplateRef<Any>): void {
		this.arrayTemplates.update(templates => ({
			...templates,
			[fieldName]: {
				...templates[fieldName],
				[index]: template,
			},
		}));
	}

	public onArraySearchRequest(
		fieldName: string,
		index: number,
		event: { fieldName: string; searchTerm: string },
	): void {
		// Прокидываем событие поиска наверх
		this.searchRequest.emit({
			fieldName: `${fieldName}[${index}].${event.fieldName}`,
			searchTerm: event.searchTerm,
		});
	}

	public getArrayTemplate(fieldName: string, index: number): TemplateRef<Any> | null {
		return this.arrayTemplates()[fieldName]?.[index] || null;
	}

	public isArrayFieldMaxReached(fieldName: string): boolean {
		const arrayConfig = this.getArrayFieldConfig(fieldName);
		if (!arrayConfig?.maxItems) return false;

		// Получаем актуальную длину напрямую из формы
		const control = this.form.get(fieldName);
		const currentArray = control?.value || [];
		const currentLength = currentArray.length;

		return currentLength >= arrayConfig.maxItems;
	}

	public getArrayItemFields(fieldName: string): string[] {
		const arrayConfig = this.getArrayFieldConfig(fieldName);
		if (!arrayConfig) return [];

		return Object.keys(arrayConfig.itemFormConfig);
	}

	// Добавляем метод для получения отображения элемента массива
	public getArrayItemDisplay(fieldName: string, item: Any): string {
		const arrayConfig = this.getArrayFieldConfig(fieldName);
		if (!arrayConfig) return '';

		// Если есть callback-функция, используем её
		if (arrayConfig.displayItemCallback) {
			return arrayConfig.displayItemCallback(item);
		}

		// Fallback: пытаемся найти поле для отображения
		const itemConfig = arrayConfig.itemFormConfig;
		const displayFields = Object.keys(itemConfig).filter(key => {
			const fieldConfig = itemConfig[key];
			return fieldConfig?.datatype === 'string' || fieldConfig?.datatype === 'number';
		});

		if (displayFields.length > 0) {
			const firstField = displayFields[0];
			const value = item[firstField];
			return value ? String(value) : '';
		}

		// Если ничего не найдено, возвращаем ID или индекс
		return item.id ? String(item.id) : 'Элемент';
	}

	// Добавляем метод для получения отображения всех элементов массива
	public getArrayItemsDisplay(fieldName: string): string {
		const items = this.getArrayItems(fieldName);
		if (items.length === 0) return 'Нет элементов';

		const displays = items.map(item => this.getArrayItemDisplay(fieldName, item));
		return displays.join(', ');
	}

	// Добавляем поддержку callback-функций
	public onSearchRequest(event: { fieldName: string; searchTerm: string }): void {
		const fieldConfig = this.getFieldConfig(event.fieldName);
		if (!fieldConfig?.dynamicData) return;

		const dynamicData = fieldConfig.dynamicData;

		// Обрабатываем callback-функции
		if (dynamicData.type === 'callback' && dynamicData.callbackConfig) {
			this.handleCallbackSearch(
				event.fieldName,
				event.searchTerm,
				dynamicData.callbackConfig,
			);
			return;
		}

		// Прокидываем событие наверх для других типов (GraphQL, service и т.д.)
		this.searchRequest.emit(event);
	}

	private async handleCallbackSearch(
		fieldName: string,
		searchTerm: string,
		callbackConfig: CallbackDataConfig,
	): Promise<void> {
		const minLength = callbackConfig.minSearchLength || 1;

		// Если searchTerm - это число (ID), то не проверяем minLength
		const isNumericSearch = !isNaN(Number(searchTerm)) && searchTerm.trim() !== '';

		if (!isNumericSearch && searchTerm.length < minLength) {
			this.updateFieldOptions(fieldName, []);
			return;
		}

		// Устанавливаем состояние загрузки
		this.setFieldLoading(fieldName, true);

		// Выбираем callback в зависимости от типа поиска
		const options = isNumericSearch
			? await callbackConfig.getByIdCallback(searchTerm)
			: await callbackConfig.searchCallback(searchTerm);

		// Обновляем опции
		this.updateFieldOptions(fieldName, options);

		this.setFieldLoading(fieldName, false);
	}
}
