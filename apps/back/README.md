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

### Output типы

**Важно:** Все методы в резолверах обязаны возвращать **только Output типы** (не Entity!)

Output типы должны соблюдать следующие правила:

1. **Не содержат связей напрямую** — только `id` поля (например `partnerId`), сами связи описываются через `@ResolveField()`
2. **Все поля обязательные** (без `?`) — GraphQL сам обрезает поля при запросе, мы не делаем селект по полям
3. **НЕ валидируются декораторами** — валидация только для Input типов!

Если Output соответствует Entity, то:
- Содержит поля из Entity (включая `partnerId`)
- НЕ содержит сами связи (`partner`)
- Связи и вычисляемые поля получаются только через `@ResolveField()`

```typescript
// ✅ Правильно
@ObjectType()
export class UserOutput {
  @Field(() => Int)
  id: number;

  @Field()
  name: string;

  @Field(() => Int, { nullable: true })
  partnerId: number | null;
  
  // partnerId есть в Output (поле entity)
  // partner НЕТ в Output - только через @ResolveField()!
}
```

### Input типы

Input типы **обязательно должны валидироваться** декораторами:

```typescript
// ✅ Правильно
@InputType()
export class UserCreateInput {
  @Field()
  @IsString()
  @MinLength(3)
  name: string;

  @Field(() => Int, { nullable: true })
  @IsNumber()
  @IsOptional()
  partnerId?: number;
}
```

### ResolveField и DataLoader

Все связи и вычисляемые поля вытаскиваются через `@ResolveField()`:
- **Обязательно использовать DataLoader** для избежания N+1 проблем
- Результат маппится в Output тип

```typescript
@Resolver(() => UserOutput)
export class UserResolver {
  constructor(private readonly partnerLoader: PartnerLoader) {}

  @ResolveField(() => PartnerOutput, { nullable: true })
  async partner(@Parent() user: UserFields): Promise<PartnerFields | null> {
    if (!user.partnerId) return null;
    const partner = await this.partnerLoader.load(user.partnerId);
    return partner; // Маппится в PartnerOutput
  }
}