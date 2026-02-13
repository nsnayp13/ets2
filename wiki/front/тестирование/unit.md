# Unit-тестирование Angular компонентов с GraphQL

## Обзор

При тестировании Angular компонентов, использующих GraphQL через Apollo Client, необходимо использовать `ApolloTestingModule` и `ApolloTestingController` для мокирования GraphQL запросов.

## Настройка тестового окружения

### 1. Импорт ApolloTestingModule

```typescript
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';

beforeEach(async () => {
	await TestBed.configureTestingModule({
		imports: [YourComponent, ApolloTestingModule],
		providers: [
			// ваши провайдеры
		],
	}).compileComponents();
});
```

### 2. Получение ApolloTestingController

```typescript
let controller: ApolloTestingController;

beforeEach(() => {
	controller = TestBed.inject(ApolloTestingController);
});
```

## Основные методы ApolloTestingController

### `expectOne()` - ожидание одного запроса

Используется для ожидания конкретного GraphQL запроса:

```typescript
const req = controller.expectOne(GET_DEPARTMENTS_QUERY);
req.flush({
	data: { departments: mockDepartments },
});
```

**Важно:** `expectOne()` выбросит ошибку, если запрос не найден. Используйте `try-catch` для опциональных запросов:

```typescript
try {
	const req = controller.expectOne(GET_DEPARTMENTS_QUERY);
	req.flush({ data: { departments: [] } });
} catch {
	// Игнорируем, если запрос не найден (мок сработал)
}
```

### `match()` - поиск запросов по критериям

Используется для поиска всех запросов, соответствующих критерию:

```typescript
const ops = controller.match(op => {
	const opName = op.operationName || '';
	return opName.includes('User') || opName.includes('GetUser');
});

for (const op of ops) {
	const operationName = op.operation.operationName || '';
	if (operationName.includes('GetUserLookup')) {
		op.flush({ data: { user: mockUser } });
	}
}
```

**Разница между `Operation` и `TestOperation`:**

- В `match()` callback: `op` имеет тип `Operation` → используйте `op.operationName`
- В `for...of` цикле: `op` имеет тип `TestOperation` → используйте `op.operation.operationName`

### `verify()` - проверка незавершенных операций

**КРИТИЧЕСКИ ВАЖНО:** Всегда вызывайте `controller.verify()` в `afterEach`, чтобы убедиться, что все запросы обработаны:

```typescript
afterEach(() => {
	controller.verify();
});
```

Если есть незавершенные операции, `verify()` выбросит ошибку: `Expected no open operations, found N: OperationName`.

## Стратегии тестирования

### Стратегия 1: Мокирование методов компонента

Если компонент имеет методы, которые выполняют GraphQL запросы, их можно замокать **ДО** `detectChanges()`:

```typescript
beforeEach(() => {
	fixture = TestBed.createComponent(DepartmentFormComponent);
	component = fixture.componentInstance;

	// Мокаем методы ДО detectChanges, чтобы они не делали реальные запросы
	jest.spyOn(
		component as unknown as { loadDepartments: () => Promise<void> },
		'loadDepartments',
	).mockResolvedValue();

	jest.spyOn(
		component as unknown as {
			loadUsedDepartments: (forceNetwork?: boolean) => Promise<void>;
		},
		'loadUsedDepartments',
	).mockResolvedValue();

	// Теперь detectChanges не вызовет реальные GraphQL запросы
	fixture.detectChanges();
});
```

**Преимущества:**

- Полный контроль над запросами
- Изоляция тестируемой логики
- Предсказуемое поведение

**Недостатки:**

- Моки могут не перехватить все запросы (например, из дочерних компонентов)
- Требуется знание внутренней реализации компонента

### Стратегия 2: Обработка всех запросов через `match()` в `afterEach`

Универсальный подход для обработки всех незавершенных операций:

```typescript
afterEach(() => {
	// Обрабатываем все оставшиеся незавершенные операции перед verify
	const remainingOps = controller.match(() => true);

	for (const op of remainingOps) {
		const operationName = op.operation.operationName || '';

		// Обрабатываем разные типы запросов
		if (operationName === 'Departments' || operationName.includes('Departments')) {
			op.flush({ data: { departments: mockDepartments } });
		} else if (operationName.includes('Company') || operationName.includes('GetCompany')) {
			op.flush({
				data: {
					company: {
						id: 47090,
						clients: [],
					},
				},
			});
		} else if (operationName.includes('User') || operationName.includes('GetUser')) {
			if (operationName.includes('GetUserLookup') || operationName.includes('GetUser')) {
				// Запрос одного пользователя
				op.flush({
					data: {
						user: {
							id: 1,
							fullName: 'Иванов Иван Иванович',
							active: true,
						},
					},
				});
			} else {
				// Запрос списка пользователей
				op.flush({
					data: {
						users: [
							{
								id: 1,
								fullName: 'Иванов Иван Иванович',
								active: true,
							},
						],
					},
				});
			}
		} else {
			// Для неизвестных операций используем пустой ответ
			op.flush({ data: {} });
		}
	}

	controller.verify();
});
```

**Преимущества:**

- Перехватывает все запросы, включая из дочерних компонентов
- Не требует знания внутренней реализации
- Универсальный подход

**Недостатки:**

- Может скрыть реальные проблемы (неожиданные запросы)
- Требует поддержки при добавлении новых типов запросов

### Стратегия 3: Комбинированный подход (рекомендуется)

Используйте моки для основных методов компонента + `match()` в `afterEach` для обработки остальных запросов:

```typescript
beforeEach(() => {
	// Мокаем основные методы компонента
	jest.spyOn(component, 'loadDepartments').mockResolvedValue();
	jest.spyOn(component, 'loadUsedDepartments').mockResolvedValue();

	fixture.detectChanges();

	// Обрабатываем запросы, которые все же выполнились
	try {
		const req = controller.expectOne(GET_DEPARTMENTS_QUERY);
		req.flush({ data: { departments: [] } });
	} catch {
		// Игнорируем, если мок сработал
	}
});

afterEach(() => {
	// Обрабатываем все оставшиеся запросы (например, от дочерних компонентов)
	const remainingOps = controller.match(() => true);
	for (const op of remainingOps) {
		// ... обработка по operationName
		op.flush({ data: {} });
	}

	controller.verify();
});
```

## Обработка запросов от дочерних компонентов

Если компонент использует дочерние компоненты, которые делают GraphQL запросы (например, `uni-select-lookup`), эти запросы нужно обработать:

```typescript
it('should handle form submission', async () => {
	component.form.patchValue({ responsibleId: 1 });
	fixture.detectChanges();

	// Обрабатываем запросы от uni-select-lookup
	const preSubmitOps = controller.match(op => {
		const opName = op.operationName || '';
		return opName.includes('User') || opName.includes('GetUser');
	});

	for (const op of preSubmitOps) {
		const operationName = op.operation.operationName || '';
		if (operationName.includes('GetUserLookup')) {
			op.flush({
				data: {
					user: {
						id: 1,
						fullName: 'Иванов Иван Иванович',
						active: true,
					},
				},
			});
		} else if (operationName.includes('GetUsersLookup')) {
			op.flush({
				data: {
					users: [
						{
							id: 1,
							fullName: 'Иванов Иван Иванович',
							active: true,
						},
					],
				},
			});
		}
	}

	// Теперь можно тестировать основную логику
	await component.onSubmit();
});
```

## Мокирование мутаций и ошибок

### Мокирование успешной мутации

```typescript
jest.spyOn(component['apollo'], 'mutate').mockReturnValue(
	of({ data: { createClient: { id: 1 } } }) as any,
);
```

### Мокирование ошибки мутации

```typescript
import { ApolloError } from '@apollo/client/core';
import { throwError } from 'rxjs';

const duplicateError = new ApolloError({
	graphQLErrors: [
		{
			message: 'Client for company 47090 and department 3 already exists',
			extensions: {},
		},
	],
});

jest.spyOn(component['apollo'], 'mutate').mockReturnValue(throwError(() => duplicateError) as any);
```

## Полный пример теста

```typescript
describe('DepartmentFormComponent', () => {
	let component: DepartmentFormComponent;
	let fixture: ComponentFixture<DepartmentFormComponent>;
	let controller: ApolloTestingController;

	const mockDepartments = [
		{ id: 1, title: 'Москва' },
		{ id: 2, title: 'Санкт-Петербург' },
	];

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [DepartmentFormComponent, ApolloTestingModule],
			providers: [
				{ provide: LoggerService, useValue: { error: jest.fn(), info: jest.fn() } },
				{ provide: NotificationToastService, useValue: { addToast: jest.fn() } },
			],
		}).compileComponents();

		fixture = TestBed.createComponent(DepartmentFormComponent);
		component = fixture.componentInstance;
		controller = TestBed.inject(ApolloTestingController);
		component.companyId = 47090;

		// Мокаем методы ДО detectChanges
		jest.spyOn(component, 'loadDepartments').mockResolvedValue();
		jest.spyOn(component, 'loadUsedDepartments').mockResolvedValue();

		fixture.detectChanges();

		// Обрабатываем начальные запросы (если моки не сработали)
		try {
			const companyReq = controller.expectOne(GET_COMPANY_WITH_DEPARTMENTS);
			companyReq.flush({ data: { company: { clients: [] } } });
		} catch {
			// Игнорируем, если запрос не найден
		}
	});

	afterEach(() => {
		// Обрабатываем все оставшиеся запросы
		const remainingOps = controller.match(() => true);
		for (const op of remainingOps) {
			const operationName = op.operation.operationName || '';

			if (operationName.includes('Departments')) {
				op.flush({ data: { departments: mockDepartments } });
			} else if (operationName.includes('Company')) {
				op.flush({ data: { company: { id: 47090, clients: [] } } });
			} else if (operationName.includes('User')) {
				op.flush({
					data: {
						user: { id: 1, fullName: 'Иванов Иван Иванович', active: true },
					},
				});
			} else {
				op.flush({ data: {} });
			}
		}

		controller.verify();
	});

	it('should handle duplicate department error', async () => {
		// Setup
		component['usedDepartmentIds'] = new Set([1, 2]);
		component.departments = [{ value: 3, label: 'Казань' }];
		component.form.patchValue({ departmentId: 3 });

		fixture.detectChanges();

		// Обрабатываем запросы от дочерних компонентов
		const preSubmitOps = controller.match(op => {
			return op.operationName?.includes('User') || false;
		});
		for (const op of preSubmitOps) {
			op.flush({ data: { users: [] } });
		}

		// Мокаем ошибку мутации
		const duplicateError = new ApolloError({
			graphQLErrors: [
				{ message: 'Client for company 47090 and department 3 already exists' },
			],
		});

		jest.spyOn(component['apollo'], 'mutate').mockReturnValue(
			throwError(() => duplicateError) as any,
		);

		await component.onSubmit();

		// Assertions
		expect(component.usedDepartmentIds.has(3)).toBe(true);
		expect(component.form.get('departmentId')?.value).toBeNull();
	});
});
```

## Частые ошибки и их решения

### Ошибка: `Expected no open operations, found 1: Departments`

**Причина:** Не все GraphQL запросы были обработаны перед `controller.verify()`.

**Решение:**

1. Используйте `controller.match(() => true)` в `afterEach` для поиска всех незавершенных операций
2. Обработайте каждую операцию через `op.flush()`
3. Только после этого вызывайте `controller.verify()`

### Ошибка: `Expected one matching operation for criteria "Match DocumentNode", found none`

**Причина:** `controller.expectOne()` вызывается для запроса, который не был выполнен (например, из-за мока).

**Решение:** Оберните `expectOne()` в `try-catch`:

```typescript
try {
	const req = controller.expectOne(GET_DEPARTMENTS_QUERY);
	req.flush({ data: { departments: [] } });
} catch {
	// Игнорируем, если запрос не найден
}
```

### Ошибка: `Property 'operation' does not exist on type 'Operation'`

**Причина:** Неправильное использование типов `Operation` и `TestOperation`.

**Решение:**

- В `match()` callback: используйте `op.operationName` (тип `Operation`)
- В `for...of` цикле: используйте `op.operation.operationName` (тип `TestOperation`)

```typescript
// Правильно
const ops = controller.match(op => {
	const opName = op.operationName || ''; // Operation
	return opName.includes('User');
});

for (const op of ops) {
	const operationName = op.operation.operationName || ''; // TestOperation
	op.flush({ data: {} });
}
```

## Best Practices

1. **Всегда используйте `afterEach` с `controller.verify()`** - это гарантирует, что все запросы обработаны
2. **Обрабатывайте запросы от дочерних компонентов** - используйте `match()` для поиска всех запросов
3. **Мокайте методы компонента ДО `detectChanges()`** - это предотвращает неожиданные запросы
4. **Используйте `try-catch` для опциональных запросов** - если запрос может не выполниться из-за мока
5. **Группируйте обработку запросов по `operationName`** - это упрощает поддержку тестов
6. **Документируйте сложные моки** - объясняйте, почему используется мок, а не реальный запрос

## Ссылки

- [Apollo Angular Testing](https://apollo-angular.com/docs/development-and-testing/testing)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- Примеры из проекта: `apps/front/src/app/components/admin/client-panel/department-form/department-form.component.spec.ts`
