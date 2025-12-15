# Как запустить генератор gql-form

## Быстрый старт

### Вариант 1: Интерактивный режим (рекомендуется для первого раза)

Просто запустите команду без параметров - генератор задаст все необходимые вопросы:

```bash
nx generate @ets/my-plugin:gql-form
```

Генератор последовательно спросит:
- Имя компонента формы
- Имя сущности
- Тип Output
- Имя GraphQL query
- Имя константы GET query
- Имя поля в ответе
- Отображаемое имя сущности
- И другие опциональные параметры...

### Вариант 2: С параметрами командной строки

**Для Bash/Linux/Mac:**
```bash
nx generate @ets/my-plugin:gql-form <name> --параметры
```

**Для PowerShell (Windows):**
```powershell
# Вариант 1: Одна строка
nx generate @ets/my-plugin:gql-form <name> --entityName=Entity --entityOutputType=EntityOutput --gqlQueryName=entity --gqlQueryConst=GET_ENTITY --responseField=entity --entityDisplayName=сущности

# Вариант 2: Многострочная команда с обратным апострофом ` (не \)
nx generate @ets/my-plugin:gql-form <name> `
  --entityName=Entity `
  --entityOutputType=EntityOutput `
  --gqlQueryName=entity `
  --gqlQueryConst=GET_ENTITY `
  --responseField=entity `
  --entityDisplayName=сущности
```

## Конкретные примеры из проекта

### Пример 1: Регенерация формы Contact (только чтение)

**Bash/Linux/Mac:**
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

**PowerShell (Windows):**
```powershell
nx generate @ets/my-plugin:gql-form contact-form `
  --entityName=Contact `
  --entityOutputType=ContactOutput `
  --gqlQueryName=contact `
  --gqlQueryConst=GET_CONTACT `
  --responseField=contact `
  --entityDisplayName=контакта `
  --canUpdate=false `
  --canCreate=false
```

### Пример 2: Регенерация формы Client (чтение + обновление)

**Bash/Linux/Mac:**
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

**PowerShell (Windows):**
```powershell
nx generate @ets/my-plugin:gql-form client-form `
  --entityName=Client `
  --entityOutputType=ClientOutput `
  --entityUpdateInputType=ClientPatchInput `
  --gqlQueryName=client `
  --gqlQueryConst=GET_CLIENT `
  --gqlUpdateMutationName=patchClient `
  --gqlUpdateMutationConst=PATCH_CLIENT `
  --responseField=client `
  --entityDisplayName=клиента `
  --canUpdate=true `
  --canCreate=false `
  --useHasura=true
```

### Пример 3: Создание новой формы Address

**Bash/Linux/Mac:**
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

**PowerShell (Windows):**
```powershell
nx generate @ets/my-plugin:gql-form address-form `
  --entityName=Address `
  --entityOutputType=AddressOutput `
  --entityUpdateInputType=AddressPatchInput `
  --gqlQueryName=address `
  --gqlQueryConst=GET_ADDRESS `
  --gqlUpdateMutationName=patchAddress `
  --gqlUpdateMutationConst=PATCH_ADDRESS `
  --responseField=address `
  --entityDisplayName=адреса `
  --canUpdate=true `
  --canCreate=false
```

## Структура команды

```bash
nx generate @ets/my-plugin:gql-form \
  <name>                                    # Имя компонента (обязательно)
  --entityName=<EntityName>                 # Имя сущности (обязательно)
  --entityOutputType=<OutputType>           # Тип Output (обязательно)
  --gqlQueryName=<queryName>                # Имя query (обязательно)
  --gqlQueryConst=<GET_CONST>               # Константа GET (обязательно)
  --responseField=<fieldName>               # Поле в ответе (обязательно)
  --entityDisplayName=<displayName>         # Отображаемое имя (обязательно)
  
  # Опциональные параметры для CREATE:
  --entityCreateInputType=<CreateInputType>
  --gqlCreateMutationName=<createMutation>
  --gqlCreateMutationConst=<CREATE_CONST>
  --canCreate=true
  
  # Опциональные параметры для UPDATE:
  --entityUpdateInputType=<UpdateInputType>
  --gqlUpdateMutationName=<updateMutation>
  --gqlUpdateMutationConst=<UPDATE_CONST>
  --canUpdate=true
  
  # Опциональные параметры для DELETE:
  --entityDeleteInputType=<DeleteInputType>
  --gqlDeleteMutationName=<deleteMutation>
  --gqlDeleteMutationConst=<DELETE_CONST>
  --canDelete=true
  
  # Другие опции:
  --useHasura=true                          # Использовать Hasura Apollo Client
  --dest=<path>                             # Кастомный путь назначения
```

## Пошаговая инструкция

### Шаг 1: Определите параметры

Перед запуском генератора определите:
- **Имя компонента**: `contact-form`, `client-form`, `address-form` и т.д.
- **Имя сущности**: `Contact`, `Client`, `Address` (PascalCase)
- **Тип Output**: `ContactOutput`, `ClientOutput` (из `@common/back-gql/graphql`)
- **Имя GraphQL query**: `contact`, `client`, `address` (camelCase)
- **Константа GET query**: `GET_CONTACT`, `GET_CLIENT` (UPPER_SNAKE_CASE)
- **Поле в ответе**: обычно совпадает с именем query
- **Отображаемое имя**: `контакта`, `клиента`, `адреса` (родительный падеж)

### Шаг 2: Запустите генератор

**Bash/Linux/Mac:**
```bash
nx generate @ets/my-plugin:gql-form contact-form \
  --entityName=Contact \
  --entityOutputType=ContactOutput \
  --gqlQueryName=contact \
  --gqlQueryConst=GET_CONTACT \
  --responseField=contact \
  --entityDisplayName=контакта
```

**PowerShell (Windows):**
```powershell
nx generate @ets/my-plugin:gql-form contact-form `
  --entityName=Contact `
  --entityOutputType=ContactOutput `
  --gqlQueryName=contact `
  --gqlQueryConst=GET_CONTACT `
  --responseField=contact `
  --entityDisplayName=контакта
```

**Или в одну строку (PowerShell):**
```powershell
nx generate @ets/my-plugin:gql-form contact-form --entityName=Contact --entityOutputType=ContactOutput --gqlQueryName=contact --gqlQueryConst=GET_CONTACT --responseField=contact --entityDisplayName=контакта
```

### Шаг 3: Заполните TODO комментарии

После генерации откройте созданные файлы и заполните TODO:

1. **`contact-form.graphql.ts`** - добавьте поля в GraphQL запросы:
```graphql
query GetContact($id: Int!) {
  contact(id: $id) {
    id
    name          # Добавьте нужные поля
    lastName      # из вашей GraphQL схемы
    # ...
  }
}
```

2. **`contact-form.component.ts`** - добавьте поля в интерфейс и конфигурацию:
```typescript
export interface ContactFormData {
  id?: number | null;
  name?: string | null;      // Добавьте поля
  lastName?: string | null;  // из вашей формы
  // ...
}
```

### Шаг 4: Зарегистрируйте форму (опционально)

```typescript
import { registerFormComponent } from '@shared/components/form-factory/form-component-map';
import { ContactFormComponent } from './contact-form.component';

registerFormComponent('contact', ContactFormComponent);
```

### Шаг 5: Используйте форму

```html
<!-- Прямое использование -->
<ets-contact-form [componentProps]="{ id: contactId() }"></ets-contact-form>

<!-- Или через DynamicFormComponent -->
<ets-dynamic-form
  [formType]="'contact'"
  [formProps]="{ id: contactId() }"
></ets-dynamic-form>
```

## Проверка результата

После генерации проверьте созданные файлы:

```bash
# Проверьте структуру
ls apps/front/src/app/components/admin/client-panel/<name>/

# Должны быть созданы:
# - <name>.component.ts
# - <name>.component.html
# - <name>.component.css
# - <name>.graphql.ts
```

## Решение проблем

### Ошибка: "Директория не существует"

Если указан кастомный путь `--dest`, убедитесь что директория существует:

```bash
# Создайте директорию перед генерацией
mkdir -p apps/front/src/app/components/admin/my-forms
```

### Ошибка: "Параметр обязателен"

Убедитесь что указаны все обязательные параметры:
- `name`
- `entityName`
- `entityOutputType`
- `gqlQueryName`
- `gqlQueryConst`
- `responseField`
- `entityDisplayName`

### Проверка доступных опций

```bash
nx generate @ets/my-plugin:gql-form --help
```

## Дополнительные ресурсы

- **Полная документация**: `tools/my-plugin/src/generators/gql-form/README.md`
- **Примеры**: `tools/my-plugin/src/generators/gql-form/EXAMPLES.md`
- **Заметки**: `tools/my-plugin/src/generators/gql-form/NOTES.md`
- **PowerShell инструкции**: `tools/my-plugin/src/generators/gql-form/POWERSHELL.md` ⚠️ **Важно для Windows!**
- **Архитектура**: `apps/front/src/app/components/admin/client-panel/ARCHITECTURE.md`

