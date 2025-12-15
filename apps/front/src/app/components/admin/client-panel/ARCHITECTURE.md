# Архитектура Client Panel

## Обзор

`ClientPanelComponent` - это административная панель для управления иерархической структурой компаний, клиентов, аккаунтов, контактов и адресов. Компонент использует древовидную структуру для навигации и динамически загружает формы редактирования в зависимости от выбранного узла.

## Архитектура компонента

### Структура компонента

```
ClientPanelComponent
├── TreeAdminComponent (дерево навигации)
├── AccountFormComponent (форма аккаунта)
├── ClientFormComponent (форма клиента)
└── ContactFormComponent (форма контакта)
```

### Основные компоненты

#### 1. ClientPanelComponent (главный компонент)

**Ответственность:**

- Управление состоянием выбранного узла дерева
- Построение иерархического дерева из данных компании
- Динамическое отображение соответствующей формы редактирования
- Координация между деревом и формами

**Ключевые сигналы:**

- `selectedNodeData` - данные выбранного узла (id, levelType)
- `formProps` - вычисляемые пропсы для формы (id)
- `isAccountType`, `isClientType`, `isContactType` - проверки типа узла

**Логика построения дерева:**

```typescript
Company (корневой уровень)
└── Client (клиент)
    ├── Level: "Регистрации"
    │   └── Account (аккаунты)
    ├── Level: "Контакты"
    │   └── Contact (контакты)
    ├── Level: "Адреса"
    │   └── Address (адреса)
    └── Level: "Контрагенты"
        └── Contractor (контрагенты)
```

#### 2. BaseGqlFormComponent (базовый класс форм)

**Ответственность:**

- Абстракция для работы с GraphQL формами
- Загрузка данных через GET запрос
- Сохранение данных через UPDATE/CREATE мутации
- Управление состоянием формы (loading, ready, data)
- Маппинг между форматом бэкенда и формой

**Жизненный цикл:**

1. `ngOnInit()` - инициализация, загрузка данных если есть `componentProps.id`
2. `loadDataFromBackend(id)` - загрузка данных через GraphQL
3. `onFormSubmit()` - обработка отправки формы
4. `onFormCancel()` / `onFormReset()` - отмена/сброс формы

**Ключевые методы:**

- `getConfig()` - абстрактный метод, возвращает конфигурацию формы
- `loadDataFromBackend()` - загрузка данных
- `onFormSubmit()` - отправка формы

#### 3. Конкретные формы (AccountFormComponent, ClientFormComponent, ContactFormComponent)

**Паттерн реализации:**

1. Наследование от `BaseGqlFormComponent`
2. Определение интерфейса данных формы (`*FormData`)
3. Создание конфигурации полей через `createFormConfig()`
4. Определение мапперов (`backendToForm`, `formToUpdateInput`)
5. Реализация `getConfig()` возвращающего полную конфигурацию

**Пример структуры:**

```typescript
export class AccountFormComponent extends BaseGqlFormComponent<
  AccountFormData,      // Тип данных формы
  AccountOutput,        // Тип ответа бэкенда
  never,                // Create input (если не поддерживается)
  AccountUpdateInput    // Update input
> {
  protected getConfig(): GqlFormConfig { ... }
}
```

## Поток данных

### 1. Инициализация

```
User opens ClientPanel
  ↓
CompanyService.initQuery(companyId)
  ↓
GraphQL GET_COMPANY_BY_ID
  ↓
CompanyStore.setData(companies)
  ↓
ClientPanelComponent.treeData computed signal
  ↓
TreeAdminComponent renders tree
```

### 2. Выбор узла

```
User clicks tree node
  ↓
TreeAdminComponent emits nodeClick event
  ↓
ClientPanelComponent.onTreeNodeClick()
  ↓
selectedNodeData.set({ id, levelType })
  ↓
formProps computed signal updates
  ↓
isAccountType/isClientType/isContactType computed signals update
  ↓
Appropriate form component renders with *ngIf
  ↓
BaseGqlFormComponent.componentProps setter triggers
  ↓
loadDataFromBackend(id) if id changed
```

### 3. Загрузка данных формы

```
BaseGqlFormComponent.loadDataFromBackend(id)
  ↓
Apollo.query({ query: GET_*, variables: { id } })
  ↓
mapper.extractGetResponse(response)
  ↓
mapper.backendToForm(backendData)
  ↓
formData = transformedData
  ↓
FormBaseComponent renders fields
```

### 4. Сохранение формы

```
User submits form
  ↓
FormBaseComponent emits formSubmit
  ↓
BaseGqlFormComponent.onFormSubmit()
  ↓
mapper.formToUpdateInput(formData)
  ↓
Apollo.mutate({ mutation: UPDATE_*, variables })
  ↓
mapper.extractUpdateResponse(response)
  ↓
formData updated
  ↓
Optional: callback() or refetch()
```

## Конфигурация форм

### Структура GqlFormConfig

```typescript
interface GqlFormConfig<TFormData, TBackendResponse, TCreateInput, TUpdateInput> {
	formConfig: TypedFormConfig<TFormData>; // Конфигурация полей
	gql: {
		get: DocumentNode; // GET запрос
		update?: DocumentNode; // UPDATE мутация
		create?: DocumentNode; // CREATE мутация
	};
	mapper: {
		backendToForm: (backend: TBackendResponse) => TFormData;
		formToUpdateInput: (form: TFormData) => TUpdateInput;
		formToCreateInput?: (form: TFormData) => TCreateInput;
		extractGetResponse: (response: any) => TBackendResponse;
		extractUpdateResponse: (response: any) => TBackendResponse;
		extractCreateResponse?: (response: any) => TBackendResponse;
	};
	meta: {
		entityName: string; // Название сущности
		loadingMessage: string; // Сообщение загрузки
		canCreate: boolean; // Можно ли создавать
		emptyFormData: () => TFormData; // Пустые данные для создания
	};
}
```

### Типы полей

- `createStringField()` - текстовое поле
- `createNumberField()` - числовое поле
- `createBooleanField()` - чекбокс
- `createArrayField()` - массив объектов
- `createHasuraConstraintField()` - поле с выбором из Hasura
- `createCallbackConstraintField()` - поле с динамической загрузкой опций

## Проблемы текущей реализации

### 1. Дублирование кода

**Проблема:**

- Каждая форма повторяет одинаковую структуру
- Много boilerplate кода для маппинга
- Повторяющаяся логика валидации и трансформации

**Пример:**

```typescript
// В каждой форме повторяется:
mapper: {
  backendToForm: (backend) => ({ ... }),
  formToUpdateInput: (form) => ({ ... }),
  extractGetResponse: (response) => response.entity,
  extractUpdateResponse: (response) => response.updateEntity,
}
```

### 2. Жесткая привязка к GraphQL

**Проблема:**

- Все формы должны использовать GraphQL
- Нет возможности использовать REST API
- Сложно тестировать без Apollo Client

### 3. Отсутствие типизации на уровне конфигурации

**Проблема:**

- `extractGetResponse` и `extractUpdateResponse` используют `any`
- Нет проверки соответствия типов на этапе компиляции
- Легко допустить ошибку в мапперах

### 4. Сложность добавления новых форм

**Проблема:**

- Нужно создать новый компонент
- Скопировать структуру из существующего
- Настроить все мапперы вручную
- Добавить проверку типа в ClientPanelComponent

### 5. Нет единой точки конфигурации

**Проблема:**

- Конфигурация разбросана по файлам
- Сложно найти все формы
- Нет централизованного управления

## Предложения по улучшению

### 1. Фабрика форм (Form Factory)

**Идея:** Создать фабрику, которая генерирует компоненты форм на основе конфигурации.

**Преимущества:**

- Минимальный boilerplate код
- Единая точка конфигурации
- Автоматическая генерация типов
- Легкое добавление новых форм

**Пример использования:**

```typescript
// form-registry.ts
export const FORM_REGISTRY = {
  account: createFormConfig({
    entityName: 'аккаунт',
    gql: {
      get: GET_ACCOUNT,
      update: UPDATE_ACCOUNT,
    },
    fields: {
      email: createStringField('Email', { required: true }),
      phone: createStringField('Телефон', { required: false }),
      // ...
    },
    mappers: {
      backendToForm: (backend: AccountOutput) => ({ ... }),
      formToUpdateInput: (form: AccountFormData) => ({ ... }),
    },
  }),

  client: createFormConfig({ ... }),
  contact: createFormConfig({ ... }),
};

// В ClientPanelComponent
const formComponent = FormFactory.createComponent(
  FORM_REGISTRY[selectedNodeData().levelType]
);
```

### 2. Динамический роутинг форм

**Идея:** Использовать Map для связи типа узла с компонентом формы.

```typescript
// form-component-map.ts
export const FORM_COMPONENT_MAP = new Map<TreeNodeType, Type<BaseGqlFormComponent>>([
  ['account', AccountFormComponent],
  ['client', ClientFormComponent],
  ['contact', ContactFormComponent],
]);

// В ClientPanelComponent
getFormComponent(): Type<BaseGqlFormComponent> | null {
  const levelType = this.selectedNodeData()?.levelType;
  return levelType ? FORM_COMPONENT_MAP.get(levelType) ?? null : null;
}
```

### 3. Универсальный маппер

**Идея:** Создать базовые мапперы для стандартных случаев.

```typescript
// form-mapper.helper.ts
export function createStandardMapper<TForm, TBackend>(
	fieldMapping: Record<keyof TForm, keyof TBackend>,
) {
	return {
		backendToForm: (backend: TBackend): TForm => {
			const form = {} as TForm;
			for (const [formKey, backendKey] of Object.entries(fieldMapping)) {
				form[formKey] = backend[backendKey];
			}
			return form;
		},
		formToUpdateInput: (form: TForm): Partial<TBackend> => {
			// Автоматическое преобразование
		},
	};
}
```

### 4. Декораторы для конфигурации

**Идея:** Использовать декораторы для упрощения конфигурации.

```typescript
@FormConfig({
	entityName: 'аккаунт',
	gql: {
		get: GET_ACCOUNT,
		update: UPDATE_ACCOUNT,
	},
})
export class AccountFormComponent extends BaseGqlFormComponent {
	@FormField({ type: 'string', label: 'Email', required: true })
	email?: string;

	@FormField({ type: 'number', label: 'ID', hidden: true })
	id?: number;
}
```

### 5. Реестр форм (Form Registry)

**Идея:** Централизованный реестр всех форм с метаданными.

```typescript
// form-registry.service.ts
@Injectable({ providedIn: 'root' })
export class FormRegistryService {
	private registry = new Map<TreeNodeType, FormConfig>();

	register(type: TreeNodeType, config: FormConfig) {
		this.registry.set(type, config);
	}

	getConfig(type: TreeNodeType): FormConfig | null {
		return this.registry.get(type) ?? null;
	}

	getAllTypes(): TreeNodeType[] {
		return Array.from(this.registry.keys());
	}
}
```

## Рекомендуемая архитектура фабрики

### Структура

```
form-factory/
├── form-factory.service.ts          // Основная фабрика
├── form-registry.service.ts         // Реестр форм
├── form-config.builder.ts           // Билдер конфигураций
├── form-mapper.helper.ts            // Утилиты маппинга
├── form-component.dynamic.ts        // Динамический компонент
└── types/
    ├── form-config.interface.ts     // Интерфейсы конфигурации
    └── form-registry.interface.ts   // Интерфейсы реестра
```

### Пример реализации

```typescript
// form-config.builder.ts
export class FormConfigBuilder<TFormData, TBackendResponse> {
	private config: Partial<GqlFormConfig<TFormData, TBackendResponse>> = {};

	withEntityName(name: string) {
		this.config.meta = { ...this.config.meta, entityName: name };
		return this;
	}

	withFields(fields: TypedFormConfig<TFormData>) {
		this.config.formConfig = fields;
		return this;
	}

	withGql(queries: { get: DocumentNode; update?: DocumentNode }) {
		this.config.gql = queries;
		return this;
	}

	withAutoMapper(fieldMapping?: Record<string, string>) {
		// Автоматический маппер на основе типов
		this.config.mapper = createAutoMapper<TFormData, TBackendResponse>(fieldMapping);
		return this;
	}

	build(): GqlFormConfig<TFormData, TBackendResponse> {
		// Валидация и сборка конфигурации
		return this.config as GqlFormConfig<TFormData, TBackendResponse>;
	}
}

// Использование:
const accountConfig = new FormConfigBuilder<AccountFormData, AccountOutput>()
	.withEntityName('аккаунт')
	.withFields(AccountFormFieldsConfig)
	.withGql({ get: GET_ACCOUNT, update: UPDATE_ACCOUNT })
	.withAutoMapper()
	.build();
```

### Динамический компонент формы

```typescript
// form-component.dynamic.ts
@Component({
	selector: 'ets-dynamic-form',
	template: `
		<ng-container *ngIf="formComponent">
			<ng-container *ngComponentOutlet="formComponent; inputs: formInputs"></ng-container>
		</ng-container>
	`,
})
export class DynamicFormComponent {
	@Input() formType!: TreeNodeType;
	@Input() formProps!: { id?: number };

	formComponent: Type<BaseGqlFormComponent> | null = null;
	formInputs: Record<string, any> = {};

	constructor(private formRegistry: FormRegistryService) {}

	ngOnChanges() {
		const config = this.formRegistry.getConfig(this.formType);
		if (config) {
			this.formComponent = FormFactory.createComponent(config);
			this.formInputs = {
				componentProps: this.formProps,
				isEditMode: false,
			};
		}
	}
}
```

## Миграционный план

### Этап 1: Подготовка инфраструктуры

1. Создать `FormRegistryService`
2. Создать `FormConfigBuilder`
3. Создать утилиты маппинга

### Этап 2: Рефакторинг существующих форм

1. Перевести формы на использование `FormConfigBuilder`
2. Зарегистрировать формы в `FormRegistryService`
3. Обновить `ClientPanelComponent` для использования реестра

### Этап 3: Внедрение динамического компонента

1. Создать `DynamicFormComponent`
2. Заменить условный рендеринг на динамический компонент
3. Убрать дублирование проверок типов

### Этап 4: Оптимизация

1. Добавить кэширование компонентов
2. Оптимизировать загрузку конфигураций
3. Добавить валидацию на этапе компиляции

## Преимущества новой архитектуры

1. **Меньше кода:** Уменьшение boilerplate на 60-70%
2. **Легче поддерживать:** Единая точка конфигурации
3. **Быстрее разработка:** Новые формы создаются за минуты
4. **Типобезопасность:** Проверка типов на этапе компиляции
5. **Гибкость:** Легко добавлять новые типы форм
6. **Тестируемость:** Проще писать unit-тесты

## Генератор форм (gql-form)

Для упрощения создания новых форм был создан Nx генератор `@ets/my-plugin:gql-form`, который автоматически генерирует все необходимые файлы формы.

### Использование генератора

```bash
nx generate @ets/my-plugin:gql-form <name> \
  --entityName=<EntityName> \
  --entityOutputType=<EntityOutputType> \
  --gqlQueryName=<queryName> \
  --gqlQueryConst=<GET_CONST> \
  --responseField=<fieldName> \
  --entityDisplayName=<displayName> \
  [--canCreate] \
  [--canUpdate] \
  [--canDelete] \
  [--useHasura]
```

### Пример

```bash
nx generate @ets/my-plugin:gql-form address-form \
  --entityName=Address \
  --entityOutputType=AddressOutput \
  --entityUpdateInputType=AddressPatchInput \
  --gqlQueryName=address \
  --gqlQueryConst=GET_ADDRESS \
  --gqlUpdateMutationName=patchAddress \
  --gqlUpdateMutationConst=PATCH_ADDRESS \
  --responseField=address \
  --entityDisplayName=адреса \
  --canUpdate=true
```

### Что генерирует

1. **Компонент формы** (`<name>.component.ts`) - с базовой структурой и конфигурацией
2. **GraphQL файл** (`<name>.graphql.ts`) - с запросами GET, CREATE, UPDATE, DELETE
3. **HTML шаблон** (`<name>.component.html`) - использует сигналы для реактивности
4. **CSS файл** (`<name>.component.css`) - пустой файл для стилей

### После генерации

1. Добавьте поля в интерфейс `*FormData`
2. Настройте конфигурацию полей в `*FormFieldsConfig`
3. Реализуйте мапперы (`backendToForm`, `formToUpdateInput`, и т.д.)
4. Добавьте поля в GraphQL запросы
5. (Опционально) Зарегистрируйте форму в `FormRegistryService`

### Преимущества генератора

- **Автоматизация** - создает всю базовую структуру за секунды
- **Консистентность** - все формы следуют единому паттерну
- **Меньше ошибок** - типы генерируются автоматически
- **Документация** - встроенные TODO комментарии для заполнения

## Обновленный BaseGqlFormSignalsComponent

Создана новая версия базового компонента `BaseGqlFormSignalsComponent`, которая:

- **Использует сигналы** вместо `ChangeDetectorRef.detectChanges()`
- **Реактивность через computed signals** - автоматическое обновление UI
- **Effect для отслеживания изменений** - реакция на изменение `componentProps.id`
- **Упрощенный код** - меньше boilerplate, больше декларативности

### Миграция существующих форм

Для миграции существующих форм на новую версию:

1. Замените `BaseGqlFormComponent` на `BaseGqlFormSignalsComponent`
2. Обновите шаблон для использования сигналов: `isFormReady()` вместо `isFormReady`
3. Убедитесь, что все `@Input()` свойства используют сигналы или геттеры/сеттеры
4. Удалите все вызовы `cdr.detectChanges()`

## Заключение

Текущая архитектура работает, но имеет проблемы с масштабируемостью и поддержкой. Внедрение фабрики форм, реестра и генератора значительно упростит разработку и поддержку новых форм, уменьшит дублирование кода и улучшит типобезопасность.

**Новая архитектура включает:**

- ✅ Генератор форм для автоматического создания
- ✅ BaseGqlFormSignalsComponent с реактивностью через сигналы
- ✅ FormRegistryService для централизованного управления
- ✅ DynamicFormComponent для динамического рендеринга
- ✅ Упрощенный код без `cdr.detectChanges()`
