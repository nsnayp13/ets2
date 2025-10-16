# DxDataGridExtended Component

Расширенный компонент таблицы с поддержкой календаря, сохранения состояний и настроек.

## Возможности

- ✅ **Выбор периода**: Предустановленные периоды (Сегодня, Вчера, Этот месяц и т.д.) + произвольный выбор
- ✅ **Сохранение состояний**: Сохранение и загрузка настроек таблицы (фильтры, сортировки, группировки)
- ✅ **Автономная логика**: Не зависит от внешних библиотек, вся логика периодов встроена
- ✅ **GraphQL API**: Работает с бэкендом через GraphQL для сохранения состояний

## Использование

```html
<ets-dx-data-grid-extended
  [showCalendar]="true"
  [showStateManager]="true"
  [tableName]="'users-table'"
  (periodChange)="onPeriodChange($event)"
  (stateChange)="onStateChange($event)"
  (dgInstance)="onTableReady($event)"
>
</ets-dx-data-grid-extended>
```

## Входные параметры (@Input)

| Параметр | Тип | По умолчанию | Описание |
|----------|-----|--------------|----------|
| `showCalendar` | `boolean` | `false` | Показывать календарь и кнопки периодов |
| `showStateManager` | `boolean` | `true` | Показывать управление состояниями |
| `tableName` | `string?` | `undefined` | Ключ таблицы для сохранения состояний |
| `keyExpr` | `string` | `'id'` | Ключевое поле для таблицы |
| `initialStateId` | `number?` | `undefined` | ID состояния для автоматического применения |

## Выходные события (@Output)

| Событие | Тип | Описание |
|---------|-----|----------|
| `periodChange` | `[Date, Date] \| null` | Изменение выбранного периода |
| `stateChange` | `TableState \| null` | Изменение активного состояния |
| `dgInstance` | `CustomEvent` | Инстанс DevExtreme DataGrid |

## Доступные периоды

```typescript
enum Period {
  LAST_24H = 'last24h',     // Последние 24 часа
  TODAY = 'today',          // Сегодня
  YESTERDAY = 'yesterday',  // Вчера
  THIS_WEEK = 'thisWeek',   // Эта неделя (пн-вс)
  PREV_WEEK = 'prevWeek',   // Прошлая неделя (пн-вс)
  THIS_MONTH = 'thisMonth', // Этот месяц
  PREV_MONTH = 'prevMonth', // Прошлый месяц
  THIS_YEAR = 'thisYear',   // Этот год
  PREV_YEAR = 'prevYear',   // Прошлый год
}
```

## Примеры

### Базовое использование
```typescript
export class MyTableComponent {
  onPeriodChange(dates: [Date, Date] | null) {
    if (dates) {
      console.log('Период изменен:', dates);
      // Загрузить данные для нового периода
      this.loadData(dates[0], dates[1]);
    }
  }
  
  onStateChange(state: TableState | null) {
    console.log('Состояние изменено:', state);
  }
}
```

### С календарем и состояниями
```html
<ets-dx-data-grid-extended
  [showCalendar]="true"
  [showStateManager]="true"
  [tableName]="'sales-report'"
  (periodChange)="loadSalesData($event)"
  (stateChange)="onTableStateChanged($event)"
>
</ets-dx-data-grid-extended>
```

### Только состояния (без календаря)
```html
<ets-dx-data-grid-extended
  [showCalendar]="false"
  [showStateManager]="true"
  [tableName]="'user-list'"
  (stateChange)="onStateChanged($event)"
>
</ets-dx-data-grid-extended>
```

## Требования для бэкенда

✅ **Уже реализовано!** GraphQL резолверы созданы:

### Entity (MikroORM):
- `UserTableFilterEntity` в `lib/service/src/lib/user-table-filter/`

### GraphQL Schema:
```graphql
type UserTableFilterOutput {
  id: Int!
  name: String!
  tableName: String!
  dxState: JSON!
  dateSuggestType: String
  shared: Boolean!
  dateCreate: DateTime!
  userId: Int!
}

input UserTableFilterCreateInput {
  tableName: String!
  name: String!
  dxState: JSON!
  dateSuggestType: String
  shared: Boolean
}

input UserTableFilterFilterInput {
  tableName: String
  shared: Boolean
}

type Query {
  tableStates(filter: UserTableFilterFilterInput!): [UserTableFilterOutput!]!
}

type Mutation {
  saveTableState(input: UserTableFilterCreateInput!): UserTableFilterOutput!
  deleteTableState(id: Int!): Boolean!
}
```

### Резолвер:
- `UserTableFilterResolver` в `apps/back/src/app/api/user-table-filter/`
- Поддерживает аутентификацию через `@UseGuards(AuthGuard)`
- Автоматически фильтрует по текущему пользователю

## Архитектура

```
dx-datagrid-extended/
├── dx-data-grid-extended.component.ts    # Основной компонент
├── dx-data-grid-extended.component.html  # Шаблон
├── dx-data-grid-extended.component.scss  # Стили
├── services/
│   └── table-state.service.ts            # Сервис для работы с состояниями
├── models/
│   ├── table-state.interface.ts          # Интерфейсы состояний
│   └── period-option.interface.ts        # Периоды и утилиты (автономно)
└── graphql/
    └── table-state.graphql.ts            # GraphQL запросы
```

## Особенности реализации

### Автономная логика периодов
Компонент не зависит от внешних сервисов. Вся логика работы с периодами скопирована из `lib/service/PeriodService` и находится в `models/period-option.interface.ts`:

```typescript
// Функция преобразования периода в даты
export function periodToDate(period: Period): [Date, Date] {
  const now = new Date();
  const start = new Date();
  
  if (period === Period.TODAY) {
    start.setHours(0, 0, 0, 0);
  } else if (period === Period.YESTERDAY) {
    start.setDate(now.getDate() - 1);
    start.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
  }
  // ... остальная логика
  
  return [start, now];
}
```

### Взаимодействие календаря и подсказок
- **Клик на кнопку периода** → устанавливает `selectedPeriodType`, заполняет календарь, отправляет `periodChange`
- **Клик на календарь** → сбрасывает `selectedPeriodType` в `null`, позволяет выбрать произвольные даты
- **Ручной выбор дат** → отправляет `periodChange` с выбранными датами

### Управление настройками
- **Выбор сохраненных настроек** → dropdown в верхней части popover
- **Удаление настройки** → кнопка с иконкой корзины рядом с dropdown
- **Сохранение новой настройки** → поле ввода (размер sm) и кнопка с иконкой save
- **Общий доступ** → чекбокс "Сделать доступной всем" для публичных настроек
- **Enter в поле ввода** → сохраняет настройку
- **Кнопка "Настройки" в toolbar** → открывает popover со всем функционалом

## Зависимости

- `apollo-angular` - для GraphQL запросов
- `primeng` - для UI компонентов (Button, Select, DatePicker, Popover, InputText, Checkbox)
- `@ui/components/dx-datagrid` - базовый компонент таблицы