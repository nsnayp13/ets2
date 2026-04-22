import {
	Component,
	Input,
	Output,
	EventEmitter,
	OnInit,
	OnDestroy,
	OnChanges,
	SimpleChanges,
	signal,
	computed,
	ChangeDetectionStrategy,
	TemplateRef,
	ViewChild,
	AfterViewInit,
	ChangeDetectorRef,
	inject,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import {
	ArrayFieldConfig,
	StringArrayFieldConfig,
	FormFieldConfig,
	TypedFormConfig,
} from './form-builder.interface';
import { FormBuilderService } from './form-builder.service';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputMaskModule } from 'primeng/inputmask';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ApolloClient } from '@apollo/client';
import { FormSubmitEvent } from './types/form.types';
import { FieldState, FieldValue, SearchEvent, FieldComputedData } from './types/field.types';
import { FieldStateService } from './services/field-state.service';
import { FieldSearchService } from './services/field-search.service';
import { ArrayFieldService } from './services/array-field.service';
import { FormChangesService } from './services/form-changes.service';
import { DynamicDataService } from './services/dynamic-data.service';
import { FieldFactoryService } from './services/field-factory.service';
import { FieldController } from './field-controller';

// Импорты микро-компонентов полей
import { StringFieldComponent } from './components/string-field/string-field.component';
import { ConstraintFieldComponent } from './components/constraint-field/constraint-field.component';
import { ConstraintArrayFieldComponent } from './components/constraint-array-field/constraint-array-field.component';
import { BooleanFieldComponent } from './components/boolean-field/boolean-field.component';
import { StringArrayFieldComponent } from './components/string-array-field/string-array-field.component';
import { ArrayFieldComponent } from './components/array-field/array-field.component';
import { PhotoUploadFieldComponent } from './components/photo-upload-field/photo-upload-field.component';
import { FormActionsComponent } from '@app/shared/components/form-actions/form-actions.component';

export interface FormBaseConfig<T = Record<string, unknown>> {
	formConfig: TypedFormConfig<T>;
	initialData?: T | null;
	submitButtonText?: string;
	cancelButtonText?: string;
	resetButtonText?: string;
	showResetButton?: boolean;
	hideActionButtons?: boolean;
	apolloClient?: ApolloClient;
	// Конфигурация для toast уведомлений
	toastConfig?: {
		successMessage?: string;
		errorMessage?: string;
		showAutoToast?: boolean; // автоматически показывать toast при submit
	};
}

// Экспортируем типы для обратной совместимости
export type FormSubmitData<T = Record<string, unknown>> = FormSubmitEvent<T>;

@UntilDestroy()
@Component({
	selector: 'ets-form-base',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		FieldStateService,
		FieldSearchService,
		ArrayFieldService,
		FormChangesService,
		DynamicDataService,
		FieldFactoryService,
		MessageService,
	],
	imports: [
		CommonModule,
		ReactiveFormsModule,
		ButtonModule,
		InputTextModule,
		InputMaskModule,
		InputNumberModule,
		SelectModule,
		ToggleSwitchModule,
		ToastModule,
		FormActionsComponent,
		// Новые микро-компоненты
		StringFieldComponent,
		ConstraintFieldComponent,
		ConstraintArrayFieldComponent,
		BooleanFieldComponent,
		StringArrayFieldComponent,
		ArrayFieldComponent,
		PhotoUploadFieldComponent,
	],
	templateUrl: './form-base.component.html',
	styleUrl: './form-base.component.css',
})
export class FormBaseComponent<T = Record<string, unknown>>
	implements OnInit, OnChanges, AfterViewInit, OnDestroy
{
	@Input() config!: FormBaseConfig<T>;
	@Input() isEditMode = false;
	@Input() loading = false;
	@Input() apolloClient?: ApolloClient;
	private _autoRenderFields = signal<boolean>(false);
	@Input() set autoRenderFields(value: boolean) {
		this._autoRenderFields.set(value);
	}
	get autoRenderFields(): boolean {
		return this._autoRenderFields();
	}

	@Output() formSubmit = new EventEmitter<FormSubmitEvent<T>>();
	@Output() formCancel = new EventEmitter<void>();
	@Output() formReset = new EventEmitter<void>();
	@Output() templateInit = new EventEmitter<TemplateRef<unknown>>();
	@Output() searchRequest = new EventEmitter<SearchEvent>();
	@Output() formSubmitSuccess = new EventEmitter<FormSubmitEvent<T>>();
	@Output() formSubmitError = new EventEmitter<{ data: FormSubmitEvent<T>; error: unknown }>();
	@Output() formValueChange = new EventEmitter<T>(); // Эмитит текущие значения формы

	@ViewChild('fieldTemplate', { static: false }) fieldTemplate!: TemplateRef<unknown>;

	public form!: FormGroup;
	public isSubmitting = signal<boolean>(false);
	private fieldController!: FieldController<T>;
	private previousFormValues: Partial<T> = {};
	private isProcessingCallbacks = false; // Флаг для предотвращения бесконечных циклов

	// Инжектируем сервисы первыми
	private readonly formBuilderService = inject(FormBuilderService);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly fieldStateService = inject(FieldStateService);
	private readonly fieldSearchService = inject(FieldSearchService);
	private readonly arrayFieldService = inject(ArrayFieldService);
	private readonly formChangesService = inject(FormChangesService);
	private readonly dynamicDataService = inject(DynamicDataService);
	private readonly fieldFactoryService = inject(FieldFactoryService);
	private readonly messageService = inject(MessageService);

	// Computed свойства для кнопок
	public readonly isFormInvalid = computed(() => this.form?.invalid || false);
	public readonly showAutoFields = computed(() => this._autoRenderFields() && !!this.form);

	// Делегируем состояния сервисам
	public readonly fieldStates = this.fieldStateService.fieldStates;
	public readonly fieldComputedData = this.fieldStateService.fieldComputedData;
	public readonly formErrors = this.fieldStateService.formErrors;
	public readonly isAnyFieldLoadingValue = this.fieldStateService.isAnyFieldLoading;

	public readonly arrayTemplates = this.arrayFieldService.arrayTemplates;
	public readonly buttonStateUpdate = this.arrayFieldService.buttonStateUpdate;

	public readonly changedFields = this.formChangesService.changedFields;

	// Computed signals для оптимизации шаблона
	public readonly fieldNames = computed(() => {
		if (!this.form || !this.config.formConfig) return [];
		return Object.keys(this.config.formConfig);
	});

	public readonly fieldDataMap = computed(() => {
		const names = this.fieldNames();
		const fieldComputedData = this.fieldStateService.fieldComputedData();
		const map = new Map<string, FieldComputedData<FieldValue>>();

		names.forEach(name => {
			const data = fieldComputedData[name];
			if (data) map.set(name, data);
		});
		return map;
	});

	public readonly fieldTypeMap = computed(() => {
		const names = this.fieldNames();
		const fieldDataMap = this.fieldDataMap();
		const map = new Map<
			string,
			| 'array'
			| 'stringArray'
			| 'string'
			| 'constraint'
			| 'constraintArray'
			| 'boolean'
			| 'photoUpload'
			| 'other'
		>();

		names.forEach(name => {
			const fieldConfig = this.getFieldConfig(name);
			const fieldData = fieldDataMap.get(name);

			if (fieldConfig?.arrayConfig) {
				map.set(name, 'array');
			} else if (fieldConfig?.stringArrayConfig) {
				map.set(name, 'stringArray');
			} else if (fieldData?.config?.datatype === 'photo-upload') {
				map.set(name, 'photoUpload');
			} else if (fieldData?.config?.datatype === 'boolean') {
				map.set(name, 'boolean');
			} else if (fieldData?.config?.datatype === 'constraint-array') {
				map.set(name, 'constraintArray');
			} else if (fieldData?.isConstraint) {
				map.set(name, 'constraint');
			} else if (this.isStringField(fieldData?.config)) {
				map.set(name, 'string');
			} else {
				map.set(name, 'other');
			}
		});
		return map;
	});

	public readonly arrayItemsMap = computed(() => {
		const names = this.fieldNames();
		const map = new Map<string, unknown[]>();

		names.forEach(name => {
			const fieldType = this.fieldTypeMap().get(name);
			if (fieldType === 'array') {
				const items = this.form?.get(name)?.value || [];
				map.set(name, Array.isArray(items) ? items : []);
			}
		});
		return map;
	});

	public readonly stringArrayItemsMap = computed(() => {
		const names = this.fieldNames();
		const map = new Map<string, string[]>();

		names.forEach(name => {
			const fieldType = this.fieldTypeMap().get(name);
			if (fieldType === 'stringArray') {
				const items = this.form?.get(name)?.value || [];
				map.set(name, Array.isArray(items) ? items : []);
			}
			if (fieldType === 'photoUpload') {
				// Для photo-upload не нужно хранить items, так как это обычное поле
			}
		});
		return map;
	});

	public readonly arrayConfigsMap = computed(() => {
		const names = this.fieldNames();
		const map = new Map<string, ArrayFieldConfig | StringArrayFieldConfig>();

		names.forEach(name => {
			const fieldConfig = this.getFieldConfig(name);
			const fieldType = this.fieldTypeMap().get(name);

			if (fieldType === 'array' && fieldConfig?.arrayConfig) {
				map.set(name, fieldConfig.arrayConfig);
			} else if (fieldType === 'stringArray' && fieldConfig?.stringArrayConfig) {
				map.set(name, fieldConfig.stringArrayConfig);
			}
		});
		return map;
	});

	public readonly maxReachedMap = computed(() => {
		const names = this.fieldNames();
		const arrayItemsMap = this.arrayItemsMap();
		const stringArrayItemsMap = this.stringArrayItemsMap();
		const arrayConfigsMap = this.arrayConfigsMap();
		const map = new Map<string, boolean>();

		names.forEach(name => {
			const fieldType = this.fieldTypeMap().get(name);
			const config = arrayConfigsMap.get(name);

			if (fieldType === 'array') {
				const items = arrayItemsMap.get(name) || [];
				const maxItems = (config as ArrayFieldConfig)?.maxItems;
				map.set(name, maxItems ? items.length >= maxItems : false);
			} else if (fieldType === 'stringArray') {
				const items = stringArrayItemsMap.get(name) || [];
				const maxItems = (config as StringArrayFieldConfig)?.maxItems;
				map.set(name, maxItems ? items.length >= maxItems : false);
			}
		});
		return map;
	});

	public readonly arrayTemplatesMap = computed(() => {
		const names = this.fieldNames();
		const templates = this.arrayTemplates();
		const map = new Map<string, TemplateRef<unknown>>();

		names.forEach(name => {
			const fieldType = this.fieldTypeMap().get(name);
			if (fieldType === 'array') {
				const fieldTemplates = templates[name];
				if (fieldTemplates && fieldTemplates[0]) {
					map.set(name, fieldTemplates[0]);
				}
			}
		});
		return map;
	});

	public readonly validFieldNames = computed(() => {
		const names = this.fieldNames();
		const fieldDataMap = this.fieldDataMap();
		return names.filter(name => {
			const hasField = this.form?.get(name) !== null;
			const hasFieldData = fieldDataMap.has(name);
			const fieldConfig = this.config.formConfig[name as keyof T];
			const isHidden = fieldConfig?.hidden === true;
			return hasField && hasFieldData && !isHidden;
		});
	});

	ngOnChanges(changes: SimpleChanges): void {
		// Отслеживаем изменения autoRenderFields
		if (changes['autoRenderFields']) {
			this._autoRenderFields.set(changes['autoRenderFields'].currentValue);
		}

		// Отслеживаем изменения config.initialData
		if (changes['config'] && !changes['config'].firstChange) {
			const currentConfig = changes['config'].currentValue as FormBaseConfig<T>;
			const previousConfig = changes['config'].previousValue as FormBaseConfig<T>;

			// Проверяем, изменились ли initialData (сравниваем по ссылке и содержимому)
			const initialDataChanged =
				currentConfig?.initialData !== previousConfig?.initialData &&
				JSON.stringify(currentConfig?.initialData) !==
					JSON.stringify(previousConfig?.initialData);

			// Обновляем форму только если initialData действительно изменился
			if (initialDataChanged && this.form && currentConfig?.initialData) {
				// Обновляем значения формы
				this.form.patchValue(currentConfig.initialData);
				// markForCheck не нужен, так как используется OnPush с сигналами
			}
		}

		// Эмитим событие templateInit при изменении config
		if (changes['config']) {
			this.emitTemplateInitIfReady();
		}
	}

	async ngOnInit(): Promise<void> {
		this.initializeForm();
		this.setupFormValidation();
		this.initializeFieldStates();
		// Важно: сначала загружаем динамические данные, а только потом вычисляем computed данные
		// Это нужно для корректного отображения displayValue для предзагруженных полей
		await this.loadDynamicFieldsData();
		this.initializeFieldComputedData();
		this.saveInitialFormValue();
		this.setupSearchSubscriptions();
		// Эмитим событие templateInit после инициализации формы
		this.emitTemplateInitIfReady();
	}

	private setupSearchSubscriptions(): void {
		// Подписываемся на события поиска
		this.fieldSearchService.searchRequest$.pipe(untilDestroyed(this)).subscribe(event => {
			this.handleInternalSearchRequest(event);
		});
	}

	/**
	 * Обработка внутренних событий поиска от FieldSearchService
	 */
	private handleInternalSearchRequest(event: SearchEvent): void {
		// Делегируем существующему методу
		this.onSearchRequest(event);
	}

	private async loadDynamicFieldsData(): Promise<void> {
		await this.dynamicDataService.loadDynamicFieldsData(
			this.config.formConfig,
			this.form,
			(fieldName, options) => this.fieldStateService.updateFieldOptions(fieldName, options),
			(fieldName, isLoading) =>
				this.fieldStateService.setFieldLoading(fieldName, isLoading, this.form),
		);
	}

	private saveInitialFormValue(): void {
		this.formChangesService.saveInitialFormValue(this.form);
	}

	ngAfterViewInit(): void {
		// Эмитим событие сразу, если шаблон уже доступен
		this.emitTemplateInitIfReady();
	}

	/**
	 * Эмитит событие templateInit, если форма и шаблон готовы
	 */
	private emitTemplateInitIfReady(): void {
		if (this.fieldTemplate && this.form) {
			// Используем setTimeout для гарантии, что Angular успел обработать изменения
			setTimeout(() => {
				if (this.fieldTemplate) {
					this.templateInit.emit(this.fieldTemplate);
					this.cdr.detectChanges();
				}
			}, 0);
		}
	}

	ngOnDestroy(): void {
		this.fieldSearchService.destroy();
	}

	private initializeForm(): void {
		this.form = this.formBuilderService.buildTypedForm(
			this.config.formConfig,
			this.config.initialData,
		);
		// Инициализируем FieldController
		this.fieldController = new FieldController<T>(
			this.form,
			this.config.formConfig,
			this.fieldStateService,
		);
		// Сохраняем начальные значения для отслеживания изменений
		this.previousFormValues = { ...this.form.value };
	}

	private initializeFieldStates(): void {
		this.fieldStateService.initializeFieldStates(this.config.formConfig, this.form);
	}

	private initializeFieldComputedData(): void {
		this.fieldStateService.initializeFieldComputedData(this.config.formConfig, this.form);
	}

	private setupFormValidation(): void {
		if (this.form) {
			this.form.valueChanges.pipe(untilDestroyed(this)).subscribe(formValue => {
				// Определяем какие поля изменились и вызываем их callbacks
				this.handleFieldValueChanges(formValue);

				// Определяем какие поля изменились
				this.formChangesService.detectChangedFields(formValue, this.form);

				// Обновляем состояние полей
				this.fieldStateService.updateAllFieldComputedData(
					this.config.formConfig,
					this.form,
				);

				// Обновляем ошибки
				this.fieldStateService.updateFormErrors(this.form);

				// Эмитим текущие значения для родительской формы (если это вложенная форма)
				this.formValueChange.emit(formValue as T);

				// Обновляем предыдущие значения
				this.previousFormValues = { ...formValue };
			});
		}
	}

	/**
	 * Обработка изменений значений полей и вызов onValueChange callbacks
	 */
	private handleFieldValueChanges(formValue: Partial<T>): void {
		// 🔥 Защита от бесконечных циклов: если уже идет обработка callbacks, пропускаем
		if (this.isProcessingCallbacks) {
			return;
		}

		// 🔥 ВАЖНО: Сначала определяем какие поля изменились и сохраняем их
		// ПЕРЕД вызовом callbacks, чтобы избежать бесконечных циклов
		const changedFields: Array<{
			fieldName: string;
			fieldConfig: FormFieldConfig;
			currentValue: FieldValue;
			previousValue: FieldValue;
		}> = [];

		Object.keys(this.config.formConfig).forEach(fieldName => {
			const fieldConfig = this.config.formConfig[fieldName as keyof T];
			const currentValue = formValue[fieldName as keyof T] as FieldValue;
			const previousValue = this.previousFormValues[fieldName as keyof T] as FieldValue;

			// Если значение изменилось и есть callback
			if (currentValue !== previousValue && fieldConfig.onValueChange) {
				changedFields.push({
					fieldName,
					fieldConfig,
					currentValue,
					previousValue,
				});
			}
		});

		// Если нет изменений с callbacks - выходим
		if (changedFields.length === 0) {
			return;
		}

		// Устанавливаем флаг, что идет обработка callbacks
		this.isProcessingCallbacks = true;

		try {
			// Теперь вызываем callbacks для изменившихся полей
			changedFields.forEach(({ fieldName, fieldConfig, currentValue, previousValue }) => {
				try {
					if (fieldConfig.onValueChange) {
						fieldConfig.onValueChange({
							value: currentValue,
							previousValue: previousValue,
							fieldName: fieldName,
							controller: this.fieldController,
						});
					}
				} catch (error) {
					// Логируем ошибку в консоль разработчика, но не показываем пользователю
					if (typeof error === 'string') {
						// eslint-disable-next-line no-console
						console.error(
							`Ошибка в onValueChange callback для поля ${fieldName}:`,
							error,
						);
					} else if (error instanceof Error) {
						// eslint-disable-next-line no-console
						console.error(
							`Ошибка в onValueChange callback для поля ${fieldName}:`,
							error.message,
						);
					}
				}
			});
		} finally {
			// Всегда сбрасываем флаг после обработки
			this.isProcessingCallbacks = false;
		}
	}

	// Публичные методы для работы с полями
	public getFieldState(fieldName: string): FieldState | undefined {
		return this.fieldStates()[fieldName];
	}

	public getFieldConfig(fieldName: string): FormFieldConfig | undefined {
		return this.config.formConfig[fieldName as keyof T];
	}

	public getFieldStateService(): FieldStateService {
		return this.fieldStateService;
	}

	public getFieldValue(fieldName: string): FieldValue {
		const state = this.getFieldState(fieldName);
		return state?.value || null;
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
	public trackByIndex(index: number, item: unknown): number {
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
		this.fieldStateService.updateFieldOptions(fieldName, options);
	}

	public setFieldLoading(fieldName: string, isLoading: boolean): void {
		this.fieldStateService.setFieldLoading(fieldName, isLoading, this.form);
	}

	public onFilterChange(fieldName: string, event: { filter?: string }): void {
		const fieldConfig = this.getFieldConfig(fieldName);
		this.fieldSearchService.onFilterChange(fieldName, event, fieldConfig);
	}

	public onSearch(fieldName: string, searchTerm: string): void {
		const fieldConfig = this.getFieldConfig(fieldName);
		this.fieldSearchService.onSearch(fieldName, searchTerm, fieldConfig);
	}

	public onSubmit(): void {
		//console.log(this.form);
		if (this.form.invalid) {
			this.markAllFieldsAsTouched();
			this.showErrorToast('Форма содержит ошибки. Проверьте заполнение полей.');

			return;
		}
		this.isSubmitting.set(true);

		try {
			// Получаем данные через сервис
			const formData = this.formChangesService.getFormChanges(
				this.form,
				this.config.formConfig,
			);
			this.formSubmit.emit(formData);
		} catch (error) {
			this.isSubmitting.set(false);
			this.showErrorToast('Произошла ошибка при обработке формы');
			this.formSubmitError.emit({ data: this.getFormData(), error });
		}
	}

	public onCancel(): void {
		this.formCancel.emit();
	}

	public onReset(): void {
		this.form.reset();
		this.formChangesService.resetChangesTracking(this.form);
		this.fieldStateService.updateFormErrors(this.form);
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

	public getFieldErrors(fieldName: string): Record<string, unknown> | null {
		const control = this.form.get(fieldName);
		// Возвращаем ошибки только если поле тронуто
		return control?.touched ? control?.errors : null;
	}

	// Публичный метод для получения изменений (делегируем сервису)
	public getFormChanges(): { values: T; valuesChanges: Partial<T> } {
		return this.formChangesService.getFormChanges(this.form, this.config.formConfig);
	}

	// Метод для сброса отслеживания изменений (делегируем сервису)
	public resetChangesTracking(): void {
		this.formChangesService.resetChangesTracking(this.form);
	}

	// Методы для работы с массивами (делегируем сервису)
	public addArrayItem(fieldName: string): void {
		const fieldConfig = this.getFieldConfig(fieldName);
		if (!fieldConfig) return;
		this.arrayFieldService.addArrayItem(fieldName, fieldConfig, this.form);
		this.cdr.detectChanges();
	}

	public addStringArrayItem(fieldName: string): void {
		const fieldConfig = this.getFieldConfig(fieldName);
		if (!fieldConfig) return;
		this.arrayFieldService.addStringArrayItem(fieldName, fieldConfig, this.form);
		this.cdr.detectChanges();
	}

	public removeStringArrayItem(fieldName: string, index: number): void {
		this.arrayFieldService.removeStringArrayItem(fieldName, index, this.form);
		this.cdr.detectChanges();
	}

	public updateStringArrayItem(fieldName: string, index: number, value: string): void {
		this.arrayFieldService.updateStringArrayItem(fieldName, index, value, this.form);
	}

	public onStringArrayInputChange(fieldName: string, index: number, event: Event): void {
		const target = event.target as HTMLInputElement;
		if (target) {
			this.updateStringArrayItem(fieldName, index, target.value);
		}
	}

	public getStringArrayItems(fieldName: string): string[] {
		return this.arrayFieldService.getStringArrayItems(fieldName, this.form);
	}

	public getStringArrayItemsDisplay(fieldName: string): string {
		return this.arrayFieldService.getStringArrayItemsDisplay(fieldName, this.form);
	}

	public isStringArrayFieldMaxReached(fieldName: string): boolean {
		const stringArrayConfig = this.getStringArrayFieldConfig(fieldName);
		return this.arrayFieldService.isStringArrayFieldMaxReached(
			fieldName,
			stringArrayConfig,
			this.form,
		);
	}

	public removeArrayItem(fieldName: string, index: number): void {
		this.arrayFieldService.removeArrayItem(fieldName, index, this.form);
		this.cdr.detectChanges();
	}

	public getArrayItems(fieldName: string): unknown[] {
		return this.arrayFieldService.getArrayItems(fieldName, this.form);
	}

	public getArrayItemFormConfig(fieldName: string, item: unknown): FormBaseConfig {
		const fieldConfig = this.getFieldConfig(fieldName);
		if (!fieldConfig) {
			throw new Error(`Field ${fieldName} configuration not found`);
		}
		return this.arrayFieldService.getArrayItemFormConfig(
			fieldName,
			fieldConfig,
			item,
			this.apolloClient,
		);
	}

	public isArrayField(fieldName: string): boolean {
		const config = this.getFieldConfig(fieldName);
		return this.isArrayFieldConfig(config);
	}

	public isStringArrayField(fieldName: string): boolean {
		const config = this.getFieldConfig(fieldName);
		return this.isStringArrayFieldConfig(config);
	}

	public isStringField(config: FormFieldConfig | undefined): boolean {
		return (
			config?.datatype === 'string' ||
			config?.datatype === 'email' ||
			config?.datatype === 'number'
		);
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
	public onArrayItemSubmit(
		fieldName: string,
		index: number,
		data: FormSubmitEvent<Record<string, unknown>>,
	): void {
		// Обновляем данные в родительской форме
		const currentArray = this.form.get(fieldName)?.value || [];
		currentArray[index] = data.values;
		this.form.get(fieldName)?.setValue([...currentArray]);
	}

	public onArrayItemValueChange(fieldName: string, index: number, value: unknown): void {
		// Синхронизируем значение вложенной формы с массивом в родительской форме
		const currentArray = this.form.get(fieldName)?.value || [];
		if (JSON.stringify(currentArray[index]) !== JSON.stringify(value)) {
			const updatedArray = [...currentArray];
			updatedArray[index] = value;
			// emitEvent=true нужен, чтобы changedFields корректно фиксировал изменение массива
			// и update-mutation получала актуальные valuesChanges.
			this.form.get(fieldName)?.setValue(updatedArray, { emitEvent: true });
			this.form.get(fieldName)?.markAsDirty();
		}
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

	public onArrayTemplateInit(
		fieldName: string,
		index: number,
		template: TemplateRef<unknown>,
	): void {
		this.arrayFieldService.onArrayTemplateInit(fieldName, index, template);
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

	public getArrayTemplate(fieldName: string, index: number): TemplateRef<unknown> | null {
		return this.arrayTemplates()[fieldName]?.[index] || null;
	}

	public isArrayFieldMaxReached(fieldName: string): boolean {
		const arrayConfig = this.getArrayFieldConfig(fieldName);
		return this.arrayFieldService.isArrayFieldMaxReached(fieldName, arrayConfig, this.form);
	}

	public getArrayItemFields(fieldName: string): string[] {
		const arrayConfig = this.getArrayFieldConfig(fieldName);
		return this.arrayFieldService.getArrayItemFields(arrayConfig);
	}

	public getArrayItemDisplay(fieldName: string, item: unknown): string {
		const arrayConfig = this.getArrayFieldConfig(fieldName);
		return this.arrayFieldService.getArrayItemDisplay(fieldName, item, arrayConfig);
	}

	public getArrayItemsDisplay(fieldName: string): string {
		const arrayConfig = this.getArrayFieldConfig(fieldName);
		return this.arrayFieldService.getArrayItemsDisplay(fieldName, arrayConfig, this.form);
	}

	// Обработка поиска (делегируем сервисам)
	public onSearchRequest(event: SearchEvent): void {
		const fieldConfig = this.getFieldConfig(event.fieldName);

		if (!fieldConfig?.dynamicData) return;

		const dynamicData = fieldConfig.dynamicData;

		// Обрабатываем callback-функции
		if (dynamicData.type === 'callback' && dynamicData.callbackConfig) {
			this.dynamicDataService.handleCallbackSearch(
				event.fieldName,
				event.searchTerm,
				dynamicData.callbackConfig,
				(fieldName, options) =>
					this.fieldStateService.updateFieldOptions(fieldName, options),
				(fieldName, isLoading) =>
					this.fieldStateService.setFieldLoading(fieldName, isLoading, this.form),
			);
			return;
		}

		// Прокидываем событие наверх для других типов (GraphQL, service и т.д.)
		this.searchRequest.emit(event);
	}

	// Оптимизированные методы для доступа к computed signals в шаблоне
	public getFieldDataFromMap(fieldName: string): FieldComputedData<FieldValue> | undefined {
		return this.fieldDataMap().get(fieldName);
	}

	public getFieldTypeFromMap(fieldName: string): string {
		return this.fieldTypeMap().get(fieldName) || 'other';
	}

	public getArrayItemsFromMap(fieldName: string): unknown[] {
		return this.arrayItemsMap().get(fieldName) || [];
	}

	public getStringArrayItemsFromMap(fieldName: string): string[] {
		return this.stringArrayItemsMap().get(fieldName) || [];
	}

	public getArrayConfigFromMap(fieldName: string): ArrayFieldConfig | undefined {
		const config = this.arrayConfigsMap().get(fieldName);
		return config && 'itemFormConfig' in config ? (config as ArrayFieldConfig) : undefined;
	}

	public getStringArrayConfigFromMap(fieldName: string): StringArrayFieldConfig | undefined {
		const config = this.arrayConfigsMap().get(fieldName);
		return config && !('itemFormConfig' in config)
			? (config as StringArrayFieldConfig)
			: undefined;
	}

	public isMaxReachedFromMap(fieldName: string): boolean {
		return this.maxReachedMap().get(fieldName) || false;
	}

	public getArrayTemplateFromMap(fieldName: string): TemplateRef<unknown> | undefined {
		return this.arrayTemplatesMap().get(fieldName);
	}

	public isFieldTypeArray(fieldName: string): boolean {
		return this.getFieldTypeFromMap(fieldName) === 'array';
	}

	public isFieldTypeStringArray(fieldName: string): boolean {
		return this.getFieldTypeFromMap(fieldName) === 'stringArray';
	}

	public isFieldTypeString(fieldName: string): boolean {
		return this.getFieldTypeFromMap(fieldName) === 'string';
	}

	public isFieldTypeConstraint(fieldName: string): boolean {
		return this.getFieldTypeFromMap(fieldName) === 'constraint';
	}

	public isFieldTypeConstraintArray(fieldName: string): boolean {
		return this.getFieldTypeFromMap(fieldName) === 'constraintArray';
	}

	public isFieldTypeBoolean(fieldName: string): boolean {
		return this.getFieldTypeFromMap(fieldName) === 'boolean';
	}

	public isFieldTypePhotoUpload(fieldName: string): boolean {
		return this.getFieldTypeFromMap(fieldName) === 'photoUpload';
	}

	public hasValidField(fieldName: string): boolean {
		return this.validFieldNames().includes(fieldName);
	}

	// Методы для работы с toast уведомлениями
	public showSuccessToast(message?: string): void {
		const successMessage =
			message || this.config.toastConfig?.successMessage || 'Данные успешно сохранены';

		this.messageService.add({
			severity: 'success',
			summary: 'Успех',
			detail: successMessage,
			life: 3000,
		});
	}

	public showErrorToast(message?: string): void {
		const errorMessage =
			message ||
			this.config.toastConfig?.errorMessage ||
			'Произошла ошибка при сохранении данных';

		this.messageService.add({
			severity: 'error',
			summary: 'Ошибка',
			detail: errorMessage,
			life: 5000,
		});
	}

	public showInfoToast(message: string): void {
		this.messageService.add({
			severity: 'info',
			summary: 'Информация',
			detail: message,
			life: 3000,
		});
	}

	public showWarningToast(message: string): void {
		this.messageService.add({
			severity: 'warn',
			summary: 'Предупреждение',
			detail: message,
			life: 4000,
		});
	}

	// Метод для обработки успешного завершения операции
	public handleSubmitSuccess(data?: FormSubmitEvent<T>): void {
		this.isSubmitting.set(false);
		const formData = data || this.getFormData();

		// После успешного сохранения считаем текущие значения новым "чистым" состоянием формы.
		// Это нужно, чтобы кнопка "Сохранить" снова блокировалась до следующих изменений.
		if (this.form) {
			this.form.markAsPristine();
			this.form.markAsUntouched();
			this.formChangesService.resetChangesTracking(this.form);
		}

		if (this.config.toastConfig?.showAutoToast !== false) {
			this.showSuccessToast();
		}

		this.formSubmitSuccess.emit(formData);
	}

	// Метод для обработки ошибки операции
	public handleSubmitError(error: unknown, data?: FormSubmitEvent<T>): void {
		this.isSubmitting.set(false);
		const formData = data || this.getFormData();

		if (this.config.toastConfig?.showAutoToast !== false) {
			this.showErrorToast();
		}

		this.formSubmitError.emit({ data: formData, error });
	}

	// Приватный метод для получения данных формы
	private getFormData(): FormSubmitEvent<T> {
		return this.formChangesService.getFormChanges(this.form, this.config.formConfig);
	}
}
