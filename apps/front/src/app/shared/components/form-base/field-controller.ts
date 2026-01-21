import { FormGroup, Validators, ValidatorFn } from '@angular/forms';
import { FormFieldConfig, TypedFormConfig } from './form-builder.interface';
import { FieldStateService } from './services/field-state.service';
import { ConstraintOption } from './types/field.types';

/**
 * FieldController - простое API для управления полями формы из callback'ов
 * Предоставляет методы для изменения значений, состояний и конфигурации полей
 */
export class FieldController<T = Record<string, unknown>> {
	constructor(
		private readonly form: FormGroup,
		private readonly formConfig: TypedFormConfig<T>,
		private readonly fieldStateService: FieldStateService,
	) {}

	/**
	 * Получить текущее значение поля
	 */
	getValue<K extends keyof T>(fieldName: K): T[K] | null {
		return this.form.get(fieldName as string)?.value ?? null;
	}

	/**
	 * Получить все данные формы
	 */
	getFormData(): Partial<T> {
		return this.form.value;
	}

	/**
	 * Установить значение поля
	 */
	setValue<K extends keyof T>(fieldName: K, value: T[K] | null): void {
		const control = this.form.get(fieldName as string);
		if (control) {
			control.setValue(value);
			control.markAsDirty();
		}
	}

	/**
	 * Отключить поле (disabled)
	 */
	disable<K extends keyof T>(fieldName: K): void {
		const control = this.form.get(fieldName as string);
		if (control && control.enabled) {
			control.disable();
			// Обновляем конфиг
			this.updateFieldConfigProperty(fieldName, 'disabled', true);
		}
	}

	/**
	 * Включить поле (enabled)
	 */
	enable<K extends keyof T>(fieldName: K): void {
		const control = this.form.get(fieldName as string);
		if (control && control.disabled) {
			control.enable();
			// Обновляем конфиг
			this.updateFieldConfigProperty(fieldName, 'disabled', false);
		}
	}

	/**
	 * Установить поле только для чтения
	 */
	setReadonly<K extends keyof T>(fieldName: K, readonly: boolean): void {
		this.updateFieldConfigProperty(fieldName, 'readonly', readonly);
	}

	/**
	 * Установить обязательность поля
	 */
	setRequired<K extends keyof T>(fieldName: K, required: boolean): void {
		const control = this.form.get(fieldName as string);
		if (!control) return;

		// Обновляем конфиг
		this.updateFieldConfigProperty(fieldName, 'required', required);

		// Получаем конфигурацию поля для пересборки валидаторов
		const fieldConfig = this.formConfig[fieldName];
		if (!fieldConfig) return;

		// Пересобираем валидаторы на основе обновленной конфигурации
		const validators: ValidatorFn[] = [];

		// Добавляем required валидатор если нужно
		if (required) {
			validators.push(Validators.required);
		}

		// Добавляем остальные валидаторы из конфига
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
		if (fieldConfig.validators && fieldConfig.validators.length > 0) {
			validators.push(...fieldConfig.validators);
		}

		// Устанавливаем валидаторы
		control.setValidators(validators.length > 0 ? validators : null);
		control.updateValueAndValidity();
	}

	/**
	 * Установить placeholder для поля
	 */
	setPlaceholder<K extends keyof T>(fieldName: K, placeholder: string): void {
		this.updateFieldConfigProperty(fieldName, 'placeholder', placeholder);
	}

	/**
	 * Установить min/max для числовых полей
	 */
	setMinMax<K extends keyof T>(fieldName: K, min?: number, max?: number): void {
		if (min !== undefined) {
			this.updateFieldConfigProperty(fieldName, 'min', min);
		}
		if (max !== undefined) {
			this.updateFieldConfigProperty(fieldName, 'max', max);
		}
	}

	/**
	 * Установить опции для constraint полей (select, autocomplete)
	 */
	setOptions<K extends keyof T>(fieldName: K, options: ConstraintOption[]): void {
		// Используем существующий метод из FieldStateService
		this.fieldStateService.updateFieldOptions(fieldName as string, options);
		// Также обновляем в конфиге
		this.updateFieldConfigProperty(fieldName, 'options', options);
	}

	/**
	 * Проверить, отключено ли поле
	 */
	isDisabled<K extends keyof T>(fieldName: K): boolean {
		return this.form.get(fieldName as string)?.disabled ?? false;
	}

	/**
	 * Проверить, обязательно ли поле
	 */
	isRequired<K extends keyof T>(fieldName: K): boolean {
		const config = this.formConfig[fieldName];
		return config?.required ?? false;
	}

	/**
	 * Получить конфигурацию поля
	 */
	getFieldConfig<K extends keyof T>(fieldName: K): FormFieldConfig | undefined {
		return this.formConfig[fieldName];
	}

	/**
	 * Универсальный метод для обновления любого свойства конфигурации поля
	 */
	private updateFieldConfigProperty<K extends keyof T>(
		fieldName: K,
		property: keyof FormFieldConfig,
		value: unknown,
	): void {
		const config = this.formConfig[fieldName];
		if (config) {
			// Используем двойное преобразование через unknown для безопасного обновления свойства
			(config as unknown as Record<string, unknown>)[property as string] = value;
			// Обновляем computed данные для отображения изменений
			this.fieldStateService.updateAllFieldComputedData(this.formConfig, this.form);
		}
	}

	/**
	 * Сбросить поле к начальному значению
	 */
	reset<K extends keyof T>(fieldName: K): void {
		const control = this.form.get(fieldName as string);
		if (control) {
			control.reset();
		}
	}

	/**
	 * Показать/скрыть поле (через установку visible в конфиге)
	 * Примечание: требует поддержки в шаблоне
	 */
	setVisible<K extends keyof T>(fieldName: K, visible: boolean): void {
		this.updateFieldConfigProperty(fieldName, 'visible' as keyof FormFieldConfig, visible);
	}

	/**
	 * Скрыть поле визуально (но оставить его в форме)
	 * Значение скрытого поля попадает в form.value при submit
	 */
	hide<K extends keyof T>(fieldName: K): void {
		this.updateFieldConfigProperty(fieldName, 'hidden', true);
	}

	/**
	 * Показать скрытое поле
	 */
	show<K extends keyof T>(fieldName: K): void {
		this.updateFieldConfigProperty(fieldName, 'hidden', false);
	}

	/**
	 * Проверить, скрыто ли поле
	 */
	isHidden<K extends keyof T>(fieldName: K): boolean {
		const config = this.formConfig[fieldName];
		return config?.hidden ?? false;
	}
}
