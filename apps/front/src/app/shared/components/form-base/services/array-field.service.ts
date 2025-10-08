import { Injectable, signal, TemplateRef } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ApolloClient } from '@apollo/client';

import {
	ArrayFieldConfig,
	StringArrayFieldConfig,
	FormFieldConfig,
} from '../form-builder.interface';
import { FormBuilderService } from '../form-builder.service';
import { FormBaseConfig } from '../form-base.component';

@Injectable()
export class ArrayFieldService {
	// Сигнал для шаблонов массивов
	private arrayTemplatesSignal = signal<Record<string, Record<number, TemplateRef<unknown>>>>({});

	// Сигнал для принудительного обновления состояния кнопок
	private buttonStateUpdateSignal = signal<number>(0);

	// Публичные readonly сигналы
	public readonly arrayTemplates = this.arrayTemplatesSignal.asReadonly();
	public readonly buttonStateUpdate = this.buttonStateUpdateSignal.asReadonly();

	constructor(private readonly formBuilderService: FormBuilderService) {}

	/**
	 * Добавление элемента в массив объектов
	 */
	addArrayItem(fieldName: string, fieldConfig: FormFieldConfig, form: FormGroup): void {
		if (!fieldConfig?.arrayConfig) return;

		// Создаем новый пустой элемент
		const newItem = this.formBuilderService.buildTypedForm(
			fieldConfig.arrayConfig.itemFormConfig,
			null,
		).value;

		// Добавляем в массив
		const currentArray = form.get(fieldName)?.value || [];
		form.get(fieldName)?.setValue([...currentArray, newItem]);
	}

	/**
	 * Удаление элемента из массива объектов
	 */
	removeArrayItem(fieldName: string, index: number, form: FormGroup): void {
		const currentArray = form.get(fieldName)?.value || [];
		const newArray = currentArray.filter((_: unknown, i: number) => i !== index);
		form.get(fieldName)?.setValue([...newArray]);

		// Пересчитываем индексы шаблонов
		this.arrayTemplatesSignal.update(templates => {
			const newTemplates = { ...templates };
			if (newTemplates[fieldName]) {
				const fieldTemplates = newTemplates[fieldName];
				const reindexedTemplates: Record<number, TemplateRef<unknown>> = {};

				// Пересчитываем индексы: все шаблоны после удаленного сдвигаются на -1
				Object.keys(fieldTemplates).forEach(key => {
					const oldIndex = Number(key);
					if (oldIndex < index) {
						// Шаблоны до удаленного остаются на своих местах
						reindexedTemplates[oldIndex] = fieldTemplates[oldIndex];
					} else if (oldIndex > index) {
						// Шаблоны после удаленного сдвигаются на -1
						reindexedTemplates[oldIndex - 1] = fieldTemplates[oldIndex];
					}
					// oldIndex === index - удаляется, не копируем
				});

				newTemplates[fieldName] = reindexedTemplates;
			}
			return newTemplates;
		});
	}

	/**
	 * Получение элементов массива
	 */
	getArrayItems(fieldName: string, form: FormGroup): unknown[] {
		return form.get(fieldName)?.value || [];
	}

	/**
	 * Получение конфигурации формы для элемента массива
	 */
	getArrayItemFormConfig(
		fieldName: string,
		fieldConfig: FormFieldConfig,
		item: unknown,
		apolloClient?: ApolloClient,
	): FormBaseConfig {
		if (!fieldConfig?.arrayConfig) {
			throw new Error(`Field ${fieldName} is not an array field`);
		}

		return {
			formConfig: fieldConfig.arrayConfig.itemFormConfig,
			initialData: item as Record<string, unknown> | null,
			submitButtonText: 'Сохранить',
			cancelButtonText: 'Отмена',
			showResetButton: false,
			hideActionButtons: true,
			apolloClient: apolloClient,
		};
	}

	/**
	 * Проверка максимального количества элементов в массиве
	 */
	isArrayFieldMaxReached(
		fieldName: string,
		arrayConfig: ArrayFieldConfig | undefined,
		form: FormGroup,
	): boolean {
		if (!arrayConfig?.maxItems) return false;

		// Получаем актуальную длину напрямую из формы
		const control = form.get(fieldName);
		const currentArray = control?.value || [];
		const currentLength = currentArray.length;

		return currentLength >= arrayConfig.maxItems;
	}

	/**
	 * Получение полей элемента массива
	 */
	getArrayItemFields(arrayConfig: ArrayFieldConfig | undefined): string[] {
		if (!arrayConfig) return [];
		return Object.keys(arrayConfig.itemFormConfig);
	}

	/**
	 * Получение отображаемого значения элемента массива
	 */
	getArrayItemDisplay(
		fieldName: string,
		item: unknown,
		arrayConfig: ArrayFieldConfig | undefined,
	): string {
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

		if (displayFields.length > 0 && item && typeof item === 'object') {
			const firstField = displayFields[0];
			const value = (item as Record<string, unknown>)[firstField];
			return value ? String(value) : '';
		}

		// Если ничего не найдено, возвращаем ID или индекс
		if (item && typeof item === 'object' && 'id' in item) {
			return item['id'] ? String(item['id']) : 'Элемент';
		}
		return 'Элемент';
	}

	/**
	 * Получение отображения всех элементов массива
	 */
	getArrayItemsDisplay(
		fieldName: string,
		arrayConfig: ArrayFieldConfig | undefined,
		form: FormGroup,
	): string {
		const items = this.getArrayItems(fieldName, form);
		if (items.length === 0) return 'Нет элементов';

		const displays = items.map(item => this.getArrayItemDisplay(fieldName, item, arrayConfig));
		return displays.join(', ');
	}

	// === МЕТОДЫ ДЛЯ МАССИВОВ СТРОК ===

	/**
	 * Добавление элемента в массив строк
	 */
	addStringArrayItem(fieldName: string, fieldConfig: FormFieldConfig, form: FormGroup): void {
		if (!fieldConfig?.stringArrayConfig) return;

		// Добавляем пустую строку в массив
		const currentArray = form.get(fieldName)?.value || [];
		form.get(fieldName)?.setValue([...currentArray, '']);

		// Принудительно обновляем состояние кнопок
		this.buttonStateUpdateSignal.update(val => val + 1);
	}

	/**
	 * Удаление элемента из массива строк
	 */
	removeStringArrayItem(fieldName: string, index: number, form: FormGroup): void {
		const currentArray = form.get(fieldName)?.value || [];
		const newArray = currentArray.filter((_: unknown, i: number) => i !== index);
		form.get(fieldName)?.setValue([...newArray]);

		// Принудительно обновляем состояние кнопок
		this.buttonStateUpdateSignal.update(val => val + 1);
	}

	/**
	 * Обновление элемента массива строк
	 */
	updateStringArrayItem(fieldName: string, index: number, value: string, form: FormGroup): void {
		const control = form.get(fieldName);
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

	/**
	 * Получение элементов массива строк
	 */
	getStringArrayItems(fieldName: string, form: FormGroup): string[] {
		return form.get(fieldName)?.value || [];
	}

	/**
	 * Получение отображения массива строк
	 */
	getStringArrayItemsDisplay(fieldName: string, form: FormGroup): string {
		const items = this.getStringArrayItems(fieldName, form);
		if (items.length === 0) return 'Нет элементов';
		return items.join(', ');
	}

	/**
	 * Проверка максимального количества элементов в массиве строк
	 */
	isStringArrayFieldMaxReached(
		fieldName: string,
		stringArrayConfig: StringArrayFieldConfig | undefined,
		form: FormGroup,
	): boolean {
		// Подписываемся на обновления кнопок для реактивности
		this.buttonStateUpdate();

		// Если конфигурация не найдена или maxItems не указан, то лимита нет
		if (
			!stringArrayConfig ||
			stringArrayConfig.maxItems === undefined ||
			stringArrayConfig.maxItems === null
		) {
			return false;
		}

		// Получаем актуальную длину напрямую из формы
		const control = form.get(fieldName);
		const currentArray = control?.value || [];
		const currentLength = currentArray.length;

		return currentLength >= stringArrayConfig.maxItems;
	}

	// === МЕТОДЫ ДЛЯ ШАБЛОНОВ ===

	/**
	 * Инициализация шаблона массива
	 */
	onArrayTemplateInit(fieldName: string, index: number, template: TemplateRef<unknown>): void {
		this.arrayTemplatesSignal.update(templates => ({
			...templates,
			[fieldName]: {
				...templates[fieldName],
				[index]: template,
			},
		}));
	}

	/**
	 * Получение шаблона массива
	 */
	getArrayTemplate(fieldName: string, index: number): TemplateRef<unknown> | null {
		return this.arrayTemplates()[fieldName]?.[index] || null;
	}

	/**
	 * Сброс всех состояний
	 */
	reset(): void {
		this.arrayTemplatesSignal.set({});
		this.buttonStateUpdateSignal.set(0);
	}
}
