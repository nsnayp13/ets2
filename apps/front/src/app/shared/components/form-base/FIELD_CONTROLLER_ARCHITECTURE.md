# 🏗️ Архитектура FieldController API

## 📊 Двухуровневая система управления

FieldController работает на **двух уровнях** одновременно:

```
┌─────────────────────────────────────────────────────────────┐
│                    1️⃣ Уровень Angular                        │
│                     (FormControl)                           │
│  • disable() / enable() - состояние контрола                │
│  • setValue() - установка значения                          │
│  • setValidators() - валидаторы                             │
│  • updateValueAndValidity() - пересчет валидации            │
└─────────────────────────────────────────────────────────────┘
                              ↓
                    изменения триггерят
                              ↓
┌─────────────────────────────────────────────────────────────┐
│           2️⃣ Уровень Конфигурации + Computed                │
│              (FormFieldConfig + FieldState)                 │
│  • config.placeholder - текст placeholder                   │
│  • config.min / config.max - ограничения                    │
│  • config.required - обязательность                         │
│  • fieldStateService.updateAllFieldComputedData()           │
└─────────────────────────────────────────────────────────────┘
                              ↓
                    computed пересчитываются
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  📺 Отображение в шаблоне                    │
│  Signals автоматически обновляют UI                         │
└─────────────────────────────────────────────────────────────┘
```

## 🔄 Процесс обработки изменений

### Схема без бесконечных циклов:

```
1. Пользователь меняет валюту на RUB
   ↓
2. form.valueChanges триггерится
   ↓
3. setupFormValidation() → handleFieldValueChanges()
   ↓
4. ✅ Проверка: isProcessingCallbacks === false
   ↓
5. Определяем изменившиеся поля (currency_id)
   ↓
6. Сохраняем список изменений ДО вызова callbacks
   ↓
7. 🔒 Устанавливаем isProcessingCallbacks = true
   ↓
8. Вызываем onValueChange для currency_id
   ↓
9. Callback вызывает:
   - ctrl.disable('currency_value')
   - ctrl.setValue('currency_value', 1)
   - ctrl.setPlaceholder(...)
   ↓
10. setValue триггерит form.valueChanges СНОВА
    ↓
11. handleFieldValueChanges() вызывается снова
    ↓
12. ❌ Проверка: isProcessingCallbacks === true → ВЫХОД
    (бесконечный цикл предотвращен!)
    ↓
13. 🔓 В finally блоке: isProcessingCallbacks = false
    ↓
14. Обновляем previousFormValues
    ↓
15. FieldStateService обновляет computed данные
    ↓
16. UI автоматически обновляется через signals
```

## 🎯 Ключевые защитные механизмы

### 1. Флаг `isProcessingCallbacks`

```typescript
private isProcessingCallbacks = false;

private handleFieldValueChanges(formValue: Partial<T>): void {
  // 🔥 Защита от бесконечных циклов
  if (this.isProcessingCallbacks) {
    return; // Выходим, если уже идет обработка
  }
  
  this.isProcessingCallbacks = true;
  try {
    // Вызываем callbacks
  } finally {
    this.isProcessingCallbacks = false; // Всегда сбрасываем
  }
}
```

### 2. Фиксация изменений ДО вызова callbacks

```typescript
// Сначала определяем ЧТО изменилось
const changedFields = [];
Object.keys(formConfig).forEach(fieldName => {
  if (currentValue !== previousValue && hasCallback) {
    changedFields.push({ fieldName, currentValue, previousValue });
  }
});

// Потом вызываем callbacks для зафиксированного списка
changedFields.forEach(change => {
  change.callback();
});
```

### 3. Обновление computed через FieldStateService

```typescript
private updateFieldConfigProperty(fieldName, property, value) {
  const config = this.formConfig[fieldName];
  config[property] = value; // Меняем конфиг
  
  // 🔥 Обновляем computed для отображения в UI
  this.fieldStateService.updateAllFieldComputedData(
    this.formConfig, 
    this.form
  );
}
```

## 📝 Пример: Что происходит при изменении валюты

### Шаг 1: Пользователь выбирает RUB
```typescript
// FormControl currency_id.value = 'RUB'
```

### Шаг 2: Срабатывает callback
```typescript
onValueChange: ({ value, controller }) => {
  const ctrl = controller as FieldController<ProductPriceFormData>;
  
  // Меняем другие поля
  ctrl.disable('currency_value');      // FormControl.disable()
  ctrl.setValue('currency_value', 1);  // FormControl.setValue()
  ctrl.setPlaceholder('currency_value', '...'); // config.placeholder = ...
  ctrl.setMinMax('min_sum', 1000);     // config.min = 1000
}
```

### Шаг 3: Методы FieldController

#### `disable()` - работает с FormControl:
```typescript
disable(fieldName) {
  const control = this.form.get(fieldName);
  control.disable(); // ← Angular метод
  
  // Также обновляем конфиг для синхронизации
  this.updateFieldConfigProperty(fieldName, 'disabled', true);
}
```

#### `setPlaceholder()` - работает только с конфигом:
```typescript
setPlaceholder(fieldName, placeholder) {
  this.updateFieldConfigProperty(fieldName, 'placeholder', placeholder);
  // Это вызовет updateAllFieldComputedData()
}
```

### Шаг 4: Обновление computed
```typescript
updateAllFieldComputedData() {
  // Пересчитываем fieldComputedData для всех полей
  this.fieldComputedDataSignal.update(data => {
    // Для каждого поля создаем новый computed объект
    // с учетом обновленного конфига
    newData[fieldName] = this.createFieldComputedData(
      fieldName,
      fieldConfig, // ← обновленный конфиг с новым placeholder
      state,
      control
    );
  });
}
```

### Шаг 5: UI автоматически обновляется
```html
<!-- В шаблоне используются computed signals -->
<input 
  [placeholder]="fieldData.placeholderText"
  [disabled]="control.disabled"
  [min]="fieldData.config.min"
/>
```

## ✅ Что нужно помнить разработчику

### 1. Методы FormControl (Angular):
- `disable()` / `enable()` - ✅ меняет FormControl + конфиг
- `setValue()` - ✅ меняет FormControl + триггерит valueChanges
- `setRequired()` - ✅ меняет validators + конфиг

### 2. Методы только для конфига (отображение):
- `setPlaceholder()` - меняет только конфиг
- `setMinMax()` - меняет только конфиг
- `setOptions()` - меняет fieldState и конфиг
- `setReadonly()` - меняет только конфиг

### 3. Все методы вызывают `updateAllFieldComputedData()`
Это гарантирует, что изменения отобразятся в UI через computed signals!

## 🚀 Итог

**FieldController** — это умная надстройка, которая:
1. Работает с FormControl для изменения значений и состояний
2. Синхронизирует конфигурацию для отображения
3. Автоматически обновляет computed данные
4. Защищена от бесконечных циклов

Всё это делает управление полями простым и декларативным! 🎉

