# 🚀 FieldController - Быстрый старт

## В двух словах

При изменении поля можно управлять другими полями через простой callback.

## Пример за 30 секунд

```typescript
import type { FieldController } from '../form-base/field-controller';

// В конфигурации поля добавьте onValueChange
currency_id: createHasuraConstraintField('Валюта', CURRENCY_CONFIG, {
  placeholder: 'Выберите валюту',
  
  // ✅ Callback при изменении
  onValueChange: ({ value, controller }) => {
    // Приведите тип для автодополнения
    const ctrl = controller as FieldController<ProductPriceFormData>;
    
    // Управляйте другими полями
    if (value === 1) {
      ctrl.disable('currency_value');
      ctrl.setValue('currency_value', 1);
      ctrl.setPlaceholder('currency_value', 'Для рублей всегда 1.00');
    } else {
      ctrl.enable('currency_value');
      ctrl.setPlaceholder('currency_value', 'Введите курс');
    }
  },
}),
```

## Основные методы

```typescript
// Получить значение
controller.getValue('fieldName')

// Установить значение
controller.setValue('fieldName', value)

// Включить/отключить
controller.enable('fieldName')
controller.disable('fieldName')

// Обязательность
controller.setRequired('fieldName', true)

// Изменить placeholder
controller.setPlaceholder('fieldName', 'Новый текст')

// Min/Max для чисел
controller.setMinMax('fieldName', min, max)

// Опции для select
controller.setOptions('fieldName', options)
```

## Параметры callback

```typescript
onValueChange: ({ value, previousValue, fieldName, controller }) => {
  // value - новое значение этого поля
  // previousValue - предыдущее значение
  // fieldName - имя поля
  // controller - API для управления другими полями
}
```

## Полная документация

Смотрите [FIELD_CONTROLLER_API.md](./FIELD_CONTROLLER_API.md) для подробных примеров и всех возможностей API.

