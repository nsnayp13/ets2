# Account Form Component

Компонент формы для редактирования аккаунтов с использованием GraphQL API через Apollo.

## Описание

Это реализация формы аккаунта, которая использует:
- GraphQL через AccountResolver (backend)
- FormBaseComponent для рендеринга полей
- AccountFormBackendService для работы с API
- backend GraphQL API для получения дополнительных данных (подразделения, контрагенты)

## Структура файлов

```
client-form/
├── account-form.component.ts       # Основной компонент формы
├── account-form.config.ts          # Конфигурация полей формы
├── account-form.interface.ts       # Интерфейсы TypeScript
├── account-form.graphql.ts         # GraphQL запросы для аккаунтов
├── service/
│   └── account-form-backend.service.ts  # Сервис для работы с backend
└── README.md                       # Этот файл
```

## Использование

### Основное использование

```typescript
import { AccountFormComponent } from './client-form/account-form.component';

// Открытие формы для редактирования существующего аккаунта
this.popupService.addPopup(
  AccountFormComponent,
  {
    width: '700px',
    height: '700px',
  },
  { id: 5 } // ID аккаунта для редактирования
);
```

### Пример в таблице

См. `apps/front/src/app/components/admin/client-panel` для полного примера использования.

## API

### GraphQL Queries

**GetAccount** - получение одного аккаунта
```graphql
query GetAccount($id: Int!) {
  account(id: $id) {
    id
    email
    phone
    active
    apiEnabled
    complexEnabled
    hideCheap
    hideCheapValue
    maxHitCount
    minOrderSum
    branchId
    contractorDefaultId
    dateCreate
  }
}
```

### GraphQL Mutations

**UpdateAccount** - обновление аккаунта
```graphql
mutation UpdateAccount($input: AccountUpdateInput!) {
  updateAccount(input: $input) {
    id
    email
    phone
    name
    secondName
    lastName
    active
    apiEnabled
  }
}
```

**Примечание**: Создание аккаунтов через форму не поддерживается. Аккаунты создаются через механизм регистрации (signup).

## Поля формы

| Поле | Тип | Обязательное | Описание |
|------|-----|--------------|----------|
| id | number | Нет | ID аккаунта (только для чтения) |
| email | string | Да | Email аккаунта |
| phone | string | Нет | Телефон при регистрации |
| name | string | Нет | Имя |
| secondName | string | Нет | Отчество |
| lastName | string | Нет | Фамилия |
| active | boolean | Нет | Доступ на сайт |
| apiEnabled | boolean | Нет | Доступ к API |
| complexEnabled | boolean | Нет | Доступ к комплексным заменам |
| hideCheap | boolean | Нет | Скрывать дешевые товары |
| hideCheapValue | number | Нет | Порог скрытия дешевых товаров |
| maxHitCount | number | Нет | Максимальное количество запросов |
| minOrderSum | number | Нет | Минимальная сумма заказа |
| branchId | number | Нет | ID подразделения |
| contractorDefaultId | number | Нет | ID контрагента для заказов по умолчанию |
| dateCreate | Date | Нет | Дата создания (только для чтения) |

## Валидация

- **email**: валидация email адреса через регулярное выражение, обязательное, минимум 2 символа, максимум 150 символов
- **phone**: максимум 20 символов
- **name, secondName, lastName**: максимум 150 символов

## Сервисы

### AccountFormBackendService

Сервис для работы с backend через GraphQL:

```typescript
// Получение аккаунта
accountFormBackendService.getAccount(id: number): Observable<AccountFormData>

// Обновление аккаунта
accountFormBackendService.updateAccount(data: AccountFormData): Observable<AccountFormData>
```

## Связь с AccountResolver

Форма использует следующие методы из `AccountResolver` (backend):

- `account(id)` - Query для получения одного аккаунта
- `updateAccount(input)` - Mutation для обновления

## Примечания

- Форма использует FormBaseComponent для автоматического рендеринга полей
- Используется Apollo Client для GraphQL запросов
- Toast уведомления настроены автоматически
- Поддерживается только режим редактирования (создание через signup)
- Валидация происходит на уровне формы
- Все поля из AccountOutput включены в форму
