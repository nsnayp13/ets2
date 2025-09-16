# Руководство по созданию форм в проекте ETS

## Обзор

В проекте ETS используется система динамических форм на основе компонента `FormBaseComponent`. Эта система позволяет создавать типизированные, валидируемые формы с поддержкой различных типов полей, динамической загрузки данных и вложенных массивов.

## Архитектура системы форм

### Основные компоненты

1. **FormBaseComponent** - базовый компонент для всех форм
2. **FormBuilderService** - сервис для построения форм
3. **Конфигурационные файлы** - описание структуры и поведения полей
4. **Интерфейсы данных** - типизация данных формы

### Типы полей

- `string` - текстовые поля
- `number` - числовые поля
- `boolean` - переключатели
- `constraint` - выпадающие списки
- `array` - массивы объектов
- `email` - email поля
- `date` - поля даты

## Пошаговая инструкция создания формы

### Шаг 1: Создание интерфейса данных

Создайте TypeScript интерфейс для данных вашей формы:

```typescript
// my-form.interface.ts
export interface MyFormData {
  id: number | null;
  name: string;
  description: string;
  category_id: number | null;
  is_active: boolean;
  price: number;
  tags: string[];
  metadata: {
    created_by: string;
    priority: number;
  };
}
```

### Шаг 2: Создание конфигурации формы

Создайте файл конфигурации формы:

```typescript
// my-form.config.ts
import { TypedFormConfig } from '../form-builder.interface';
import { MyFormData } from './my-form.interface';
import {
  createFormConfig,
  createStringField,
  createNumberField,
  createConstraintField,
  createCallbackConstraintField,
} from '../form-config.helper';

// Callback для поиска категорий
const searchCategoriesCallback = async (
  searchTerm: string
): Promise<{ value: string | number; label: string }[]> => {
  // Ваша логика поиска категорий
  return [
    { value: 1, label: `Категория 1 (${searchTerm})` },
    { value: 2, label: `Категория 2 (${searchTerm})` },
  ];
};

// Callback для получения категории по ID
const getCategoryByIdCallback = async (
  id: string | number
): Promise<{ value: string | number; label: string }[]> => {
  // Ваша логика получения категории по ID
  return [{ value: id, label: `Категория ${id}` }];
};

// Конфигурация формы
export const MyFormConfig: TypedFormConfig<MyFormData> = createFormConfig({
  id: createNumberField('ID', { 
    disabled: true,
    required: false 
  }),
  
  name: createStringField('Название', {
    placeholder: 'Введите название',
    required: true,
    minLength: 2,
    maxLength: 255,
  }),
  
  description: createStringField('Описание', {
    placeholder: 'Введите описание',
    required: false,
    maxLength: 1000,
  }),
  
  category_id: createCallbackConstraintField(
    'Категория',
    searchCategoriesCallback,
    getCategoryByIdCallback,
    {
      placeholder: 'Введите название категории для поиска',
      required: true,
      minSearchLength: 1,
    }
  ),
  
  is_active: createFieldConfig({
    datatype: 'boolean',
    label: 'Активен',
    required: false,
  }),
  
  price: createNumberField('Цена', {
    placeholder: '0.00',
    required: true,
    min: 0,
    max: 999999.99,
  }),
});
```

### Шаг 3: Создание компонента формы

Создайте компонент формы:

```typescript
// my-form.component.ts
import {
  Component,
  EventEmitter,
  Input,
  Output,
  TemplateRef,
  OnInit,
  ViewChild,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBaseComponent,
  FormBaseConfig,
  FormSubmitData,
} from '../form-base/form-base.component';
import { MyFormData } from './my-form.interface';
import { MyFormConfig } from './my-form.config';

@Component({
  selector: 'ets-my-form',
  standalone: true,
  imports: [CommonModule, FormBaseComponent],
  template: `
    <div *ngIf="isFormReady; else loadingTemplate">
      <ets-form-base
        [config]="formConfig"
        [isEditMode]="isEditMode"
        [loading]="loading"
        (formSubmit)="onFormSubmit($event)"
        (formCancel)="onFormCancel()"
        (formReset)="onFormReset()"
        (templateInit)="onTemplateInit($event)"
        (searchRequest)="onSearchRequest($event)"
      >
        <div *ngIf="template">
          <!-- Размещение полей формы -->
          <div class="form-row">
            <ng-container
              *ngTemplateOutlet="template; context: { $implicit: 'name' }"
            ></ng-container>
            <ng-container
              *ngTemplateOutlet="template; context: { $implicit: 'category_id' }"
            ></ng-container>
          </div>
          
          <ng-container
            *ngTemplateOutlet="template; context: { $implicit: 'description' }"
          ></ng-container>
          
          <div class="form-row">
            <ng-container
              *ngTemplateOutlet="template; context: { $implicit: 'price' }"
            ></ng-container>
            <ng-container
              *ngTemplateOutlet="template; context: { $implicit: 'is_active' }"
            ></ng-container>
          </div>
        </div>
      </ets-form-base>
    </div>

    <ng-template #loadingTemplate>
      <div class="flex align-items-center justify-content-center p-4">
        <i class="pi pi-spin pi-spinner mr-2"></i>
        <span>Загрузка данных формы...</span>
      </div>
    </ng-template>
  `,
})
export class MyFormComponent implements OnInit {
  @Input() isEditMode = false;
  @Input() loading = false;
  @Input() initialData: MyFormData | null = null;
  @Input() itemId: string | null = null;

  @Output() formSubmit = new EventEmitter<FormSubmitData<MyFormData>>();
  @Output() formCancel = new EventEmitter<void>();
  @Output() formReset = new EventEmitter<void>();

  public template: TemplateRef<any> | null = null;
  public isLoading = false;
  public formData: MyFormData | null = null;
  public isFormReady = false;

  // Конфигурация формы
  public get formConfig(): FormBaseConfig<MyFormData> {
    return {
      formConfig: MyFormConfig,
      initialData: this.formData,
      submitButtonText: 'Сохранить',
      cancelButtonText: 'Отмена',
      resetButtonText: 'Сбросить',
      showResetButton: true,
    };
  }

  @ViewChild(FormBaseComponent) formBase!: FormBaseComponent<MyFormData>;

  constructor(private readonly cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    // Если есть ID, загружаем данные
    if (this.itemId) {
      this.loadItemData(this.itemId);
    } else if (this.initialData) {
      // Если переданы начальные данные, используем их
      this.formData = this.initialData;
      this.isFormReady = true;
    } else {
      // Если нет данных, создаем пустую форму
      this.isFormReady = true;
    }
  }

  /**
   * Загружает данные элемента
   */
  private async loadItemData(id: string): Promise<void> {
    this.isLoading = true;
    this.cdr.detectChanges();

    try {
      // Ваша логика загрузки данных
      // const result = await this.dataService.getItem(id);
      // this.formData = this.transformDataToFormData(result);
      
      // Заглушка для примера
      this.formData = {
        id: parseInt(id, 10),
        name: 'Пример элемента',
        description: 'Описание элемента',
        category_id: 1,
        is_active: true,
        price: 100.50,
        tags: ['tag1', 'tag2'],
        metadata: {
          created_by: 'user1',
          priority: 1,
        },
      };
      
      this.isFormReady = true;
      this.cdr.detectChanges();
    } catch (error) {
      console.error('Error loading item data:', error);
      this.isFormReady = true;
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  // Обработчики событий
  public onTemplateInit(template: TemplateRef<any>): void {
    this.template = template;
  }

  public onFormSubmit(data: FormSubmitData<MyFormData>): void {
    console.log('Form submitted - All values:', data.values);
    console.log('Form submitted - Changed values:', data.valuesChanges);

    // Отправляем только измененные данные
    if (Object.keys(data.valuesChanges).length > 0) {
      this.sendChangedDataToServer(data.valuesChanges);
    }

    this.formSubmit.emit(data);
  }

  public onSearchRequest(event: { fieldName: string; searchTerm: string }): void {
    console.log('Search request:', event);
    // Обработка поисковых запросов для полей с динамическими данными
  }

  private sendChangedDataToServer(changedData: Partial<MyFormData>): void {
    // Ваша логика отправки данных на сервер
    console.log('Sending to server:', changedData);
  }

  public onFormCancel(): void {
    this.formCancel.emit();
  }

  public onFormReset(): void {
    this.formReset.emit();
  }
}
```

## Типы полей и их конфигурация

### Строковые поля

```typescript
name: createStringField('Название', {
  placeholder: 'Введите название',
  required: true,
  minLength: 2,
  maxLength: 255,
  pattern: '^[a-zA-Z0-9\\s]+$', // Регулярное выражение
}),
```

### Числовые поля

```typescript
price: createNumberField('Цена', {
  placeholder: '0.00',
  required: true,
  min: 0,
  max: 999999.99,
}),
```

### Boolean поля

```typescript
is_active: createFieldConfig({
  datatype: 'boolean',
  label: 'Активен',
  required: false,
}),
```

### Constraint поля (выпадающие списки)

#### Статические опции

```typescript
status: createConstraintField(
  'Статус',
  [
    { value: 'active', label: 'Активен' },
    { value: 'inactive', label: 'Неактивен' },
    { value: 'pending', label: 'Ожидает' },
  ],
  {
    placeholder: 'Выберите статус',
    required: true,
  }
),
```

#### Динамические опции с callback

```typescript
category_id: createCallbackConstraintField(
  'Категория',
  searchCategoriesCallback,
  getCategoryByIdCallback,
  {
    placeholder: 'Введите название категории для поиска',
    required: true,
    minSearchLength: 1,
    loadingText: 'Поиск категорий...',
    emptyText: 'Категории не найдены',
  }
),
```

### Поля массивов

```typescript
// В интерфейсе данных
export interface MyFormData {
  items: ItemData[];
}

// Конфигурация для элемента массива
export const ItemFormConfig: TypedFormConfig<ItemData> = createFormConfig({
  id: createNumberField('ID', { disabled: true }),
  name: createStringField('Название', { required: true }),
  price: createNumberField('Цена', { required: true, min: 0 }),
});

// В основной конфигурации
items: createFieldConfig({
  datatype: 'array',
  label: 'Элементы',
  arrayConfig: {
    type: 'array',
    label: 'Элементы',
    itemFormConfig: ItemFormConfig,
    allowAdd: true,
    allowRemove: true,
    minItems: 1,
    maxItems: 10,
  },
}),
```

## Обработка событий формы

### Основные события

```typescript
// Отправка формы
public onFormSubmit(data: FormSubmitData<MyFormData>): void {
  // data.values - все данные формы
  // data.valuesChanges - только измененные поля
  
  if (Object.keys(data.valuesChanges).length > 0) {
    // Отправляем только изменения
    this.updateItem(data.valuesChanges);
  }
}

// Отмена
public onFormCancel(): void {
  this.formCancel.emit();
}

// Сброс
public onFormReset(): void {
  this.formReset.emit();
}

// Инициализация шаблона
public onTemplateInit(template: TemplateRef<any>): void {
  this.template = template;
}

// Поисковые запросы
public onSearchRequest(event: { fieldName: string; searchTerm: string }): void {
  // Обработка поиска для динамических полей
}
```

## Валидация

### Встроенные валидаторы

- `required` - обязательное поле
- `minLength` / `maxLength` - длина строки
- `min` / `max` - числовые ограничения
- `pattern` - регулярное выражение

### Кастомные сообщения об ошибках

```typescript
// В конфигурации поля
name: createStringField('Название', {
  required: true,
  minLength: 2,
  maxLength: 255,
  // Сообщения об ошибках будут автоматически сгенерированы
}),
```

## Стилизация

### CSS классы

- `.form` - основная форма
- `.form-field` - поле формы
- `.form-row` - строка с полями
- `.field-control-wrap` - обертка поля
- `.field-input` - элемент ввода
- `.form-actions` - кнопки действий

### Пример стилей

```scss
.form {
  .form-row {
    display: flex;
    gap: 1rem;
    margin-bottom: 1rem;
    
    .form-field {
      flex: 1;
    }
  }
  
  .form-actions {
    display: flex;
    gap: 0.5rem;
    justify-content: flex-end;
    margin-top: 2rem;
  }
}
```

## Лучшие практики

### 1. Типизация

- Всегда создавайте интерфейсы для данных формы
- Используйте `TypedFormConfig` для типобезопасности
- Проверяйте типы при получении данных

### 2. Производительность

- Используйте `OnPush` стратегию change detection
- Минимизируйте количество перерисовок
- Кэшируйте результаты поиска

### 3. UX

- Показывайте индикаторы загрузки
- Предоставляйте понятные сообщения об ошибках
- Используйте placeholder'ы для подсказок

### 4. Архитектура

- Разделяйте конфигурацию и логику
- Используйте callback'и для динамических данных
- Следуйте принципу единственной ответственности

## Отладка

### Полезные методы для отладки

```typescript
// Получение состояния поля
const fieldState = this.formBase.getFieldState('fieldName');

// Получение computed данных поля
const fieldData = this.formBase.getFieldComputedData('fieldName');

// Проверка валидности формы
const isValid = !this.formBase.isFormInvalid();

// Получение изменений
const changes = this.formBase.getFormChanges();
```

### Логирование

```typescript
// В обработчике отправки формы
public onFormSubmit(data: FormSubmitData<MyFormData>): void {
  console.log('Form submitted:', {
    allValues: data.values,
    changedValues: data.valuesChanges,
    formValid: this.formBase.isFormInvalid(),
  });
}
```

## Заключение

Система форм ETS предоставляет мощный и гибкий инструмент для создания типизированных форм с поддержкой различных типов полей, валидации и динамической загрузки данных. Следуя этому руководству, вы сможете создавать эффективные и удобные формы для вашего приложения.
