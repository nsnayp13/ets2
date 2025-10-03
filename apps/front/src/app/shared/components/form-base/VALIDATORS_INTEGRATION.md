# 🎯 Интеграция валидаторов Angular в FormBase

## ✅ Что было реализовано

### 1. Обновленная архитектура
- ✅ **FormFieldConfig**: добавлены поля `validators?: ValidatorFn[]` и `asyncValidators?: AsyncValidatorFn[]`
- ✅ **FormBuilderService**: автоматическое объединение кастомных и встроенных валидаторов
- ✅ **Хелперы полей**: все функции (`createStringField`, `createNumberField`, etc.) поддерживают валидаторы
- ✅ **Обработка ошибок**: интеграция с `FieldStateService` для отображения сообщений

### 2. Библиотека кастомных валидаторов
Создан файл `validators/custom-validators.ts` с готовыми валидаторами:

#### Синхронные валидаторы:
- ✅ `positiveNumber()` - положительные числа > 0
- ✅ `range(min, max)` - диапазон значений
- ✅ `multipleOf(divisor)` - кратность числу
- ✅ `validCode1C()` - допустимые символы для кодов 1С
- ✅ `percentage()` - проценты 0-100
- ✅ `coefficient()` - коэффициенты 0-10
- ✅ `minSum()` - денежный формат

#### Асинхронные валидаторы:
- ✅ `uniqueName(excludeId?)` - проверка уникальности (симуляция)

### 3. Обновленные компоненты
- ✅ **FieldStateService**: поддержка кастомных сообщений об ошибках
- ✅ **product-price-form.config.ts**: добавлены примеры использования валидаторов

## 🚀 Быстрый старт

### Базовое использование

```typescript
import { CustomValidators } from './validators/custom-validators';

const formConfig = createFormConfig({
  name: createStringField('Название', {
    required: true,
    minLength: 3,
    // Асинхронная проверка уникальности
    asyncValidators: [CustomValidators.uniqueName()]
  }),
  
  code: createStringField('Код', {
    required: true,
    // Проверка допустимых символов
    validators: [CustomValidators.validCode1C()]
  }),
  
  discount: createNumberField('Скидка (%)', {
    required: false,
    // Проверка процентного значения
    validators: [CustomValidators.percentage()]
  })
});
```

### Объединение валидаторов

```typescript
createNumberField('Возраст', {
  required: true,           // Встроенный валидатор
  min: 0,                  // Встроенный валидатор  
  max: 120,                // Встроенный валидатор
  validators: [            // Кастомные валидаторы
    CustomValidators.positiveNumber(),
    CustomValidators.multipleOf(1)  // Целые числа
  ]
})
```

## 🧪 Тестирование

### 1. Быстрый тест в консоли
```typescript
import { testValidatorsInConsole } from './examples/simple-validator-test';

// В консоли браузера
testValidatorsInConsole();
```

### 2. Тестовая форма
```typescript
import { SimpleValidatorTestFormConfig } from './examples/simple-validator-test';

// В компоненте
<ets-form-base
  [config]="SimpleValidatorTestFormConfig"
  [autoRenderFields]="true"
  (formSubmit)="onTestSubmit($event)"
></ets-form-base>
```

### 3. Тестовые случаи
Попробуйте следующие значения для проверки:

**Уникальность названия:**
- ❌ "Прайс 1" - должна быть ошибка
- ✅ "Новый прайс" - должно работать

**Код 1С:**
- ✅ "test_code-123" - валидный
- ❌ "test code" - ошибка (пробел)
- ❌ "тест@код" - ошибка (спецсимволы)

**Проценты:**
- ✅ 50 - валидный процент
- ❌ 150 - ошибка (больше 100)
- ❌ -10 - ошибка (отрицательный)

## 📋 Примеры из product-price-form

В файле `product-price-form.config.ts` добавлены следующие валидаторы:

```typescript
// Асинхронная проверка уникальности названия
name: createStringField('Название', {
  required: true,
  asyncValidators: [CustomValidators.uniqueName()]
}),

// Проверка символов кода 1С
price_code1c: createStringField('Код 1С', {
  required: true,
  validators: [CustomValidators.validCode1C()]
}),

// Положительные числа для дней
update_days: createNumberField('Дни обновления', {
  required: true,
  validators: [CustomValidators.positiveNumber()]
}),

// Проверка коэффициента
coef: createNumberField('Коэффициент', {
  required: true,
  validators: [CustomValidators.coefficient()]
}),

// Проверка процентов
delivery_prob: createNumberField('Вероятность доставки (%)', {
  validators: [CustomValidators.percentage()]
}),

// Денежный формат
min_sum: createStringField('Минимальная сумма', {
  validators: [CustomValidators.minSum()]
})
```

## 🔧 Создание собственных валидаторов

### Синхронный валидатор
```typescript
static customValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    // Ваша логика валидации
    if (/* условие ошибки */) {
      return { customValidator: { value: control.value } };
    }
    
    return null;
  };
}
```

### Асинхронный валидатор
```typescript
static asyncCustomValidator(): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    if (!control.value) return of(null);

    return timer(300).pipe(
      switchMap(() => {
        // HTTP запрос или другая асинхронная операция
        return this.checkOnServer(control.value).pipe(
          map(exists => exists ? { asyncCustomValidator: { value: control.value } } : null)
        );
      })
    );
  };
}
```

### Добавление сообщения об ошибке

1. Добавьте ключ в `field-state.service.ts`:
```typescript
private isCustomValidatorError(errorKey: string): boolean {
  const customErrors = [
    'positiveNumber', 'range', 'multipleOf', // ... существующие
    'yourCustomValidator' // ← добавьте сюда
  ];
  return customErrors.includes(errorKey);
}
```

2. Добавьте сообщение в `CustomValidatorErrorMessages`:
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

## 🎨 Особенности реализации

### Приоритет валидаторов
1. **Встроенные валидаторы** (required, minLength, pattern, etc.)
2. **Кастомные синхронные валидаторы**  
3. **Кастомные асинхронные валидаторы** (выполняются только после успешного прохождения синхронных)

### Сообщения об ошибках
- **Кастомные валидаторы** показываются первыми
- **Встроенные валидаторы Angular** показываются если нет кастомных ошибок
- Поддержка русскоязычных сообщений

### Производительность
- Синхронные валидаторы выполняются при каждом изменении
- Асинхронные валидаторы имеют debounce для избежания частых запросов
- Валидаторы выполняются в порядке объявления

## 📚 Дополнительные файлы

- `validators/custom-validators.ts` - основная библиотека валидаторов
- `validators/README.md` - подробная документация по валидаторам
- `examples/validators-example.ts` - полный пример компонента с валидаторами
- `examples/simple-validator-test.ts` - быстрый тест для проверки

## ✨ Преимущества реализации

1. **Обратная совместимость** - существующие формы продолжают работать
2. **Типобезопасность** - полная поддержка TypeScript типов
3. **Переиспользование** - валидаторы можно использовать в любых формах
4. **Расширяемость** - легко добавлять новые валидаторы
5. **Производительность** - оптимизированное выполнение асинхронных валидаторов
6. **UX** - понятные сообщения об ошибках на русском языке

Теперь ваш FormBase поддерживает полный спектр валидаторов Angular! 🎉
