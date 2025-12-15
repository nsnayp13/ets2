# Генератор GraphQL форм (gql-form)

Генератор для создания компонентов форм с поддержкой CRUD операций через GraphQL API.

## Использование

```bash
nx generate @ets/my-plugin:gql-form <name> --entityName=<EntityName> --entityOutputType=<EntityOutputType> --gqlQueryName=<queryName> --gqlQueryConst=<GET_CONST> --responseField=<fieldName> --entityDisplayName=<displayName>
```

## Параметры

### Обязательные параметры

- `name` - Имя компонента формы (например: `client-form`, `account-form`)
- `entityName` - Имя сущности для GraphQL типов (например: `Client`, `Account`)
- `entityOutputType` - Тип Output из `@common/back-gql/graphql` (например: `ClientOutput`, `AccountOutput`)
- `gqlQueryName` - Имя GraphQL query для получения данных (например: `client`, `account`)
- `gqlQueryConst` - Имя константы для GET query (например: `GET_CLIENT`, `GET_ACCOUNT`)
- `responseField` - Имя поля в ответе GraphQL query (например: `client`, `account`)
- `entityDisplayName` - Отображаемое имя сущности в родительном падеже (например: `клиента`, `аккаунта`)

### Опциональные параметры

- `entityCreateInputType` - Тип Create Input (например: `ClientCreateInput`)
- `entityUpdateInputType` - Тип Update Input (например: `ClientPatchInput`)
- `entityDeleteInputType` - Тип Delete Input (например: `ClientDeleteInput`)
- `gqlCreateMutationName` - Имя GraphQL create mutation (например: `createClient`)
- `gqlCreateMutationConst` - Имя константы CREATE mutation (например: `CREATE_CLIENT`)
- `gqlUpdateMutationName` - Имя GraphQL update mutation (например: `patchClient`)
- `gqlUpdateMutationConst` - Имя константы UPDATE mutation (например: `PATCH_CLIENT`)
- `gqlDeleteMutationName` - Имя GraphQL delete mutation (например: `deleteClient`)
- `gqlDeleteMutationConst` - Имя константы DELETE mutation (например: `DELETE_CLIENT`)
- `useHasura` - Использовать Hasura Apollo Client (по умолчанию: `false`)
- `canCreate` - Поддерживает ли форма создание (по умолчанию: `false`)
- `canUpdate` - Поддерживает ли форма обновление (по умолчанию: `true`)
- `canDelete` - Поддерживает ли форма удаление (по умолчанию: `false`)
- `dest` - Путь для генерации файлов (по умолчанию: `apps/front/src/app/components/admin/client-panel`)

## Примеры

### Базовая форма только для чтения

```bash
nx generate @ets/my-plugin:gql-form contact-form \
  --entityName=Contact \
  --entityOutputType=ContactOutput \
  --gqlQueryName=contact \
  --gqlQueryConst=GET_CONTACT \
  --responseField=contact \
  --entityDisplayName=контакта \
  --canUpdate=false
```

### Форма с поддержкой создания и обновления

```bash
nx generate @ets/my-plugin:gql-form client-form \
  --entityName=Client \
  --entityOutputType=ClientOutput \
  --entityCreateInputType=ClientCreateInput \
  --entityUpdateInputType=ClientPatchInput \
  --gqlQueryName=client \
  --gqlQueryConst=GET_CLIENT \
  --gqlCreateMutationName=createClient \
  --gqlCreateMutationConst=CREATE_CLIENT \
  --gqlUpdateMutationName=patchClient \
  --gqlUpdateMutationConst=PATCH_CLIENT \
  --responseField=client \
  --entityDisplayName=клиента \
  --canCreate=true \
  --canUpdate=true
```

### Форма с Hasura Apollo Client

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
  --useHasura=true \
  --canUpdate=true
```

## Генерируемые файлы

Генератор создает следующие файлы:

- `<name>.component.ts` - Компонент формы с конфигурацией
- `<name>.component.html` - Шаблон формы
- `<name>.component.css` - Стили формы (пустой)
- `<name>.graphql.ts` - GraphQL запросы и мутации

## Что нужно сделать после генерации

1. **Добавить поля в интерфейс `*FormData`** - Определить структуру данных формы
2. **Настроить конфигурацию полей** - Добавить поля в `*FormFieldsConfig` используя хелперы:
   - `createStringField()` - текстовое поле
   - `createNumberField()` - числовое поле
   - `createBooleanField()` - чекбокс
   - `createArrayField()` - массив объектов
   - `createHasuraConstraintField()` - поле с выбором из Hasura
   - `createCallbackConstraintField()` - поле с динамической загрузкой опций
3. **Настроить мапперы** - Реализовать преобразование данных:
   - `backendToForm` - из бэкенда в форму
   - `formToUpdateInput` - из формы в update input
   - `formToCreateInput` - из формы в create input (если поддерживается)
4. **Добавить поля в GraphQL запросы** - Указать какие поля запрашивать/возвращать
5. **Зарегистрировать форму в реестре** (опционально):
   ```typescript
   import { FormRegistryService } from '@shared/components/form-factory/form-registry.service';
   import { registerFormComponent } from '@shared/components/form-factory/form-component-map';
   import { AccountFormComponent } from './account-form.component';
   
   // В конструкторе или ngOnInit
   registerFormComponent('account', AccountFormComponent);
   ```

## Использование с фабрикой форм

После регистрации формы можно использовать `DynamicFormComponent`:

```typescript
// В шаблоне
<ets-dynamic-form
  [formType]="selectedNodeType()"
  [formProps]="{ id: selectedId() }"
></ets-dynamic-form>
```

## Особенности

- Использует `BaseGqlFormSignalsComponent` с реактивностью через сигналы (без `cdr.detectChanges`)
- Поддерживает все CRUD операции (Create, Read, Update, Delete)
- Автоматическая генерация типов TypeScript
- Готовые шаблоны для GraphQL запросов
- Поддержка Hasura Apollo Client
- Интеграция с `FormRegistryService` для централизованного управления формами

