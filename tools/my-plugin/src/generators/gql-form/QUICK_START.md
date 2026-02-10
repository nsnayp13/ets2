# Быстрый старт: Генератор GraphQL форм

## Создание новой формы

### Шаг 1: Запустите генератор

```bash
nx generate @ets/my-plugin:gql-form my-form \
  --entityName=MyEntity \
  --entityOutputType=MyEntityOutput \
  --gqlQueryName=myEntity \
  --gqlQueryConst=GET_MY_ENTITY \
  --responseField=myEntity \
  --entityDisplayName=сущности
```

### Шаг 2: Заполните TODO комментарии

Генератор создаст файлы с TODO комментариями. Заполните их:

1. **В `<name>.graphql.ts`** - добавьте поля в GraphQL запросы
2. **В `<name>.component.ts`**:
   - Добавьте поля в интерфейс `*FormData`
   - Настройте конфигурацию полей
   - Реализуйте мапперы

### Шаг 3: Зарегистрируйте форму (опционально)

```typescript
import { registerFormComponent } from '@shared/components/form-factory/form-component-map';
import { MyEntityFormComponent } from './my-form.component';

registerFormComponent('myEntity', MyEntityFormComponent);
```

### Шаг 4: Используйте форму

#### Вариант 1: Прямое использование

```html
<ets-my-form [componentProps]="{ id: selectedId() }"></ets-my-form>
```

#### Вариант 2: Через DynamicFormComponent

```html
<ets-dynamic-form
  [formType]="'myEntity'"
  [formProps]="{ id: selectedId() }"
></ets-dynamic-form>
```

## Пример полной формы

См. существующие формы:
- `apps/front/src/app/components/admin/client-panel/client-form/`
- `apps/front/src/app/components/admin/client-panel/account-form/`
- `apps/front/src/app/components/admin/client-panel/contact-form/`

## Дополнительная информация

- Подробная документация: `tools/my-plugin/src/generators/gql-form/README.md`
- Заметки по использованию: `tools/my-plugin/src/generators/gql-form/NOTES.md`
- Архитектура: `apps/front/src/app/components/admin/client-panel/ARCHITECTURE.md`














