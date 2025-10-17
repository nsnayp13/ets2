# GraphQL Entity Generator

Генератор полной структуры GraphQL сущности согласно архитектурным правилам ETS проекта.

## Описание

Генератор создаёт все необходимые файлы для новой GraphQL сущности в соответствии с архитектурой:
- **Repository (данные)** → **Service (логика)** → **Resolver (API)**
- Все файлы с правильными типами, импортами и структурой папок
- Минимальная базовая реализация с TODO комментариями для расширения

## Генерируемые файлы

### Backend GraphQL API (apps/back/src/app/api/[entity]/)
```
├── model/
│   ├── [entity].output.ts              # @ObjectType для GraphQL schema, только примитивы и ID
│   ├── [entity]-filter.input.ts        # Базовый @InputType фильтр с опциональными полями
│   ├── [entity]-create.input.ts        # @InputType для создания, имплементирует CreateType
│   └── [entity]-update.input.ts        # @InputType для обновления, имплементирует UpdateType
├── mappers/
│   └── [entity]-output.mapper.ts       # Синхронный маппер Entity → Output, FK → ID
└── [entity].resolver.ts                # @Resolver с Query/Mutation, инжектит все зависимости
```

### Shared Business Logic (lib/service/src/lib/[entity]/)
```
├── [entity].entity.ts                  # @Entity с @Property, MikroORM модель БД
├── [entity].types.ts                   # export type CreateType, UpdateType, FilterType
├── [entity].repository.ts              # filter(FilterType): Promise<Entity[]> БЕЗ populate
└── [entity].service.ts                 # Бизнес-логика, использует Repository
```

## Использование

### Базовое использование
```bash
# Создать новую сущность
nx g graphql-entity --name=product

# Или короткая форма
nx g graphql-entity product
```

### Dry-run (предварительный просмотр)
```bash
nx g graphql-entity --name=product --dry-run
```

## Что нужно сделать после генерации

### 1. В lib/service/src/lib/[entity]/

#### [entity].entity.ts
- Добавьте свои поля с декораторами `@Property()`
- Добавьте связи с другими сущностями (`@ManyToOne`, `@OneToMany` и т.д.)
- Укажите правильное имя таблицы в `tableName`

#### [entity].types.ts
- Добавьте поля в `CreateType`, `UpdateType`, `FilterType`

#### [entity].repository.ts
- Реализуйте фильтры в методе `filter()`
- Добавьте дополнительные методы репозитория при необходимости

#### [entity].service.ts
- Реализуйте маппинг полей в методах `create()` и `update()`
- Добавьте бизнес-логику и дополнительные методы

### 2. В apps/back/src/app/api/[entity]/

#### model/[entity].output.ts
- Добавьте поля, соответствующие Entity
- FK связи добавляйте как ID поля (`otherId: number`)

#### model/[entity]-filter.input.ts
- Добавьте фильтры с валидаторами

#### model/[entity]-create.input.ts
- Добавьте поля для создания с валидаторами

#### model/[entity]-update.input.ts
- Добавьте поля для обновления с валидаторами

#### mappers/[entity]-output.mapper.ts
- Добавьте маппинг всех полей из Entity в Output
- FK связи мапьте как `entity.relation?.id`

#### [entity].resolver.ts
- Добавьте `@ResolveField` методы для связей
- Используйте `FKDataLoader` для ManyToOne связей
- Создайте специализированные DataLoader для OneToMany с фильтрацией

### 3. Регистрация в модулях

#### lib/service/src/lib/service.module.ts
```typescript
// Добавьте в imports
MikroOrmModule.forFeature([..., EntityEntity]),

// Добавьте в providers и exports
EntityService,
```

#### lib/service/src/lib/entities.ts
```typescript
import { EntityEntity } from './entity/entity.entity';

export const ALL_ENTITIES = [
  ...,
  EntityEntity,
];
```

#### lib/service/src/lib/index.ts
```typescript
export * from './entity/entity.entity';
export * from './entity/entity.types';
export * from './entity/entity.repository';
export * from './entity/entity.service';
```

#### apps/back/src/app/app.module.ts
```typescript
// Импорты
import { EntityResolver } from './api/entity/entity.resolver';
import { EntityOutputMapper } from './api/entity/mappers/entity-output.mapper';

// В providers
@Module({
  providers: [
    ...,
    EntityResolver,
    EntityOutputMapper,
  ],
})
```

## Архитектурные принципы

Генератор следует всем правилам архитектуры из `.cursorrules`:

1. **Разделение ответственности**: Repository (данные) → Service (логика) → Resolver (API)
2. **Типобезопасность**: Type (lib/service) → Input (GraphQL) → Output (GraphQL) → Entity (DB)
3. **Output без связей**: Только примитивы и ID, связи через `@ResolveField`
4. **Repository без populate**: Возвращает чистые Entity, populate делает вызывающий контекст
5. **Mapper синхронный**: Без запросов к БД, только трансформация данных
6. **Service не знает о GraphQL**: Работает только с Entity и Types

## Примеры

### Пример 1: Простая сущность без связей
```bash
nx g graphql-entity --name=category
```

### Пример 2: Сущность со связями
После генерации добавьте в Entity:
```typescript
@ManyToOne({ entity: () => ParentEntity, nullable: true, fieldName: 'parent_id' })
parent?: ParentEntity | null;
```

В Output:
```typescript
@Field(() => Int, { nullable: true })
parentId?: number;
```

В Resolver добавьте ResolveField:
```typescript
@ResolveField(() => ParentOutput, { nullable: true })
async parent(@Parent() entity: EntityOutput): Promise<ParentOutput | null> {
  const parentId = entity.parentId;
  if (!parentId) return null;
  const entity = await this.fkDataLoader.create(ParentEntity).load(parentId);
  return entity ? this.parentOutputMapper.entityToOutput(entity) : null;
}
```

## Troubleshooting

### Ошибка: Cannot find module '@ets/service'
Убедитесь что все экспорты добавлены в `lib/service/src/lib/index.ts`

### Ошибка: Entity not found
Зарегистрируйте Entity в `lib/service/src/lib/entities.ts` и `service.module.ts`

### Ошибка: Resolver not found in GraphQL schema
Зарегистрируйте Resolver и Mapper в `apps/back/src/app/app.module.ts`

## TODO комментарии

Все сгенерированные файлы содержат `// TODO:` комментарии с инструкциями где и что нужно добавить.

