# User Layout - Страница управления пользователями

Страница с таблицей пользователей и формой редактирования, аналогичная `pricelist-layout`.

## Описание

Страница отображает таблицу всех пользователей системы с возможностью:
- Просмотра списка пользователей
- Просмотра добавочных номеров (user_exts) для каждого пользователя
- Редактирования существующих пользователей
- Создания новых пользователей
- Поиска по ID, имени и email
- Сортировки по различным полям

## Структура файлов

```
user-layout/
├── user-layout.component.ts     # Основной компонент
├── user-layout.component.html   # Шаблон таблицы
├── user-layout.component.scss   # Стили
└── README.md                    # Этот файл
```

## Маршрут

Страница доступна по адресу: `/admin/users`

## Использованные технологии

- **PrimeNG Table** - для отображения таблицы
- **Hasura Apollo Client** - для получения данных пользователей
- **PopupDynamicLayoutService** - для отображения формы в popup
- **UserFormComponent** - новая форма редактирования пользователей

## Отображаемые колонки

| Колонка | Описание | Сортировка |
|---------|----------|------------|
| ID | Уникальный идентификатор | Да |
| Открыть | Ссылка для открытия формы | Нет |
| ФИО | Фамилия Имя Отчество | Да |
| Добавочные номера | Список ext через запятую | Нет |
| Email | Email адрес | Да |
| Рабочий телефон | Контактный телефон | Да |
| Партнер | Партнер пользователя | Да |
| Отдел | Отдел пользователя | Да |
| Статус | Активен/Неактивен | Да |

## GraphQL запрос

Используется Hasura для получения данных:

```graphql
query GetUsersWithExts {
  mngr_user(order_by: { id: asc }) {
    id
    name
    second_name
    last_name
    active
    email
    phone_work
    department_id
    partner_id
    show_in_list_manager
    show_in_monitor
    user_exts {
      id
      ext
      provider_id
    }
    partner {
      id
      title
    }
    department {
      id
      name
    }
  }
}
```

## Функциональность

### Создание пользователя

Кнопка "Добавить пользователя" открывает форму в popup для создания нового пользователя.

```typescript
addUserPopup() {
  this.popupDynamicLayoutService.addPopup(
    UserFormComponent,
    {
      width: '700px',
      height: '700px',
    },
    {} // Пустой объект для создания
  );
}
```

### Редактирование пользователя

Клик на "Открыть" в таблице открывает форму редактирования:

```typescript
openUserPopup(userId: number) {
  this.popupDynamicLayoutService.addPopup(
    UserFormComponent,
    {
      width: '700px',
      height: '700px',
    },
    { id: userId }
  );
}
```

### Поиск

Глобальный поиск работает по полям:
- ID
- Имя (name)
- Фамилия (last_name)
- Email

### Форматирование данных

**Добавочные номера:** Отображаются через запятую
```typescript
formatExts(userExts: Array<{ ext: string }>): string {
  if (!userExts || userExts.length === 0) return '-';
  return userExts.map(ext => ext.ext).join(', ');
}
```

**Статус:** Цветная метка (зеленая - активен, красная - неактивен)
```typescript
getActiveClass(active: boolean): string {
  return active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
}
```

**ФИО:** Форматирование в правильном порядке
```typescript
getFullName(user: User): string {
  const parts = [user.last_name, user.name, user.second_name].filter(Boolean);
  return parts.join(' ') || '-';
}
```

## Footer таблицы

В footer отображается:
- Общее количество пользователей
- Диапазон ID записей
- Время последнего обновления

## Интеграция с формой

Форма редактирования пользователя находится в:
```
apps/front/src/app/shared/components/user-form-new/
```

См. README в этой директории для подробной информации о форме.

## Стилизация

Используется Tailwind CSS для:
- Flexbox layout
- Цветовые схемы
- Отступы и паддинги
- Адаптивность

PrimeNG стили для:
- Таблицы и сортировки
- Кнопок и inputs
- Tooltips

## Примечания

- Таблица поддерживает сортировку по большинству колонок
- Используется `scrollHeight="flex"` для адаптивной высоты
- Данные загружаются при инициализации компонента
- Форма открывается в popup без затемнения (`shading: false`)

