# Как правильно писать промпты для ИИ

## Обзор

Промпт (prompt) - это текстовая инструкция для ИИ, которая определяет, что именно нужно сделать. Качество промпта напрямую влияет на качество результата.

## Основные принципы

### 1. Ясность и конкретность

**Плохо:**

```
Сделай лучше
```

**Хорошо:**

```
Рефакторинг метода calculateTotal в OrderService:
- Извлечь логику расчета скидки в отдельный метод
- Добавить валидацию входных данных
- Добавить JSDoc комментарии
```

### 2. Контекст

**Плохо:**

```
Исправь ошибку
```

**Хорошо:**

```
В файле apps/back/src/app/api/orders/order.service.ts на строке 45
ошибка TypeScript: Property 'total' does not exist on type 'OrderItem'.
Нужно использовать orderItem.price * orderItem.quantity вместо orderItem.total.
```

### 3. Структурированность

**Плохо:**

```
Создай компонент для списка товаров с фильтрацией и сортировкой и пагинацией
```

**Хорошо:**

```
Создай Angular компонент ProductListComponent со следующими требованиями:
1. Отображение списка товаров в таблице
2. Фильтрация по категории и цене
3. Сортировка по названию, цене, дате
4. Пагинация (20 элементов на страницу)
5. Использование сигналов (signals)
6. OnPush change detection
```

### 4. Примеры

**Плохо:**

```
Создай функцию валидации
```

**Хорошо:**

```
Создай функцию validateEmail на TypeScript:
- Принимает строку
- Возвращает boolean
- Проверяет формат email
- Пример: validateEmail("test@example.com") → true
- Пример: validateEmail("invalid") → false
```

## Структура хорошего промпта

### 1. Роль (Role)

**Определение контекста:**

```
Ты опытный Angular разработчик, специализирующийся на NestJS и GraphQL.
```

### 2. Задача (Task)

**Четкое описание что нужно сделать:**

```
Создай GraphQL resolver для сущности Client с поддержкой:
- Query для получения списка клиентов с фильтрацией
- Query для получения клиента по ID
- Mutation для создания клиента
- Mutation для обновления клиента
```

### 3. Контекст (Context)

**Информация о проекте, архитектуре, ограничениях:**

```
Проект использует:
- NestJS с GraphQL (Apollo)
- MikroORM для работы с БД
- Архитектура: Repository → Service → Resolver
- Все типы находятся в lib/service/src/lib/client/client.types.ts
- Entity находится в lib/service/src/lib/client/client.entity.ts
```

### 4. Требования (Requirements)

**Конкретные требования и ограничения:**

```
Требования:
1. Использовать DataLoader для избежания N+1 проблемы
2. Валидация через class-validator
3. Обработка ошибок с понятными сообщениями
4. JSDoc комментарии для всех методов
5. Следовать архитектуре проекта (см. wiki/GraphQL Architecture Rules)
```

### 5. Формат вывода (Output Format)

**Как должен выглядеть результат:**

```
Результат должен быть:
- TypeScript код с правильными импортами
- Следовать стилю кода проекта (single quotes, 2 spaces)
- Включить все необходимые файлы
```

## Типы промптов

### 1. Промпт для генерации кода

**Структура:**

```
[Роль] Создай [что] для [контекст] со следующими требованиями:
1. [Требование 1]
2. [Требование 2]
3. [Требование 3]

Используй:
- [Технология/Библиотека 1]
- [Технология/Библиотека 2]

Следуй архитектуре проекта:
- [Правило 1]
- [Правило 2]

Пример использования:
[Пример кода]
```

**Пример:**

```
Ты опытный NestJS разработчик. Создай GraphQL resolver для сущности Order
со следующими требованиями:

1. Query getOrders - получение списка заказов с фильтрацией по accountId и status
2. Query getOrder - получение заказа по ID
3. Mutation createOrder - создание заказа
4. Mutation updateOrder - обновление заказа

Используй:
- DataLoader для загрузки связанных сущностей (Account, Client)
- Mapper для преобразования Entity → Output
- Input типы из lib/service

Следуй архитектуре проекта:
- Resolver находится в apps/back/src/app/api/order/
- Service находится в lib/service/src/lib/order/
- Все типы в lib/service/src/lib/order/order.types.ts

Пример использования:
query {
  orders(accountId: 123, status: "pending") {
    id
    total
    account { id, email }
  }
}
```

### 2. Промпт для рефакторинга

**Структура:**

```
[Роль] Рефакторинг [что] в [где] для [цель]:

Текущий код:
[Код]

Проблемы:
1. [Проблема 1]
2. [Проблема 2]

Требования:
1. [Требование 1]
2. [Требование 2]

Результат должен:
- [Критерий 1]
- [Критерий 2]
```

**Пример:**

````
Ты опытный TypeScript разработчик. Рефакторинг метода processOrder
в OrderService для улучшения читаемости и тестируемости:

Текущий код:
```typescript
async processOrder(orderData: CreateOrderData): Promise<Order> {
  const items = await this.cartRepository.findByAccountId(orderData.accountId);
  if (items.length === 0) throw new Error('Cart is empty');
  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  if (total < 1000) throw new Error('Minimum order amount is 1000');
  // ... еще 50 строк кода
}
````

Проблемы:

1. Метод слишком длинный (100+ строк)
2. Смешана бизнес-логика и валидация
3. Сложно тестировать
4. Нет обработки ошибок

Требования:

1. Извлечь валидацию в отдельные методы
2. Разделить бизнес-логику на небольшие методы
3. Добавить понятные сообщения об ошибках
4. Добавить JSDoc комментарии

Результат должен:

- Быть легко читаемым
- Легко тестироваться
- Следовать принципу Single Responsibility

```

### 3. Промпт для объяснения кода

**Структура:**

```

Объясни [что] в [где]:

- Как это работает?
- Какие паттерны используются?
- Какие есть проблемы?
- Как можно улучшить?

Код:
[Код]

```

**Пример:**

```

Объясни работу DataLoader в ClientDataLoader:

- Как работает батчинг запросов?
- Как избегается N+1 проблема?
- Какие есть ограничения?
- Как можно оптимизировать?

Код:

```typescript
@Injectable()
export class ClientDataLoader extends DataLoader<number, ClientEntity> {
	constructor(private clientRepository: ClientRepository) {
		super(ids => this.clientRepository.findByIds(ids));
	}
}
```

```

### 4. Промпт для исправления ошибок

**Структура:**

```

Исправь ошибку в [файл:строка]:

Ошибка:
[Текст ошибки]

Код:
[Код с ошибкой]

Контекст:
[Дополнительная информация]

Требования:

1. [Требование 1]
2. [Требование 2]

```

**Пример:**

```

Исправь ошибку в apps/back/src/app/api/orders/order.resolver.ts:45:

Ошибка:
TypeError: Cannot read property 'id' of undefined

Код:

```typescript
@Query(() => [OrderOutput])
async getOrders(@Args() filter: OrderFilterInput): Promise<OrderOutput[]> {
  const orders = await this.orderService.filter(filter);
  return orders.map(order => this.mapper.toOutput(order));
}
```

Контекст:

- orderService.filter() возвращает OrderEntity[]
- mapper.toOutput() ожидает OrderEntity с заполненными связями
- Нужно использовать populate для загрузки связей

Требования:

1. Исправить ошибку
2. Добавить populate для необходимых связей
3. Добавить обработку ошибок

```

### 5. Промпт для создания документации

**Структура:**

```

Создай документацию для [что] в формате Markdown:

Требования:

1. [Требование 1]
2. [Требование 2]

Структура:

- [Раздел 1]
- [Раздел 2]

Примеры:
[Примеры использования]

```

**Пример:**

```

Создай документацию для GraphQL resolver ClientResolver в формате Markdown:

Требования:

1. Описать все Query и Mutation
2. Примеры запросов
3. Описание параметров
4. Примеры ответов
5. Обработка ошибок

Структура:

- Обзор
- Query методы
- Mutation методы
- Примеры использования
- Обработка ошибок

Примеры:
query {
clients(filter: { companyId: 123 }) {
id
name
company { id, name }
}
}

```

## Best Practices

### 1. Используйте многошаговые промпты

**Плохо:**
```

Создай полную систему аутентификации с JWT, refresh tokens,
password reset, email verification и 2FA

```

**Хорошо:**
```

Шаг 1: Создай базовую аутентификацию с JWT

- Login endpoint
- Register endpoint
- JWT token generation

Шаг 2: Добавь refresh tokens

- Refresh token endpoint
- Token rotation

Шаг 3: Добавь password reset

- Request reset endpoint
- Reset password endpoint

```

### 2. Указывайте формат ответа

**Плохо:**
```

Создай API для заказов

```

**Хорошо:**
```

Создай REST API для заказов. Ответ должен быть в формате:

- TypeScript код с NestJS
- Swagger декораторы
- Валидация через class-validator
- Обработка ошибок
- Примеры запросов в комментариях

```

### 3. Предоставляйте примеры

**Плохо:**
```

Создай валидатор для email

```

**Хорошо:**
```

Создай валидатор для email на TypeScript:

- Используй регулярное выражение
- Пример валидного: "user@example.com"
- Пример невалидного: "invalid-email"
- Возвращает boolean

```

### 4. Указывайте ограничения

**Плохо:**
```

Оптимизируй запрос

```

**Хорошо:**
```

Оптимизируй GraphQL запрос для получения списка клиентов:

- Текущее время выполнения: 2 секунды
- Целевое время: < 500ms
- Ограничения: нельзя изменять схему БД
- Используй DataLoader для батчинга

```

### 5. Используйте контекст проекта

**Плохо:**
```

Создай сервис для работы с заказами

```

**Хорошо:**
```

Создай OrderService в lib/service/src/lib/order/:

- Используй существующий OrderRepository
- Следуй архитектуре проекта (см. wiki/GraphQL Architecture Rules)
- Используй типы из order.types.ts
- Не используй GraphQL декораторы (только в resolver)

```

## Специфика для Cursor IDE

### 1. Использование @ для ссылок на файлы

```

@apps/back/src/app/api/orders/order.service.ts
Рефакторинг метода createOrder: извлеки валидацию в отдельный метод

```

### 2. Использование контекста проекта

```

Используя архитектуру проекта (см. .cursor/rules), создай GraphQL resolver
для сущности Product со следующими требованиями:

- Query для получения списка
- Query для получения по ID
- Используй DataLoader для связей

```

### 3. Многофайловое редактирование

```

В Composer Mode создай компонент ProductListComponent:

1. apps/front/src/app/components/product/product-list.component.ts
2. apps/front/src/app/components/product/product-list.component.html
3. apps/front/src/app/components/product/product-list.component.css

Требования:

- Использовать сигналы
- OnPush change detection
- Фильтрация и сортировка

```

### 4. Inline редактирование

```

Inline: замени цикл for на map для преобразования массива orders
в массив OrderOutput

```

## Типичные ошибки

### 1. Слишком общий промпт

**Плохо:**
```

Сделай лучше

```

**Хорошо:**
```

Рефакторинг метода calculateTotal:

- Извлечь расчет скидки в отдельный метод
- Добавить валидацию
- Улучшить читаемость

```

### 2. Отсутствие контекста

**Плохо:**
```

Исправь ошибку

```

**Хорошо:**
```

В файле order.service.ts на строке 45 ошибка:
TypeError: Cannot read property 'id' of undefined

Код:
const orderId = order.items[0].id;

Контекст: order.items может быть пустым массивом

```

### 3. Слишком много требований сразу

**Плохо:**
```

Создай полную систему с аутентификацией, авторизацией,
профилями, настройками, уведомлениями, аналитикой...

```

**Хорошо:**
```

Шаг 1: Создай базовую аутентификацию
Шаг 2: Добавь авторизацию
Шаг 3: Добавь профили

```

### 4. Игнорирование архитектуры проекта

**Плохо:**
```

Создай GraphQL resolver для Client

```

**Хорошо:**
```

Создай GraphQL resolver для Client, следуя архитектуре проекта:

- Resolver в apps/back/src/app/api/client/
- Service в lib/service/src/lib/client/
- Используй DataLoader для связей
- Используй Mapper для преобразования

```

### 5. Отсутствие примеров

**Плохо:**
```

Создай валидатор

```

**Хорошо:**
```

Создай валидатор для email:

- Пример валидного: "user@example.com" → true
- Пример невалидного: "invalid" → false

```

## Шаблоны промптов

### 1. Шаблон для создания компонента

```

Создай [тип компонента] [название] в [путь] со следующими требованиями:

Функциональность:

1. [Функция 1]
2. [Функция 2]

Технические требования:

- [Требование 1]
- [Требование 2]

Используй:

- [Библиотека 1]
- [Библиотека 2]

Пример использования:
[Пример]

```

### 2. Шаблон для рефакторинга

```

Рефакторинг [что] в [где]:

Текущий код:
[Код]

Проблемы:

1. [Проблема 1]
2. [Проблема 2]

Цель:

- [Цель 1]
- [Цель 2]

Требования:

1. [Требование 1]
2. [Требование 2]

```

### 3. Шаблон для исправления ошибки

```

Исправь ошибку в [файл:строка]:

Ошибка:
[Текст ошибки]

Код:
[Код]

Контекст:
[Контекст]

Решение должно:

- [Критерий 1]
- [Критерий 2]

```

### 4. Шаблон для объяснения

```

Объясни [что] в [где]:

Вопросы:

1. [Вопрос 1]
2. [Вопрос 2]

Код:
[Код]

Контекст:
[Контекст]

```

## Продвинутые техники

### 1. Цепочка промптов (Chain of Thought)

```

Шаг 1: Проанализируй проблему

- Какие есть проблемы?
- Какие есть ограничения?

Шаг 2: Предложи решение

- Какие есть варианты?
- Какой вариант лучше?

Шаг 3: Реализуй решение

- Напиши код
- Добавь комментарии

```

### 2. Few-shot learning

```

Создай функцию валидации email по аналогии с существующими валидаторами:

Пример 1 (валидация телефона):

```typescript
function validatePhone(phone: string): boolean {
	return /^\+?[1-9]\d{1,14}$/.test(phone);
}
```

Пример 2 (валидация URL):

```typescript
function validateUrl(url: string): boolean {
	try {
		new URL(url);
		return true;
	} catch {
		return false;
	}
}
```

Создай validateEmail по аналогии

```

### 3. Роль-игра

```

Ты опытный code reviewer. Проверь код на:

1. Потенциальные баги
2. Проблемы производительности
3. Нарушения best practices
4. Проблемы безопасности

Код:
[Код]

```

### 4. Итеративное уточнение

```

Промпт 1: Создай базовую версию
Промпт 2: Добавь [функцию 1]
Промпт 3: Добавь [функцию 2]
Промпт 4: Оптимизируй производительность

```

## Примеры эффективных промптов

### Пример 1: Создание компонента

```

Создай Angular компонент ProductCardComponent в
apps/front/src/app/components/product/product-card/:

Требования:

1. Отображение карточки товара с изображением, названием, ценой
2. Кнопка "Добавить в корзину"
3. Использование сигналов (signals)
4. OnPush change detection
5. Tailwind CSS для стилей

Используй:

- @Input() product: Product
- @Output() addToCart: EventEmitter<Product>
- TooltipComponent для подсказок

Пример использования:
<app-product-card
[product]="product"
(addToCart)="onAddToCart($event)">
</app-product-card>

```

### Пример 2: Рефакторинг

```

Рефакторинг метода calculateOrderTotal в OrderService:

Текущий код:

```typescript
async calculateOrderTotal(orderId: number): Promise<number> {
  const order = await this.orderRepository.findOne({ id: orderId });
  let total = 0;
  for (const item of order.items) {
    const product = await this.productRepository.findOne({ id: item.productId });
    total += product.price * item.quantity;
  }
  const discount = await this.discountService.getDiscount(order.accountId);
  return total - (total * discount / 100);
}
```

Проблемы:

1. N+1 проблема (запросы в цикле)
2. Смешана логика расчета и загрузки данных
3. Нет обработки ошибок
4. Сложно тестировать

Требования:

1. Использовать DataLoader для загрузки продуктов
2. Разделить на методы: loadItems, calculateSubtotal, applyDiscount
3. Добавить валидацию и обработку ошибок
4. Добавить JSDoc комментарии

```

### Пример 3: Исправление ошибки

```

Исправь ошибку в apps/back/src/app/api/orders/order.resolver.ts:78:

Ошибка:
GraphQL error: Cannot return null for non-nullable field Order.account

Код:

```typescript
@ResolveField(() => AccountOutput)
async account(@Parent() order: OrderOutput): Promise<AccountOutput> {
  return this.accountDataLoader.load(order.accountId);
}
```

Контекст:

- order.accountId может быть null для старых заказов
- Нужно обработать случай, когда accountId отсутствует
- Возвращать null или выбрасывать понятную ошибку

Требования:

1. Обработать null accountId
2. Вернуть null если account не найден (изменить тип на nullable)
3. Добавить логирование

```

### Пример 4: Объяснение кода

```

Объясни работу DataLoader в ClientDataLoader:

Код:

```typescript
@Injectable()
export class ClientDataLoader extends DataLoader<number, ClientEntity> {
	constructor(private clientRepository: ClientRepository) {
		super(ids => this.clientRepository.findByIds(ids));
	}
}
```

Вопросы:

1. Как работает батчинг запросов?
2. Как избегается N+1 проблема?
3. Какие есть ограничения?
4. Как можно оптимизировать?
5. Когда использовать DataLoader, а когда нет?

```

## Чеклист для промпта

### Перед отправкой проверьте:

- [ ] Промпт ясный и конкретный?
- [ ] Указан контекст проекта?
- [ ] Есть примеры?
- [ ] Указаны требования?
- [ ] Указан формат ответа?
- [ ] Учтена архитектура проекта?
- [ ] Промпт структурирован?
- [ ] Нет лишней информации?
- [ ] Указаны ограничения?
- [ ] Промпт можно выполнить за один шаг?

## Заключение

Эффективный промпт должен быть:

1. **Ясным** - понятно что нужно сделать
2. **Конкретным** - без двусмысленностей
3. **Структурированным** - с четкой структурой
4. **С контекстом** - с информацией о проекте
5. **С примерами** - для лучшего понимания
6. **С требованиями** - что именно нужно
7. **С форматом** - как должен выглядеть результат

**Помните:** Чем лучше промпт, тем лучше результат. Инвестируйте время в написание качественных промптов - это окупится качеством кода.

```


