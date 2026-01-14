import { Injectable, ComponentRef, ViewContainerRef, Type } from '@angular/core';
import { FormFieldConfig } from '../form-builder.interface';
import { FieldComputedData } from '../types/field.types';

// Импорты компонентов полей
import { StringFieldComponent } from '../components/string-field/string-field.component';
import { ConstraintFieldComponent } from '../components/constraint-field/constraint-field.component';
import { ConstraintArrayFieldComponent } from '../components/constraint-array-field/constraint-array-field.component';
import { BooleanFieldComponent } from '../components/boolean-field/boolean-field.component';
import { StringArrayFieldComponent } from '../components/string-array-field/string-array-field.component';
import { PhotoUploadFieldComponent } from '../components/photo-upload-field/photo-upload-field.component';

/**
 * Интерфейс для базового поля компонента
 */
export interface BaseFieldComponentInterface {
	fieldData: FieldComputedData;
	editMode: boolean;
	fieldName: string;
}

/**
 * Сервис-фабрика для создания компонентов полей
 * Динамически создает нужный тип компонента на основе конфигурации поля
 */
@Injectable()
export class FieldFactoryService {
	/**
	 * Карта типов полей и соответствующих компонентов
	 */
	private readonly fieldComponents = new Map<string, Type<BaseFieldComponentInterface>>([
		['string', StringFieldComponent],
		['email', StringFieldComponent],
		['number', StringFieldComponent],
		['constraint', ConstraintFieldComponent],
		['constraint-array', ConstraintArrayFieldComponent],
		['boolean', BooleanFieldComponent],
		['string-array', StringArrayFieldComponent],
		['photo-upload', PhotoUploadFieldComponent],
		// Добавляем поддержку для будущих типов
		// ['array', ArrayFieldComponent],
		// ['date', DateFieldComponent],
		// ['url', StringFieldComponent],
	]);

	/**
	 * Создает компонент поля на основе конфигурации
	 */
	createFieldComponent(
		fieldConfig: FormFieldConfig,
		fieldData: FieldComputedData,
		fieldName: string,
		editMode: boolean,
		container: ViewContainerRef,
	): ComponentRef<BaseFieldComponentInterface> | null {
		const componentType = this.getComponentType(fieldConfig);

		if (!componentType) {
			return null;
		}

		// Создаем компонент
		const componentRef = container.createComponent(componentType);

		// Устанавливаем базовые свойства
		componentRef.instance.fieldData = fieldData;
		componentRef.instance.fieldName = fieldName;
		componentRef.instance.editMode = editMode;

		// Устанавливаем специфичные для типа свойства
		this.setTypeSpecificProperties(componentRef, fieldConfig, fieldData);

		return componentRef;
	}

	/**
	 * Получает тип компонента для конфигурации поля
	 */
	private getComponentType(
		fieldConfig: FormFieldConfig,
	): Type<BaseFieldComponentInterface> | undefined {
		return this.fieldComponents.get(fieldConfig.datatype);
	}

	/**
	 * Устанавливает специфичные для типа поля свойства
	 */
	private setTypeSpecificProperties(
		componentRef: ComponentRef<BaseFieldComponentInterface>,
		fieldConfig: FormFieldConfig,
		_fieldData: FieldComputedData,
	): void {
		switch (fieldConfig.datatype) {
			case 'constraint':
				this.setupConstraintField(
					componentRef as ComponentRef<ConstraintFieldComponent>,
					fieldConfig,
				);
				break;

			case 'constraint-array':
				this.setupConstraintArrayField(
					componentRef as ComponentRef<ConstraintArrayFieldComponent>,
					fieldConfig,
				);
				break;

			case 'string-array':
				this.setupStringArrayField(
					componentRef as ComponentRef<StringArrayFieldComponent>,
					fieldConfig,
				);
				break;

			// Для других типов можно добавить специфичную настройку
			default:
				// Базовая настройка уже выполнена
				break;
		}
	}

	/**
	 * Настройка constraint поля
	 */
	private setupConstraintField(
		componentRef: ComponentRef<ConstraintFieldComponent>,
		fieldConfig: FormFieldConfig,
	): void {
		// Подписываемся на события фильтрации, если это поисковое поле
		if (fieldConfig.dynamicData?.search) {
			componentRef.instance.filterChange.subscribe(_event => {
				// Эмитим событие поиска через компонент
				// Это будет обрабатываться в родительском компоненте
			});
		}
	}

	/**
	 * Настройка constraint-array поля
	 */
	private setupConstraintArrayField(
		componentRef: ComponentRef<ConstraintArrayFieldComponent>,
		fieldConfig: FormFieldConfig,
	): void {
		// Подписываемся на события фильтрации, если это поисковое поле
		if (fieldConfig.dynamicData?.search) {
			componentRef.instance.filterChange.subscribe(_event => {
				// Эмитим событие поиска через компонент
				// Это будет обрабатываться в родительском компоненте
			});
		}
	}

	/**
	 * Настройка поля массива строк
	 */
	private setupStringArrayField(
		componentRef: ComponentRef<StringArrayFieldComponent>,
		fieldConfig: FormFieldConfig,
	): void {
		// Устанавливаем конфигурацию массива
		componentRef.instance.arrayConfig = fieldConfig.stringArrayConfig;

		// Подписываемся на события массива
		componentRef.instance.addItem.subscribe(() => {
			// Обработка добавления элемента
		});

		componentRef.instance.removeItem.subscribe(_index => {
			// Обработка удаления элемента
		});

		componentRef.instance.itemChange.subscribe(_event => {
			// Обработка изменения элемента
		});
	}

	/**
	 * Проверяет, поддерживается ли тип поля
	 */
	isFieldTypeSupported(datatype: string): boolean {
		return this.fieldComponents.has(datatype);
	}

	/**
	 * Получает список поддерживаемых типов полей
	 */
	getSupportedFieldTypes(): string[] {
		return Array.from(this.fieldComponents.keys());
	}

	/**
	 * Очищает контейнер от всех компонентов
	 */
	clearContainer(container: ViewContainerRef): void {
		container.clear();
	}

	/**
	 * Обновляет данные существующего компонента
	 */
	updateFieldComponent(
		componentRef: ComponentRef<BaseFieldComponentInterface>,
		fieldData: FieldComputedData,
		editMode: boolean,
	): void {
		componentRef.instance.fieldData = fieldData;
		componentRef.instance.editMode = editMode;

		// Принудительно обновляем change detection
		componentRef.changeDetectorRef.detectChanges();
	}
}
