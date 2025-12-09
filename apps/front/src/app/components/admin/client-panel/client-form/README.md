# User Form Component (New API)

Компонент формы для создания и редактирования пользователей с использованием GraphQL API через Apollo.

## Описание

Это новая реализация формы пользователя, которая использует:
- GraphQL через UserResolver (backend)
- FormBaseComponent для рендеринга полей
- UserBackendService для работы с API
- Hasura для получения дополнительных данных (user_exts)

## Структура файлов

```
user-form-new/
├── user-form.component.ts       # Основной компонент формы
├── user-form.config.ts          # Конфигурация полей формы
├── user-form.interface.ts       # Интерфейсы TypeScript
├── client-form.graphql.ts              # GraphQL запросы для пользователей
├── user-ext.graphql.ts          # GraphQL запросы для user_exts (Hasura)
├── services/
│   └── user-backend.service.ts  # Сервис для работы с backend
└── README.md                    # Этот файл
```

## Использование

### Основное использование

```typescript
import { UserFormComponent } from './shared/components/user-form-new/user-form.component';

// Открытие формы для создания нового пользователя
this.popupService.addPopup(
  UserFormComponent,
  {
    width: '700px',
    height: '700px',
  },
  {} // Пустой объект для создания
);

// Открытие формы для редактирования существующего пользователя
this.popupService.addPopup(
  UserFormComponent,
  {
    width: '700px',
    height: '700px',
  },
  { id: 5 } // ID пользователя для редактирования
);
```

### Пример в таблице

См. `apps/front/src/app/pages/admin/user-layout` для полного примера использования с таблицей PrimeNG.

## API

### GraphQL Queries

**GetUsers** - получение списка пользователей
```graphql
query GetUsers($active: Boolean, $isFake: Boolean, $ids: [Int!]) {
  users(active: $active, isFake: $isFake, ids: $ids) {
    id
    name
    secondName
    lastName
    active
    # ... другие поля
  }
}
```

**GetUser** - получение одного пользователя
```graphql
query GetUser($id: Int!) {
  user(id: $id) {
    id
    name
    # ... другие поля
  }
}
```

### GraphQL Mutations

**CreateUser** - создание пользователя
```graphql
mutation CreateUser($input: UserCreateInput!) {
  createUser(input: $input) {
    id
    name
    # ... другие поля
  }
}
```

**UpdateUser** - обновление пользователя
```graphql
mutation UpdateUser($input: UserUpdateInput!) {
  updateUser(input: $input) {
    id
    name
    # ... другие поля
  }
}
```

**DeleteUser** - удаление пользователя
```graphql
mutation DeleteUser($id: Int!) {
  deleteUser(id: $id)
}
```

## Поля формы

| Поле | Тип | Обязательное | Описание |
|------|-----|--------------|----------|
| id | number | Нет | ID пользователя (только для чтения) |
| name | string | Да | Имя пользователя |
| secondName | string | Нет | Отчество |
| lastName | string | Нет | Фамилия |
| active | boolean | Нет | Активен ли пользователь |
| departmentId | number | Нет | ID отдела |
| partnerId | number | Нет | ID партнера |
| email | string | Нет | Email адрес |
| phoneWork | string | Нет | Рабочий телефон |
| showInListManager | boolean | Нет | Показывать в списке менеджеров |
| showInMonitor | boolean | Нет | Показывать в мониторе |

## Валидация

- **name**: минимум 2 символа, максимум 30 символов, обязательное
- **email**: валидация email адреса через регулярное выражение
- **secondName, lastName**: максимум 30 символов
- **phoneWork**: максимум 30 символов

## Сервисы

### UserBackendService

Сервис для работы с backend через GraphQL:

```typescript
// Получение пользователя
userBackendService.getUser(id: number): Observable<UserFormData>

// Получение списка пользователей
userBackendService.getUsers(active?: boolean, isFake?: boolean, ids?: number[]): Observable<UserFormData[]>

// Создание пользователя
userBackendService.createUser(data: UserFormData): Observable<UserFormData>

// Обновление пользователя
userBackendService.updateUser(data: UserFormData): Observable<UserFormData>

// Удаление пользователя
userBackendService.deleteUser(id: number): Observable<boolean>
```

## Связь с UserResolver

Форма использует следующие методы из `UserResolver` (backend):

- `users()` - Query для получения списка пользователей
- `user(id)` - Query для получения одного пользователя
- `createUser(input)` - Mutation для создания
- `updateUser(input)` - Mutation для обновления
- `deleteUser(id)` - Mutation для удаления

## User Exts (Добавочные номера)

Для получения добавочных номеров используется Hasura напрямую:

```graphql
query GetUserExts($userId: Int) {
  mngr_user_ext(where: { user_id: { _eq: $userId } }) {
    id
    ext
    provider_id
    user_id
  }
}
```

## Примечания

- Форма использует FormBaseComponent для автоматического рендеринга полей
- Используется Apollo Client для GraphQL запросов
- Toast уведомления настроены автоматически
- Поддерживается режим создания и редактирования
- Валидация происходит на уровне формы

## Отличия от старой формы (user-form)

1. **API**: Использует GraphQL через Apollo вместо Hasura напрямую
2. **Backend**: Работает через UserResolver вместо прямых запросов к Hasura
3. **Сервис**: UserBackendService вместо встроенной логики в компоненте
4. **Трансформация данных**: Автоматическое преобразование между форматами backend и формы
5. **Типизация**: Полная типизация через TypeScript интерфейсы

