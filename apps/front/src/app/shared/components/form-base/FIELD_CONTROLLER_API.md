# FieldController API — Управление полями формы через callbacks

## 📖 Описание

**FieldController** — это простое и мощное API для управления полями формы из callback-функций. Позволяет динамически изменять состояние, значения и конфигурацию любых полей формы при изменении других полей.

## 🎯 Основная идея

Вместо сложной системы реакций и зависимостей, вы просто добавляете callback `onValueChange` в конфигурацию поля, и получаете доступ к `FieldController` для управления другими полями.

## 🚀 Быстрый старт

### Базовый пример

```typescript
import type { FieldController } from '../form-base/field-controller';

const config = createFormConfig({
  currency_id: createConstraintField('Валюта', [
    { value: 'RUB', label: 'Рубли' },
    { value: 'USD', label: 'Доллары' },
  ], {
    placeholder: 'Выберите валюту',
    // ✅ Добавляем callback
    onValueChange: ({ value, controller }) => {
      // Приводим к типу для автодополнения
      const ctrl = controller as FieldController<YourFormDataType>;
      
      if (value === 1) {
        // Блокируем поле и устанавливаем значение
        ctrl.disable('currency_value');
        ctrl.setValue('currency_value', 1);
      } else {
        // Разблокируем поле
        ctrl.enable('currency_value');
      }
    },
  }),
  currency_value: createNumberField('Значение валюты', { ... }),
});
```

## 📚 API методы FieldController

### Получение значений

```typescript
// Получить значение конкретного поля
const value = controller.getValue('fieldName');

// Получить все данные формы
const formData = controller.getFormData();
```

### Установка значений

```typescript
// Установить значение поля
controller.setValue('fieldName', newValue);

// Сбросить поле к начальному значению
controller.reset('fieldName');
```

### Управление состоянием

```typescript
// Отключить поле (disabled)
controller.disable('fieldName');

// Включить поле
controller.enable('fieldName');

// Установить только для чтения
controller.setReadonly('fieldName', true);

// Проверить, отключено ли поле
const isDisabled = controller.isDisabled('fieldName');
```

### Управление валидацией

```typescript
// Сделать поле обязательным
controller.setRequired('fieldName', true);

// Убрать обязательность
controller.setRequired('fieldName', false);

// Проверить, обязательно ли поле
const isRequired = controller.isRequired('fieldName');
```

### Управление отображением

```typescript
// Изменить placeholder
controller.setPlaceholder('fieldName', 'Новый placeholder');

// Установить min/max для числовых полей
controller.setMinMax('fieldName', 0, 100);

// Показать/скрыть поле
controller.setVisible('fieldName', false);
```

### Управление опциями (для select/autocomplete)

```typescript
// Установить новые опции
controller.setOptions('fieldName', [
  { value: 1, label: 'Опция 1' },
  { value: 2, label: 'Опция 2' },
]);
```

### Получение конфигурации

```typescript
// Получить конфигурацию поля
const config = controller.getFieldConfig('fieldName');
```

## 💡 Примеры использования

### Пример 1: Блокировка поля при определенном значении

```typescript
currency_id: createConstraintField('Валюта', [
  { value: 'RUB', label: 'Рубли' },
  { value: 'USD', label: 'Доллары' },
], {
  placeholder: 'Выберите валюту',
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<ProductPriceFormData>;
    
    // Для рублей всегда курс = 1
    if (value === 'RUB') {
      ctrl.disable('currency_value');
      ctrl.setValue('currency_value', 1);
      ctrl.setPlaceholder('currency_value', 'Для рублей всегда 1.00');
    } else {
      ctrl.enable('currency_value');
      ctrl.setPlaceholder('currency_value', 'Введите текущий курс');
    }
  },
}),
```

### Пример 2: Управление несколькими полями одновременно

```typescript
currency_id: createConstraintField('Валюта', [
  { value: 'RUB', label: 'Рубли' },
  { value: 'USD', label: 'Доллары' },
], {
  placeholder: 'Выберите валюту',
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<ProductPriceFormData>;
    
    if (value === 'RUB') { // Рубли
      ctrl.disable('currency_value');
      ctrl.setValue('currency_value', 1);
      ctrl.setMinMax('min_sum', 1000); // Минимум 1000 рублей
      ctrl.setPlaceholder('min_sum', 'Минимум 1000 руб.');
    } 
    else if (value === 'USD') { // Доллары
      ctrl.enable('currency_value');
      ctrl.setMinMax('min_sum', 10); // Минимум 10 долларов
      ctrl.setPlaceholder('min_sum', 'Минимум 10 USD');
    }
  },
}),
```

### Пример 3: Условная установка значений на основе справочника

```typescript
partner_id: createCallbackConstraintField(
  'Партнер',
  searchPartners,
  getPartnerById,
  {
  placeholder: 'Выберите партнера',
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<ProductPriceFormData>;
    
    // Справочник партнеров с фиксированными днями доставки
    const partnerDeliveryDays: Record<number, number> = {
      100: 5,  // Партнер 100 — 5 дней
      200: 3,  // Партнер 200 — 3 дня
      300: 7,  // Партнер 300 — 7 дней
    };
    
    if (value && partnerDeliveryDays[value as number]) {
      // Устанавливаем фиксированные дни и блокируем поле
      ctrl.disable('delivery_days');
      ctrl.setValue('delivery_days', partnerDeliveryDays[value as number]);
      ctrl.setPlaceholder('delivery_days', 'Фиксировано для партнера');
    } else {
      // Разблокируем для ручного ввода
      ctrl.enable('delivery_days');
      ctrl.setPlaceholder('delivery_days', 'Введите количество дней');
    }
  },
}),
```

### Пример 4: Каскадные изменения

```typescript
type: createConstraintField('Тип прайс-листа', PRICE_TYPE_OPTIONS, {
  placeholder: 'Выберите тип',
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<ProductPriceFormData>;
    
    if (value === 'wholesale') {
      // Для оптовых прайсов
      ctrl.setMinMax('min_sum', 10000);
      ctrl.setRequired('min_sum', true);
      ctrl.setValue('coef', 0.8); // Скидка 20%
      ctrl.setPlaceholder('coef', 'Коэффициент для опта');
    } 
    else if (value === 'retail') {
      // Для розничных прайсов
      ctrl.setMinMax('min_sum', 0);
      ctrl.setRequired('min_sum', false);
      ctrl.setValue('coef', 1.0);
      ctrl.setPlaceholder('coef', 'Коэффициент для розницы');
    }
  },
}),
```

### Пример 5: Использование previousValue для отслеживания изменений

```typescript
status: createConstraintField('Статус', STATUS_OPTIONS, {
  placeholder: 'Выберите статус',
  onValueChange: ({ value, previousValue, controller }) => {
    const ctrl = controller as FieldController<ProductPriceFormData>;
    
    // Если статус изменился с "Включен" на "Выключен"
    if (previousValue === 'active' && value === 'inactive') {
      // Автоматически отключаем автозагрузку
      ctrl.setValue('auto_loading_enabled', false);
      // Показываем предупреждение в placeholder
      ctrl.setPlaceholder('auto_loading_enabled', 'Отключено из-за статуса');
    }
  },
}),
```

### Пример 6: Динамическое изменение опций

```typescript
country_id: createCallbackConstraintField(
  'Страна',
  searchCountries,
  getCountryById,
  {
  placeholder: 'Выберите страну',
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<ProductPriceFormData>;
    
    // Загружаем города для выбранной страны
    if (value) {
      // Здесь можно сделать запрос к API
      const cities = getCitiesForCountry(value);
      ctrl.setOptions('city_id', cities);
      ctrl.enable('city_id');
    } else {
      ctrl.setOptions('city_id', []);
      ctrl.disable('city_id');
    }
  },
}),
```

## 🔥 Расширенные сценарии

### Взаимозависимые поля

```typescript
// Поле A влияет на B
field_a: createNumberField('Поле A', {
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<FormData>;
    const fieldB = ctrl.getValue('field_b');
    
    // Поле B должно быть больше поля A
    if (fieldB && value && fieldB <= value) {
      ctrl.setValue('field_b', value + 1);
    }
  },
}),

// Поле B влияет на A
field_b: createNumberField('Поле B', {
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<FormData>;
    const fieldA = ctrl.getValue('field_a');
    
    // Поле A должно быть меньше поля B
    if (fieldA && value && fieldA >= value) {
      ctrl.setValue('field_a', value - 1);
    }
  },
}),
```

### Условная видимость полей

```typescript
show_advanced: createBooleanField('Показать расширенные настройки', {
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<FormData>;
    
    // Показываем/скрываем расширенные поля
    ctrl.setVisible('advanced_field_1', value);
    ctrl.setVisible('advanced_field_2', value);
    ctrl.setVisible('advanced_field_3', value);
    
    // Также можем сбросить их значения при скрытии
    if (!value) {
      ctrl.reset('advanced_field_1');
      ctrl.reset('advanced_field_2');
      ctrl.reset('advanced_field_3');
    }
  },
}),
```

## ⚡ Советы и лучшие практики

1. **Приводите тип контроллера** для автодополнения:
   ```typescript
   const ctrl = controller as FieldController<YourFormDataType>;
   ```

2. **Используйте console.log для отладки**:
   ```typescript
   onValueChange: ({ value, previousValue, fieldName, controller }) => {
     console.log(`Поле ${fieldName} изменилось:`, previousValue, '→', value);
   }
   ```

3. **Проверяйте существующие значения** перед изменением:
   ```typescript
   const currentValue = ctrl.getValue('fieldName');
   if (currentValue !== newValue) {
     ctrl.setValue('fieldName', newValue);
   }
   ```

4. **Обрабатывайте ошибки**:
   ```typescript
   onValueChange: ({ value, controller }) => {
     try {
       const ctrl = controller as FieldController<FormData>;
       // ваша логика
     } catch (error) {
       console.error('Ошибка в callback:', error);
     }
   }
   ```

5. **Избегайте циклических зависимостей**:
   - Не создавайте ситуации, где поле A изменяет поле B, а поле B изменяет поле A

## 🎓 Сравнение с альтернативами

### До (без FieldController)
```typescript
// Нужно было вручную подписываться на изменения в компоненте
ngOnInit() {
  this.form.get('currency_id')?.valueChanges.subscribe(value => {
    if (value === 1) {
      this.form.get('currency_value')?.disable();
      this.form.get('currency_value')?.setValue(1);
    }
  });
}
```

### После (с FieldController)
```typescript
// Все в конфигурации, декларативно и типобезопасно
currency_id: createConstraintField('Валюта', [
  { value: 'RUB', label: 'Рубли' },
  { value: 'USD', label: 'Доллары' },
], {
  onValueChange: ({ value, controller }) => {
    const ctrl = controller as FieldController<FormData>;
    if (value === 1) {
      ctrl.disable('currency_value');
      ctrl.setValue('currency_value', 1);
    }
  },
}),
```

## 🔍 Отладка

Для отладки callbacks можно использовать:

```typescript
onValueChange: ({ value, previousValue, fieldName, controller }) => {
  console.group(`🔍 Field Change: ${fieldName}`);
  console.log('Previous:', previousValue);
  console.log('Current:', value);
  console.log('Form Data:', controller.getFormData());
  console.groupEnd();
  
  // ваша логика
}
```

## 📝 TypeScript и автодополнение

Для полного автодополнения всегда приводите тип:

```typescript
interface MyFormData {
  field1: string;
  field2: number;
  field3: boolean;
}

const config = createFormConfig<MyFormData>({
  field1: createStringField('Field 1', {
    onValueChange: ({ value, controller }) => {
      // ✅ Приводим тип для автодополнения
      const ctrl = controller as FieldController<MyFormData>;
      
      // Теперь IDE подсказывает только реальные поля: field1, field2, field3
      ctrl.setValue('field2', 123);
      ctrl.disable('field3');
    },
  }),
});
```

## 🎉 Заключение

**FieldController API** предоставляет простой, декларативный и типобезопасный способ управления полями формы. Вся логика находится в конфигурации, что делает код чище и легче в поддержке.

Основные преимущества:
- ✅ Простой и понятный API
- ✅ Полная типобезопасность TypeScript
- ✅ Декларативный подход
- ✅ Нет необходимости в императивных подписках
- ✅ Легко тестировать и отлаживать
- ✅ Работает с текущей архитектурой FormBase

