# Uni Select Lookup Component

Универсальный компонент для выбора сущностей с поиском и кэшированием.

## Особенности

- ✅ **Универсальность** - работает с любыми сущностями через конфигурацию
- ✅ **Кэширование** - глобальный стор для кэширования результатов
- ✅ **Слабая связанность** - фасад для абстракции GraphQL запросов
- ✅ **Уникальные значения** - автоматическое удаление дубликатов
- ✅ **Настраиваемые фильтры** - базовые и динамические фильтры через inputs
- ✅ **ControlValueAccessor** - интеграция с Angular Forms

## Структура

```
uni-select-lookup/
├── uni-select-lookup.component.ts      # Основной компонент
├── uni-select-lookup.component.html    # Шаблон
├── uni-select-lookup.component.css     # Стили
├── uni-select-lookup.facade.ts         # Фасад для GraphQL запросов
├── uni-select-lookup.store.ts          # Глобальный стор для кэширования
├── uni-select-lookup.types.ts          # Типы и интерфейсы
├── users-select-lookup.graphql.ts      # GraphQL запросы для users (пример)
├── user-select-lookup.example.ts        # Пример использования для users
└── README.md                            # Документация
```

## Использование

### Базовый пример для users

```typescript
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UserOutput, UserFilterInput } from '@common/back-gql/graphql';
import { UniSelectLookupComponent } from './uni-select-lookup.component';
import { GET_USER_LOOKUP, GET_USERS_LOOKUP } from './users-select-lookup.graphql';
import { LookupConfig, GetItemQuery, GetItemsQuery } from './uni-select-lookup.types';

@Component({
	selector: 'app-user-selector',
	standalone: true,
	imports: [FormsModule, UniSelectLookupComponent],
	template: `
		<ets-uni-select-lookup
			entityType="user"
			[config]="userLookupConfig"
			[getItemQuery]="getUserQuery"
			[getItemsQuery]="getUsersQuery"
			[(ngModel)]="selectedUserId"
		></ets-uni-select-lookup>
	`,
})
export class UserSelectorComponent {
	selectedUserId: number | null = null;

	// Конфигурация lookup
	userLookupConfig: LookupConfig<UserFilterInput> = {
		minSearchLength: 3,
		debounceTime: 300,
		placeholder: 'Выберите пользователя',
		filterPlaceholder: 'Введите минимум 3 символа для поиска...',
		labelFn: (user: UserOutput) => {
			const parts = [
				user.fullName || user.shortName,
				user.email,
				user.department?.title,
			].filter(Boolean);
			return parts.join(' · ') || `Пользователь #${user.id}`;
		},
		idFn: (user: UserOutput) => user.id,
		baseFilter: {
			active: true, // Только активные пользователи
		},
	};

	// Запрос для получения одного пользователя
	getUserQuery: GetItemQuery<UserOutput> = {
		query: GET_USER_LOOKUP,
		variables: { id: 0 }, // Будет заменено компонентом
	};

	// Запрос для получения списка пользователей
	getUsersQuery: GetItemsQuery<UserOutput, UserFilterInput> = {
		query: GET_USERS_LOOKUP,
		variables: { filter: {} }, // Будет заменено компонентом
	};
}
```

### Использование фабричных функций

```typescript
import {
	createUserLookupConfig,
	createGetUserQuery,
	createGetUsersQuery,
} from './user-select-lookup.example';

@Component({
	// ...
})
export class UserSelectorComponent {
	selectedUserId: number | null = null;

	userLookupConfig = createUserLookupConfig({
		minSearchLength: 2, // Переопределяем значение по умолчанию
	});

	getUserQuery = createGetUserQuery();
	getUsersQuery = createGetUsersQuery({ active: true });
}
```

### Пример для других сущностей (brands, clients и т.д.)

```typescript
// brand-lookup.config.ts
export const brandLookupConfig: LookupConfig<BrandFilterInput> = {
  minSearchLength: 2,
  placeholder: 'Выберите бренд',
  labelFn: (brand: BrandOutput) => brand.code || brand.name || `Бренд #${brand.id}`,
  idFn: (brand: BrandOutput) => brand.id,
  createFilterFromSearch: (searchText: string) => ({
    code: searchText, // Поиск по коду
  }),
};

// В компоненте
<ets-uni-select-lookup
  entityType="brand"
  [config]="brandLookupConfig"
  [getItemQuery]="getBrandQuery"
  [getItemsQuery]="getBrandsQuery"
  [(ngModel)]="selectedBrandId"
></ets-uni-select-lookup>
```

## API

### Inputs

| Input           | Type                            | Required | Description                                                        |
| --------------- | ------------------------------- | -------- | ------------------------------------------------------------------ |
| `entityType`    | `string`                        | ✅       | Тип сущности для кэширования (например, 'user', 'client', 'brand') |
| `config`        | `LookupConfig<TFilter>`         | ✅       | Конфигурация lookup компонента                                     |
| `getItemQuery`  | `GetItemQuery<TItem>`           | ✅       | GraphQL запрос для получения одного элемента                       |
| `getItemsQuery` | `GetItemsQuery<TItem, TFilter>` | ✅       | GraphQL запрос для получения списка элементов                      |
| `editMode`      | `boolean`                       | ❌       | Режим редактирования (для использования с lib-control-wrap)        |
| `errors`        | `any`                           | ❌       | Ошибки валидации (для использования с lib-control-wrap)            |
| `label`         | `string`                        | ❌       | Метка поля. **Если указана** - компонент работает с режимом просмотра/редактирования через `lib-control-wrap`. **Если не указана** - компонент работает в простом режиме (сразу показывается селект для ввода данных, без режима просмотра) |
| `size`          | `'small' \| 'large'`            | ❌       | Размер селекта. **Приоритет над `config.size`**. Если не указан, используется `config.size`, иначе `'small'` по умолчанию |
| `inputStyleClass` | `string`                      | ❌       | Дополнительные CSS классы для input элемента PrimeNG Select. Позволяет использовать стандартные классы PrimeNG (например, `p-inputtext-sm`, `p-inputtext-lg`) |

### Outputs

| Output           | Type                    | Description                             |
| ---------------- | ----------------------- | --------------------------------------- |
| `editModeChange` | `EventEmitter<boolean>` | Событие изменения режима редактирования |
| `cancel`         | `EventEmitter<void>`    | Событие отмены изменений                |

### LookupConfig

```typescript
interface LookupConfig<TFilter> {
	minSearchLength?: number; // Минимальная длина поиска (по умолчанию: 2)
	debounceTime?: number; // Дебаунс для поиска в мс (по умолчанию: 300)
	placeholder?: string; // Placeholder для селекта
	filterPlaceholder?: string; // Placeholder для фильтра
	labelFn: (item: any) => string; // Функция для преобразования данных в label
	idFn: (item: any) => number; // Функция для получения ID из данных
	createFilterFromSearch?: (searchText: string) => TFilter; // Создание фильтра из поискового текста
	baseFilter?: TFilter; // Базовый фильтр, который всегда применяется
	size?: 'small' | 'large'; // Размер селекта (PrimeNG Select поддерживает только small/large). **Примечание:** Размер можно также задать через `@Input() size`, который имеет приоритет над `config.size`
}
```

## Кэширование

Компонент использует глобальный `UniSelectLookupStore` для кэширования:

- Результаты поиска кэшируются по ключу `entityType + searchKey`
- Загруженные элементы кэшируются по ключу `entityType + id`

Кэш можно очистить через методы стора:

```typescript
import { UniSelectLookupStore } from './uni-select-lookup.store';

// Очистить кэш для конкретного типа
store.clearCache('user');

// Очистить весь кэш
store.clearAllCache();
```

## Фасад

`UniSelectLookupFacade` обеспечивает слабую связанность между компонентом и GraphQL:

- Абстрагирует работу с Apollo Client
- Автоматически извлекает данные из GraphQL ответов
- Поддерживает типизацию через дженерики

## Расширение для новых сущностей

1. Создайте GraphQL запросы (аналогично `users-select-lookup.graphql.ts`)
2. Создайте конфигурацию lookup (аналогично `user-select-lookup.example.ts`)
3. Используйте компонент в шаблоне

## Режимы работы

Компонент поддерживает два режима работы в зависимости от наличия параметра `label`:

### Режим с просмотром/редактированием (с `label`)

Если указан параметр `[label]`, компонент работает с режимом просмотра/редактирования через `lib-control-wrap`. В режиме просмотра показывается только текст, в режиме редактирования - селект. Подходит для форм редактирования, где нужно показывать данные в режиме просмотра.

**Пример использования:**

```typescript
@Component({
	template: `
		<ets-uni-select-lookup
			entityType="user"
			[config]="userLookupConfig"
			[getItemQuery]="getUserQuery"
			[getItemsQuery]="getUsersQuery"
			[label]="'Ответственный'"
			[editMode]="isFieldInEditMode('responsibleId')"
			[errors]="responsibleIdErrors()"
			(editModeChange)="onFieldEditModeChange('responsibleId', $event)"
			(cancel)="onFieldCancel('responsibleId')"
			[(ngModel)]="selectedUserId"
		></ets-uni-select-lookup>
	`,
})
export class MyComponent {
	selectedUserId: number | null = null;
	fieldEditModes: Record<string, boolean> = {};
	originalValues: Record<string, unknown> = {};

	isFieldInEditMode(fieldName: string): boolean {
		return !!this.fieldEditModes[fieldName];
	}

	onFieldEditModeChange(fieldName: string, isEdit: boolean): void {
		if (isEdit) {
			this.originalValues[fieldName] = this.selectedUserId;
		}
		this.fieldEditModes[fieldName] = isEdit;
	}

	onFieldCancel(fieldName: string): void {
		if (this.originalValues[fieldName] !== undefined) {
			this.selectedUserId = this.originalValues[fieldName] as number | null;
		}
		this.fieldEditModes[fieldName] = false;
		delete this.originalValues[fieldName];
	}

	responsibleIdErrors() {
		// Возвращает ошибки валидации
		return null;
	}
}
```

### Простой режим (без `label`)

Если параметр `[label]` **не указан**, компонент работает в простом режиме - сразу показывается селект для ввода данных, без режима просмотра/редактирования. Подходит для форм создания (wizard), где нужно сразу выбирать значение.

**Пример использования:**

```html
<label for="responsibleId" class="block mb-2 font-medium">
	Ответственный <span class="text-red-500">*</span>
</label>
<ets-uni-select-lookup
	entityType="user"
	[config]="userLookupConfig"
	[getItemQuery]="getUserQuery"
	[getItemsQuery]="getUsersQuery"
	formControlName="responsibleId"
></ets-uni-select-lookup>
```

**Или с `[formControl]`:**

```html
<ets-uni-select-lookup
	entityType="user"
	[config]="userLookupConfig"
	[getItemQuery]="getUserQuery"
	[getItemsQuery]="getUsersQuery"
	[formControl]="responsibleIdControl"
></ets-uni-select-lookup>
```

**Важно:** В простом режиме не используются параметры `editMode`, `errors`, `editModeChange`, `canceled` - они работают только при наличии `label`.

## Настройка размера

Компонент поддерживает настройку размера через несколько способов:

### 1. Через input параметр `size` (приоритет)

```html
<ets-uni-select-lookup
	entityType="user"
	[config]="userLookupConfig"
	[getItemQuery]="getUserQuery"
	[getItemsQuery]="getUsersQuery"
	[size]="'large'"
	formControlName="responsibleId"
></ets-uni-select-lookup>
```

### 2. Через `config.size`

```typescript
userLookupConfig = createUserLookupConfig({
	placeholder: 'Выберите пользователя',
	size: 'large', // Размер через конфигурацию
});
```

### 3. Через стандартные классы PrimeNG (`inputStyleClass`)

```html
<ets-uni-select-lookup
	entityType="user"
	[config]="userLookupConfig"
	[getItemQuery]="getUserQuery"
	[getItemsQuery]="getUsersQuery"
	inputStyleClass="p-inputtext-sm"
	formControlName="responsibleId"
></ets-uni-select-lookup>
```

**Приоритет размера:**
1. `@Input() size` (наивысший приоритет)
2. `config.size`
3. `'small'` (по умолчанию)

**Доступные размеры:**
- `'small'` - маленький размер
- `'large'` - большой размер

**Стандартные классы PrimeNG для размера:**
- `p-inputtext-sm` - маленький размер
- `p-inputtext-lg` - большой размер
- И другие классы PrimeNG для кастомизации

## Валидация

Компонент полностью интегрирован с Angular Forms и поддерживает валидацию через `FormControl` и `FormGroup`. Валидация работает в обоих режимах (с `label` и без него).

### Интеграция с Angular Forms

Компонент реализует `ControlValueAccessor`, что позволяет использовать его с:
- `formControlName` (в `FormGroup`)
- `[formControl]` (прямая привязка к `FormControl`)
- `[(ngModel)]` (Template-driven forms)

```typescript
// Reactive Forms
this.myForm = this.fb.group({
  responsibleId: [null, Validators.required],
});

// В шаблоне
<ets-uni-select-lookup
  entityType="user"
  [config]="userLookupConfig"
  [getItemQuery]="getUserQuery"
  [getItemsQuery]="getUsersQuery"
  formControlName="responsibleId"
></ets-uni-select-lookup>
```

### Отображение ошибок валидации

#### Режим с `label` (через `lib-control-wrap`)

Когда указан параметр `[label]`, компонент использует `lib-control-wrap` для отображения ошибок. Ошибки передаются через параметр `[errors]`:

```typescript
@Component({
  template: `
    <ets-uni-select-lookup
      entityType="user"
      [config]="userLookupConfig"
      [getItemQuery]="getUserQuery"
      [getItemsQuery]="getUsersQuery"
      [formControl]="responsibleIdControl"
      label="Ответственный"
      [errors]="getResponsibleIdErrors()"
    ></ets-uni-select-lookup>
  `,
})
export class MyComponent {
  responsibleIdControl = new FormControl(null, Validators.required);

  getResponsibleIdErrors() {
    const control = this.responsibleIdControl;
    if (!control.errors || (!control.touched && !control.dirty)) {
      return null;
    }
    if (control.hasError('required')) {
      return { message: 'Ответственный обязателен для заполнения' };
    }
    return null;
  }
}
```

**Формат ошибок:**
- `null` - ошибок нет
- `{ message: string }` - одна ошибка
- `{ message: string }[]` - несколько ошибок
- `string[]` - массив сообщений об ошибках

#### Режим без `label` (простой режим)

В простом режиме компонент также поддерживает отображение ошибок через параметр `[errors]`. При наличии ошибок компонент автоматически добавляет класс `p-invalid` к внутреннему `p-select`, что подсвечивает поле красным.

```typescript
@Component({
  template: `
    <label for="responsibleId" class="block mb-2 font-medium">
      Ответственный <span class="text-red-500">*</span>
    </label>
    <ets-uni-select-lookup
      entityType="user"
      [config]="userLookupConfig"
      [getItemQuery]="getUserQuery"
      [getItemsQuery]="getUsersQuery"
      [formControl]="responsibleIdControl"
      [errors]="isRequiredFieldInvalid(responsibleIdControl) ? { message: 'Ответственный обязателен для заполнения' } : null"
    ></ets-uni-select-lookup>
    <small
      *ngIf="isRequiredFieldInvalid(responsibleIdControl)"
      class="text-red-500 mt-1 block"
    >
      Ответственный обязателен для заполнения
    </small>
  `,
})
export class MyComponent {
  responsibleIdControl = new FormControl(null, Validators.required);

  /**
   * Проверяет, является ли поле обязательным, пустым и dirty
   */
  isRequiredFieldInvalid(control: AbstractControl | null): boolean {
    if (!control) return false;
    if (!control.dirty) return false;
    if (!control.hasError('required')) return false;
    
    const value = control.value;
    if (value === null || value === undefined) return true;
    if (typeof value === 'string' && value.trim() === '') return true;
    if (Array.isArray(value) && value.length === 0) return true;
    
    return false;
  }
}
```

### Визуальная индикация ошибок

Компонент автоматически применяет класс `p-invalid` к внутреннему `p-select` когда:
- Передан параметр `[errors]` с непустым значением (`errors !== null`)

Это обеспечивает визуальную подсветку поля красным цветом при наличии ошибок валидации.

### Рекомендации по валидации

1. **Для обязательных полей** используйте `Validators.required` в `FormControl`
2. **Проверяйте состояние поля** перед отображением ошибок: `control.touched || control.dirty`
3. **Используйте вспомогательные методы** для проверки обязательных полей (как в примере выше)
4. **В режиме с `label`** ошибки отображаются автоматически через `lib-control-wrap`
5. **В простом режиме** добавьте `<small>` элемент для отображения сообщений об ошибках

### Пример полной валидации

```typescript
@Component({
  template: `
    <form [formGroup]="myForm">
      <!-- Режим с label (для форм редактирования) -->
      <ets-uni-select-lookup
        entityType="user"
        [config]="userLookupConfig"
        [getItemQuery]="getUserQuery"
        [getItemsQuery]="getUsersQuery"
        formControlName="responsibleId"
        label="Ответственный"
        [errors]="getFieldErrors('responsibleId')"
      ></ets-uni-select-lookup>

      <!-- Простой режим (для форм создания) -->
      <div class="field">
        <label for="departmentId" class="block mb-2 font-medium">
          Подразделение <span class="text-red-500">*</span>
        </label>
        <ets-uni-select-lookup
          entityType="department"
          [config]="departmentLookupConfig"
          [getItemQuery]="getDepartmentQuery"
          [getItemsQuery]="getDepartmentsQuery"
          formControlName="departmentId"
          [errors]="isRequiredFieldInvalid(myForm.get('departmentId')) ? { message: 'Подразделение обязательно для заполнения' } : null"
        ></ets-uni-select-lookup>
        <small
          *ngIf="isRequiredFieldInvalid(myForm.get('departmentId'))"
          class="text-red-500 mt-1 block"
        >
          Подразделение обязательно для заполнения
        </small>
      </div>
    </form>
  `,
})
export class MyComponent {
  myForm = this.fb.group({
    responsibleId: [null, Validators.required],
    departmentId: [null, Validators.required],
  });

  getFieldErrors(fieldName: string) {
    const control = this.myForm.get(fieldName);
    if (!control || !control.errors || (!control.touched && !control.dirty)) {
      return null;
    }
    if (control.hasError('required')) {
      return { message: `${fieldName} обязателен для заполнения` };
    }
    return null;
  }

  isRequiredFieldInvalid(control: AbstractControl | null): boolean {
    if (!control) return false;
    if (!control.dirty) return false;
    if (!control.hasError('required')) return false;
    const value = control.value;
    return value === null || value === undefined || 
           (typeof value === 'string' && value.trim() === '') ||
           (Array.isArray(value) && value.length === 0);
  }
}
```

## Примеры

См. `user-select-lookup.example.ts` для полного примера использования компонента с users.
