# 🚀 FieldController - Быстрый старт

## В двух словах

При изменении поля можно управлять другими полями через callback `onValueChange`.

## Пример за 30 секунд

```typescript
import type { FieldController } from '../form-base/field-controller';

currency_id: createConstraintField('Валюта', [
  { value: 'RUB', label: 'Рубли' },
  { value: 'USD', label: 'Доллары' },
], {
  placeholder: 'Выберите валюту',
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<ProductPriceFormData>;

    if (value === 'RUB') {
      ctrl.disable('currency_value');
      ctrl.setValue('currency_value', 1);
      ctrl.setPlaceholder('currency_value', 'Для рублей всегда 1.00');
    } else {
      ctrl.enable('currency_value');
      ctrl.setPlaceholder('currency_value', 'Введите курс');
    }
  },
});
```

## Основные методы

`getValue`, `setValue`, `enable`, `disable`, `setRequired`, `setPlaceholder`, `setMinMax`, `setOptions`.

## Полная документация

Смотрите [FIELD_CONTROLLER_API.md](./FIELD_CONTROLLER_API.md).

