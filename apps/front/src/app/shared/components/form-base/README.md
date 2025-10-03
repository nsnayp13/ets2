# FormBase API Documentation

FormBase - это универсальный компонент для создания динамических форм с полной типизацией TypeScript.

## 🆕 Новое: FieldController API

**Управляйте полями формы динамически через простые callbacks!**

```typescript
currency_id: createHasuraConstraintField('Валюта', CURRENCY_CONFIG, {
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<FormData>;
    if (value === 1) {
      ctrl.disable('currency_value');
      ctrl.setValue('currency_value', 1);
    }
  },
}),
```

📖 **[Быстрый старт с FieldController](./FIELD_CONTROLLER_QUICKSTART.md)**  
📚 **[Полная документация FieldController API](./FIELD_CONTROLLER_API.md)**

---

## Оглавление

- [Быстрый старт](#быстрый-старт)
- [Типы полей](#типы-полей)
- [Конфигурация FormBase](#конфигурация-formbase)
- [Хелперы для создания полей](#хелперы-для-создания-полей)
- [Динамическая загрузка данных](#динамическая-загрузка-данных)
- [Массивы](#массивы)
- [FieldController API](#fieldcontroller-api) 🆕
- [События](#события)
- [Примеры использования](#примеры-использования)

## Быстрый старт

```typescript
// 1. Определите интерфейс данных
interface UserFormData {
  name: string;
  email: string;
  age: number;
  isActive: boolean;
  role: string;
}

// 2. Создайте конфигурацию формы
const UserFormConfig: TypedFormConfig<UserFormData> = createFormConfig({
  name: createStringField('Имя', { required: true, minLength: 2 }),
  email: createStringField('Email', { required: true, datatype: 'email' }),
  age: createNumberField('Возраст', { min: 18, max: 100 }),
  isActive: createBooleanField('Активен'),
  role: createConstraintField('Роль', [
    { value: 'admin', label: 'Администратор' },
    { value: 'user', label: 'Пользователь' }
  ])
});

// 3. Используйте в компоненте
<ets-form-base
  [config]="{
    formConfig: UserFormConfig,
    initialData: userData,
    submitButtonText: 'Сохранить'
  }"
  [isEditMode]="true"
  (formSubmit)="onSubmit($event)"
></ets-form-base>
```

## Типы полей

### FormDataType

```typescript
type FormDataType =
  | 'string'        // Строковое поле
  | 'number'        // Числовое поле
  | 'constraint'    // Select поле
  | 'boolean'       // Checkbox/Toggle
  | 'date'          // Поле даты
  | 'email'         // Email поле
  | 'url'           // URL поле
  | 'array'         // Массив объектов
  | 'string-array'; // Массив строк
```

## Конфигурация FormBase

### FormBaseConfig<T>

```typescript
interface FormBaseConfig<T> {
  formConfig: TypedFormConfig<T>;     // Конфигурация полей
  initialData?: T | null;             // Начальные данные
  submitButtonText?: string;          // Текст кнопки отправки
  cancelButtonText?: string;          // Текст кнопки отмены
  resetButtonText?: string;           // Текст кнопки сброса
  showResetButton?: boolean;          // Показать кнопку сброса
  hideActionButtons?: boolean;        // Скрыть все кнопки действий
  apolloClient?: ApolloClient;        // Apollo Client для GraphQL
}
```

### FormFieldConfig

```typescript
interface FormFieldConfig {
  datatype: FormDataType;             // Тип поля
  label?: string;                     // Подпись поля
  placeholder?: string;               // Плейсхолдер
  required?: boolean;                 // Обязательное поле
  disabled?: boolean;                 // Отключенное поле
  readonly?: boolean;                 // Только для чтения
  
  // Валидация
  min?: number;                       // Минимальное значение
  max?: number;                       // Максимальное значение
  minLength?: number;                 // Минимальная длина
  maxLength?: number;                 // Максимальная длина
  pattern?: string;                   // Регулярное выражение
  
  // Для constraint полей
  displayKey?: string;                // Ключ для отображения
  valueKey?: string;                  // Ключ для значения
  options?: OptionItem[];             // Массив опций
  
  // Динамическая загрузка
  dynamicData?: DynamicDataConfig;
  
  // Для массивов
  arrayConfig?: ArrayFieldConfig;
  stringArrayConfig?: StringArrayFieldConfig;
}
```

## Хелперы для создания полей

### Строковые поля

```typescript
// Обычное строковое поле
createStringField(label: string, config?: Partial<FormFieldConfig>)

// Примеры
name: createStringField('Имя', {
  required: true,
  minLength: 2,
  maxLength: 50,
  placeholder: 'Введите ваше имя'
})

email: createStringField('Email', {
  required: true,
  datatype: 'email',
  placeholder: 'example@domain.com'
})

description: createStringField('Описание', {
  maxLength: 500,
  placeholder: 'Введите описание...'
})
```

### Числовые поля

FormBase поддерживает три способа создания числовых полей:

1. **InputNumber (рекомендуется)** - для чисел с автоматическим форматированием
2. **Обычный input type="number"** - для простых целых чисел
3. **InputMask** - НЕ рекомендуется для чисел, только для строк

```typescript
// 1. InputNumber - РЕКОМЕНДУЕТСЯ для десятичных чисел
// Автоматически форматирует: 1 → 1.000, 1.08 → 1.080

coefficient: createNumberField('Коэффициент', {
  placeholder: '1.000',
  required: true,
  min: 0,
  useInputNumber: true,        // Включаем InputNumber
  minFractionDigits: 3,        // Минимум 3 знака после запятой
  maxFractionDigits: 3,        // Максимум 3 знака после запятой
  useGrouping: false,          // Без разделителей тысяч
  // Ввод 1 отобразится как 1.000, 1.08 как 1.080, 1.008 как 1.008
})

price: createNumberField('Цена', {
  placeholder: '1000.00',
  min: 0,
  useInputNumber: true,
  minFractionDigits: 2,        // Всегда 2 знака после запятой (копейки)
  maxFractionDigits: 2,
  useGrouping: true,           // С разделителями тысяч: 1 000.00
})

// 2. Обычный input - для простых целых чисел
age: createNumberField('Возраст', {
  required: true,
  min: 18,
  max: 100,
  placeholder: '25',
  step: 1                      // Шаг для целых чисел
})

quantity: createNumberField('Количество', {
  required: true,
  min: 1,
  max: 999,
  step: 1
})

// 3. ❌ НЕ ИСПОЛЬЗУЙТЕ маски для числовых полей!
// coefficient: createNumberField('Коэффициент', {
//   mask: '9.999',       // Проблема: жесткий формат 1.234
//   slotChar: '0',       // Невозможно ввести 1 или 1.08
//   unmask: true
// })
```

#### Параметры InputNumber

- `useInputNumber: true` - включает компонент InputNumber
- `minFractionDigits` - минимальное количество десятичных знаков (по умолчанию 0)
- `maxFractionDigits` - максимальное количество десятичных знаков (по умолчанию 2)
- `useGrouping` - разделители тысяч (по умолчанию false)
- `min`, `max` - минимальное и максимальное значение

#### Когда использовать InputNumber?

✅ **Используйте InputNumber когда**:
- Нужны фиксированные десятичные знаки (денежные суммы, коэффициенты)
- Нужно автоматическое форматирование при выходе из поля
- Нужны разделители тысяч

❌ **НЕ используйте InputNumber когда**:
- Простые целые числа без форматирования
- ID или порядковые номера

### Поля с масками

FormBase поддерживает маски PrimeNG для строгого форматирования ввода.

⚠️ **ВАЖНО**: Маски подходят только для **строковых полей** с фиксированным форматом (телефоны, ИНН, даты и т.д.). 
Для **числовых полей** используйте атрибут `step` вместо масок!

```typescript
// Параметры маски
interface MaskConfig {
  mask: string;           // Маска (9 - цифра, a - буква, * - любой символ)
  slotChar?: string;      // Символ-заполнитель (по умолчанию '_')
  unmask?: boolean;       // Возвращать значение без маски (по умолчанию false)
}

// ✅ Правильное использование масок - для СТРОКОВЫХ полей

phone: createStringField('Телефон', {
  mask: '+7 (999) 999-99-99',
  slotChar: '_',
  placeholder: '+7 (___) ___-__-__',
  unmask: true           // Сохраняет только цифры: 79991234567
})

inn: createStringField('ИНН', {
  mask: '999999999999',
  slotChar: '_',
  unmask: true           // Возвращает только цифры
})

time: createStringField('Время', {
  mask: '99:99',
  slotChar: '0',
  placeholder: '12:30'
})

date: createStringField('Дата', {
  mask: '99.99.9999',
  slotChar: '_',
  placeholder: 'дд.мм.гггг'
})

// ❌ НЕПРАВИЛЬНО - НЕ используйте маски для числовых полей!
// price: createNumberField('Цена', {
//   mask: '999999.99',   // Проблема: требует строгий формат 123456.78
//   slotChar: '0',       // Невозможно ввести 1.5 или 100
//   unmask: true
// })

// ✅ Правильно - используйте step для числовых полей
price: createNumberField('Цена', {
  min: 0,
  step: 0.01,           // Гибкий ввод: 1, 1.5, 1.55, 100.99
  placeholder: '1000.00'
})
```

#### Ограничения масок PrimeNG

- Символ `9` в маске означает **обязательную цифру**
- Маска `9.999` требует формат `1.234` - нельзя ввести `1` или `1.08`
- Маски не подходят для полей с переменным количеством знаков
- При инициализации значение должно точно соответствовать маске

### Boolean поля

```typescript
// Boolean поле (toggle switch)
createBooleanField(label: string, config?: Partial<FormFieldConfig>)

// Примеры
isActive: createBooleanField('Активен'),
hasAccess: createBooleanField('Есть доступ', { required: true }),
sendNotifications: createBooleanField('Отправлять уведомления')
```

### Constraint поля (Select)

```typescript
// Статические опции
createConstraintField(
  label: string, 
  options: OptionItem[], 
  config?: Partial<FormFieldConfig>
)

// Примеры
status: createConstraintField('Статус', [
  { value: 'active', label: 'Активный' },
  { value: 'inactive', label: 'Неактивный' },
  { value: 'pending', label: 'Ожидает' }
], { required: true })

priority: createConstraintField('Приоритет', [
  { value: 1, label: 'Низкий' },
  { value: 2, label: 'Средний' },
  { value: 3, label: 'Высокий' }
])
```

### GraphQL Constraint поля

```typescript
// GraphQL поле с автозагрузкой или поиском
createGqlConstraintField<TData, TVariables>(
  label: string,
  gqlConfig: GraphQLQueryConfig<TData, TVariables>,
  search: boolean = false,
  config?: Partial<FormFieldConfig>
)

// Пример с предзагрузкой
categories: createGqlConstraintField(
  'Категория',
  {
    query: GET_CATEGORIES,
    dataMapper: (data) => data.categories.map(cat => ({
      value: cat.id,
      label: cat.name
    }))
  },
  false // предзагрузка
)

// Пример с поиском
users: createGqlConstraintField(
  'Пользователь',
  {
    searchQuery: SEARCH_USERS,
    searchVariables: (term) => ({ searchTerm: term }),
    dataMapper: (data) => data.users.map(user => ({
      value: user.id,
      label: `${user.firstName} ${user.lastName}`
    }))
  },
  true // поиск
)
```

### Callback Constraint поля

```typescript
// Поле с callback функциями
createCallbackConstraintField(
  label: string,
  searchCallback: (searchTerm: string) => Promise<OptionItem[]>,
  getByIdCallback: (id: string | number) => Promise<OptionItem[]>,
  options?: CallbackFieldOptions
)

// Пример
partner: createCallbackConstraintField(
  'Партнер',
  async (searchTerm) => {
    const result = await searchPartners(searchTerm);
    return result.map(p => ({ value: p.id, label: p.title }));
  },
  async (id) => {
    const partner = await getPartnerById(id);
    return [{ value: partner.id, label: partner.title }];
  },
  {
    placeholder: 'Введите название партнера',
    required: true,
    minSearchLength: 1
  }
)
```

### Hasura Constraint поля (Упрощенные)

```typescript
// Импорт Hasura хелперов
import {
  setHasuraApolloClient,
  createHasuraConstraintField,
  createHasuraPreloadField,
  PARTNERS_CONFIG,
  USERS_CONFIG,
  CATEGORIES_CONFIG,
  PRICE_TYPES_CONFIG,
} from '../form-base/form-hasura.helper';

// Установка Apollo Client (один раз в приложении)
setHasuraApolloClient(apolloClient);

// Универсальное Hasura поле с поиском
createHasuraConstraintField(
  label: string,
  config: HasuraConstraintConfig,
  fieldConfig?: Partial<FormFieldConfig>
)

// Пример универсального поля
products: createHasuraConstraintField('Продукт', {
  tableName: 'products',
  valueField: 'id',
  labelField: 'name',
  searchFields: ['name', 'description', 'sku'],
  orderBy: { name: 'asc' },
  limit: 20,
  where: { status: { _eq: 'active' } } // Дополнительные условия
})

// Использование готовых конфигураций
partner_id: createHasuraConstraintField('Партнер', PARTNERS_CONFIG, { required: true }),
user_id: createHasuraConstraintField('Пользователь', USERS_CONFIG),
category_id: createHasuraConstraintField('Категория', CATEGORIES_CONFIG),
price_type_id: createHasuraPreloadField('Тип цены', PRICE_TYPES_CONFIG),

// Предзагрузка всех данных (для небольших справочников)
status: createHasuraPreloadField('Статус', {
  tableName: 'statuses',
  valueField: 'code',
  labelField: 'name',
  searchFields: ['name'],
  limit: 100
})
```

### Массивы строк

```typescript
// Массив строк
createStringArrayField(
  label: string,
  config?: StringArrayFieldOptions
)

// Примеры
tags: createStringArrayField('Теги', {
  itemPlaceholder: 'Введите тег',
  allowAdd: true,
  allowRemove: true,
  maxItems: 10,
  itemMaxLength: 50
})

emails: createStringArrayField('Email адреса', {
  itemPlaceholder: 'example@domain.com',
  itemPattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
  minItems: 1,
  maxItems: 5
})
```

### Массивы объектов

```typescript
// Массив объектов
createArrayField<T>(
  label: string,
  itemConfig: TypedFormConfig<T>,
  config?: ArrayFieldOptions<T>
)

// Пример
contacts: createArrayField('Контакты', {
  name: createStringField('Имя', { required: true }),
  phone: createStringField('Телефон', { required: true }),
  email: createStringField('Email')
}, {
  allowAdd: true,
  allowRemove: true,
  maxItems: 3,
  displayItemCallback: (item) => `${item.name} (${item.phone})`
})
```

## Динамическая загрузка данных

### DynamicDataConfig

```typescript
interface DynamicDataConfig<TData, TVariables> {
  type: 'static' | 'gql' | 'service' | 'callback';
  
  // Для статических данных
  options?: OptionItem[];
  
  // Для GraphQL
  gqlConfig?: GraphQLQueryConfig<TData, TVariables>;
  
  // Для сервисов
  serviceConfig?: ServiceMethodConfig<TData>;
  
  // Для callback функций
  callbackConfig?: CallbackDataConfig;
  
  // Настройки поиска
  search?: boolean;                   // Режим поиска
  minSearchLength?: number;           // Мин. длина для поиска
  
  // UI настройки
  loadingText?: string;               // Текст при загрузке
  emptyText?: string;                 // Текст при отсутствии данных
  
  // Кэширование
  cache?: boolean;                    // Кэшировать результаты
  cacheKey?: string;                  // Ключ кэша
}
```

### GraphQL конфигурация

```typescript
interface GraphQLQueryConfig<TData, TVariables> {
  query: TypedDocumentNode;           // GraphQL запрос
  variables?: TVariables;             // Переменные запроса
  
  // Маппер данных
  dataMapper: (data: TData) => OptionItem[];
  
  // Для поиска
  searchQuery?: TypedDocumentNode;    // Поисковый запрос
  searchVariables?: (searchTerm: string) => TVariables;
}
```

### Callback конфигурация

```typescript
interface CallbackDataConfig {
  type: 'callback';
  searchCallback: (searchTerm: string) => Promise<OptionItem[]>;
  getByIdCallback: (id: string | number) => Promise<OptionItem[]>;
  minSearchLength?: number;
  loadingText?: string;
  emptyText?: string;
}
```

### Hasura конфигурация

```typescript
interface HasuraConstraintConfig {
  tableName: string;                    // Название таблицы в Hasura
  valueField: string;                   // Поле для значения (обычно 'id')
  labelField: string;                   // Поле для отображения (обычно 'name' или 'title')
  searchFields: string[];               // Поля для поиска (например, ['name', 'title'])
  orderBy?: { [field: string]: 'asc' | 'desc' }; // Сортировка
  limit?: number;                       // Лимит результатов (по умолчанию 20)
  where?: any;                          // Дополнительные условия where
}

// Примеры конфигураций (с правильными названиями таблиц Hasura)
const PARTNERS_CONFIG: HasuraConstraintConfig = {
  tableName: 'partner_partner',
  valueField: 'id',
  labelField: 'title',
  searchFields: ['title'],
  orderBy: { title: 'asc' },
  limit: 20,
  where: { status: { _eq: 'active' } }
};

const PRICE_TYPES_CONFIG: HasuraConstraintConfig = {
  tableName: 'prdt_price_type',
  valueField: 'id',
  labelField: 'name',
  searchFields: ['name'],
  orderBy: { name: 'asc' }
};
```

## Массивы

### ArrayFieldConfig

```typescript
interface ArrayFieldConfig<T> {
  type: 'array';
  label: string;
  itemFormConfig: TypedFormConfig<T>;  // Конфиг для элементов
  allowAdd?: boolean;                  // Разрешить добавление
  allowRemove?: boolean;               // Разрешить удаление
  minItems?: number;                   // Мин. количество
  maxItems?: number;                   // Макс. количество
  displayItemCallback?: (item: T) => string; // Отображение в view режиме
}
```

### StringArrayFieldConfig

```typescript
interface StringArrayFieldConfig {
  type: 'string-array';
  label: string;
  allowAdd?: boolean;                  // Разрешить добавление
  allowRemove?: boolean;               // Разрешить удаление
  minItems?: number;                   // Мин. количество
  maxItems?: number;                   // Макс. количество
  placeholder?: string;                // Общий плейсхолдер
  
  // Настройки элементов
  itemPlaceholder?: string;            // Плейсхолдер для элементов
  itemMinLength?: number;              // Мин. длина элемента
  itemMaxLength?: number;              // Макс. длина элемента
  itemPattern?: string;                // Паттерн валидации элемента
}
```

## События

### FormSubmitData<T>

```typescript
interface FormSubmitData<T> {
  values: T;                          // Все данные формы
  valuesChanges: Partial<T>;          // Только измененные поля
}
```

### События компонента

```typescript
@Output() formSubmit = new EventEmitter<FormSubmitData<T>>();
@Output() formCancel = new EventEmitter<void>();
@Output() formReset = new EventEmitter<void>();
@Output() templateInit = new EventEmitter<TemplateRef<any>>();
@Output() searchRequest = new EventEmitter<{fieldName: string; searchTerm: string}>();
```

## Inputs компонента

```typescript
@Input() config!: FormBaseConfig<T>;           // Конфигурация формы
@Input() isEditMode = false;                   // Режим редактирования
@Input() loading = false;                      // Состояние загрузки
@Input() apolloClient?: ApolloClient;          // Apollo Client
@Input() autoRenderFields = false;             // Автоматическое отображение полей
```

## Примеры использования

### Простая форма пользователя

```typescript
interface UserData {
  name: string;
  email: string;
  age: number;
  isActive: boolean;
}

const UserFormConfig: TypedFormConfig<UserData> = createFormConfig({
  name: createStringField('Имя', {
    required: true,
    minLength: 2,
    maxLength: 50
  }),
  email: createStringField('Email', {
    required: true,
    datatype: 'email'
  }),
  age: createNumberField('Возраст', {
    min: 18,
    max: 100
  }),
  isActive: createBooleanField('Активен')
});

// В компоненте
@Component({
  template: `
    <ets-form-base
      [config]="{
        formConfig: UserFormConfig,
        initialData: userData,
        submitButtonText: 'Сохранить пользователя'
      }"
      [isEditMode]="isEditMode"
      (formSubmit)="onSubmit($event)"
      (formCancel)="onCancel()"
    ></ets-form-base>
  `
})
export class UserFormComponent {
  userData: UserData | null = null;
  isEditMode = false;

  onSubmit(data: FormSubmitData<UserData>) {
    console.log('Все данные:', data.values);
    console.log('Изменения:', data.valuesChanges);
  }

  onCancel() {
    // Логика отмены
  }
}
```

### Форма с автоматическим отображением

```typescript
// Используем autoRenderFields для автоматического отображения всех полей
<ets-form-base
  [config]="{
    formConfig: ProductFormConfig,
    initialData: product
  }"
  [autoRenderFields]="true"
  [isEditMode]="true"
  (formSubmit)="onSubmit($event)"
></ets-form-base>
```

### Кастомное расположение полей

```typescript
<ets-form-base
  [config]="formConfig"
  [isEditMode]="isEditMode"
  (templateInit)="template = $event"
>
  <div class="grid">
    <div class="col-6">
      <ng-container *ngTemplateOutlet="template; context: { $implicit: 'name' }"></ng-container>
    </div>
    <div class="col-6">
      <ng-container *ngTemplateOutlet="template; context: { $implicit: 'email' }"></ng-container>
    </div>
    <div class="col-12">
      <ng-container *ngTemplateOutlet="template; context: { $implicit: 'description' }"></ng-container>
    </div>
  </div>
</ets-form-base>
```

### Форма с массивами

```typescript
interface ProductData {
  name: string;
  tags: string[];
  contacts: ContactData[];
}

interface ContactData {
  name: string;
  phone: string;
  email: string;
}

const ProductFormConfig: TypedFormConfig<ProductData> = createFormConfig({
  name: createStringField('Название продукта', { required: true }),
  
  tags: createStringArrayField('Теги', {
    itemPlaceholder: 'Введите тег',
    maxItems: 10
  }),
  
  contacts: createArrayField<ContactData>('Контакты', {
    name: createStringField('Имя', { required: true }),
    phone: createStringField('Телефон', { required: true }),
    email: createStringField('Email')
  }, {
    maxItems: 5,
    displayItemCallback: (contact) => `${contact.name} (${contact.phone})`
  })
});
```

### Упрощенная форма с Hasura (новый подход)

```typescript
// product-price-form.config.ts
import { 
  createFormConfig,
  createStringField,
  createNumberField,
  createConstraintField,
  createStringArrayField,
  createBooleanField 
} from '../form-base/form-config.helper';
import {
  setHasuraApolloClient,
  createHasuraConstraintField,
  createHasuraPreloadField,
  PARTNERS_CONFIG,
  PRICE_TYPES_CONFIG,
} from '../form-base/form-hasura.helper';

// Установка Apollo Client (один раз)
export function setApolloClient(client: ApolloClient): void {
  setHasuraApolloClient(client);
}

// Упрощенная конфигурация
export const ProductPriceFormConfig: TypedFormConfig<ProductPriceFormData> = createFormConfig({
  id: createNumberField('ID', { disabled: true }),
  
  name: createStringField('Название', {
    placeholder: 'Введите название прайс-листа',
    required: true,
    minLength: 2,
    maxLength: 255,
  }),
  
  // БЫЛО: сложный createCallbackConstraintField с множеством функций
  // СТАЛО: простая универсальная функция + готовая конфигурация
  partner_id: createHasuraConstraintField('Партнер', PARTNERS_CONFIG, {
    placeholder: 'Введите название партнера для поиска',
    required: true,
  }),
  
  // БЫЛО: сложный createCallbackConstraintField
  // СТАЛО: универсальная функция с предзагрузкой + готовая конфигурация
  type: createHasuraPreloadField('Тип', PRICE_TYPES_CONFIG, {
    placeholder: 'Выберите тип цены',
    required: true,
  }),
  
  status: createConstraintField('Статус', [
    { value: 'Wk', label: 'Включен' },
    { value: 'CH', label: 'Выключен' },
  ], { required: true }),
  
  auto_loading_formulas: createStringArrayField('Формулы автозагрузки', {
    itemPlaceholder: 'Введите формулу автозагрузки',
    itemMaxLength: 255,
    allowAdd: true,
    allowRemove: true,
  }),
  
  // ... остальные поля
});

// Результат: код сократился с ~200 строк до ~50 строк!
```

## Лучшие практики

### 1. Типизация
Всегда используйте `TypedFormConfig<T>` для полной типизации:
```typescript
const config: TypedFormConfig<YourDataType> = createFormConfig({...});
```

### 2. Валидация
Используйте встроенные валидаторы:
```typescript
email: createStringField('Email', {
  required: true,
  datatype: 'email',  // Автоматическая email валидация
  maxLength: 255
})
```

### 3. Производительность
Для больших списков используйте поиск вместо предзагрузки:
```typescript
users: createGqlConstraintField('Пользователь', gqlConfig, true) // search = true
```

### 4. UX
Используйте осмысленные плейсхолдеры и лейблы:
```typescript
phone: createStringField('Телефон', {
  placeholder: '+7 (999) 123-45-67',
  pattern: '^\\+7\\s\\(\\d{3}\\)\\s\\d{3}-\\d{2}-\\d{2}$'
})
```

### 5. Массивы
Ограничивайте размер массивов для лучшего UX:
```typescript
tags: createStringArrayField('Теги', {
  maxItems: 10,
  itemMaxLength: 30
})
```
