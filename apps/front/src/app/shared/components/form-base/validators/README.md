# Кастомные валидаторы для FormBase

Эта папка содержит кастомные валидаторы Angular для использования в формах, построенных с помощью FormBase.

## Поддерживаемые валидаторы

### Синхронные валидаторы

#### `CustomValidators.positiveNumber()`
Проверяет, что значение является положительным числом (больше 0).

```typescript
createNumberField('Количество', {
  validators: [CustomValidators.positiveNumber()]
})
```

#### `CustomValidators.range(min: number, max: number)`
Проверяет, что значение находится в указанном диапазоне.

```typescript
createNumberField('Возраст', {
  validators: [CustomValidators.range(18, 65)]
})
```

#### `CustomValidators.multipleOf(divisor: number)`
Проверяет, что значение кратно указанному числу.

```typescript
createNumberField('Количество упаковок', {
  validators: [CustomValidators.multipleOf(5)]
})
```

#### `CustomValidators.validCode1C()`
Проверяет, что код содержит только допустимые символы для 1С (буквы, цифры, дефисы, подчеркивания).

```typescript
createStringField('Код 1С', {
  validators: [CustomValidators.validCode1C()]
})
```

#### `CustomValidators.percentage()`
Проверяет, что значение является корректным процентом (0-100).

```typescript
createNumberField('Скидка (%)', {
  validators: [CustomValidators.percentage()]
})
```

#### `CustomValidators.coefficient()`
Проверяет, что коэффициент находится в допустимом диапазоне (0-10).

```typescript
createNumberField('Коэффициент', {
  validators: [CustomValidators.coefficient()]
})
```

#### `CustomValidators.minSum()`
Проверяет формат денежной суммы (число с максимум 2 знаками после запятой).

```typescript
createStringField('Минимальная сумма', {
  validators: [CustomValidators.minSum()]
})
```

### Асинхронные валидаторы

#### `CustomValidators.uniqueName(excludeId?: number)`
Проверяет уникальность названия (симуляция проверки на сервере).

```typescript
createStringField('Название', {
  asyncValidators: [CustomValidators.uniqueName()]
})
```

## Использование в конфигурации формы

### Основной синтаксис

```typescript
import { CustomValidators } from '../form-base/validators/custom-validators';

export const MyFormConfig: TypedFormConfig<MyFormData> = createFormConfig({
  fieldName: createStringField('Название поля', {
    required: true,
    // Синхронные валидаторы
    validators: [
      CustomValidators.validCode1C(),
      CustomValidators.range(1, 100)
    ],
    // Асинхронные валидаторы
    asyncValidators: [
      CustomValidators.uniqueName()
    ]
  })
});
```

### Совмещение с встроенными валидаторами

Кастомные валидаторы автоматически добавляются к встроенным валидаторам (required, minLength, pattern и т.д.):

```typescript
createStringField('Код', {
  required: true,          // Встроенный валидатор
  minLength: 3,           // Встроенный валидатор
  maxLength: 10,          // Встроенный валидатор
  validators: [           // Кастомные валидаторы
    CustomValidators.validCode1C()
  ]
})
```

### Пример из product-price-form.config.ts

```typescript
export const ProductPriceFormConfig: TypedFormConfig<ProductPriceFormData> = createFormConfig({
  name: createStringField('Название', {
    placeholder: 'Введите название прайс-листа',
    required: true,
    minLength: 2,
    maxLength: 255,
    // Асинхронная проверка уникальности
    asyncValidators: [CustomValidators.uniqueName()],
  }),
  
  price_code1c: createStringField('Код 1С', {
    placeholder: 'Введите код 1С',
    required: true,
    minLength: 1,
    maxLength: 50,
    // Проверка допустимых символов
    validators: [CustomValidators.validCode1C()],
  }),
  
  coef: createNumberField('Коэффициент', {
    placeholder: '1.000',
    required: true,
    min: 0,
    mask: '9.999',
    slotChar: '0',
    unmask: true,
    // Проверка диапазона коэффициента
    validators: [CustomValidators.coefficient()],
  }),
  
  delivery_prob: createNumberField('Вероятность доставки (%)', {
    placeholder: '100',
    required: false,
    min: 0,
    max: 100,
    // Проверка процентного значения
    validators: [CustomValidators.percentage()],
  })
});
```

## Создание собственных валидаторов

### Синхронный валидатор

```typescript
static customValidator(): ValidatorFn {
  return (control: AbstractControl): { [key: string]: unknown } | null => {
    if (!control.value) {
      return null; // Пустое значение считается валидным
    }
    
    // Ваша логика валидации
    if (/* условие ошибки */) {
      return { customValidator: { value: control.value } };
    }
    
    return null; // Валидация прошла успешно
  };
}
```

### Асинхронный валидатор

```typescript
static asyncCustomValidator(): AsyncValidatorFn {
  return (control: AbstractControl): Observable<{ [key: string]: unknown } | null> => {
    if (!control.value) {
      return of(null);
    }

    // Симуляция HTTP запроса
    return timer(300).pipe(
      switchMap(() => {
        // Ваша асинхронная логика
        if (/* условие ошибки */) {
          return of({ asyncCustomValidator: { value: control.value } });
        }
        return of(null);
      })
    );
  };
}
```

### Добавление сообщения об ошибке

1. Добавьте новый ключ ошибки в `isCustomValidatorError()` в `field-state.service.ts`:

```typescript
private isCustomValidatorError(errorKey: string): boolean {
  const customErrors = [
    'positiveNumber',
    'range',
    // ... существующие
    'yourCustomValidator' // Добавьте сюда
  ];
  return customErrors.includes(errorKey);
}
```

2. Добавьте сообщение в `CustomValidatorErrorMessages.getErrorMessage()`:

```typescript
static getErrorMessage(errorKey: string, errorValue: unknown): string {
  switch (errorKey) {
    // ... существующие случаи
    case 'yourCustomValidator':
      return 'Ваше сообщение об ошибке';
    default:
      return 'Некорректное значение';
  }
}
```

## Особенности работы

### Асинхронные валидаторы
- Выполняются только после успешного прохождения всех синхронных валидаторов
- Имеют задержку (debounce) для избежания частых запросов
- Показывают индикатор загрузки во время выполнения

### Приоритет сообщений об ошибках
1. Кастомные валидаторы (показываются первыми)
2. Встроенные валидаторы Angular (required, minLength, etc.)

### Производительность
- Синхронные валидаторы выполняются при каждом изменении
- Асинхронные валидаторы выполняются с задержкой
- Валидаторы выполняются в порядке их объявления
