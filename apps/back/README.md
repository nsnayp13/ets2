# Стили кодирования

## Нейминг

- Файлы содержащие классы должны хранить только один класс
- Все модели GraphQL должны заканчиваться на `output` или `input`
- Input типы именуются: `entity-create.input`, `entity-update.input`, `entity-filter.input`
- ❌ Нельзя: `entity.update.input`, `entity.update-input`, `entityUpdate.input`
- Все input должны проходить валидацию данных

## Резолверы

В ресолверах должны быть типизированы input:
```typescript
async createUser(@Args('input') input: UserUpdateInput)
```

Названия классов должны совпадать с именем файла: `UserUpdateInput` → `user-update.input`

**Важно:** `@CreateRequestContext()` не нужен в резолверах, так как контекст создается автоматически в middleware.

## Модели

Модели со связанными данными имеют 2 типа поля:
- `id` - ссылка на сущность
- `entity` - сама сущность

```typescript
User { 
  partnerId: number, 
  partner: Entity 
}
```

Поля вложенных сущностей вытаскиваются через `@ResolveField()`