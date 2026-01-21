import { Injectable, inject } from '@angular/core';
import {
	FormBuilder,
	FormControl,
	FormGroup,
	Validators,
	ValidatorFn,
	AsyncValidatorFn,
} from '@angular/forms';
import { FormFieldConfig, TypedFormConfig } from './form-builder.interface';

@Injectable({
	providedIn: 'root',
})
export class FormBuilderService {
	private readonly formBuilder = inject(FormBuilder);

	// Удален неиспользуемый метод buildForm - используется только buildTypedForm

	/**
	 * Типизированная версия для работы с конкретным типом данных
	 */
	buildTypedForm<T>(config: TypedFormConfig<T>, initialData?: T | null): FormGroup {
		const controls: { [key: string]: FormControl } = {};

		Object.keys(config).forEach(fieldName => {
			const fieldConfig = config[fieldName as keyof T];
			const initialValue = this.getInitialValue(fieldName, initialData, fieldConfig);
			const validators = this.buildValidators(fieldConfig);
			const asyncValidators = this.buildAsyncValidators(fieldConfig);

			// Создаем FormControl с учетом disabled состояния
			const control = new FormControl(
				{
					value: initialValue,
					disabled: fieldConfig.disabled || false,
				},
				{
					validators,
					asyncValidators: asyncValidators.length > 0 ? asyncValidators : null,
				},
			);

			controls[fieldName] = control;
		});

		return this.formBuilder.group(controls);
	}

	/**
	 * Получает начальное значение для поля
	 */
	private getInitialValue(
		fieldName: string,
		initialData: unknown,
		fieldConfig: FormFieldConfig,
	): unknown {
		if (!initialData) {
			return this.getDefaultValue(fieldConfig);
		}

		const value = (initialData as Record<string, unknown>)[fieldName];

		// Для constraint полей берем valueKey
		if (
			fieldConfig.datatype === 'constraint' &&
			fieldConfig.valueKey &&
			value &&
			typeof value === 'object'
		) {
			return (value as Record<string, unknown>)[fieldConfig.valueKey];
		}

		// Для boolean полей нужна специальная обработка
		if (fieldConfig.datatype === 'boolean') {
			// Если значение явно false, то возвращаем false
			if (value === false) return false;
			// Если значение явно true, то возвращаем true
			if (value === true) return true;
			// Если null/undefined, то возвращаем дефолт (false)
			return this.getDefaultValue(fieldConfig);
		}

		return value ?? this.getDefaultValue(fieldConfig);
	}

	/**
	 * Получает значение по умолчанию для типа данных
	 */
	private getDefaultValue(fieldConfig: FormFieldConfig): unknown {
		// Если указано defaultValue, используем его
		if (fieldConfig.defaultValue !== undefined) {
			return fieldConfig.defaultValue;
		}

		switch (fieldConfig.datatype) {
			case 'string':
			case 'email':
			case 'url':
				return '';
			case 'number':
				return 0;
			case 'boolean':
				return false;
			case 'date':
				return null;
			case 'constraint':
				return null;
			case 'constraint-array':
				return [];
			case 'array':
				return [];
			case 'string-array':
				return [];
			case 'photo-upload':
				// Для photo-upload возвращаем null для одиночного файла или [] для множественного
				return fieldConfig.photoUploadConfig?.multiple ? [] : null;
			default:
				return null;
		}
	}

	/**
	 * Строит массив валидаторов на основе конфигурации поля
	 */
	private buildValidators(fieldConfig: FormFieldConfig): ValidatorFn[] {
		const validators: ValidatorFn[] = [];

		if (fieldConfig.required) {
			validators.push(Validators.required);
		}

		if (fieldConfig.minLength !== undefined) {
			validators.push(Validators.minLength(fieldConfig.minLength));
		}

		if (fieldConfig.maxLength !== undefined) {
			validators.push(Validators.maxLength(fieldConfig.maxLength));
		}

		if (fieldConfig.min !== undefined) {
			validators.push(Validators.min(fieldConfig.min));
		}

		if (fieldConfig.max !== undefined) {
			validators.push(Validators.max(fieldConfig.max));
		}

		if (fieldConfig.pattern) {
			validators.push(Validators.pattern(fieldConfig.pattern));
		}

		if (fieldConfig.datatype === 'email') {
			validators.push(Validators.email);
		}

		// Добавляем кастомные валидаторы
		if (fieldConfig.validators && fieldConfig.validators.length > 0) {
			validators.push(...fieldConfig.validators);
		}

		return validators;
	}

	/**
	 * Строит массив асинхронных валидаторов на основе конфигурации поля
	 */
	private buildAsyncValidators(fieldConfig: FormFieldConfig): AsyncValidatorFn[] {
		const asyncValidators: AsyncValidatorFn[] = [];

		// Добавляем кастомные асинхронные валидаторы
		if (fieldConfig.asyncValidators && fieldConfig.asyncValidators.length > 0) {
			asyncValidators.push(...fieldConfig.asyncValidators);
		}

		return asyncValidators;
	}

	// Удален неиспользуемый метод getDisplayValue - логика перенесена в FormBaseComponent

	/**
	 * Получает опции для constraint и constraint-array полей
	 */
	getOptions(fieldConfig: FormFieldConfig): { value: string | number; label: string }[] {
		if (fieldConfig.datatype !== 'constraint' && fieldConfig.datatype !== 'constraint-array') {
			return [];
		}

		return fieldConfig.options || [];
	}

	// Удалены неиспользуемые методы - логика перенесена в FormBaseComponent:
	// - isConstraintField, isNumberField, isStringField, isArrayField, isStringArrayField
	// - getInputType - логика встроена в FormBaseComponent
}
