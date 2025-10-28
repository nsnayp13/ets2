# GraphQL Architecture Style Guide

Компактный свод архитектурных правил для GraphQL резолверов в проекте ETS.

---

## 1. ТИПИЗАЦИЯ

### Output модели

- ✅ Только примитивы и ID полей (без вложенных объектов)
- ✅ Связи разрешаются через `@ResolveField`
- ❌ Никаких вложенных связей напрямую
- Если имеет foreign key то добавляется поле relationId (entity.relation => output.relationId)

### Input модели

- ✅ Имплементируют интерфейсы из `lib/service`
- ✅ Обязательны валидаторы `class-validator`
- ✅ Все поля опциональны для FilterInput

### ResolveField

- ✅ `@Parent()` типизирован как основная Output модель
- ✅ Всегда `async` и возвращает `Promise`
- ✅ Возвращает связанный Output или массив Output

## 2. ФИЛЬТРАЦИЯ

### Filter Input

- ✅ Все поля опциональны и валидируемы
- ✅ Массивы: `@IsArray()` + `@IsNumber({}, { each: true })`
- ✅ Boolean: `@IsBoolean()`

### Контекстные фильтры (OmitType)

- ✅ Naming: `*FilterInput`, `*FilterInputClientCtx`, `*FilterInputCompanyCtx`
- ✅ Исключают поля, известные из контекста ResolveField
- ✅ DataLoader восстанавливает исключенные поля из ключей
- **Цель:** упростить API и предотвратить противоречия

---

## 3. DATALOADERS

### Общие правила

- ✅ Решает проблему N+1 запросов (батчинг + кэширование)
- ✅ Инжектятся в резолвер через конструктор
- ✅ Используются **ТОЛЬКО** в `@ResolveField`
- ✅ Возвращают Entity, маппинг через Mapper

### FKDataLoader (универсальный)

**Использовать для:**

- ✅ ManyToOne связи без фильтров
- ✅ OneToOne связи без фильтров
- ✅ Простая загрузка по FK

**НЕ использовать для:**

- ❌ OneToMany связи
- ❌ Связи с фильтрацией
- ❌ Сложная логика загрузки

**Ключ кэширования:** `EntityName_fkField`

### Специализированные DataLoaders

**Создавать для:**

- ✅ OneToMany связи с фильтрацией
- ✅ Составные ключи: `{ parentId, filter }`
- ✅ Сложная логика загрузки

**Структура:**

- Инжектят только `Repository` и никогда сервисы
- Вызывают `Repository.filter()` с восстановленным контекстом
- Решают, какие связи популировать (`em.populate()`) если нужно
- Группируют результаты и возвращают в порядке ключей

## 4. РЕПОЗИТОРИИ

### Правила

- ✅ Находятся в `lib/service`
- ✅ Имеют метод `filter(FilterInterface): Promise<Entity[]>`
- ✅ Принимают `*FilterInterface` из `lib/service`
- ✅ Возвращают **ТОЛЬКО** `Entity[]` БЕЗ связей
- ❌ **НИКОГДА** не делают `populate` связей

### Ответственность за populate

- **Сервис** — для бизнес-логики
- **DataLoader** — для ResolveField
- **Резолвер** — для конкретного Query

**Принцип:** Репозиторий возвращает чистые Entity. Контекст решает, что популировать.

## 5. СЕРВИСЫ

### Правила

- ✅ Находятся в `lib/service`
- ✅ Используют репозитории для запросов
- ✅ Реализуют бизнес-логику
- ✅ Популируют связи при необходимости

### Не знает о GraphQL

- ❌ Не используют GraphQL Input/Output типы
- ❌ Не используют декораторы `@Field`, `@ObjectType`
- ✅ Работают только с Entity и Type

### Вызывается из

- Резолвера (Query/Mutation)
- DataLoader (batch функция)

**Принцип:** Сервис — оркестратор между репозиторием и бизнес-логикой.

## 6. MAPPERS

### Правила

- ✅ Один Mapper на Entity
- ✅ **Синхронный** (не `async`)
- ✅ **Не выполняет** запросов к БД
- ✅ FK связи преобразуются в ID: `entity.company?.id` в `output.companyId`

### Использование

- Инжектится в резолвер
- Вызывается в ResolveField после DataLoader

**Принцип:** Чистая трансформация без побочных эффектов.

## 7. NAMING CONVENTIONS

### Файлы lib/service

- `*.entity.ts` — Entity с `@Entity()`, `@Property()`
- `*.types.ts` — экспорт типов `*Type` (НЕ интерфейсы)
- `*.repository.ts` — Repository с методом `filter()`
- `*.service.ts` — Service с бизнес-логикой

### Файлы apps/back

- `*.output.ts` — `@ObjectType()` с `@Field()`
- `*.input.ts` — `@InputType()` с валидаторами
- `*-filter.input.ts` — фильтры (базовые и контекстные)
- `*-output.mapper.ts` — Mapper для Entity → Output
- `*.loader.ts` — специализированные DataLoaders
- `*.resolver.ts` — `@Resolver()` с Query/Mutation/ResolveField

---

## 9. СТРУКТУРА ФАЙЛОВ

```
apps/back/src/app/api/client/
├── model/
│   ├── client.output.ts
│   ├── client-filter.input.ts
│   └── client-*.input.ts
├── mappers/client-output.mapper.ts
├── loaders/client.loader.ts (опционально)
└── client.resolver.ts

lib/service/src/lib/client/
├── client.entity.ts
├── client.types.ts (типы для согласованности типов с приложений и lib/service)
├── client.repository.ts
└── client.service.ts
```

## 9. ЧЕКЛИСТ

### Типизация

- [ ] Output без вложенных связей (только ID)
- [ ] ResolveField Parent типизирован как Output модель
- [ ] Input имплементирует Interface из lib/service

### Фильтрация

- [ ] Все поля фильтра опциональны
- [ ] Валидаторы class-validator
- [ ] Контекстные фильтры через OmitType

### DataLoaders

- [ ] FKDataLoader для ManyToOne/OneToOne без фильтров
- [ ] Специализированные для OneToMany и сложных случаев
- [ ] Используется только в ResolveField

### Репозитории

- [ ] Метод filter() принимает Interface
- [ ] Возвращает Entity[] БЕЗ populate
- [ ] Не делает populate связей

### Сервисы

- [ ] Использует репозиторий для запросов
- [ ] Не знает о GraphQL (Input/Output)
- [ ] Популирует связи при необходимости

### Mappers

- [ ] Синхронный (не async)
- [ ] Не выполняет запросов
- [ ] FK связи → ID

---

## 11. КЛЮЧЕВЫЕ ПРИНЦИПЫ

1. **Разделение ответственности:** Repository → Service → Resolver
2. **Типобезопасность:** Interface → Input → Output → Entity
3. **Производительность:** DataLoader батчит запросы (N+1 → 2)
4. **Контекстная фильтрация:** OmitType для ResolveField
5. **Populate по требованию:** Repository БЕЗ связей, контекст решает
6. **Чистый код:** Mapper синхронный, без запросов
7. **DRY:** FKDataLoader для простых FK, специализированные для сложных

---

## 12. ИТОГОВАЯ СХЕМА

```
GraphQL Query + Filter
        ↓
Resolver (apps/back)
  - Валидирует Input (тип из lib/service)
  - Вызывает Service (тип из lib/service)
        ↓
Service (lib/service)
  - Вызывает Repository.filter() (тип из lib/service)
  - Популирует связи
        ↓
Repository (lib/service)
  - Принимает Type (тип из lib/service)
  - Возвращает Entity[] БЕЗ связей
        ↓
Mapper (apps/back)
  - Entity → Output
  - FK связи → ID
        ↓
ResolveField (apps/back)
  - FKDataLoader/SpecializedLoader
  - Mapper для преобразования
```

**Результат:** Чистая архитектура + решена проблема N+1
