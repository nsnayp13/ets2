# Заметки по использованию генератора gql-form

## После генерации формы

### 1. Заполните GraphQL запросы

Откройте `<name>.graphql.ts` и добавьте необходимые поля в запросы:

```typescript
export const GET_CLIENT = gql`
	query GetClient($id: Int!) {
		client(id: $id) {
			id
			name          // Добавьте нужные поля
			email         // из вашей GraphQL схемы
			// ...
		}
	}
`;
```

### 2. Определите структуру данных формы

В `<name>.component.ts` обновите интерфейс `*FormData`:

```typescript
export interface ClientFormData {
	id?: number | null;
	name?: string | null;
	email?: string | null;
	// Добавьте все поля формы
}
```

### 3. Настройте конфигурацию полей

Добавьте поля в `*FormFieldsConfig`:

```typescript
const ClientFormFieldsConfig: TypedFormConfig<ClientFormData> = createFormConfig({
	id: createNumberField('ID', { hidden: true }),
	name: createStringField('Название', {
		placeholder: 'Введите название',
		required: true,
		maxLength: 100,
	}),
	email: createStringField('Email', {
		placeholder: 'Введите email',
		required: true,
		pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
	}),
	// Добавьте остальные поля
});
```

### 4. Реализуйте мапперы

Обновите функции маппинга:

```typescript
mapper: {
	backendToForm: (backend: ClientOutput): ClientFormData => ({
		id: backend.id,
		name: backend.name ?? null,
		email: backend.email ?? null,
		// Маппинг всех полей
	}),
	formToUpdateInput: (form: ClientFormData): ClientPatchInput => ({
		id: form.id!,
		name: form.name ?? undefined,
		email: form.email ?? undefined,
		// Маппинг для обновления
	}),
	// ...
}
```

### 5. Зарегистрируйте форму (опционально)

Если хотите использовать `DynamicFormComponent`, зарегистрируйте форму:

```typescript
import { registerFormComponent } from '@shared/components/form-factory/form-component-map';
import { ClientFormComponent } from './client-form.component';

// В конструкторе или ngOnInit
registerFormComponent('client', ClientFormComponent);
```

## Типы полей

### Текстовое поле
```typescript
createStringField('Название', {
	placeholder: 'Введите название',
	required: true,
	maxLength: 100,
	minLength: 2,
	pattern: '^[a-z]+$', // regex паттерн
})
```

### Числовое поле
```typescript
createNumberField('Возраст', {
	placeholder: 'Введите возраст',
	required: false,
	min: 0,
	max: 120,
})
```

### Boolean поле
```typescript
createBooleanField('Активен', {
	placeholder: 'Элемент активен',
	required: false,
})
```

### Массив объектов
```typescript
createArrayField<PhoneData>('Телефоны', {
	id: createNumberField('ID', { hidden: true }),
	phoneNumber: createStringField('Номер', { required: true }),
}, {
	displayItemCallback: (item) => item.phoneNumber || 'Без номера',
})
```

### Поле с выбором из backend GraphQL API
```typescript
createCallbackConstraintField(
  'Подразделение',
  searchDepartments,
  getDepartmentById,
  {
	placeholder: 'Выберите подразделение',
	required: true,
  },
)
```

### Поле с динамической загрузкой опций
```typescript
createCallbackConstraintField(
	'Ответственный',
	async (searchTerm: string) => {
		// Загрузка опций по поисковому запросу
		const result = await apollo.query({ ... });
		return result.data.users.map(u => ({
			value: u.id,
			label: `${u.name} ${u.lastName}`,
		}));
	},
	async (id: number | string) => {
		// Загрузка конкретной опции по ID
		const result = await apollo.query({ ... });
		return [{
			value: result.data.user.id,
			label: `${result.data.user.name} ${result.data.user.lastName}`,
		}];
	},
	{
		placeholder: 'Введите имя для поиска',
		required: true,
		minSearchLength: 2,
	}
)
```

## Использование с фабрикой

После регистрации формы можно использовать `DynamicFormComponent`:

```html
<!-- Вместо условного рендеринга -->
<ets-dynamic-form
	[formType]="selectedNodeType()"
	[formProps]="{ id: selectedId() }"
></ets-dynamic-form>

<!-- Вместо -->
<ets-account-form *ngIf="isAccountType()" [componentProps]="formProps()"></ets-account-form>
<ets-client-form *ngIf="isClientType()" [componentProps]="formProps()"></ets-client-form>
<ets-contact-form *ngIf="isContactType()" [componentProps]="formProps()"></ets-contact-form>
```

## Преимущества новой архитектуры

1. **Реактивность через сигналы** - нет необходимости в `cdr.detectChanges()`
2. **Меньше кода** - генератор создает базовую структуру
3. **Типобезопасность** - все типы проверяются на этапе компиляции
4. **Единая точка конфигурации** - через FormRegistryService
5. **Легкое добавление новых форм** - просто запустите генератор














