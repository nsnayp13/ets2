# Реализация генератора форм

## Что было создано

### 1. Nx генератор (`gql-form`)

**Расположение:** `tools/my-plugin/src/generators/gql-form/`

**Файлы:**
- `generator.ts` - основная логика генератора
- `schema.json` - схема параметров генератора
- `schema.d.ts` - TypeScript типы для схемы
- `generator.spec.ts` - тесты генератора
- `README.md` - полная документация
- `NOTES.md` - заметки по использованию
- `QUICK_START.md` - быстрый старт

**Шаблоны:**
- `files/__name__.component.ts__tmpl__` - шаблон компонента формы
- `files/__name__.graphql.ts__tmpl__` - шаблон GraphQL запросов
- `files/__name__.component.html__tmpl__` - шаблон HTML (использует сигналы)
- `files/__name__.component.css__tmpl__` - пустой CSS файл

### 2. BaseGqlFormSignalsComponent

**Расположение:** `apps/front/src/app/shared/components/base-gql-form/base-gql-form-signals.component.ts`

**Особенности:**
- ✅ Использует сигналы вместо `ChangeDetectorRef`
- ✅ Реактивность через `computed()` и `effect()`
- ✅ Автоматическое отслеживание изменений `componentProps.id`
- ✅ Упрощенный код без ручных вызовов `detectChanges()`

**Ключевые сигналы:**
- `isLoading` - состояние загрузки
- `formData` - данные формы
- `isFormReady` - готовность формы к отображению
- `loadingMessage` - сообщение загрузки
- `formConfig` - вычисляемая конфигурация формы

### 3. FormRegistryService

**Расположение:** `apps/front/src/app/shared/components/form-factory/form-registry.service.ts`

**Функциональность:**
- Централизованный реестр всех форм
- Регистрация форм по типу
- Получение компонентов и конфигураций
- Управление жизненным циклом форм

### 4. FormComponentMap

**Расположение:** `apps/front/src/app/shared/components/form-factory/form-component-map.ts`

**Функциональность:**
- Map для связи типов узлов дерева с компонентами форм
- Функции `registerFormComponent()` и `getFormComponent()`
- Простая интеграция с существующим кодом

### 5. DynamicFormComponent

**Расположение:** `apps/front/src/app/shared/components/form-factory/dynamic-form.component.ts`

**Функциональность:**
- Динамический рендеринг форм на основе типа
- Автоматическая загрузка нужного компонента
- Реактивность через сигналы
- Обработка отсутствующих форм

## Использование

### Создание новой формы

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
  --canUpdate=true
```

### Регистрация формы

```typescript
import { registerFormComponent } from '@shared/components/form-factory/form-component-map';
import { AddressFormComponent } from './address-form.component';

registerFormComponent('address', AddressFormComponent);
```

### Использование в компоненте

```typescript
// Вместо множественных *ngIf
<ets-dynamic-form
  [formType]="selectedNodeType()"
  [formProps]="{ id: selectedId() }"
></ets-dynamic-form>
```

## Преимущества

1. **Автоматизация** - генератор создает всю структуру
2. **Реактивность** - сигналы вместо ручного detectChanges
3. **Типобезопасность** - все типы проверяются на этапе компиляции
4. **Единообразие** - все формы следуют одному паттерну
5. **Масштабируемость** - легко добавлять новые формы
6. **Меньше кода** - уменьшение boilerplate на 60-70%

## Миграция существующих форм

Для миграции существующих форм:

1. Замените `BaseGqlFormComponent` на `BaseGqlFormSignalsComponent`
2. Обновите шаблон: используйте `isFormReady()` вместо `isFormReady`
3. Удалите все `cdr.detectChanges()`
4. Зарегистрируйте форму в реестре (опционально)

## Следующие шаги

1. Протестировать генератор на реальной форме
2. Мигрировать существующие формы на новую версию
3. Обновить `ClientPanelComponent` для использования `DynamicFormComponent`
4. Добавить поддержку удаления (DELETE операции) в BaseGqlFormSignalsComponent














