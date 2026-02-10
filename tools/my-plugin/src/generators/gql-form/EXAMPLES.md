# Примеры запуска генератора gql-form

## Базовый синтаксис

```bash
nx generate @ets/my-plugin:gql-form <name> [опции]
```

## Пример 1: Простая форма только для чтения (как Contact)

```bash
nx generate @ets/my-plugin:gql-form contact-form \
  --entityName=Contact \
  --entityOutputType=ContactOutput \
  --gqlQueryName=contact \
  --gqlQueryConst=GET_CONTACT \
  --responseField=contact \
  --entityDisplayName=контакта \
  --canUpdate=false \
  --canCreate=false
```

**Результат:** Создаст форму в `apps/front/src/app/components/admin/client-panel/contact-form/`

## Пример 2: Форма с обновлением (как Client)

```bash
nx generate @ets/my-plugin:gql-form client-form \
  --entityName=Client \
  --entityOutputType=ClientOutput \
  --entityUpdateInputType=ClientPatchInput \
  --gqlQueryName=client \
  --gqlQueryConst=GET_CLIENT \
  --gqlUpdateMutationName=patchClient \
  --gqlUpdateMutationConst=PATCH_CLIENT \
  --responseField=client \
  --entityDisplayName=клиента \
  --canUpdate=true \
  --canCreate=false \
  --useHasura=true
```

**Результат:** Создаст форму с поддержкой обновления и использованием Hasura Apollo Client

## Пример 3: Полная CRUD форма (создание, чтение, обновление, удаление)

```bash
nx generate @ets/my-plugin:gql-form product-form \
  --entityName=Product \
  --entityOutputType=ProductOutput \
  --entityCreateInputType=ProductCreateInput \
  --entityUpdateInputType=ProductUpdateInput \
  --entityDeleteInputType=ProductDeleteInput \
  --gqlQueryName=product \
  --gqlQueryConst=GET_PRODUCT \
  --gqlCreateMutationName=createProduct \
  --gqlCreateMutationConst=CREATE_PRODUCT \
  --gqlUpdateMutationName=updateProduct \
  --gqlUpdateMutationConst=UPDATE_PRODUCT \
  --gqlDeleteMutationName=deleteProduct \
  --gqlDeleteMutationConst=DELETE_PRODUCT \
  --responseField=product \
  --entityDisplayName=продукта \
  --canCreate=true \
  --canUpdate=true \
  --canDelete=true
```

**Результат:** Создаст форму с полной поддержкой всех CRUD операций

## Пример 4: Форма аккаунта (Account)

```bash
nx generate @ets/my-plugin:gql-form account-form \
  --entityName=Account \
  --entityOutputType=AccountOutput \
  --entityUpdateInputType=AccountUpdateInput \
  --gqlQueryName=account \
  --gqlQueryConst=GET_ACCOUNT \
  --gqlUpdateMutationName=updateAccount \
  --gqlUpdateMutationConst=UPDATE_ACCOUNT \
  --responseField=account \
  --entityDisplayName=аккаунта \
  --canUpdate=true \
  --canCreate=false
```

## Пример 5: Форма адреса (Address)

```bash
nx generate @ets/my-plugin:gql-form address-form \
  --entityName=Address \
  --entityOutputType=AddressOutput \
  --entityUpdateInputType=AddressPatchInput \
  --gqlQueryName=address \
  --gqlQueryConst=GET_ADDRESS \
  --gqlUpdateMutationName=patchAddress \
  --gqlUpdateMutationConst=PATCH_ADDRESS \
  --responseField=address \
  --entityDisplayName=адреса \
  --canUpdate=true \
  --canCreate=false
```

## Пример 6: Форма с кастомным путем назначения

```bash
nx generate @ets/my-plugin:gql-form order-form \
  --entityName=Order \
  --entityOutputType=OrderOutput \
  --gqlQueryName=order \
  --gqlQueryConst=GET_ORDER \
  --responseField=order \
  --entityDisplayName=заказа \
  --dest=apps/front/src/app/components/admin/orders
```

**Результат:** Создаст форму в указанной директории `apps/front/src/app/components/admin/orders/order-form/`

## Интерактивный режим (с промптами)

Если не указать параметры, генератор будет задавать вопросы:

```bash
nx generate @ets/my-plugin:gql-form my-form
```

Генератор спросит:
1. Введите имя компонента формы
2. Имя сущности (например Client)
3. Тип Output (например ClientOutput)
4. Имя GraphQL query (например client)
5. Имя константы GET query (например GET_CLIENT)
6. Имя поля в ответе (например client)
7. Отображаемое имя сущности (например клиента)
8. И другие опциональные параметры...

## Минимальная команда (только обязательные параметры)

```bash
nx generate @ets/my-plugin:gql-form test-form \
  --entityName=Test \
  --entityOutputType=TestOutput \
  --gqlQueryName=test \
  --gqlQueryConst=GET_TEST \
  --responseField=test \
  --entityDisplayName=теста
```

## Проверка доступных опций

```bash
nx generate @ets/my-plugin:gql-form --help
```

## Что происходит после генерации

1. **Создаются файлы:**
   - `<name>.component.ts` - компонент формы
   - `<name>.component.html` - шаблон формы
   - `<name>.component.css` - стили (пустой)
   - `<name>.graphql.ts` - GraphQL запросы

2. **В файлах есть TODO комментарии:**
   - Добавьте поля в интерфейс `*FormData`
   - Настройте конфигурацию полей
   - Реализуйте мапперы
   - Добавьте поля в GraphQL запросы

3. **Следующие шаги:**
   - Заполните TODO комментарии
   - Зарегистрируйте форму (опционально)
   - Используйте форму в компонентах

## Регистрация формы после генерации

```typescript
// В файле form-registry.example.ts или в конструкторе компонента
import { registerFormComponent } from '@shared/components/form-factory/form-component-map';
import { TestFormComponent } from './test-form/test-form.component';

registerFormComponent('test', TestFormComponent);
```

## Использование формы

### Прямое использование

```html
<ets-test-form [componentProps]="{ id: selectedId() }"></ets-test-form>
```

### Через DynamicFormComponent

```html
<ets-dynamic-form
  [formType]="'test'"
  [formProps]="{ id: selectedId() }"
></ets-dynamic-form>
```

## Советы

1. **Используйте интерактивный режим** для первого раза - генератор задаст все нужные вопросы
2. **Проверьте существующие формы** перед созданием новой - они могут служить примером
3. **Заполните TODO сразу** после генерации - так не забудете про необходимые настройки
4. **Используйте одинаковые соглашения** именования для консистентности














