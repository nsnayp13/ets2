# GraphQL Architecture Style Guide

Архитектурные принципы работы с GraphQL резолверами, фильтрацией и DataLoaders в проекте ETS.

---

## 1. Типизация

### Output модели
- Содержат **только простые данные** (примитивы и ID)
- **Не содержат вложенных связей** — только `*Id` полей
- Связи разрешаются через `@ResolveField`
- Все методы ресолверов должны возвращать тип Output (кроме delete)

### ResolveField
- `@Parent()` всегда типизирован как основная Output модель
- Возвращаемый тип — связанный Output или массив Output
- Всегда `async` и возвращает `Promise`

### Query/Mutation
- Все методы полностью типизированы
- Параметры используют Input типы с валидаторами
- Возвращают Output типы или массивы Output

### Input модели
- Имплементируют интерфейсы из `lib/service`
- Содержат валидаторы `class-validator`
- Используются в `@Args()` с типом и nullable опцией

**Принцип:**
```
Entity (lib/service) → Interface → Input (apps/back) → Output (apps/back)
```

---

## 2. Фильтрация

### Структура Filter Input
- Все поля **обязательно валидируемы** 
- Массивы проверяются через `@IsArray()` и `@IsNumber({}, { each: true })`
- Boolean через `@IsBoolean()`

### Передача фильтров
- Query → Repository.filter(filter)
- Repository строит `where` условие для MikroORM


## 3. DataLoaders

### Назначение
- Решает проблему **N+1 запросов**
- Батчит несколько запросов в один SQL
- Кэширует результаты в рамках одного запроса

### Архитектура
- Инжектится в резолвер через конструктор
- Используется только в `@ResolveField` методах
- Возвращает Entity, маппинг через Mapper

### Типы DataLoaders
1. **FKDataLoader** — для ManyToOne и OneToOne связей (только где в родителе есть ссылка на ребенка) без фильтров
2. **Специализированные** — для OneToMany с фильтрацией (выборка коллекций или если есть комбинированный ключ для dataloader например фильтр)


## 4. FKDataLoader

### Назначение
Универсальный DataLoader для простых FK связей (ManyToOne, OneToOne) без фильтрации в @ResolveField

### API
```typescript
fkDataLoader.create<TEntity, TKey>(
    entityClass: EntityName<TEntity>,
    fkField: string = 'id'
): DataLoader<TKey, TEntity | null>
```

### Когда использовать
- ✅ ManyToOne связи (многие клиенты → одна компания)
- ✅ OneToOne связи (один клиент → один отдел)
- ✅ Простая загрузка по FK без фильтров

### Когда НЕ использовать
- ❌ OneToMany связи (нужен специализированный DataLoader)
- ❌ Связи с фильтрацией (нужен специализированный DataLoader)
- ❌ Сложная логика загрузки

**Принцип:** FKDataLoader автоматически создает и кэширует loaders по ключу `EntityName_fkField`.

---

## 5. Контекстные Input (OmitType)

### Назначение
Исключить поля из Filter, которые известны из контекста ResolveField.

### Naming Convention
```typescript
AccountFilterInput              // Базовый (все поля)
AccountFilterInputClientCtx     // Контекст клиента (без clientIds)
AccountFilterInputCompanyCtx    // Контекст компании (без companyIds)
```

### Создание
```typescript
@InputType()
export class AccountFilterInputClientCtx extends OmitType(
    AccountFilterInput,
    ['clientIds', 'companyIds'] as const
) {}
```

### Использование в ResolveField
```typescript
@ResolveField(() => [AccountOutput])
async accounts(
    @Parent() client: ClientOutput,
    @Args('filter', { type: () => AccountFilterInputClientCtx, nullable: true })
    filter?: AccountFilterInputClientCtx,
): Promise<AccountOutput[]> {
    // clientId берется из parent, не из фильтра
    return this.accountDataLoader
        .accountsByClient()
        .load({ clientId: client.id, filter });
}
```

### DataLoader восстанавливает контекст
```typescript
// В DataLoader
const serviceFilter: AccountFilterInterface = {
    ...filter,  // Поля из контекстного фильтра
    clientIds: [...clientIds],  // Добавляем из ключей
};
```

**Принцип:** Упрощаем API и предотвращаем противоречивые данные.


## 6. Репозитории

### Назначение
Репозиторий отвечает за **поиск entity** и возвращает чистые Entity без связей.

### Правила репозитория
- Находится в `lib/service`
- Имеет метод `filter()` для фильтрации
- Принимает `*FilterInterface` из `lib/service`
- Возвращает **только** `Entity[]` или `Entity`
- **НЕ делает populate** связей

### Структура
```typescript
export class AccountRepository extends EntityRepository<AccountEntity> {
    async filter(filter: AccountFilterInterface): Promise<AccountEntity[]> {
        const qb = this.createQueryBuilder();
        
        if (filter.ids?.length) {
            qb.andWhere({ id: { $in: filter.ids } });
        }
        
        if (filter.active !== undefined) {
            qb.andWhere({ active: filter.active });
        }
        
        // ✅ Возвращаем Entity БЕЗ populate
        return await qb.getResult();
    }
}
```

### Где делается populate
За подгрузку связей отвечает **контекст вызова**:
- ✅ **Сервис** — если нужны связи для бизнес-логики
- ✅ **DataLoader** — если нужны связи для ResolveField
- ✅ **Резолвер** — если нужны связи для конкретного Query

```typescript
// В сервисе
async getUserWithRelations(id: number) {
    const user = await this.userRepo.findOne({ id });
    // ✅ Сервис решает, какие связи нужны
    await this.em.populate(user, ['department', 'partner']);
    return user;
}

// В DataLoader
async (keys) => {
    const accounts = await this.accountRepo.filter({ ids: keys });
    // ✅ DataLoader решает, какие связи нужны
    await this.em.populate(accounts, ['clientAccount', 'branch']);
    return accounts;
}
```

**Принцип:** Репозиторий возвращает чистые Entity. Контекст вызова решает, что популировать.

---

## 7. Сервисы

### Структура Service
- Находится в `lib/service`
- Использует репозитории для запросов
- Реализует бизнес-логику
- Популирует связи при необходимости

### Не знает о GraphQL
- ❌ Не использует GraphQL Input типы
- ❌ Не возвращает GraphQL Output типы
- ❌ Не использует декораторы `@Field`, `@ObjectType`
- ✅ Работает только с Entity и Interface

### Вызывается из
- Резолвера (в Query/Mutation)
- DataLoader (в batch функции)

### Использование репозитория
```typescript
@Injectable()
export class ClientService {
    constructor(
        @InjectRepository(ClientEntity) 
        private clientRepo: ClientRepository,
        private em: EntityManager,
    ) {}

    async findWithFilters(filter: ClientFilterInterface): Promise<ClientEntity[]> {
        // ✅ Вызываем репозиторий для фильтрации
        const clients = await this.clientRepo.filter(filter);
        
        // ✅ Сервис решает, какие связи популировать
        if (clients.length > 0) {
            await this.em.populate(clients, ['company', 'department', 'responsible']);
        }
        
        return clients;
    }
}
```

**Принцип:** Сервис — оркестратор между репозиторием и бизнес-логикой.

---

## 8. Mappers

### Назначение
Преобразование `Entity` (из lib/service) в `Output` (GraphQL модель).

### Правила
- Один Mapper на каждую Entity
- **Синхронный** (не `async`)
- **Не выполняет запросов** к БД
- FK связи преобразуются в ID: `entity.company?.id`

### Структура
```typescript
@Injectable()
export class ClientOutputMapper {
    entityToOutput(entity: ClientEntity): ClientOutput {
        const output = new ClientOutput();
        
        output.id = entity.id;
        output.potential = entity.potential || null;
        output.companyId = entity.company?.id || null;  // FK → ID
        output.active = entity.active ?? true;
        
        return output;
    }
}
```

### Использование
- Инжектится в резолвер
- Вызывается в Query после получения Entity
- Вызывается в ResolveField после DataLoader

**Принцип:** Mapper — чистая трансформация данных без побочных эффектов.

---

## 9. Специализированные DataLoaders

### Когда создавать
- OneToMany связи с фильтрацией
- Сложная логика загрузки
- Нужен составной ключ (например, `{ clientId, filter }`)

### Структура
```typescript
@Injectable()
export class AccountDataLoader {
    private accountsByClientLoader: DataLoader<AccountsByClientKey, AccountEntity[]>;

    constructor(
        private em: EntityManager,
        @InjectRepository(AccountEntity)
        private accountRepo: AccountRepository, // ✅ Инжектим репозиторий
    ) {
        this.accountsByClientLoader = new DataLoader(async (keys) => {
            const clientIds = keys.map(key => key.clientId);
            const filter = keys[0]?.filter;
            
            // ✅ Вызываем репозиторий для фильтрации
            const accounts = await this.accountRepo.filter({
                ...filter,
                clientIds: [...clientIds],
            });
            
            // ✅ DataLoader решает, что популировать
            if (accounts.length > 0) {
                await this.em.populate(accounts, ['clientAccount', 'branch']);
            }
            
            // Группируем по clientId
            const grouped = groupByClientId(accounts);
            
            // Возвращаем в порядке ключей
            return keys.map(key => grouped.get(key.clientId) || []);
        });
    }

    accountsByClient() {
        return this.accountsByClientLoader;
    }
}
```

### Составные ключи
```typescript
type AccountsByClientKey = {
    clientId: number;
    filter?: AccountFilterInputClientCtx | null;
};
```

**Принцип:** Специализированные DataLoaders вызывают сервисы с фильтрацией.

---

## 10. Поток данных (Query)

```
1. GraphQL Query с фильтром
   ↓
2. ClientResolver.clients(filter)
   ↓
3. ClientService.findWithFilters(filter)
   ↓
4. ClientRepository.filter(filter) — возвращает Entity[] БЕЗ связей
   ↓
5. ClientService.populate() — популирует нужные связи
   ↓
6. ClientOutputMapper.entityToOutput() — преобразует в Output[]
   ↓
7. Возврат Output[] клиенту
```

---

## 11. Поток данных (ResolveField)

```
1. GraphQL запрашивает связь (например, company)
   ↓
2. ClientResolver.company(@Parent() client: ClientOutput)
   ↓
3. FKDataLoader.create(CompanyEntity).load(client.companyId)
   ↓
4. DataLoader батчит запросы: [1, 2, 3] → SELECT * WHERE id IN (1,2,3)
   ↓
5. CompanyOutputMapper.entityToOutput() — преобразует в CompanyOutput
   ↓
6. Возврат CompanyOutput клиенту
```

**Результат:** 2 SQL запроса вместо N+1.

---

## Чек-лист архитектурных принципов

### ✅ Типизация
- [ ] Output без вложенных связей (только ID)
- [ ] ResolveField Parent типизирован как основная Output модель
- [ ] Input имплементирует Interface из lib/service

### ✅ Фильтрация
- [ ] Все поля фильтра опциональны
- [ ] Валидаторы class-validator
- [ ] Контекстные фильтры через OmitType

### ✅ DataLoaders
- [ ] FKDataLoader для ManyToOne/OneToOne
- [ ] Специализированные для OneToMany
- [ ] Используется только в ResolveField

### ✅ Репозитории
- [ ] Метод filter() в репозитории
- [ ] Возвращает Entity[] БЕЗ populate
- [ ] Не делает populate связей

### ✅ Сервисы
- [ ] Использует репозиторий для запросов
- [ ] Не знает о GraphQL (Input/Output)
- [ ] Популирует связи при необходимости

### ✅ Mappers
- [ ] Синхронный (не async)
- [ ] Не выполняет запросов
- [ ] FK связи → ID

---

## Структура файлов

```
apps/back/src/app/api/client/
├── model/
│   ├── client.output.ts          # @ObjectType() с @Field()
│   ├── client-filter.input.ts    # @InputType() с валидаторами
│   └── client-*.input.ts         # Create/Update Input
├── mappers/
│   └── client-output.mapper.ts   # ClientOutputMapper
├── loaders/
│   └── client.loader.ts          # Специализированный DataLoader (опционально)
└── client.resolver.ts            # @Resolver() с Query и ResolveField

lib/service/src/lib/client/
├── client.entity.ts              # @Entity() с @Property()
├── client.types.ts               # type ClientFields, ClientID
├── client.interface.ts           # ClientFilterInterface
├── client.repository.ts          # Repository с методом filter()
└── client.service.ts             # @Injectable() использует Repository
```

---

## Итоговая схема

```
┌─────────────────────────────────────────────┐
│          GraphQL Query + Filter             │
└──────────────────┬──────────────────────────┘
                   ↓
┌─────────────────────────────────────────────┐
│  Resolver (apps/back)                       │
│  - Валидирует Input                         │
│  - Вызывает Service                         │
└──────────────────┬──────────────────────────┘
                   ↓
┌─────────────────────────────────────────────┐
│  Service (lib/service)                      │
│  - Вызывает Repository.filter()             │
│  - Популирует связи                         │
└──────────────────┬──────────────────────────┘
                   ↓
┌─────────────────────────────────────────────┐
│  Repository (lib/service)                   │
│  - Принимает Interface                      │
│  - Возвращает Entity[] БЕЗ связей           │
└──────────────────┬──────────────────────────┘
                   ↓
┌─────────────────────────────────────────────┐
│  Mapper (apps/back)                         │
│  - Entity → Output                          │
│  - FK связи → ID                            │
└──────────────────┬──────────────────────────┘
                   ↓
┌─────────────────────────────────────────────┐
│  ResolveField (apps/back)                   │
│  - FKDataLoader для связей                  │
│  - Mapper для преобразования                │
└─────────────────────────────────────────────┘

Результат: Чистая архитектура + N+1 решена
```

---

## Ключевые принципы

1. **Разделение ответственности:** Repository → Service → Resolver
2. **Типобезопасность:** Interface → Input → Output → Entity
3. **Производительность:** DataLoader батчит запросы (N+1 → 2)
4. **Контекстная фильтрация:** OmitType для ResolveField
5. **Populate по требованию:** Repository БЕЗ связей, контекст решает что популировать
6. **Чистый код:** Mapper синхронный, без запросов
7. **DRY:** FKDataLoader для простых FK, специализированные для сложных

Следование этим принципам обеспечивает:
- ✅ Чистую архитектуру с разделением ответственности
- ✅ Оптимальные SQL запросы без N+1 проблемы
- ✅ Типобезопасность на всех уровнях
- ✅ Переиспользуемость кода
- ✅ Легкую поддержку и расширение

