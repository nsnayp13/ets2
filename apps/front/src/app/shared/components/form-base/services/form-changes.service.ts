import { Injectable, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { FormFieldConfig, TypedFormConfig } from '../form-builder.interface';

@Injectable()
export class FormChangesService {
	private initialFormValueSignal = signal<Record<string, unknown>>({});
	private changedFieldsSignal = signal<Set<string>>(new Set());

	// Публичные readonly сигналы
	public readonly initialFormValue = this.initialFormValueSignal.asReadonly();
	public readonly changedFields = this.changedFieldsSignal.asReadonly();

	/**
	 * Сохранение начальных значений формы
	 */
	saveInitialFormValue(form: FormGroup): void {
		this.initialFormValueSignal.set({ ...form.value });
		this.changedFieldsSignal.set(new Set());
	}

	/**
	 * Определение измененных полей
	 */
	detectChangedFields(currentValue: Record<string, unknown>, form: FormGroup): void {
		const changedFields = new Set<string>();

		Object.keys(form.controls).forEach(fieldName => {
			const currentFieldValue = currentValue[fieldName];
			const initialFieldValue = this.initialFormValue()[fieldName];

			// Сравниваем значения (с учетом типизации)
			if (!this.valuesEqual(currentFieldValue, initialFieldValue)) {
				changedFields.add(fieldName);
			}
		});

		this.changedFieldsSignal.set(changedFields);
	}

	/**
	 * Получение только измененных значений
	 */
	getChangedValues<T = Record<string, unknown>>(
		form: FormGroup,
		formConfig: TypedFormConfig<T>,
	): Partial<T> {
		const changedValues: Partial<T> = {};

		this.changedFields().forEach(fieldName => {
			const control = form.get(fieldName);
			if (control) {
				// Получаем типизированное значение
				const fieldConfig = formConfig[fieldName as keyof T];
				const typedValue = this.getTypedValue(fieldConfig, control.value);
				(changedValues as Record<string, unknown>)[fieldName] = typedValue;
			}
		});

		return changedValues;
	}

	/**
	 * Получение полных данных формы и изменений
	 */
	getFormChanges<T = Record<string, unknown>>(
		form: FormGroup,
		formConfig: TypedFormConfig<T>,
	): { values: T; valuesChanges: Partial<T> } {
		return {
			values: form.value,
			valuesChanges: this.getChangedValues(form, formConfig),
		};
	}

	/**
	 * Проверка наличия изменений в форме
	 */
	hasChanges(): boolean {
		return this.changedFields().size > 0;
	}

	/**
	 * Проверка, изменилось ли конкретное поле
	 */
	isFieldChanged(fieldName: string): boolean {
		return this.changedFields().has(fieldName);
	}

	/**
	 * Сброс отслеживания изменений
	 */
	resetChangesTracking(form: FormGroup): void {
		this.changedFieldsSignal.set(new Set());
		this.saveInitialFormValue(form);
	}

	/**
	 * Сравнение значений с учетом типизации
	 */
	private valuesEqual(val1: unknown, val2: unknown): boolean {
		// Учитываем типизацию при сравнении
		if (val1 === val2) return true;
		if (val1 == null && val2 == null) return true;
		if (val1 == null || val2 == null) return false;

		// Для чисел сравниваем как числа
		if (typeof val1 === 'number' && typeof val2 === 'number') {
			return val1 === val2;
		}

		// Для массивов делаем глубокое сравнение
		if (Array.isArray(val1) && Array.isArray(val2)) {
			if (val1.length !== val2.length) return false;
			return val1.every((item, index) => this.valuesEqual(item, val2[index]));
		}

		// Для объектов делаем глубокое сравнение
		if (typeof val1 === 'object' && typeof val2 === 'object') {
			const keys1 = Object.keys(val1 as Record<string, unknown>);
			const keys2 = Object.keys(val2 as Record<string, unknown>);

			if (keys1.length !== keys2.length) return false;

			return keys1.every(key =>
				this.valuesEqual(
					(val1 as Record<string, unknown>)[key],
					(val2 as Record<string, unknown>)[key],
				),
			);
		}

		// Для строк сравниваем как строки
		return String(val1) === String(val2);
	}

	/**
	 * Получение типизированного значения
	 */
	private getTypedValue(fieldConfig: FormFieldConfig | undefined, value: unknown): unknown {
		if (value === null || value === undefined) return null;
		if (!fieldConfig) return value;

		switch (fieldConfig.datatype) {
			case 'number':
				return Number(value);
			case 'boolean':
				return Boolean(value);
			case 'array':
			case 'string-array':
				return Array.isArray(value) ? value : [];
			default:
				return value;
		}
	}

	/**
	 * Получение списка измененных полей как массив
	 */
	getChangedFieldsList(): string[] {
		return Array.from(this.changedFields());
	}

	/**
	 * Установка поля как измененное
	 */
	markFieldAsChanged(fieldName: string): void {
		this.changedFieldsSignal.update(fields => {
			const newFields = new Set(fields);
			newFields.add(fieldName);
			return newFields;
		});
	}

	/**
	 * Удаление поля из списка измененных
	 */
	unmarkFieldAsChanged(fieldName: string): void {
		this.changedFieldsSignal.update(fields => {
			const newFields = new Set(fields);
			newFields.delete(fieldName);
			return newFields;
		});
	}

	/**
	 * Сброс всех состояний
	 */
	reset(): void {
		this.initialFormValueSignal.set({});
		this.changedFieldsSignal.set(new Set());
	}
}
