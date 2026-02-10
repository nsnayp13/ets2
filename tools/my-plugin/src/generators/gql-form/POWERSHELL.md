# Использование генератора в PowerShell (Windows)

## Важно: Синтаксис PowerShell отличается от Bash!

В PowerShell для продолжения строки используется **обратный апостроф** `` ` `` (backtick), а не обратный слэш `\`.

## Три способа запуска в PowerShell

### Способ 1: Интерактивный режим (рекомендуется)

Просто запустите команду без параметров:

```powershell
nx generate @ets/my-plugin:gql-form
```

Генератор задаст все необходимые вопросы.

### Способ 2: Многострочная команда с обратным апострофом `` ` ``

```powershell
nx generate @ets/my-plugin:gql-form product-form `
  --entityName=Product `
  --entityOutputType=ProductOutput `
  --entityCreateInputType=ProductCreateInput `
  --entityUpdateInputType=ProductUpdateInput `
  --gqlQueryName=product `
  --gqlQueryConst=GET_PRODUCT `
  --gqlCreateMutationName=createProduct `
  --gqlCreateMutationConst=CREATE_PRODUCT `
  --gqlUpdateMutationName=updateProduct `
  --gqlUpdateMutationConst=UPDATE_PRODUCT `
  --responseField=product `
  --entityDisplayName=продукта `
  --canCreate=true `
  --canUpdate=true
```

**Важно:** 
- Используйте обратный апостроф `` ` `` в конце каждой строки (кроме последней)
- После `` ` `` не должно быть пробелов
- Каждая строка должна начинаться с пробелов для читаемости

### Способ 3: Одна строка (самый простой)

```powershell
nx generate @ets/my-plugin:gql-form product-form --entityName=Product --entityOutputType=ProductOutput --entityCreateInputType=ProductCreateInput --entityUpdateInputType=ProductUpdateInput --gqlQueryName=product --gqlQueryConst=GET_PRODUCT --gqlCreateMutationName=createProduct --gqlCreateMutationConst=CREATE_PRODUCT --gqlUpdateMutationName=updateProduct --gqlUpdateMutationConst=UPDATE_PRODUCT --responseField=product --entityDisplayName=продукта --canCreate=true --canUpdate=true
```

## Примеры для разных типов форм

### Форма только для чтения (Contact)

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

### Форма с обновлением (Client)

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

### Полная CRUD форма (Product)

```powershell
nx generate @ets/my-plugin:gql-form product-form `
  --entityName=Product `
  --entityOutputType=ProductOutput `
  --entityCreateInputType=ProductCreateInput `
  --entityUpdateInputType=ProductUpdateInput `
  --gqlQueryName=product `
  --gqlQueryConst=GET_PRODUCT `
  --gqlCreateMutationName=createProduct `
  --gqlCreateMutationConst=CREATE_PRODUCT `
  --gqlUpdateMutationName=updateProduct `
  --gqlUpdateMutationConst=UPDATE_PRODUCT `
  --responseField=product `
  --entityDisplayName=продукта `
  --canCreate=true `
  --canUpdate=true
```

## Частые ошибки

### ❌ Неправильно (используется `\`)

```powershell
nx generate @ets/my-plugin:gql-form product-form \
  --entityName=Product \
```

**Ошибка:** `Отсутствует выражение после унарного оператора "--"`

### ✅ Правильно (используется `` ` ``)

```powershell
nx generate @ets/my-plugin:gql-form product-form `
  --entityName=Product `
```

### ❌ Неправильно (пробел после `` ` ``)

```powershell
nx generate @ets/my-plugin:gql-form product-form ` 
  --entityName=Product
```

**Ошибка:** PowerShell не распознает продолжение строки

### ✅ Правильно (без пробела после `` ` ``)

```powershell
nx generate @ets/my-plugin:gql-form product-form `
  --entityName=Product
```

## Альтернатива: Использование CMD или Git Bash

Если возникают проблемы с PowerShell, можно использовать:

### CMD (Command Prompt)

```cmd
nx generate @ets/my-plugin:gql-form product-form ^
  --entityName=Product ^
  --entityOutputType=ProductOutput
```

В CMD используется `^` для продолжения строки.

### Git Bash

```bash
nx generate @ets/my-plugin:gql-form product-form \
  --entityName=Product \
  --entityOutputType=ProductOutput
```

В Git Bash используется `\` как в Linux.

## Проверка результата

После генерации проверьте созданные файлы:

```powershell
# Проверьте структуру
Get-ChildItem apps/front/src/app/components/admin/client-panel/product-form/

# Должны быть созданы:
# - product-form.component.ts
# - product-form.component.html
# - product-form.component.css
# - product-form.graphql.ts
```














