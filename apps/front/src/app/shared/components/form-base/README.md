# FormBase API Documentation

`FormBase` — универсальный компонент для динамических форм с типизацией TypeScript.

## Быстрый старт

```typescript
interface UserFormData {
  name: string;
  email: string;
  role: string;
}

const UserFormConfig: TypedFormConfig<UserFormData> = createFormConfig({
  name: createStringField('Имя', { required: true, minLength: 2 }),
  email: createStringField('Email', { required: true, datatype: 'email' }),
  role: createConstraintField('Роль', [
    { value: 'admin', label: 'Администратор' },
    { value: 'user', label: 'Пользователь' },
  ]),
});
```

## Основные типы полей

- `string`, `number`, `boolean`
- `constraint`, `constraint-array`
- `array`, `string-array`
- `photo-upload`

## Динамические поля

Для справочников используйте:

- `createConstraintField` — статические опции
- `createCallbackConstraintField` — загрузка опций через callbacks

## FieldController

Для зависимостей между полями используйте `onValueChange` и `FieldController`.

См.:

- `FIELD_CONTROLLER_QUICKSTART.md`
- `FIELD_CONTROLLER_API.md`

