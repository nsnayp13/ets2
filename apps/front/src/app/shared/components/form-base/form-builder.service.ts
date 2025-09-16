import { Injectable } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators, ValidatorFn } from '@angular/forms';
import { FormFieldConfig, FormBuilderOptions, TypedFormConfig } from './form-builder.interface';

@Injectable({
	providedIn: 'root',
})
export class FormBuilderService {
	constructor(private readonly formBuilder: FormBuilder) {}

	/**
	 * Создает FormGroup на основе конфигурации
	 */
	buildForm<T = unknown>(options: FormBuilderOptions<T>): FormGroup {
		const controls: { [key: string]: FormControl } = {};

		Object.keys(options.config).forEach(fieldName => {
			const fieldConfig = options.config[fieldName];
			const initialValue = this.getInitialValue(fieldName, options.initialData, fieldConfig);
			const validators = this.buildValidators(fieldConfig);

			controls[fieldName] = new FormControl(initialValue, validators);
		});

		return this.formBuilder.group(controls);
	}

	/**
	 * Типизированная версия для работы с конкретным типом данных
	 */
	buildTypedForm<T>(config: TypedFormConfig<T>, initialData?: T | null): FormGroup {
		const controls: { [key: string]: FormControl } = {};

		Object.keys(config).forEach(fieldName => {
			const fieldConfig = config[fieldName as keyof T];
			const initialValue = this.getInitialValue(fieldName, initialData, fieldConfig);
			const validators = this.buildValidators(fieldConfig);

			controls[fieldName] = new FormControl(initialValue, validators);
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

		return value ?? this.getDefaultValue(fieldConfig);
	}

	/**
	 * Получает значение по умолчанию для типа данных
	 */
	private getDefaultValue(fieldConfig: FormFieldConfig): unknown {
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

		return validators;
	}

	/**
	 * Получает отображаемое значение для constraint поля
	 */
	getDisplayValue(fieldConfig: FormFieldConfig, value: unknown): string {
		if (fieldConfig.datatype !== 'constraint' || !fieldConfig.options || !value) {
			return '';
		}

		const valueKey = fieldConfig.valueKey || 'value';
		const displayKey = fieldConfig.displayKey || 'label';

		const option = fieldConfig.options.find(opt => opt[valueKey as keyof typeof opt] === value);

		return option ? String(option[displayKey as keyof typeof option]) : '';
	}

	/**
	 * Получает опции для constraint поля
	 */
	getOptions(fieldConfig: FormFieldConfig): { value: string | number; label: string }[] {
		if (fieldConfig.datatype !== 'constraint') {
			return [];
		}

		return fieldConfig.options || [];
	}

	/**
	 * Проверяет, является ли поле constraint (select)
	 */
	isConstraintField(fieldConfig: FormFieldConfig): boolean {
		return fieldConfig.datatype === 'constraint';
	}

	/**
	 * Проверяет, является ли поле числовым
	 */
	isNumberField(fieldConfig: FormFieldConfig): boolean {
		return fieldConfig.datatype === 'number';
	}

	/**
	 * Проверяет, является ли поле строковым
	 */
	isStringField(fieldConfig: FormFieldConfig): boolean {
		return ['string', 'email', 'url'].includes(fieldConfig.datatype);
	}

	/**
	 * Получает тип input для HTML
	 */
	getInputType(fieldConfig: FormFieldConfig): 'text' | 'email' | 'number' {
		switch (fieldConfig.datatype) {
			case 'email':
				return 'email';
			case 'number':
				return 'number';
			case 'url':
			case 'date':
			case 'string':
			default:
				return 'text';
		}
	}
}
