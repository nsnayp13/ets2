# Компонент `ets-uni-select-lookup`

Универсальный компонент для выбора сущностей с поиском, кэшированием и поддержкой проверки прав на редактирование.

## Назначение

Компонент предназначен для выбора сущностей (пользователи, клиенты, бренды и т.д.) через выпадающий список с поиском. Поддерживает:
- Кэширование результатов для оптимизации производительности
- Настраиваемые фильтры поиска
- Проверку прав на редактирование
- Интеграцию с Angular Forms (Reactive Forms и Template-driven)
- Режимы просмотра и редактирования через `lib-control-wrap`

## Параметры

### Входные параметры (@Input)

#### Обязательные параметры

**`entityType: string`** (required)
- **Тип:** `string`
- **Описание:** Тип сущности для кэширования (например, `'user'`, `'client'`, `'brand'`). Используется как ключ для глобального кэша в `UniSelectLookupStore`.
- **Пример:** `entityType="user"`

**`config: LookupConfig<TItem, TFilter>`** (required)
- **Тип:** `LookupConfig<TItem, TFilter>`
- **Описание:** Конфигурация компонента, содержащая настройки поиска, UI параметры, функции преобразования и фильтры. Подробное описание интерфейса см. в разделе [Конфигурация](#конфигурация-lookupconfig).
- **Пример:** 
  ```typescript
  config = createUserLookupConfig({
    placeholder: 'Выберите пользователя',
    baseFilter: { active: true }
  });
  ```

**`getItemQuery: GetItemQuery<TItem>`** (required)
- **Тип:** `GetItemQuery<TItem>`
- **Описание:** GraphQL запрос для получения одного элемента по ID. Должен содержать `query` (DocumentNode) и `variables` с полем `id: number`.
- **Пример:**
  ```typescript
  getUserQuery = createGetUserQuery();
  ```

**`getItemsQuery: GetItemsQuery<TItem, TFilter>`** (required)
- **Тип:** `GetItemsQuery<TItem, TFilter>`
- **Описание:** GraphQL запрос для получения списка элементов по фильтру. Должен содержать `query` (DocumentNode) и `variables` с полем `filter: TFilter`.
- **Пример:**
  ```typescript
  getUsersQuery = createGetUsersQuery({ active: true });
  ```

#### Опциональные параметры

**`editMode: boolean`**
- **Тип:** `boolean`
- **По умолчанию:** `false`
- **Описание:** Режим редактирования для использования с `lib-control-wrap`. При `true` показывается селект, при `false` - только текст (режим просмотра).
- **Использование:** Только при наличии `label` (режим с `lib-control-wrap`)

**`errors: string[] | { message: string } | { message: string }[] | null`**
- **Тип:** `string[] | { message: string } | { message: string }[] | null`
- **По умолчанию:** `null`
- **Описание:** Ошибки валидации для отображения в `lib-control-wrap`. Поддерживает различные форматы ошибок.
- **Использование:** Только при наличии `label` (режим с `lib-control-wrap`)

**`label?: string`**
- **Тип:** `string | undefined`
- **Описание:** Метка поля для использования с `lib-control-wrap`. При наличии `label` компонент работает в режиме просмотра/редактирования, без `label` - простой селект.
- **Пример:** `label="Ответственный"`

**`maxLabelLength: number | string | undefined`**
- **Тип:** `number | string | undefined`
- **Описание:** Максимальная длина отображаемого текста в опциях. Если не указано, текст не обрезается. Если передано как строка, автоматически преобразуется в число. Если значение невалидно или не передано, ограничение не применяется.
- **Пример:** `maxLabelLength="50"` или `[maxLabelLength]="50"`

**`disabled: boolean | undefined`**
- **Тип:** `boolean | undefined`
- **По умолчанию:** `undefined`
- **Описание:** Явное указание состояния disabled из родительского компонента. Имеет приоритет над состоянием из FormControl и проверкой прав. Если не установлен явно, используется объединение `_disabledFromControl || _disabledFromPermissionCheck`.
- **Приоритет:** `@Input() disabled` > `FormControl.disabled` || `canEditFn`

### Выходные параметры (@Output)

**`editModeChange: EventEmitter<boolean>`**
- **Тип:** `EventEmitter<boolean>`
- **Описание:** Событие изменения режима редактирования. Эмитится при входе/выходе из режима редактирования.
- **Использование:** Только при наличии `label` (режим с `lib-control-wrap`)
- **Пример:**
  ```html
  (editModeChange)="onFieldEditModeChange('responsibleId', $event)"
  ```

**`canceled: EventEmitter<void>`**
- **Тип:** `EventEmitter<void>`
- **Описание:** Событие отмены изменений. Эмитится при нажатии кнопки отмены в режиме редактирования. Восстанавливает исходное значение из `originalValue`.
- **Использование:** Только при наличии `label` (режим с `lib-control-wrap`)
- **Пример:**
  ```html
  (canceled)="onFieldCancel('responsibleId')"
  ```

### Интеграция с Angular Forms

Компонент реализует `ControlValueAccessor`, поэтому поддерживает стандартные директивы Angular Forms:

**`formControlName: string`**
- Использование с Reactive Forms
- **Пример:**
  ```html
  <ets-uni-select-lookup
    formControlName="userId"
    ...
  ></ets-uni-select-lookup>
  ```

**`[(ngModel)]="value"`**
- Использование с Template-driven Forms
- **Пример:**
  ```html
  <ets-uni-select-lookup
    [(ngModel)]="selectedUserId"
    ...
  ></ets-uni-select-lookup>
  ```

**Примечание:** Компонент работает с типом `number | null` (ID выбранной сущности).

## Пример использования параметров

Ниже приведен пример использования компонента из `client-form.component.html` с описанием каждого параметра:

```html
<ets-uni-select-lookup
  entityType="user"
  [label]="'Ответственный'"
  [maxLabelLength]="4"
  [config]="userLookupConfig"
  [getItemQuery]="getUserQuery"
  [getItemsQuery]="getUsersQuery"
  [editMode]="isFieldInEditMode('responsibleId')"
  [errors]="responsibleIdErrors()"
  (editModeChange)="onFieldEditModeChange('responsibleId', $event)"
  (canceled)="onFieldCancel('responsibleId')"
  formControlName="responsibleId"
></ets-uni-select-lookup>
```

### Описание параметров в контексте примера

**`entityType="user"`**
- Указывает, что компонент работает с сущностью типа `"user"` (пользователи)
- Используется для кэширования результатов в глобальном сторе `UniSelectLookupStore`
- Ключ кэша будет формироваться как `"user_" + id` для опций и `"user_" + searchKey` для результатов поиска

**`[label]="'Ответственный'"`**
- Метка поля для отображения в режиме просмотра через `lib-control-wrap`
- При наличии `label` компонент работает в режиме просмотра/редактирования
- В режиме просмотра (`editMode = false`) показывается только текст "Ответственный: [значение]"
- В режиме редактирования (`editMode = true`) показывается селект с возможностью выбора

**`[maxLabelLength]="4"`**
- Ограничивает длину отображаемого текста в опциях до 4 символов
- Если текст длиннее, он обрезается с добавлением `"..."` в конце
- **Примечание:** В данном примере значение `4` очень мало и может быть ошибкой или тестовым значением. Обычно используется значение 30-50 символов

**`[config]="userLookupConfig"`**
- Конфигурация компонента, созданная через `createUserLookupConfig()`
- В примере содержит:
  ```typescript
  userLookupConfig = createUserLookupConfig({
    placeholder: 'Выберите ответственного',
    filterPlaceholder: 'Введите минимум 3 символа для поиска...',
    baseFilter: { active: true } as UserFilterInput,
  });
  ```
- Настраивает минимальную длину поиска (3 символа), дебаунс (300мс), функции преобразования данных и базовый фильтр (только активные пользователи)

**`[getItemQuery]="getUserQuery"`**
- GraphQL запрос для получения одного пользователя по ID
- Создается через `createGetUserQuery()`
- Используется при загрузке выбранного пользователя при инициализации или при открытии селекта

**`[getItemsQuery]="getUsersQuery"`**
- GraphQL запрос для получения списка пользователей по фильтру
- Создается через `createGetUsersQuery({ active: true })`
- Используется при поиске пользователей в селекте
- Базовый фильтр `{ active: true }` ограничивает поиск только активными пользователями

**`[editMode]="isFieldInEditMode('responsibleId')"`**
- Динамически определяет режим редактирования для поля `responsibleId`
- Метод `isFieldInEditMode()` проверяет состояние в объекте `fieldEditModes[fieldName]`
- При `true` - показывается селект для редактирования
- При `false` - показывается только текст в режиме просмотра

**`[errors]="responsibleIdErrors()"`**
- Ошибки валидации для поля `responsibleId`
- Метод `responsibleIdErrors()` вызывает `getFieldErrors('responsibleId')`
- Возвращает `{ message: string } | null` в зависимости от состояния FormControl
- Отображается в `lib-control-wrap` под меткой поля

**`(editModeChange)="onFieldEditModeChange('responsibleId', $event)"`**
- Обработчик события изменения режима редактирования
- Метод `onFieldEditModeChange()`:
  - При входе в режим редактирования (`isEdit = true`):
    - Сохраняет исходное значение в `originalValues[fieldName]`
    - Для `responsibleId` асинхронно проверяет права через `applyResponsibleEditState()`
    - Активирует FormControl (если есть права)
  - Обновляет состояние `fieldEditModes[fieldName]`

**`(canceled)="onFieldCancel('responsibleId')"`**
- Обработчик события отмены изменений
- Метод `onFieldCancel()`:
  - Восстанавливает исходное значение из `originalValues[fieldName]`
  - Сбрасывает состояние `dirty` и `touched` у FormControl
  - Выходит из режима редактирования (`fieldEditModes[fieldName] = false`)
  - Удаляет сохраненное исходное значение

**`formControlName="responsibleId"`**
- Привязка к FormControl в Reactive Form
- Компонент реализует `ControlValueAccessor`, поэтому автоматически интегрируется с Angular Forms
- Значение FormControl должно быть типа `number | null` (ID выбранного пользователя)
- При изменении значения в селекте автоматически обновляется FormControl
- При изменении FormControl (например, через `setValue()`) автоматически обновляется селект

### Логика работы в данном примере

1. **Инициализация:**
   - При загрузке формы компонент получает значение `responsibleId` из FormControl через `writeValue()`
   - Если значение не `null`, загружает пользователя по ID через `getItemQuery`
   - Проверяет права на редактирование через `canEditFn` (если задан в конфиге)

2. **Режим просмотра:**
   - Показывается только текст с меткой "Ответственный: [имя пользователя]"
   - При клике на текст вызывается `editModeChange(true)`, переход в режим редактирования

3. **Режим редактирования:**
   - Показывается селект с возможностью поиска и выбора пользователя
   - При поиске выполняется запрос через `getItemsQuery` с фильтром из `config.baseFilter`
   - Результаты кэшируются в глобальном сторе по ключу `"user_" + searchKey`

4. **Отмена изменений:**
   - При нажатии кнопки отмены вызывается `canceled`
   - Восстанавливается исходное значение из `originalValues['responsibleId']`
   - Выход из режима редактирования

5. **Валидация:**
   - Ошибки валидации FormControl отображаются через `[errors]`
   - Компонент автоматически синхронизируется с состоянием FormControl

## Архитектура

### Структура компонента

```
uni-select-lookup/
├── uni-select-lookup.component.ts      # Основной компонент
├── uni-select-lookup.component.html    # Шаблон (2 режима: с label и без)
├── uni-select-lookup.component.css     # Стили
├── uni-select-lookup.facade.ts         # Фасад для GraphQL запросов
├── uni-select-lookup.store.ts          # Глобальный стор для кэширования
├── uni-select-lookup.types.ts          # Типы и интерфейсы
└── user-select-lookup.example.ts       # Пример конфигурации для users
```

### Ключевые зависимости

- **UniSelectLookupFacade** - абстракция для GraphQL запросов (слабая связанность)
- **UniSelectLookupStore** - глобальный стор для кэширования опций и результатов поиска
- **ControlValueAccessor** - интеграция с Angular Forms
- **lib-control-wrap** - компоненты для режима просмотра/редактирования

## Основная логика работы

### 1. Инициализация (`ngOnInit`)

При инициализации компонента:

1. **Инициализация `maxLabelLength`**:
   - Преобразует строковое значение в число (если передано как строка)
   - Устанавливает `null`, если значение невалидно или не передано (без ограничения длины)

2. **Настройка дебаунса для поиска**:
   - Создает подписку на `filterSubject` с дебаунсом (по умолчанию 300мс)
   - Использует `distinctUntilChanged` для предотвращения дублирующих запросов
   - Автоматически отписывается при уничтожении компонента

### 2. Загрузка элемента по ID (`loadItemById`)

**Цель**: Загрузить и отобразить элемент по его ID (например, при установке значения через `writeValue` или при открытии селекта).

**Алгоритм**:

1. **Проверка кэша**:
   ```typescript
   const cached = this.store.getCachedOption(this.entityType, id);
   ```
   - Если опция найдена в кэше, добавляет её к текущим опциям (если её там нет)
   - Если опция уже есть, обновляет её
   - **Возврат** (запрос к серверу не выполняется)

2. **Загрузка с сервера** (если нет в кэше):
   - Устанавливает `loadingById = true`
   - Создает GraphQL запрос с актуальным ID
   - Вызывает `facade.getById(query)`

3. **Обработка результата**:
   - Преобразует данные в `LookupOption` через `config.labelFn` и `config.idFn`
   - Формирует URL для фото (если есть `photoFile.filepath`)
   - Извлекает статус активности (`active`)
   - Добавляет опцию к текущим (или обновляет существующую)
   - **Сохраняет в кэш**: `store.setCachedOption(entityType, id, option)`

4. **Обработка ошибок**:
   - Создает fallback опцию с `label = String(id)`
   - Устанавливает `loadingById = false`

### 3. Поиск элементов (`searchItems`)

**Цель**: Найти элементы по поисковому тексту с применением фильтров.

**Алгоритм**:

1. **Проверка минимальной длины**:
   ```typescript
   const minLength = this.config.minSearchLength ?? 2;
   if (trimmed.length < minLength) {
     // Показываем только выбранный элемент или пустой список
     return;
   }
   ```

2. **Проверка кэша поиска**:
   ```typescript
   const searchKey = this.getSearchKey(trimmed);
   const cached = this.store.getCachedSearch(this.entityType, searchKey);
   ```
   - Ключ кэша: `JSON.stringify(baseFilter) + "_" + searchText`
   - Если результат в кэше, использует его и **возврат**

3. **Выполнение поиска** (если нет в кэше):
   - Устанавливает `searching = true`
   - Создает фильтр:
     ```typescript
     const baseFilter = this.config.baseFilter ?? {};
     const searchFilter = this.config.createFilterFromSearch?.(trimmed) ?? {};
     const filter = { ...baseFilter, ...searchFilter };
     ```
   - Выполняет GraphQL запрос через `facade.search(query)`

4. **Обработка результатов**:
   - Преобразует каждый элемент в `LookupOption`
   - Обеспечивает уникальность значений через `ensureUnique()`
   - **Сохраняет в кэш**: `store.setCachedSearch(entityType, searchKey, uniqueOptions)`

5. **Обработка ошибок**:
   - Устанавливает пустой список опций
   - Устанавливает `searching = false`

### 4. Проверка прав на редактирование (`checkEditPermissions`)

**Цель**: Динамически блокировать/разблокировать поле в зависимости от прав пользователя.

**Алгоритм**:

1. **Проверка наличия функции**:
   ```typescript
   const canEditFn = this.config.canEditFn;
   if (!canEditFn) {
     // Если функция не задана, разрешаем редактирование
     this._disabledFromPermissionCheck = false;
     return;
   }
   ```

2. **Выполнение проверки**:
   ```typescript
   const canEdit = await Promise.resolve(canEditFn(currentValue));
   this._disabledFromPermissionCheck = !canEdit;
   ```
   - Если `canEdit = true` → `_disabledFromPermissionCheck = false` (разрешено)
   - Если `canEdit = false` → `_disabledFromPermissionCheck = true` (заблокировано)

3. **Обработка ошибок**:
   - В случае ошибки блокирует редактирование (безопасный подход)

4. **Когда вызывается**:
   - При установке значения через `writeValue()` (если значение не `null`)
   - При входе в режим редактирования через `onEditModeChange(true)`

#### Сценарии блокировки поля при отсутствии прав

**Сценарий 1: Функция проверки прав не задана**
- **Условие:** `config.canEditFn` не определен или `undefined`
- **Результат:** Поле **НЕ блокируется** (`_disabledFromPermissionCheck = false`)
- **Поведение:** Компонент разрешает редактирование, полагаясь на другие источники блокировки (FormControl, `@Input() disabled`)

**Сценарий 2: Функция проверки прав возвращает `true`**
- **Условие:** `canEditFn(currentValue)` возвращает `true` или `Promise<true>`
- **Результат:** Поле **НЕ блокируется** (`_disabledFromPermissionCheck = false`)
- **Поведение:** Пользователь имеет права на редактирование, поле доступно для изменения

**Сценарий 3: Функция проверки прав возвращает `false`**
- **Условие:** `canEditFn(currentValue)` возвращает `false` или `Promise<false>`
- **Результат:** Поле **блокируется** (`_disabledFromPermissionCheck = true`)
- **Поведение:** Пользователь не имеет прав на редактирование, селект становится недоступным (`disabled = true`)
- **Пример:** Пользователь не имеет права `changeResponsible` и не является текущим ответственным

**Сценарий 4: Ошибка при проверке прав**
- **Условие:** `canEditFn(currentValue)` выбрасывает исключение или возвращает rejected Promise
- **Результат:** Поле **блокируется** (`_disabledFromPermissionCheck = true`)
- **Поведение:** Безопасный подход - при неопределенности блокируем редактирование
- **Пример:** Ошибка сети при запросе к серверу для проверки прав

**Сценарий 5: Значение поля равно `null`**
- **Условие:** При установке значения через `writeValue(null)`
- **Результат:** Поле **НЕ блокируется** (`_disabledFromPermissionCheck = false`)
- **Поведение:** Если поле пустое, разрешаем редактирование (пользователь может выбрать значение)
- **Примечание:** Проверка прав выполняется только при наличии значения (`value != null`)

**Сценарий 6: Изменение значения в режиме редактирования**
- **Условие:** Пользователь входит в режим редактирования (`editMode = true`)
- **Результат:** Проверка прав выполняется заново с текущим значением
- **Поведение:** 
  - Если права есть → поле доступно для редактирования
  - Если прав нет → поле блокируется, но режим редактирования остается активным (пользователь видит заблокированный селект)

#### Взаимодействие с другими источниками блокировки

Проверка прав является одним из источников состояния `disabled`. Приоритеты:

1. **`@Input() disabled`** (наивысший приоритет)
   - Если установлен явно, игнорирует проверку прав и состояние FormControl
   - Пример: `[disabled]="true"` → поле всегда заблокировано

2. **`_disabledFromControl || _disabledFromPermissionCheck`** (если `@Input() disabled` не установлен)
   - Поле блокируется, если **либо** FormControl disabled, **либо** нет прав
   - Пример: `formControl.disabled = false` + `canEditFn() = false` → поле заблокировано

3. **Только `_disabledFromControl`** (если проверка прав не выполняется)
   - Если `canEditFn` не задан, используется только состояние FormControl

#### Примеры использования

**Пример 1: Блокировка при отсутствии права**
```typescript
userLookupConfig = createUserLookupConfig({
  placeholder: 'Выберите ответственного',
  baseFilter: { active: true },
  canEditFn: async (currentValue: number | null) => {
    // Проверка права changeResponsible
    const hasRight = this.userStore.user()?.componentRights?.some(
      c => c.name === 'changeResponsible'
    );
    if (hasRight) return true;
    
    // Если права нет, поле блокируется
    return false;
  }
});
```

**Пример 2: Условная блокировка в зависимости от значения**
```typescript
userLookupConfig = createUserLookupConfig({
  placeholder: 'Выберите ответственного',
  baseFilter: { active: true },
  canEditFn: async (currentValue: number | null) => {
    // Разрешаем редактирование, если поле пустое
    if (!currentValue) return true;
    
    // Проверяем, является ли текущий ответственный фейковым пользователем
    const user = await this.getUserById(currentValue);
    return user?.isFake === true; // Можно редактировать только фейковых
  }
});
```

**Пример 3: Блокировка при ошибке**
```typescript
userLookupConfig = createUserLookupConfig({
  placeholder: 'Выберите ответственного',
  baseFilter: { active: true },
  canEditFn: async (currentValue: number | null) => {
    try {
      // Запрос к серверу для проверки прав
      const result = await this.checkPermissions(currentValue);
      return result.canEdit;
    } catch (error) {
      // При ошибке поле будет заблокировано (безопасный подход)
      throw error; // или return false;
    }
  }
});
```

#### Визуальное поведение

Когда поле блокируется из-за отсутствия прав:

1. **В режиме просмотра** (`editMode = false`):
   - Отображается только текст с выбранным значением
   - Внешне не отличается от обычного режима просмотра

2. **В режиме редактирования** (`editMode = true`):
   - Селект отображается, но имеет атрибут `disabled = true`
   - Селект визуально затемнен (стили PrimeNG для disabled)
   - Пользователь не может открыть выпадающий список
   - Пользователь не может изменить значение

3. **При инициализации**:
   - Если значение уже установлено и прав нет → поле сразу блокируется
   - Если значение `null` → поле доступно (проверка прав не выполняется)

### 5. Логика состояния `disabled`

Компонент поддерживает три источника состояния `disabled`:

1. **`@Input() disabled`** - явное указание из родительского компонента (имеет приоритет)
2. **`_disabledFromControl`** - состояние из FormControl через `setDisabledState()`
3. **`_disabledFromPermissionCheck`** - состояние из проверки прав

**Вычисляемое свойство `isDisabled`**:
```typescript
get isDisabled(): boolean {
  // Если Input disabled установлен явно, используем его
  if (this.disabled !== undefined) {
    return this.disabled;
  }
  // Объединяем состояние из FormControl и проверки прав
  return this._disabledFromControl || this._disabledFromPermissionCheck;
}
```

**Приоритет**:
1. `@Input() disabled` (если установлен явно)
2. `_disabledFromControl || _disabledFromPermissionCheck` (если Input не установлен)

### 6. Интеграция с Angular Forms (`ControlValueAccessor`)

Компонент реализует `ControlValueAccessor` для интеграции с Angular Forms:

**`writeValue(value: number | null)`**:
- Устанавливает внутреннее значение `_value`
- Если значение не `null`:
  - Проверяет кэш опций
  - Загружает элемент по ID (если нет в кэше)
  - **Проверяет права на редактирование**
- Если значение `null`:
  - Очищает список опций
  - Разрешает редактирование (сбрасывает `_disabledFromPermissionCheck`)

**`registerOnChange(fn)`** и **`registerOnTouched(fn)`**:
- Сохраняют колбэки для уведомления формы об изменениях

**`setDisabledState(isDisabled: boolean)`**:
- Устанавливает `_disabledFromControl` из состояния FormControl
- Вызывается автоматически Angular Forms при изменении состояния FormControl

### 7. Режимы работы

#### Режим с `label` (через `lib-control-wrap`)

Когда передан `@Input() label`:

```html
<lib-control-wrap [editMode]="editMode">
  <lib-control-view>
    <!-- Режим просмотра: показывает только текст -->
    <div>{{ getDisplayValue() }}</div>
  </lib-control-view>
  <lib-control>
    <!-- Режим редактирования: показывает селект -->
    <p-select [disabled]="isDisabled">...</p-select>
  </lib-control>
</lib-control-wrap>
```

**Особенности**:
- Селект показывается только при `editMode = true`
- При `editMode = false` показывается только текст (режим просмотра)
- Поддерживает кнопку отмены изменений

#### Режим без `label` (простой селект)

Когда `label` не передан:

```html
<p-select [disabled]="isDisabled">...</p-select>
```

**Особенности**:
- Селект всегда виден
- Не поддерживает режим просмотра/редактирования
- Используется для простых случаев без `lib-control-wrap`

### 8. Кэширование

**Глобальный стор `UniSelectLookupStore`**:

1. **Кэш опций по ID**:
   ```typescript
   store.setCachedOption(entityType, id, option);
   const cached = store.getCachedOption(entityType, id);
   ```
   - Ключ: `entityType + "_" + id`
   - Используется при загрузке элемента по ID

2. **Кэш результатов поиска**:
   ```typescript
   store.setCachedSearch(entityType, searchKey, options);
   const cached = store.getCachedSearch(entityType, searchKey);
   ```
   - Ключ: `entityType + "_" + searchKey`
   - `searchKey = JSON.stringify(baseFilter) + "_" + searchText`
   - Используется при поиске элементов

**Преимущества**:
- Избегает повторных запросов к серверу
- Улучшает производительность
- Сохраняет состояние между переключениями режимов редактирования

### 9. Обработка событий

**`onFilter(event)`**:
- Получает текст поиска из PrimeNG Select
- Отправляет в `filterSubject` для дебаунса

**`onShow()`**:
- Вызывается при открытии селекта
- Если есть выбранное значение, загружает его (для отображения в списке)

**`onChangeValue(value)`**:
- Обновляет внутреннее значение `_value`
- Уведомляет форму через `onChange(value)`
- Если значение не `null` и опции нет в списке, загружает её

**`onEditModeChange(isEdit)`**:
- При входе в режим редактирования:
  - Сохраняет исходное значение в `originalValue`
  - **Проверяет права на редактирование**
- Эмитит событие `editModeChange`

**`onCancel()`**:
- Восстанавливает исходное значение из `originalValue`
- Сбрасывает режим редактирования
- Эмитит событие `canceled`

### 10. Уникальность опций

Метод `ensureUnique()` гарантирует, что в списке опций нет дубликатов по `value`:

```typescript
private ensureUnique(options: LookupOption[]): LookupOption[] {
  const seen = new Set<number>();
  return options.filter(opt => {
    if (seen.has(opt.value)) {
      return false; // Пропускаем дубликат
    }
    seen.add(opt.value);
    return true;
  });
}
```

Используется:
- После получения результатов поиска
- При добавлении опций из кэша

## Примеры использования

### Базовый пример (без проверки прав)

```typescript
import { createUserLookupConfig, createGetUserQuery, createGetUsersQuery } from '@shared/components/uni-select-lookup';

@Component({...})
export class MyComponent {
  userLookupConfig = createUserLookupConfig({
    placeholder: 'Выберите пользователя',
    baseFilter: { active: true }
  });
  
  getUserQuery = createGetUserQuery();
  getUsersQuery = createGetUsersQuery({ active: true });
}
```

```html
<ets-uni-select-lookup
  entityType="user"
  [config]="userLookupConfig"
  [getItemQuery]="getUserQuery"
  [getItemsQuery]="getUsersQuery"
  formControlName="userId"
></ets-uni-select-lookup>
```

### С проверкой прав на редактирование

```typescript
@Component({...})
export class ClientFormComponent {
  userLookupConfig = createUserLookupConfig({
    placeholder: 'Выберите ответственного',
    baseFilter: { active: true },
    canEditFn: (currentValue: number | null) => this.canEditResponsibleField(currentValue)
  });

  private async canEditResponsibleField(currentValue?: number | null): Promise<boolean> {
    // Проверка права changeResponsible
    if (this.userStore.user()?.componentRights?.some(c => c.name === 'changeResponsible')) {
      return true;
    }
    
    // Проверка, является ли текущий пользователь ответственным
    const currentUserId = this.userStore.user()?.id;
    if (currentUserId != null && currentValue != null && currentUserId === currentValue) {
      return true;
    }
    
    // Проверка, является ли текущий ответственный фейковым пользователем
    if (!currentValue) return false;
    const result = await firstValueFrom(
      this.apollo.query<{ users?: Array<{ id: number; isFake?: boolean | null }> }>({
        query: SEARCH_USERS,
        variables: { filter: { ids: [currentValue] } },
        fetchPolicy: 'cache-first',
      })
    );
    const user = result.data?.users?.find(u => u.id === currentValue);
    return user?.isFake === true;
  }
}
```

### С режимом просмотра/редактирования

```html
<ets-uni-select-lookup
  entityType="user"
  [config]="userLookupConfig"
  [getItemQuery]="getUserQuery"
  [getItemsQuery]="getUsersQuery"
  [label]="'Ответственный'"
  [editMode]="isFieldInEditMode('responsibleId')"
  [errors]="responsibleIdErrors()"
  (editModeChange)="onFieldEditModeChange('responsibleId', $event)"
  (canceled)="onFieldCancel('responsibleId')"
  formControlName="responsibleId"
></ets-uni-select-lookup>
```

## Конфигурация (`LookupConfig`)

```typescript
interface LookupConfig<TItem, TFilter> {
  // Настройки поиска
  minSearchLength?: number;        // Минимальная длина для поиска (по умолчанию: 2)
  debounceTime?: number;           // Дебаунс поиска в мс (по умолчанию: 300)
  
  // UI настройки
  placeholder?: string;            // Placeholder для селекта
  filterPlaceholder?: string;      // Placeholder для поля поиска
  size?: 'small' | 'large';       // Размер селекта (PrimeNG)
  
  // Функции преобразования
  labelFn: (item: TItem) => string;           // Преобразование в label
  idFn: (item: TItem) => number;              // Извлечение ID
  
  // Фильтры
  baseFilter?: TFilter;                        // Базовый фильтр (всегда применяется)
  createFilterFromSearch?: (searchText: string) => TFilter;  // Динамический фильтр из поиска
  
  // Проверка прав
  canEditFn?: (currentValue: number | null) => Promise<boolean> | boolean;
}
```

## Важные моменты

1. **Кэширование**: Компонент автоматически кэширует результаты, что улучшает производительность при повторных запросах.

2. **Дебаунс**: Поиск выполняется с задержкой (по умолчанию 300мс), чтобы избежать избыточных запросов при быстром вводе.

3. **Уникальность**: Автоматически удаляет дубликаты опций по значению `value`.

4. **Проверка прав**: Выполняется асинхронно и может блокировать редактирование в зависимости от бизнес-логики.

5. **Интеграция с формами**: Полностью совместим с Angular Reactive Forms и Template-driven Forms через `ControlValueAccessor`.

6. **Два режима**: Поддерживает работу с `lib-control-wrap` (режим просмотра/редактирования) и без него (простой селект).

7. **Обработка ошибок**: При ошибках загрузки создает fallback опции, чтобы пользователь мог видеть выбранное значение.

8. **ChangeDetectionStrategy.OnPush**: Использует OnPush стратегию для оптимизации производительности, поэтому важно использовать signals и вызывать `cdr.markForCheck()` при необходимости.
