import { Injectable, signal, computed, inject } from '@angular/core';
import { FormGroup, AbstractControl } from '@angular/forms';
import { FieldState, FieldComputedData, FieldValue, ConstraintOption } from '../types/field.types';
import { FormFieldConfig, TypedFormConfig } from '../form-builder.interface';
import { FormBuilderService } from '../form-builder.service';
import { CustomValidatorErrorMessages } from '../validators/custom-validators';

@Injectable()
export class FieldStateService {
	private readonly formBuilderService = inject(FormBuilderService);
	private fieldStatesSignal = signal<Record<string, FieldState>>({});
	private fieldComputedDataSignal = signal<Record<string, FieldComputedData>>({});
	private formErrorsSignal = signal<Record<string, string>>({});

	// Публичные readonly сигналы
	public readonly fieldStates = this.fieldStatesSignal.asReadonly();
	public readonly fieldComputedData = this.fieldComputedDataSignal.asReadonly();
	public readonly formErrors = this.formErrorsSignal.asReadonly();

	// Computed свойства
	public readonly isAnyFieldLoading = computed(() =>
		Object.values(this.fieldStates()).some(state => state.isLoading),
	);

	/**
	 * Инициализация состояний полей
	 */
	initializeFieldStates<T = Record<string, unknown>>(
		formConfig: TypedFormConfig<T>,
		form: FormGroup,
	): void {
		const states: Record<string, FieldState> = {};

		Object.keys(formConfig).forEach(fieldName => {
			const fieldConfig = formConfig[fieldName as keyof T];
			const control = form.get(fieldName);

			states[fieldName] = {
				config: fieldConfig,
				options: this.formBuilderService.getOptions(fieldConfig),
				isLoading: false,
				value: this.getTypedValue(fieldConfig, control?.value),
				errors: control?.errors || null,
				touched: control?.touched || false,
				dirty: control?.dirty || false,
				loadingText: 'Загрузка...',
				emptyText: 'Нет данных',
			};
		});

		this.fieldStatesSignal.set(states);
	}

	/**
	 * Инициализация computed данных для полей
	 */
	initializeFieldComputedData<T = Record<string, unknown>>(
		formConfig: TypedFormConfig<T>,
		form: FormGroup,
	): void {
		const computedData: Record<string, FieldComputedData> = {};

		Object.keys(formConfig).forEach(fieldName => {
			const fieldConfig = formConfig[fieldName as keyof T];
			const state = this.getFieldState(fieldName);
			const control = form.get(fieldName);

			computedData[fieldName] = this.createFieldComputedData(
				fieldName,
				fieldConfig,
				state,
				control,
			);
		});

		this.fieldComputedDataSignal.set(computedData);
	}

	/**
	 * Создание computed данных для конкретного поля
	 */
	private createFieldComputedData(
		fieldName: string,
		fieldConfig: FormFieldConfig,
		state: FieldState | undefined,
		control: AbstractControl | null,
	): FieldComputedData {
		const controlValue = control?.value;
		const typedValue = this.getTypedValue(fieldConfig, controlValue);

		let inputType: 'text' | 'email' | 'number' = 'text';
		if (fieldConfig?.datatype === 'number') {
			inputType = 'number';
		} else if (fieldConfig?.datatype === 'email') {
			inputType = 'email';
		}

		return {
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
			displayValue: this.getDisplayValue(fieldName, typedValue, fieldConfig),
			placeholderText: this.getPlaceholderText(fieldConfig),
			control: control,
			typedValue: typedValue,
			// Поддержка масок
			hasMask: !!fieldConfig?.mask,
			mask: fieldConfig?.mask,
			slotChar: fieldConfig?.slotChar || '_',
			unmask: fieldConfig?.unmask ?? false,
		};
	}

	/**
	 * Получение состояния поля
	 */
	getFieldState(fieldName: string): FieldState | undefined {
		return this.fieldStates()[fieldName];
	}

	/**
	 * Получение computed данных поля
	 */
	getFieldComputedData(fieldName: string): FieldComputedData | undefined {
		return this.fieldComputedData()[fieldName];
	}

	/**
	 * Обновление опций поля
	 */
	updateFieldOptions(fieldName: string, options: ConstraintOption[]): void {
		this.fieldStatesSignal.update(states => ({
			...states,
			[fieldName]: {
				...states[fieldName],
				options,
			},
		}));

		this.updateFieldComputedDataForField(fieldName);
	}

	/**
	 * Установка состояния загрузки поля
	 */
	setFieldLoading(fieldName: string, isLoading: boolean, form?: FormGroup): void {
		this.fieldStatesSignal.update(states => ({
			...states,
			[fieldName]: {
				...states[fieldName],
				isLoading,
			},
		}));

		this.updateFieldComputedDataForField(fieldName);

		// Обновляем состояние disabled для контрола
		if (form) {
			this.updateFieldDisabledState(fieldName, form);
		}
	}

	/**
	 * Управление состоянием disabled для контрола в зависимости от загрузки
	 */
	updateFieldDisabledState(fieldName: string, form: FormGroup): void {
		const control = form.get(fieldName);
		const fieldState = this.fieldStates()[fieldName];

		if (!control || !fieldState) return;

		const shouldBeDisabled = fieldState.config.disabled || fieldState.isLoading;

		if (shouldBeDisabled && control.enabled) {
			control.disable();
		} else if (!shouldBeDisabled && control.disabled) {
			control.enable();
		}
	}

	/**
	 * Обновление всех computed данных полей
	 */
	updateAllFieldComputedData<T = Record<string, unknown>>(
		formConfig: TypedFormConfig<T>,
		form: FormGroup,
	): void {
		// Обновляем значения в fieldStates
		this.fieldStatesSignal.update(states => {
			const newStates = { ...states };
			Object.keys(newStates).forEach(fieldName => {
				const control = form.get(fieldName);
				const fieldConfig = formConfig[fieldName as keyof T];
				newStates[fieldName] = {
					...newStates[fieldName],
					value: this.getTypedValue(fieldConfig, control?.value),
					errors: control?.errors || null,
					touched: control?.touched || false,
					dirty: control?.dirty || false,
				};
			});
			return newStates;
		});

		// Обновляем computed данные
		this.fieldComputedDataSignal.update(data => {
			const newData = { ...data };
			Object.keys(newData).forEach(fieldName => {
				const fieldConfig = formConfig[fieldName as keyof T];
				const state = this.getFieldState(fieldName);
				const control = form.get(fieldName);

				newData[fieldName] = this.createFieldComputedData(
					fieldName,
					fieldConfig,
					state,
					control,
				);
			});
			return newData;
		});
	}

	/**
	 * Обновление computed данных для конкретного поля
	 */
	private updateFieldComputedDataForField(fieldName: string): void {
		this.fieldComputedDataSignal.update(data => {
			const currentData = data[fieldName];
			if (!currentData) return data;

			const state = this.getFieldState(fieldName);
			const control = currentData.control;
			const typedValue = this.getTypedValue(currentData.config, control?.value);

			return {
				...data,
				[fieldName]: {
					...currentData,
					options: state?.options || [],
					isLoading: state?.isLoading || false,
					hasError: !!(control && control.errors && (control.dirty || control.touched)),
					errorMessage: this.getErrorMessage(fieldName),
					displayValue: this.getDisplayValue(fieldName, typedValue, currentData.config),
					typedValue: typedValue,
					// Поддержка масок
					hasMask: !!currentData.config?.mask,
					mask: currentData.config?.mask,
					slotChar: currentData.config?.slotChar || '_',
					unmask: currentData.config?.unmask ?? false,
				},
			};
		});
	}

	/**
	 * Обновление ошибок формы
	 */
	updateFormErrors(form: FormGroup): void {
		const errors: Record<string, string> = {};

		Object.keys(form.controls).forEach(key => {
			const control = form.get(key);
			if (control && control.errors && (control.dirty || control.touched)) {
				errors[key] = this.getControlErrorMessage(control);
			}
		});

		this.formErrorsSignal.set(errors);
	}

	/**
	 * Получение сообщения об ошибке поля
	 */
	private getErrorMessage(fieldName: string): string {
		return this.formErrors()[fieldName] || '';
	}

	/**
	 * Получение сообщения об ошибке из FormControl
	 */
	private getControlErrorMessage(control: AbstractControl): string {
		const errors = control.errors;
		if (!errors) return '';

		// Сначала проверяем кастомные валидаторы
		for (const errorKey of Object.keys(errors)) {
			if (this.isCustomValidatorError(errorKey)) {
				return CustomValidatorErrorMessages.getErrorMessage(errorKey, errors[errorKey]);
			}
		}

		// Затем обрабатываем стандартные валидаторы Angular
		if (errors['required']) {
			return 'Это поле обязательно для заполнения';
		}
		if (errors['minlength']) {
			return `Минимальная длина: ${errors['minlength'].requiredLength} символов`;
		}
		if (errors['maxlength']) {
			return `Максимальная длина: ${errors['maxlength'].requiredLength} символов`;
		}
		if (errors['min']) {
			return `Минимальное значение: ${errors['min'].min}`;
		}
		if (errors['max']) {
			return `Максимальное значение: ${errors['max'].max}`;
		}
		if (errors['email']) {
			return 'Введите корректный email адрес';
		}
		if (errors['pattern']) {
			return 'Значение не соответствует требуемому формату';
		}

		return 'Некорректное значение поля';
	}

	/**
	 * Проверяет, является ли ошибка кастомным валидатором
	 */
	private isCustomValidatorError(errorKey: string): boolean {
		const customErrors = [
			'positiveNumber',
			'range',
			'multipleOf',
			'uniqueName',
			'validCode1C',
			'percentage',
			'coefficient',
			'minSum',
			'potentialMin',
			'emailExists',
			'phoneExists',
		];
		return customErrors.includes(errorKey);
	}

	/**
	 * Получение типизированного значения
	 */
	private getTypedValue(fieldConfig: FormFieldConfig | undefined, value: unknown): FieldValue {
		if (value === null || value === undefined) {
			// Для constraint-array полей возвращаем пустой массив вместо null
			if (fieldConfig?.datatype === 'constraint-array') {
				return [];
			}
			return null;
		}
		if (!fieldConfig) return value as FieldValue;

		switch (fieldConfig.datatype) {
			case 'number':
				return Number(value);
			case 'boolean':
				return Boolean(value);
			case 'constraint-array':
				// Убеждаемся, что значение - это массив
				return Array.isArray(value) ? value : [];
			default:
				return value as FieldValue;
		}
	}

	/**
	 * Получение отображаемого значения поля
	 */
	private getDisplayValue(
		fieldName: string,
		typedValue: FieldValue,
		fieldConfig: FormFieldConfig | undefined,
	): string {
		if (typedValue === null || typedValue === undefined) return '';

		// Обработка constraint-array полей (multiselect)
		if (this.isConstraintArrayFieldConfig(fieldConfig)) {
			// Получаем актуальные опции из состояния
			const currentState = this.fieldStates();
			const options = currentState[fieldName]?.options || [];

			if (!Array.isArray(typedValue) || typedValue.length === 0) {
				return '';
			}

			// Получаем метки для выбранных значений
			const selectedOptions = options.filter(opt => {
				return typedValue.includes(opt.value);
			});

			if (selectedOptions.length === 0) {
				return '';
			}

			const count = selectedOptions.length;
			const labels = selectedOptions.map(opt => opt.label);

			// Отображаем все элементы с количеством в начале
			return `(${count}) ${labels.join(', ')}`;
		}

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

	/**
	 * Получение текста placeholder для поля
	 */
	private getPlaceholderText(fieldConfig: FormFieldConfig | undefined): string {
		return (
			fieldConfig?.placeholder ||
			(this.isConstraintFieldConfig(fieldConfig) ? 'Выберите вариант' : 'Введите значение')
		);
	}

	/**
	 * Проверка, является ли поле constraint полем
	 */
	private isConstraintFieldConfig(fieldConfig: FormFieldConfig | undefined): boolean {
		return fieldConfig?.datatype === 'constraint';
	}

	/**
	 * Проверка, является ли поле constraint-array полем
	 */
	private isConstraintArrayFieldConfig(fieldConfig: FormFieldConfig | undefined): boolean {
		return fieldConfig?.datatype === 'constraint-array';
	}

	/**
	 * Проверка, является ли поле boolean полем
	 */
	private isBooleanFieldConfig(fieldConfig: FormFieldConfig | undefined): boolean {
		return fieldConfig?.datatype === 'boolean';
	}

	/**
	 * Сброс всех состояний
	 */
	reset(): void {
		this.fieldStatesSignal.set({});
		this.fieldComputedDataSignal.set({});
		this.formErrorsSignal.set({});
	}
}
