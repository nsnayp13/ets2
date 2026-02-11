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
| `label`         | `string`                        | ❌       | Метка поля (если указана, используется lib-control-wrap)           |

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
	size?: 'small' | 'large'; // Размер селекта (PrimeNG Select поддерживает только small/large)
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

## Режим чтения/редактирования

Компонент поддерживает режим чтения/редактирования через `lib-control-wrap` (как в `client-form`):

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

**Без режима редактирования** (просто селект):

```html
<ets-uni-select-lookup
	entityType="user"
	[config]="userLookupConfig"
	[getItemQuery]="getUserQuery"
	[getItemsQuery]="getUsersQuery"
	[(ngModel)]="selectedUserId"
></ets-uni-select-lookup>
```

## Примеры

См. `user-select-lookup.example.ts` для полного примера использования компонента с users.
