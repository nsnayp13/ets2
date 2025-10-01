# UserForm Component

Компонент формы для работы с пользователями, созданный по примеру `ProductPriceFormComponent`.

## Структура файлов

- `user-form.component.ts` - основной компонент формы
- `user-form.interface.ts` - интерфейсы TypeScript
- `user-form.config.ts` - конфигурация формы
- `user.graphql.ts` - GraphQL запросы и конфигурация
- `user-form-demo.component.ts` - демо-компонент для тестирования
- `index.ts` - экспорты

## Использование

### Базовое использование

```typescript
import { UserFormComponent } from './shared/components/user-form';

@Component({
  template: `
    <ets-user-form
      [userId]="'1'"
      [isEditMode]="true"
      (formSubmit)="onFormSubmit($event)"
      (formCancel)="onFormCancel()"
      (formReset)="onFormReset()"
    ></ets-user-form>
  `
})
export class MyComponent {
  onFormSubmit(data: any) {
    console.log('Данные формы:', data);
  }
  
  onFormCancel() {
    console.log('Форма отменена');
  }
  
  onFormReset() {
    console.log('Форма сброшена');
  }
}
```

### С начальными данными

```typescript
const initialData: UserFormData = {
  id: null,
  name: 'Иван',
  last_name: 'Иванов',
  partner_id: 1,
  position: 'Менеджер',
  active: true,
  user_exts: [
    { id: 1, ext: '123' },
    { id: 2, ext: '456' }
  ]
};

<ets-user-form
  [initialData]="initialData"
  [isEditMode]="true"
  (formSubmit)="onFormSubmit($event)"
></ets-user-form>
```

## Поля формы

- **name** - Имя пользователя (обязательное)
- **last_name** - Фамилия пользователя (обязательное)
- **partner_id** - ID партнера (поиск по пользователям)
- **position** - Должность
- **active** - Активен ли пользователь (булево поле)
- **user_exts** - Массив расширений пользователя

## GraphQL запросы

Компонент использует следующие GraphQL запросы:

- `GET_USERS` - получение списка пользователей
- `GET_USER_EXTS` - получение списка расширений пользователя
- `GET_USER_BY_ID` - получение пользователя по ID

## Особенности

1. **Поиск партнеров** - поле `partner_id` поддерживает поиск по пользователям
2. **Массив расширений** - поле `user_exts` позволяет добавлять/удалять расширения
3. **Валидация** - все обязательные поля имеют валидацию
4. **Отслеживание изменений** - форма отслеживает только измененные поля
5. **Apollo Client** - использует Apollo Client для GraphQL запросов

## Демо

Для тестирования используйте `UserFormDemoComponent`:

```typescript
import { UserFormDemoComponent } from './shared/components/user-form';

// В шаблоне
<ets-user-form-demo></ets-user-form-demo>
```
