
# Архитектура ClientPanel: LayoutState Pattern

## Концепция

`LayoutState` - это **единый источник правды** для состояния UI панели клиента. Вместо множества разрозненных состояний (selectedNodeData, componentParams, formProps), теперь все контролируется одним объектом.

## Структура LayoutState

```typescript
interface LayoutState {
  component: {
    name: PANEL_COMPONENT_NAME;  // Какой компонент показать справа
    props: ComponentProps;        // Данные для компонента
  };
  highlightedNode?: {            // Что подсветить слева (опционально)
    id?: number;
    levelType: TreeNodeType;
  };
}
```

## Почему такая архитектура?

### Было (проблемы):
- ❌ `selectedNodeData` содержал и данные узла, и параметры компонента
- ❌ `componentParams` дублировал информацию
- ❌ `formProps` пересоздавался с кешированием
- ❌ Постоянный перемаппинг данных между структурами
- ❌ Трудно открыть форму независимо от дерева

### Стало (решение):
- ✅ Один объект `layoutState` контролирует весь UI
- ✅ Четкое разделение: component (правая панель) vs highlightedNode (левое дерево)
- ✅ `highlightedNode` опциональный - можно открыть форму без связи с деревом
- ✅ Все computed свойства автоматически пересчитываются
- ✅ Нет дублирования и перемаппинга

## Поток данных

```
┌─────────────┐
│ TreeComponent│  Пользователь кликает на узел
└──────┬──────┘
       │ эмитит TreeClickEvent { nodeId, levelType, action }
       ▼
┌──────────────────┐
│ ClientPanel      │
│ onTreeNodeClick()│  Получает простое событие
└──────┬───────────┘
       │ вызывает buildLayoutState()
       ▼
┌──────────────────┐
│ buildLayoutState │  Формирует полноценный LayoutState:
│                  │  - определяет component.name (из конфига)
│                  │  - собирает component.props (id, clientId)
│                  │  - создает highlightedNode
└──────┬───────────┘
       │ возвращает LayoutState
       ▼
┌──────────────────┐
│ layoutState.set()│  Обновляет сигнал
└──────┬───────────┘
       │ автоматически триггерит computed
       ▼
┌──────────────────┐
│ Computed Props   │  Пересчитываются:
│ - activeComponent│  - activeComponent()
│ - componentProps │  - componentProps()
│ - panelGroup     │  - isAccountPanel()
└──────┬───────────┘  - isClientPanel()
       │
       ▼
┌──────────────────┐
│ HTML Template    │  Рендерит правильный компонент
│ [componentProps] │  с правильными данными
└──────────────────┘
```

## Примеры использования

### 1. Клик по контакту в дереве
```typescript
// TreeComponent эмитит:
{ nodeId: 123, levelType: 'contact', action: 'click' }

// buildLayoutState создает:
{
  component: {
    name: 'contactForm',
    props: { id: 123 }
  },
  highlightedNode: { id: 123, levelType: 'contact' }
}

// Результат: открывается ContactForm с id=123, контакт подсвечен в дереве
```

### 2. Создание нового адреса
```typescript
// Кнопка "+" эмитит:
{ nodeId: undefined, levelType: 'address', action: 'create', additionalData: { clientId: 456 } }

// buildLayoutState создает:
{
  component: {
    name: 'addressForm',
    props: { clientId: 456 }  // id отсутствует - режим создания
  },
  highlightedNode: { levelType: 'address' }
}

// Результат: открывается AddressForm в режиме создания для клиента 456
```

### 3. Смена таба
```typescript
// Пользователь переключает таб с "Информация" на "Встречи"
setPanelView('tabClientMeets')

// Обновляется только component.name:
{
  component: {
    name: 'tabClientMeets',  // ← изменилось
    props: { id: 123 }       // ← осталось прежним
  },
  highlightedNode: { ... }   // ← осталось прежним
}

// Результат: переключается таб, но данные клиента сохраняются
```

## Ключевые преимущества

1. **Простота**: Один объект вместо трех
2. **Гибкость**: Можно открыть форму с или без связи с деревом
3. **Реактивность**: Все computed автоматически обновляются
4. **Типобезопасность**: ComponentProps четко определяет структуру
5. **Расширяемость**: Легко добавить новый компонент или свойство

## Конфигурация

Для каждого типа узла дерева определен компонент по умолчанию:

```typescript
const NODE_TYPE_PANEL_CONFIG = {
  client: { defaultClick: 'tabClientInfo' },
  contact: { defaultClick: 'contactForm' },
  address: { defaultClick: 'addressForm' },
  // ...
};
```

При клике `buildLayoutState` использует эту конфигурацию для определения `component.name`.
